// Un vrai PostgreSQL embarqué (PGlite) avec le minimum de Supabase Auth, pour les tests et l'essai local.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
const DOSSIER = new URL('../database/migrations/', import.meta.url);
export const AUTH = `
create role anon nologin; create role authenticated nologin;
create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, encrypted_password text, is_anonymous boolean default false, raw_user_meta_data jsonb default '{}', created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
create publication supabase_realtime;`;
export async function ouvrirBase(chemin) {
  const db = new PGlite(chemin);
  const { rows } = await db.query("select 1 from pg_namespace where nspname = 'auth'");
  if (!rows.length) { await db.exec(AUTH); for (const f of readdirSync(DOSSIER).sort()) if (f.endsWith('.sql')) await db.exec(readFileSync(new URL(f, DOSSIER), 'utf8')); }
  return db;
}
/** Appelle une fonction comme le ferait PostgREST : avec le rôle et l'identité de l'utilisateur. */
export async function appeler(db, uid, fn, args = {}) {
  if (!/^[a-z_]+$/.test(fn) || Object.keys(args).some(k => !/^[a-z_]+$/.test(k))) throw new Error('Nom refusé');
  return db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? '']);
    await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    const k = Object.keys(args);
    const { rows } = await tx.query(`select ${fn}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, k.map(n => args[n]));
    return rows[0]?.r === '' ? null : rows[0]?.r ?? null;
  });
}
