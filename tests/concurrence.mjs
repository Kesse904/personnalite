// Demandes vraiment simultanées sur un PostgreSQL vide : PG_ESSAI="postgresql://…" node tests/concurrence.mjs
import pg from 'pg';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { AUTH } from '../scripts/base-locale.mjs';
const pool = new pg.Pool({ connectionString: process.env.PG_ESSAI, max: 40 });
await pool.query(AUTH); const d = new URL('../database/migrations/', import.meta.url);
for (const f of readdirSync(d).sort()) await pool.query(readFileSync(new URL(f, d), 'utf8'));
const rpc = async (u, fn, a) => { const c = await pool.connect(); try { await c.query('begin'); await c.query("select set_config('request.jwt.claim.sub', $1, true)", [u]); await c.query('set local role authenticated');
  const k = Object.keys(a); const r = await c.query(`select ${fn}(${k.map((n, i) => `${n} => $${i + 1}`)}) r`, k.map(n => a[n])); await c.query('commit'); return r.rows[0].r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } };
const n = async () => (await pool.query('insert into auth.users (is_anonymous) values (true) returning id')).rows[0].id;
const users = await Promise.all(Array.from({ length: 30 }, n)), h = users[0]; let blocages = 0;
const sur = p => p.catch(e => { if (e.code === '40P01') blocages++; else if (!/Trop tard/.test(e.message)) throw e; });
const creer = max => rpc(h, 'create_room', { p_name: 'C', p_mode: 'amis', p_questionnaire: 'temperaments', p_max: max, p_public: false, p_seconds: 20 });
const code = await creer(10); const j = await Promise.all(users.slice(1).map(u => rpc(u, 'join_room', { p_code: code })));
const dans = users.slice(1).filter((_, i) => j[i].room), room = j.find(x => x.room).room; assert.equal(dans.length, 9, 'pas plus de 10 participants');
await Promise.all(dans.flatMap(u => [sur(rpc(u, 'set_ready', { p_room: room, p_ready: true })), sur(rpc(u, 'room_state', { p_room: room }))]));
await rpc(h, 'start_room', { p_room: room }); await pool.query('update game_rooms set phase_ends_at = now()'); const tous = [h, ...dans];
for (let i = 0; i < 20; i++) {
  const e = await Promise.all(tous.map(u => rpc(u, 'room_state', { p_room: room }))); assert.ok(e.every(x => x.room.q_index === i), `question ${i}`);
  await Promise.all(tous.flatMap((u, k) => { const o = e[k].question.options[(i + k) % 5].id; return [sur(rpc(u, 'room_answer', { p_room: room, p_option: o })), sur(rpc(u, 'room_state', { p_room: room })), sur(rpc(u, 'room_answer', { p_room: room, p_option: o }))]; }));
}
const { rows: [r] } = await pool.query('select status, (select count(*)::int from game_answers) a, (select count(*)::int from test_results) t from game_rooms where id = $1', [room]);
assert.deepEqual(r, { status: 'finished', a: 200, t: 10 });
// annuler pendant que tout le monde fait avancer l'horloge : la partie doit rester annulée
for (let i = 0; i < 12; i++) { const c = await creer(3), { room: x } = await rpc(users[1], 'join_room', { p_code: c }); await rpc(users[1], 'set_ready', { p_room: x, p_ready: true }); await rpc(h, 'start_room', { p_room: x }); await pool.query('update game_rooms set phase_ends_at = now() where id = $1', [x]);
  await Promise.all([...Array.from({ length: 6 }, () => sur(rpc(users[1], 'room_state', { p_room: x }))), sur(rpc(h, 'cancel_room', { p_room: x })), ...Array.from({ length: 6 }, () => sur(rpc(h, 'room_state', { p_room: x })))]);
  assert.equal((await pool.query('select status from game_rooms where id = $1', [x])).rows[0].status, 'cancelled'); }
assert.equal(blocages, 0, `${blocages} blocages mutuels`); console.log('Concurrence : réussi, 200 réponses, 10 résultats, 0 blocage'); await pool.end();
