-- Toute la logique sensible est ici, côté serveur : notation, salles, chronomètre.

create function must_user() returns uuid language plpgsql stable set search_path = public as $$
begin if auth.uid() is null then raise exception 'Connectez-vous ou continuez en invité.'; end if; return auth.uid(); end $$;

-- ---------- Contenu et profil ----------
create function catalog() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'models', (select jsonb_agg(to_jsonb(m) order by m.position) from personality_models m),
    'types', (select jsonb_agg(to_jsonb(t) order by t.model_id, t.position) from personality_types t),
    'questionnaires', (select jsonb_agg(to_jsonb(q) || jsonb_build_object('count', (select count(*) from questionnaire_questions x where x.questionnaire_id = q.id)) order by q.position) from questionnaires q),
    'tests_done', (select count(*) from test_results)) $$;

create function my_profile() returns jsonb language sql stable security definer set search_path = public as
$$ select to_jsonb(p) from profiles p where id = auth.uid() $$;

create function save_profile(p_pseudo text, p_avatar int) returns jsonb language plpgsql security definer set search_path = public as $$
declare v text := left(regexp_replace(trim(coalesce(p_pseudo,'')), '\s+', ' ', 'g'), 24);
begin
  perform must_user();
  if v = '' then raise exception 'Écrivez un pseudonyme.'; end if;
  update profiles set pseudo = v, avatar = p_avatar where id = auth.uid();
  return my_profile();
end $$;

create function delete_account() returns void language plpgsql security definer set search_path = public as $$
begin delete from auth.users where id = must_user(); end $$;

create function questions_json(p_questionnaire text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_agg(jsonb_build_object('id', q.id, 'body', q.body, 'options',
    (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.position) from answer_options o where o.question_id = q.id)) order by x.position)
  from questionnaire_questions x join questions q on q.id = x.question_id where x.questionnaire_id = p_questionnaire $$;

