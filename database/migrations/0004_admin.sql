-- Espace administrateur. Chaque fonction vérifie le rôle côté serveur ; les réponses et résultats
-- personnels ne sont jamais renvoyés, seulement des totaux.
create table admin_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references profiles(id) on delete set null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
alter table admin_logs enable row level security;
revoke all on admin_logs from anon, authenticated;

create function must_admin() returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not is_guest) then raise exception 'Réservé aux administrateurs.'; end if;
  return auth.uid();
end $$;
create function admin_note(p_action text, p_detail text) returns void language sql security definer set search_path = public as
$$ insert into admin_logs (admin_id, action, detail) values (auth.uid(), p_action, left(p_detail, 200)) $$;

create function admin_stats() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform must_admin(); perform cleanup_rooms();
  return jsonb_build_object(
    'comptes', (select count(*) from profiles where not is_guest), 'invites', (select count(*) from profiles where is_guest),
    'tests', (select count(*) from test_results), 'tests_7j', (select count(*) from test_results where created_at > now() - interval '7 days'),
    'parties', (select count(*) from game_rooms where status = 'finished'),
    'par_test', coalesce((select jsonb_agg(jsonb_build_object('titre', title, 'n', n) order by n desc, title) from (select q.title, count(r.session_id) n from questionnaires q left join test_sessions s on s.questionnaire_id = q.id left join test_results r on r.session_id = s.id group by q.id) z), '[]'),
    'salles', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'code', g.code, 'nom', g.name, 'etat', g.status, 'public', g.is_public, 'hote', p.pseudo, 'depuis', g.created_at,
        'joueurs', (select count(*) from room_participants x where x.room_id = g.id and x.status = 'active'), 'max', g.max_players) order by g.created_at desc)
      from game_rooms g left join profiles p on p.id = g.host_id where g.status not in ('finished','cancelled')), '[]'),
    'journal', coalesce((select jsonb_agg(z) from (select l.created_at, coalesce(p.pseudo, 'Compte supprimé') par, l.action, l.detail from admin_logs l left join profiles p on p.id = l.admin_id order by l.id desc limit 50) z), '[]'));
end $$;

create function admin_close_room(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare v text;
begin
  perform must_admin();
  update game_rooms set status = 'cancelled', phase_ends_at = null, version = version + 1 where id = p_room and status not in ('finished','cancelled') returning code || ' ' || name into v;
  if v is null then raise exception 'Cette salle est déjà fermée.'; end if;
  perform admin_note('Salle fermée', v);
end $$;

create function admin_users(p_search text, p_offset int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform must_admin();
  return coalesce((select jsonb_agg(z) from (select p.id, p.pseudo, p.avatar, p.is_guest, p.role, p.created_at, p.id = auth.uid() moi, (select count(*) from test_results r where r.user_id = p.id) tests
    from profiles p where position(lower(trim(coalesce(p_search, ''))) in lower(p.pseudo)) > 0 order by p.role = 'admin' desc, p.created_at desc, p.id offset greatest(p_offset, 0) limit 30) z), '[]');
end $$;

create function admin_set_role(p_user uuid, p_role text) returns void language plpgsql security definer set search_path = public as $$
declare v profiles;
begin
  if must_admin() = p_user then raise exception 'Vous ne pouvez pas changer votre propre rôle.'; end if;
  select * into v from profiles where id = p_user;
  if v.id is null then raise exception 'Compte introuvable.'; end if;
  if v.is_guest and p_role = 'admin' then raise exception 'Un invité doit d’abord créer un compte.'; end if;
  update profiles set role = p_role where id = p_user;
  perform admin_note(case when p_role = 'admin' then 'Administrateur ajouté' else 'Administrateur retiré' end, v.pseudo);
end $$;

create function admin_delete_user(p_user uuid) returns void language plpgsql security definer set search_path = public as $$
declare v profiles;
begin
  perform must_admin(); select * into v from profiles where id = p_user;
  if v.id is null then raise exception 'Compte introuvable.'; end if;
  if v.role = 'admin' then raise exception 'Retirez d’abord son rôle d’administrateur.'; end if;
  delete from auth.users where id = p_user;
  perform admin_note('Compte supprimé', v.pseudo);
end $$;

create function admin_questions(p_questionnaire text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform must_admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'body', q.body, 'body_other', q.body_other, 'options',
      (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label, 'dimension', r.dimension, 'weight', r.weight) order by o.position) from answer_options o left join scoring_rules r on r.option_id = o.id where o.question_id = q.id)) order by x.position)
    from questionnaire_questions x join questions q on q.id = x.question_id where x.questionnaire_id = p_questionnaire), '[]');
end $$;

-- Un questionnaire doit toujours pouvoir noter chaque dimension de son modèle, sinon aucun résultat ne sort.
create function check_coverage(p_questionnaire text) returns void language plpgsql stable security definer set search_path = public as $$
declare v text;
begin
  select e->>'label' into v from questionnaires q join personality_models m on m.id = q.model_id, jsonb_array_elements(m.dimensions) e
  where q.id = p_questionnaire and not exists (select 1 from questionnaire_questions x join answer_options o on o.question_id = x.question_id join scoring_rules r on r.option_id = o.id
    where x.questionnaire_id = q.id and r.dimension = e->>'id' and r.weight > 0) limit 1;
  if v is not null then raise exception 'Impossible : plus aucune question ne mesurerait « % ».', v; end if;
