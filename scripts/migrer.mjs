// Installe la base : DATABASE_URL="postgresql://…" npm run migrer. Chaque fichier n'est appliqué qu'une fois.
import pg from 'pg';
import { readFileSync, readdirSync } from 'node:fs';
if (!process.env.DATABASE_URL) { console.error('Indiquez DATABASE_URL (Supabase > Connect > Session pooler).'); process.exit(1); }
const d = new URL('../database/migrations/', import.meta.url), c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'non' ? false : { rejectUnauthorized: false } });
await c.connect();
await c.query('create schema if not exists pd_migrations; create table if not exists pd_migrations.faites (nom text primary key, le timestamptz default now())');
for (const f of readdirSync(d).filter(x => x.endsWith('.sql')).sort()) {
  if ((await c.query('select 1 from pd_migrations.faites where nom = $1', [f])).rowCount) { console.log(`${f} : déjà fait`); continue; }
  try { await c.query('begin'); await c.query(readFileSync(new URL(f, d), 'utf8')); await c.query('insert into pd_migrations.faites (nom) values ($1)', [f]); await c.query('commit'); console.log(`${f} : installé`); }
  catch (e) { await c.query('rollback'); console.error(`${f} : ${e.message}`); process.exitCode = 1; break; }
}
await c.end();