-- ---------- Notation ----------
-- Pour chaque dimension : points obtenus / maximum possible sur les questions répondues.
create function compute_result(p_session uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare s test_sessions; m personality_models; sc jsonb; n int; tot int; top record; t text; t2 text; ex boolean := false; d jsonb; pct numeric;
begin
  select * into s from test_sessions where id = p_session;
  select pm.* into m from questionnaires q join personality_models pm on pm.id = q.model_id where q.id = s.questionnaire_id;
  select count(*) into tot from questionnaire_questions where questionnaire_id = s.questionnaire_id;
  select count(*) into n from user_answers where session_id = p_session;
  if n < ceil(tot * 0.8) then return false; end if;      -- réponses insuffisantes
  with mx as (
    select a.question_id, r.dimension, max(r.weight) w from user_answers a
    join answer_options o on o.question_id = a.question_id join scoring_rules r on r.option_id = o.id
    where a.session_id = p_session group by 1, 2),
  got as (
    select r.dimension, sum(r.weight) w from user_answers a join scoring_rules r on r.option_id = a.option_id
    where a.session_id = p_session group by 1),
  den as (select dimension, sum(w) w from mx group by 1)
  select jsonb_object_agg(den.dimension, round(100 * coalesce(got.w, 0) / den.w)) into sc
  from den left join got using (dimension) where den.w > 0;
  if (select count(*) from jsonb_array_elements(m.dimensions) e where not sc ? (e->>'id')) > 0 then return false; end if;

  if m.kind = 'bipolar' then                              -- une lettre par axe
    t := '';
    for d in select * from jsonb_array_elements(m.dimensions) loop
      pct := (sc->>(d->>'id'))::numeric;
      if pct = 50 then ex := true; end if;
      t := t || case when pct >= 50 then left(d->>'id', 1) else right(d->>'id', 1) end;
    end loop;
  elsif m.kind = 'dominant' then                          -- la plus forte, puis la deuxième
    select (array_agg(k order by v desc, pos))[1] a, (array_agg(k order by v desc, pos))[2] b,
           (array_agg(v order by v desc))[1] = (array_agg(v order by v desc))[2] eq into top
    from (select e.value->>'id' k, (sc->>(e.value->>'id'))::numeric v, e.ordinality pos from jsonb_array_elements(m.dimensions) with ordinality e) z;
    t := top.a; t2 := top.b; ex := top.eq;
  end if;
  insert into test_results (session_id, user_id, model_id, scores, type_id, secondary_id, tie, answered, total)
  values (s.id, s.user_id, m.id, sc, t, t2, ex, n, tot) on conflict (session_id) do nothing;
  update test_sessions set status = 'done' where id = s.id;
  return true;
end $$;

-- ---------- Tests individuels ----------
create function start_test(p_questionnaire text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  perform must_user();
  select id into v from test_sessions where user_id = auth.uid() and questionnaire_id = p_questionnaire and status = 'open' and room_id is null;
  if v is null then insert into test_sessions (user_id, questionnaire_id) values (auth.uid(), p_questionnaire) returning id into v; end if;
  return jsonb_build_object('session', v, 'questions', questions_json(p_questionnaire),
    'answers', coalesce((select jsonb_object_agg(question_id, option_id) from user_answers where session_id = v), '{}'));
end $$;

create function save_answer(p_session uuid, p_option text) returns void language plpgsql security definer set search_path = public as $$
declare q text;
begin
  select o.question_id into q from test_sessions s
    join questionnaire_questions x on x.questionnaire_id = s.questionnaire_id
    join answer_options o on o.question_id = x.question_id
  where s.id = p_session and s.user_id = must_user() and s.status = 'open' and s.room_id is null and o.id = p_option;
  if q is null then raise exception 'Réponse refusée.'; end if;
  insert into user_answers values (p_session, q, p_option) on conflict (session_id, question_id) do update set option_id = excluded.option_id;
end $$;

create function finish_test(p_session uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from test_sessions where id = p_session and user_id = must_user()) then raise exception 'Test introuvable.'; end if;
  if exists (select 1 from test_results where session_id = p_session) then return true; end if;
  if not compute_result(p_session) then raise exception 'Il manque trop de réponses pour calculer un résultat fiable : répondez à au moins 80 %% des questions.'; end if;
  return true;
end $$;

create function restart_test(p_questionnaire text) returns void language sql security definer set search_path = public as
$$ delete from test_sessions where user_id = auth.uid() and questionnaire_id = p_questionnaire and status = 'open' and room_id is null $$;

-- Visible par son propriétaire, ou par les membres d'une même salle s'il a accepté le partage
create function get_result(p_session uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(r) || jsonb_build_object('mine', r.user_id = auth.uid(), 'pseudo', p.pseudo, 'avatar', p.avatar, 'questionnaire', q.title)
  from test_results r join test_sessions s on s.id = r.session_id join profiles p on p.id = r.user_id join questionnaires q on q.id = s.questionnaire_id
  where r.session_id = p_session and (r.user_id = auth.uid() or exists (
    select 1 from room_participants o join room_participants moi on moi.room_id = o.room_id
    where o.room_id = s.room_id and o.user_id = r.user_id and o.share and moi.user_id = auth.uid() and moi.status = 'active')) $$;

create function my_history() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
   'results', coalesce((select jsonb_agg(jsonb_build_object('session', r.session_id, 'model', r.model_id, 'type', r.type_id, 'title', q.title, 'at', r.created_at, 'room', s.room_id is not null) order by r.created_at desc)
      from test_results r join test_sessions s on s.id = r.session_id join questionnaires q on q.id = s.questionnaire_id where r.user_id = auth.uid()), '[]'),
   'open', coalesce((select jsonb_agg(jsonb_build_object('questionnaire', q.id, 'title', q.title, 'done', (select count(*) from user_answers a where a.session_id = s.id), 'total', (select count(*) from questionnaire_questions x where x.questionnaire_id = q.id)))
      from test_sessions s join questionnaires q on q.id = s.questionnaire_id where s.user_id = auth.uid() and s.status = 'open' and s.room_id is null), '[]'),
   'rooms', coalesce((select jsonb_agg(jsonb_build_object('code', g.code, 'name', g.name, 'mode', g.mode, 'status', g.status, 'at', g.created_at) order by g.created_at desc)
      from room_participants p join game_rooms g on g.id = p.room_id where p.user_id = auth.uid() and p.status = 'active' and g.status <> 'cancelled'), '[]')) $$;

create function delete_result(p_session uuid) returns void language sql security definer set search_path = public as
$$ delete from test_sessions where id = p_session and user_id = auth.uid() $$;

-- ---------- Salles ----------
create function bump(p_room uuid) returns void language sql security definer set search_path = public as
$$ update game_rooms set version = version + 1, active_at = now() where id = p_room $$;

create function cleanup_rooms() returns void language sql security definer set search_path = public as $$
  update game_rooms set status = 'cancelled', phase_ends_at = null, version = version + 1
  where status not in ('finished','cancelled') and active_at < now() - interval '30 minutes';
  delete from join_attempts where at < now() - interval '1 hour' $$;

create function check_settings(p_mode text, p_questionnaire text) returns void language plpgsql stable set search_path = public as $$
declare f text;
begin
  select format into f from questionnaires where id = p_questionnaire;
  if f is null then raise exception 'Questionnaire introuvable.'; end if;
  if (p_mode in ('situations','devine')) <> (f = 'choix') then raise exception 'Ce questionnaire ne convient pas à ce mode de jeu.'; end if;
end $$;

create function create_room(p_name text, p_mode text, p_questionnaire text, p_max int, p_public boolean, p_seconds int) returns text
language plpgsql security definer set search_path = public as $$
declare v_code text; v uuid;
begin
  perform must_user(); perform cleanup_rooms();
  perform check_settings(p_mode, p_questionnaire);
  if (select count(*) from game_rooms where host_id = auth.uid() and created_at > now() - interval '1 hour') >= 15 then raise exception 'Trop de salles créées. Réessayez plus tard.'; end if;
  loop
    v_code := 'PD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from game_rooms where code = v_code);
  end loop;
  insert into game_rooms (code, name, host_id, mode, questionnaire_id, max_players, is_public, seconds)
  values (v_code, left(coalesce(nullif(trim(p_name), ''), 'Ma salle'), 40), auth.uid(), p_mode, p_questionnaire, p_max, p_public, p_seconds) returning id into v;
  insert into room_participants (room_id, user_id, ready) values (v, auth.uid(), true);
  return v_code;
end $$;

-- Renvoie {error} au lieu de lever une exception, pour que l'essai raté reste compté.
create function join_room(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r game_rooms; p room_participants; c text := upper(trim(p_code));
begin
  perform must_user();
  if (select count(*) from join_attempts where user_id = auth.uid() and at > now() - interval '1 minute') >= 8 then return '{"error":"Trop d’essais. Attendez une minute."}'; end if;
  if c !~ '^PD-' then c := 'PD-' || c; end if;
  select * into r from game_rooms where code = c for update;
  if r.id is null then insert into join_attempts (user_id) values (auth.uid()); return '{"error":"Aucune salle avec ce code."}'; end if;
  select * into p from room_participants where room_id = r.id and user_id = auth.uid();
  if p.status = 'kicked' then return '{"error":"L’organisateur vous a retiré de cette salle."}'; end if;
  if p.status = 'active' then return jsonb_build_object('room', r.id); end if;
  if r.status = 'cancelled' then return '{"error":"Cette salle est fermée."}'; end if;
  if r.status <> 'lobby' then return '{"error":"La partie a déjà commencé."}'; end if;
  if r.locked then return '{"error":"L’organisateur a verrouillé la salle."}'; end if;
  if (select count(*) from room_participants where room_id = r.id and status = 'active') >= r.max_players then return '{"error":"La salle est complète."}'; end if;
  insert into room_participants (room_id, user_id) values (r.id, auth.uid())
    on conflict (room_id, user_id) do update set status = 'active', ready = false, last_seen = now();
  perform bump(r.id);
  return jsonb_build_object('room', r.id);
end $$;

create function host_room(p_room uuid) returns game_rooms language plpgsql security definer set search_path = public as $$
declare r game_rooms;
begin
  select * into r from game_rooms where id = p_room for update;
  if r.host_id is distinct from must_user() then raise exception 'Réservé à l’organisateur.'; end if;
  return r;
end $$;

create function update_room(p_room uuid, p_name text, p_mode text, p_questionnaire text, p_max int, p_public boolean, p_seconds int) returns void
language plpgsql security definer set search_path = public as $$
declare r game_rooms := host_room(p_room);
begin
  if r.status <> 'lobby' then raise exception 'La partie a déjà commencé.'; end if;
  perform check_settings(p_mode, p_questionnaire);
  if p_max < (select count(*) from room_participants where room_id = p_room and status = 'active') then raise exception 'Il y a déjà plus de participants que cela.'; end if;
  update game_rooms set name = left(coalesce(nullif(trim(p_name), ''), name), 40), mode = p_mode, questionnaire_id = p_questionnaire, max_players = p_max, is_public = p_public, seconds = p_seconds where id = p_room;
  update room_participants set ready = false where room_id = p_room and user_id <> r.host_id;  -- les réglages ont changé
  perform bump(p_room);
end $$;

create function lock_room(p_room uuid, p_locked boolean) returns void language plpgsql security definer set search_path = public as $$
begin perform host_room(p_room); update game_rooms set locked = p_locked where id = p_room; perform bump(p_room); end $$;

create function cancel_room(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if (host_room(p_room)).status = 'finished' then raise exception 'La partie est terminée.'; end if;
  update game_rooms set status = 'cancelled', phase_ends_at = null where id = p_room; perform bump(p_room);
end $$;

create function kick_player(p_room uuid, p_user uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if (host_room(p_room)).host_id = p_user then raise exception 'Vous ne pouvez pas vous retirer vous-même.'; end if;
  update room_participants set status = 'kicked' where room_id = p_room and user_id = p_user; perform bump(p_room);
end $$;

create function set_ready(p_room uuid, p_ready boolean) returns void language plpgsql security definer set search_path = public as $$
begin perform 1 from game_rooms where id = p_room for update; update room_participants set ready = p_ready where room_id = p_room and user_id = must_user() and status = 'active'; perform bump(p_room); end $$;

create function new_host(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select user_id into v from room_participants where room_id = p_room and status = 'active' and last_seen > now() - interval '20 seconds' order by joined_at limit 1;
  if v is not null then
    update game_rooms set host_id = v, version = version + 1 where id = p_room;
    update room_participants set ready = true where room_id = p_room and user_id = v;
  end if;
end $$;

create function leave_room(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare r game_rooms;
begin
  select * into r from game_rooms where id = p_room for update;
  update room_participants set status = 'left', ready = false where room_id = p_room and user_id = must_user() and status = 'active';
  if not found then return; end if;
  if r.status not in ('finished','cancelled') then
    if not exists (select 1 from room_participants where room_id = p_room and status = 'active') or r.subject_id = auth.uid() then
      update game_rooms set status = 'cancelled', phase_ends_at = null where id = p_room;
    elsif r.host_id = auth.uid() then perform new_host(p_room); end if;
  end if;
  perform bump(p_room);
end $$;

create function start_room(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare r game_rooms := host_room(p_room);
begin
  if r.status <> 'lobby' then return; end if;
  if (select count(*) from room_participants where room_id = p_room and status = 'active') < 2 then raise exception 'Il faut au moins deux participants.'; end if;
  if exists (select 1 from room_participants where room_id = p_room and status = 'active' and not ready and user_id <> r.host_id) then raise exception 'Tout le monde n’est pas encore prêt.'; end if;
  update game_rooms set status = 'countdown', q_index = 0, phase_ends_at = now() + interval '5 seconds',
    subject_id = case when mode = 'devine' then host_id end where id = p_room;
  perform bump(p_room);
end $$;

create function current_question(r game_rooms) returns text language sql stable security definer set search_path = public as
$$ select question_id from questionnaire_questions where questionnaire_id = r.questionnaire_id order by position offset r.q_index limit 1 $$;

create function finish_room(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare r game_rooms; u uuid; v uuid;
begin
  update game_rooms set status = 'finished', phase_ends_at = null, finished_at = now() where id = p_room returning * into r;
  for u in select user_id from room_participants where room_id = p_room and status = 'active' and (r.mode <> 'devine' or user_id = r.subject_id) loop
    insert into test_sessions (user_id, questionnaire_id, room_id, status) values (u, r.questionnaire_id, p_room, 'done') on conflict (user_id, room_id) do nothing returning id into v;
    if v is not null then
      insert into user_answers select v, question_id, option_id from game_answers where room_id = p_room and user_id = u;
      perform compute_result(v);
    end if;
  end loop;
end $$;

-- L'horloge du jeu. N'importe quel appel peut la faire avancer, mais seule l'heure du serveur décide.
create function tick(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare r game_rooms; q text; tot int; restant int;
begin
  select * into r from game_rooms where id = p_room;
  if r.status not in ('countdown','question','reveal') then return; end if;
  select * into r from game_rooms where id = p_room for update;            -- un seul appel à la fois
  if r.status not in ('countdown','question','reveal') then return; end if;  -- a pu changer pendant l'attente
  select count(*) into tot from questionnaire_questions where questionnaire_id = r.questionnaire_id;
  if r.status = 'countdown' then
    if now() < r.phase_ends_at then return; end if;
    r.q_index := -1;
  elsif r.status = 'question' then
    q := current_question(r);
    -- on n'attend que les participants encore connectés
    select count(*) into restant from room_participants p where p.room_id = p_room and p.status = 'active' and p.last_seen > now() - interval '15 seconds'
      and not exists (select 1 from game_answers a where a.room_id = p_room and a.user_id = p.user_id and a.question_id = q);
    if restant > 0 and (r.phase_ends_at is null or now() < r.phase_ends_at) then return; end if;
    if r.mode = 'devine' then
      update room_participants p set points = points + 1 from game_answers a, game_answers s
      where p.room_id = p_room and a.room_id = p_room and a.user_id = p.user_id and a.question_id = q and p.user_id <> r.subject_id
        and s.room_id = p_room and s.user_id = r.subject_id and s.question_id = q and s.option_id = a.option_id;
      update game_rooms set status = 'reveal', phase_ends_at = now() + interval '5 seconds' where id = p_room;
      perform bump(p_room); return;
    end if;
  elsif now() < r.phase_ends_at then return; end if;
  if r.q_index + 1 >= tot then perform finish_room(p_room);
  else update game_rooms set status = 'question', q_index = r.q_index + 1, phase_ends_at = now() + make_interval(secs => seconds) where id = p_room; end if;
  perform bump(p_room);
end $$;

create function room_answer(p_room uuid, p_option text) returns void language plpgsql security definer set search_path = public as $$
declare r game_rooms; q text;
begin
  if not is_member(p_room) then raise exception 'Vous ne participez pas à cette partie.'; end if;
  perform tick(p_room);
  select * into r from game_rooms where id = p_room for update;
  q := current_question(r);
  if r.status <> 'question' or not exists (select 1 from answer_options where id = p_option and question_id = q) then raise exception 'Trop tard : cette question est terminée.'; end if;
  insert into game_answers (room_id, user_id, question_id, option_id) values (p_room, auth.uid(), q, p_option) on conflict do nothing;  -- la première réponse compte
  update room_participants set last_seen = now() where room_id = p_room and user_id = auth.uid();
  perform bump(p_room);
  perform tick(p_room);
end $$;

create function room_state(p_room uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r game_rooms; q text; v_seen timestamptz; res jsonb;
begin
  if must_user() is null or not is_member(p_room) then return jsonb_build_object('status', coalesce((select status from room_participants where room_id = p_room and user_id = auth.uid()), 'left')); end if;
  select * into r from game_rooms where id = p_room;
  if r.status = 'lobby' then
    select last_seen into v_seen from room_participants where room_id = p_room and user_id = r.host_id and status = 'active';
    if v_seen is null or v_seen < now() - interval '60 seconds' then perform new_host(p_room); end if;
  end if;
  perform tick(p_room);
  -- Ordre fixe des verrous, partout : d'abord la salle, ensuite les participants.
  update room_participants set last_seen = now() where room_id = p_room and user_id = auth.uid();
  select * into r from game_rooms where id = p_room;
  if r.status in ('question','reveal') then q := current_question(r); end if;
  res := jsonb_build_object('status', 'active', 'now', now(), 'me', auth.uid(),
    'room', to_jsonb(r) - 'version' - 'active_at',
    'total', (select count(*) from questionnaire_questions where questionnaire_id = r.questionnaire_id),
    'players', (select jsonb_agg(jsonb_build_object('id', p.user_id, 'pseudo', f.pseudo, 'avatar', f.avatar, 'ready', p.ready, 'points', p.points,
        'online', p.last_seen > now() - interval '15 seconds',
        'answered', exists (select 1 from game_answers a where a.room_id = p_room and a.user_id = p.user_id and a.question_id = q)) order by p.joined_at)
      from room_participants p join profiles f on f.id = p.user_id where p.room_id = p_room and p.status = 'active'));
  if q is not null then
    res := res || jsonb_build_object('question', (select jsonb_build_object('id', x.id, 'body', case when r.mode = 'devine' and r.subject_id <> auth.uid() then coalesce(x.body_other, x.body) else x.body end,
        'options', (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.position) from answer_options o where o.question_id = x.id)) from questions x where x.id = q),
      'my_answer', (select option_id from game_answers where room_id = p_room and user_id = auth.uid() and question_id = q));
    if r.status = 'reveal' then res := res || jsonb_build_object('truth', (select option_id from game_answers where room_id = p_room and user_id = r.subject_id and question_id = q)); end if;
  end if;
  return res;
end $$;

create function public_rooms() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform cleanup_rooms();
  return coalesce((select jsonb_agg(z) from (select g.code, g.name, g.mode, q.title, g.max_players, p.pseudo host, (select count(*) from room_participants x where x.room_id = g.id and x.status = 'active') players
    from game_rooms g join questionnaires q on q.id = g.questionnaire_id left join profiles p on p.id = g.host_id
    where g.is_public and not g.locked and g.status = 'lobby' order by g.created_at desc limit 30) z), '[]');
end $$;

create function set_share(p_room uuid, p_share boolean) returns void language plpgsql security definer set search_path = public as $$
begin perform 1 from game_rooms where id = p_room for update; update room_participants set share = p_share where room_id = p_room and user_id = must_user() and status = 'active'; perform bump(p_room); end $$;

-- Résultats collectifs : moyennes et répartition à partir de 3 résultats seulement (anonymat),
-- profils nominatifs uniquement pour ceux qui ont accepté.
create function room_results(p_room uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r game_rooms; n int; m text;
begin
  if not is_member(p_room) then raise exception 'Réservé aux participants.'; end if;
  select * into r from game_rooms where id = p_room;
  if r.status <> 'finished' then raise exception 'La partie n’est pas terminée.'; end if;
  select model_id into m from questionnaires where id = r.questionnaire_id;
  if r.mode = 'devine' then
    return jsonb_build_object('mode', r.mode, 'model', m, 'mine', (select session_id from test_results t join test_sessions s on s.id = t.session_id where s.room_id = p_room and s.user_id = auth.uid()),
      'subject', (select pseudo from profiles where id = r.subject_id),
      'ranking', (select jsonb_agg(jsonb_build_object('id', p.user_id, 'pseudo', f.pseudo, 'avatar', f.avatar, 'points', p.points) order by p.points desc, f.pseudo)
        from room_participants p join profiles f on f.id = p.user_id where p.room_id = p_room and p.status = 'active' and p.user_id is distinct from r.subject_id));
  end if;
  select count(*) into n from test_results t join test_sessions s on s.id = t.session_id where s.room_id = p_room;
  return jsonb_build_object('mode', r.mode, 'model', m, 'count', n,
    'mine', (select t.session_id from test_results t join test_sessions s on s.id = t.session_id where s.room_id = p_room and s.user_id = auth.uid()),
    'share', (select share from room_participants where room_id = p_room and user_id = auth.uid()),
    'average', case when n >= 3 then (select jsonb_object_agg(k, v) from (select e.key k, round(avg(e.value::numeric)) v from test_results t join test_sessions s on s.id = t.session_id, jsonb_each_text(t.scores) e where s.room_id = p_room group by 1) z) end,
    'types', case when n >= 3 then (select jsonb_object_agg(type_id, c) from (select t.type_id, count(*) c from test_results t join test_sessions s on s.id = t.session_id where s.room_id = p_room and t.type_id is not null group by 1) z) end,
    'shared', coalesce((select jsonb_agg(jsonb_build_object('session', t.session_id, 'id', p.user_id, 'pseudo', f.pseudo, 'avatar', f.avatar, 'type', t.type_id, 'scores', t.scores) order by f.pseudo)
      from room_participants p join profiles f on f.id = p.user_id join test_sessions s on s.room_id = p.room_id and s.user_id = p.user_id join test_results t on t.session_id = s.id
      where p.room_id = p_room and p.status = 'active' and (p.share or p.user_id = auth.uid())), '[]'));
end $$;

-- ---------- Droits ----------
do $$ declare f record; ouvertes text[] := array['my_profile','save_profile','delete_account','start_test','save_answer','finish_test','restart_test','get_result','my_history','delete_result',
  'create_room','join_room','update_room','lock_room','cancel_room','kick_player','set_ready','leave_room','start_room','room_answer','room_state','public_rooms','set_share','room_results','is_member'];
begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f'
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.proname = any (ouvertes) then execute format('grant execute on function %s to authenticated', f.sig); end if;
    if f.proname = 'catalog' then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
  end loop;
end $$;