end $$;
create function check_not_playing(p_question text, p_questionnaire text) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from game_rooms g where g.status in ('countdown','question','reveal') and g.active_at > now() - interval '30 minutes'
    and (g.questionnaire_id = p_questionnaire or exists (select 1 from questionnaire_questions x where x.questionnaire_id = g.questionnaire_id and x.question_id = p_question)))
  then raise exception 'Une partie utilise ce questionnaire en ce moment. Réessayez quand elle sera finie.'; end if;
end $$;

create function admin_save_question(p_id text, p_body text, p_other text, p_options jsonb) returns void language plpgsql security definer set search_path = public as $$
declare v questions; o jsonb; x text;
begin
  perform must_admin(); perform check_not_playing(p_id, null);
  select * into v from questions where id = p_id;
  if v.id is null then raise exception 'Question introuvable.'; end if;
  if char_length(trim(p_body)) not between 3 and 300 then raise exception 'La question doit faire entre 3 et 300 caractères.'; end if;
  if (select array_agg(id order by id) from answer_options where question_id = p_id) is distinct from (select array_agg(e->>'id' order by e->>'id') from jsonb_array_elements(p_options) e) then raise exception 'Réponses incomplètes.'; end if;
  update questions set body = trim(p_body), body_other = nullif(trim(coalesce(p_other, '')), '') where id = p_id;
  for o in select * from jsonb_array_elements(p_options) loop
    if char_length(trim(o->>'label')) not between 1 and 120 then raise exception 'Chaque réponse doit faire entre 1 et 120 caractères.'; end if;
    if (o->>'weight')::numeric not between 0 and 10 then raise exception 'Un coefficient va de 0 à 10.'; end if;
    if not exists (select 1 from personality_models m, jsonb_array_elements(m.dimensions) e where m.id = v.model_id and e->>'id' = o->>'dimension') then raise exception 'Dimension inconnue.'; end if;
    update answer_options set label = trim(o->>'label') where id = o->>'id';
    delete from scoring_rules where option_id = o->>'id';
    insert into scoring_rules values (o->>'id', o->>'dimension', (o->>'weight')::numeric);
  end loop;
  for x in select questionnaire_id from questionnaire_questions where question_id = p_id loop perform check_coverage(x); end loop;
  perform admin_note('Question modifiée', trim(p_body));
end $$;

create function admin_add_question(p_questionnaire text, p_body text, p_other text, p_options jsonb) returns void language plpgsql security definer set search_path = public as $$
declare q questionnaires; v text := 'q-' || replace(gen_random_uuid()::text, '-', ''); n int;
begin
  perform must_admin(); perform check_not_playing(null, p_questionnaire);
  select * into q from questionnaires where id = p_questionnaire;
  if q.id is null then raise exception 'Questionnaire introuvable.'; end if;
  if jsonb_array_length(p_options) <> (case when q.format = 'likert' then 5 else 4 end) then raise exception 'Réponses incomplètes.'; end if;
  insert into questions values (v, q.model_id, p_body, p_other);
  insert into answer_options select v || '-' || (k - 1), v, k - 1, e->>'label' from jsonb_array_elements(p_options) with ordinality x(e, k);
  select coalesce(max(position), -1) + 1 into n from questionnaire_questions where questionnaire_id = p_questionnaire;
  insert into questionnaire_questions values (p_questionnaire, v, n);
  perform admin_save_question(v, p_body, p_other, (select jsonb_agg(e || jsonb_build_object('id', v || '-' || (k - 1)) order by k) from jsonb_array_elements(p_options) with ordinality x(e, k)));
  update admin_logs set action = 'Question ajoutée' where id = (select max(id) from admin_logs where admin_id = auth.uid());
end $$;

-- La question sort du questionnaire ; elle reste en base pour les résultats déjà calculés.
create function admin_remove_question(p_questionnaire text, p_question text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform must_admin(); perform check_not_playing(null, p_questionnaire);
  delete from questionnaire_questions where questionnaire_id = p_questionnaire and question_id = p_question;
  if not found then raise exception 'Question introuvable.'; end if;
  perform check_coverage(p_questionnaire);
  delete from user_answers a using test_sessions s where s.id = a.session_id and s.status = 'open' and s.questionnaire_id = p_questionnaire and a.question_id = p_question;
  perform admin_note('Question retirée', (select body from questions where id = p_question));
end $$;

create function admin_save_text(p_kind text, p_model text, p_id text, p_name text, p_text text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform must_admin();
  if char_length(trim(p_name)) not between 1 and 80 or char_length(trim(p_text)) not between 1 and 600 then raise exception 'Le nom (80 caractères) et le texte (600 caractères) sont obligatoires.'; end if;
  if p_kind = 'type' then update personality_types set name = trim(p_name), content = jsonb_set(content, '{d}', to_jsonb(trim(p_text))) where model_id = p_model and id = p_id;
  elsif p_kind = 'questionnaire' then update questionnaires set title = trim(p_name), description = trim(p_text) where id = p_id;
  else raise exception 'Demande inconnue.'; end if;
  if not found then raise exception 'Élément introuvable.'; end if;
  perform admin_note('Texte modifié', trim(p_name));
end $$;

do $$ declare f record; begin
  for f in select oid::regprocedure sig, proname from pg_proc where pronamespace = 'public'::regnamespace and (proname like 'admin\_%' or proname in ('must_admin','check_coverage','check_not_playing')) loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'admin\_%' and f.proname <> 'admin_note' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
