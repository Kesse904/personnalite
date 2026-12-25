-- PERSONALITY DISCOVERY : tables, contraintes et règles d'accès.
-- Les comptes (table « users ») sont ceux de Supabase Auth : auth.users.

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null default 'Invité' check (char_length(pseudo) between 1 and 24),
  avatar int not null default 0 check (avatar between 0 and 11),
  is_guest boolean not null default false,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

-- Contenu : modèles, fiches, questionnaires
create table personality_models (
  id text primary key,
  position int not null,
  name text not null,
  description text not null,
  kind text not null check (kind in ('bipolar','dominant','dimensions')),
  dimensions jsonb not null          -- [{id,label,low?,high?}]
);
create table personality_types (
  model_id text not null references personality_models(id) on delete cascade,
  id text not null,
  position int not null,
  name text not null,
  content jsonb not null,
  primary key (model_id, id)
);
create table questionnaires (
  id text primary key,
  model_id text not null references personality_models(id) on delete cascade,
  position int not null,
  title text not null,
  description text not null,
  format text not null check (format in ('likert','choix'))
);
create table questions (
  id text primary key,
  model_id text not null references personality_models(id) on delete cascade,
  body text not null,
  body_other text                    -- formulation « à propos d'un ami » (mode prédiction)
);
create table questionnaire_questions (
  questionnaire_id text not null references questionnaires(id) on delete cascade,
  question_id text not null references questions(id) on delete cascade,
  position int not null,
  primary key (questionnaire_id, question_id),
  unique (questionnaire_id, position)
);
create table answer_options (
  id text primary key,
  question_id text not null references questions(id) on delete cascade,
  position int not null,
  label text not null,
  unique (question_id, position)
);
create table scoring_rules (          -- coefficients de notation
  option_id text not null references answer_options(id) on delete cascade,
  dimension text not null,
  weight numeric not null check (weight >= 0),
  primary key (option_id, dimension)
);

-- Salles de jeu
create table game_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (char_length(name) between 1 and 40),
  host_id uuid references profiles(id) on delete set null,
  mode text not null check (mode in ('amis','groupe','situations','devine')),
  questionnaire_id text not null references questionnaires(id),
  max_players int not null check (max_players between 2 and 20),
  is_public boolean not null default false,
  locked boolean not null default false,
  seconds int check (seconds between 10 and 120),   -- null : sans chronomètre
  status text not null default 'lobby' check (status in ('lobby','countdown','question','reveal','finished','cancelled')),
  subject_id uuid references profiles(id) on delete set null,  -- mode « devine » : la personne à deviner
  q_index int not null default 0,
  phase_ends_at timestamptz,
  version int not null default 0,
  created_at timestamptz not null default now(),
  active_at timestamptz not null default now(),
  finished_at timestamptz
);
create index on game_rooms (status, is_public);
create table room_participants (
  room_id uuid not null references game_rooms(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active','left','kicked')),
  ready boolean not null default false,
  share boolean not null default false,             -- consentement au partage du profil
  points int not null default 0,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index on room_participants (user_id);
create table game_answers (
  room_id uuid not null references game_rooms(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  question_id text not null references questions(id),
  option_id text not null references answer_options(id),
  created_at timestamptz not null default now(),
  primary key (room_id, user_id, question_id)       -- une seule réponse par question
);
create table join_attempts (user_id uuid not null references profiles(id) on delete cascade, at timestamptz not null default now());
create index on join_attempts (user_id, at);

-- Tests et résultats
create table test_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  questionnaire_id text not null references questionnaires(id),
  room_id uuid references game_rooms(id) on delete set null,
  status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now(),
  unique (user_id, room_id)
);
create unique index un_test_ouvert on test_sessions (user_id, questionnaire_id) where status = 'open';
create table user_answers (
  session_id uuid not null references test_sessions(id) on delete cascade,
  question_id text not null references questions(id),
  option_id text not null references answer_options(id),
  primary key (session_id, question_id)
);
create table test_results (
  session_id uuid primary key references test_sessions(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  model_id text not null references personality_models(id),
  scores jsonb not null,             -- {dimension: pourcentage}
  type_id text,
  secondary_id text,
  tie boolean not null default false,
  answered int not null,
  total int not null,
  created_at timestamptz not null default now()
);
create index on test_results (user_id, created_at desc);

-- Un profil est créé avec chaque compte, invité ou non
create function on_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, pseudo, is_guest)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'pseudo'), 24), ''), 'Invité'), coalesce(new.is_anonymous, false));
  return new;
end $$;
create trigger new_user after insert on auth.users for each row execute function on_new_user();
-- Un invité qui ajoute un e-mail garde ses résultats
create function on_user_update() returns trigger language plpgsql security definer set search_path = public as $$
begin update profiles set is_guest = coalesce(new.is_anonymous, false) where id = new.id; return new; end $$;
create trigger user_update after update of is_anonymous on auth.users for each row execute function on_user_update();

-- Accès : tout est fermé ; l'application passe par les fonctions du fichier 0002.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
create function is_member(p_room uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from room_participants where room_id = p_room and user_id = auth.uid() and status = 'active') $$;
-- Seule lecture directe permise : sa propre salle, nécessaire à Supabase Realtime.
grant select on game_rooms to authenticated;
create policy "membres de la salle" on game_rooms for select to authenticated using (is_member(id));
alter publication supabase_realtime add table game_rooms;
