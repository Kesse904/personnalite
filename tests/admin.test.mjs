import { beforeAll, expect, it } from 'vitest';
import { ouvrirBase, appeler } from '../scripts/base-locale.mjs';
let db, admin, ami; const rpc = (u, f, a) => appeler(db, u, f, a);
const compte = async (pseudo, anonyme) => (await db.query('insert into auth.users (is_anonymous, raw_user_meta_data) values ($1,$2) returning id', [anonyme, { pseudo }])).rows[0].id;
beforeAll(async () => { db = await ouvrirBase(); admin = await compte('Chef', false); ami = await compte('Ami', false); await db.query("update profiles set role='admin' where id=$1", [admin]); }, 60000);
const APPELS = { admin_stats: {}, admin_close_room: { p_room: null }, admin_users: { p_search: '', p_offset: 0 }, admin_set_role: { p_user: null, p_role: 'admin' }, admin_delete_user: { p_user: null }, admin_questions: { p_questionnaire: 'disc' }, admin_save_question: { p_id: 'disc-D-0', p_body: 'x', p_other: null, p_options: '[]' }, admin_add_question: { p_questionnaire: 'disc', p_body: 'x', p_other: null, p_options: '[]' }, admin_remove_question: { p_questionnaire: 'disc', p_question: 'disc-D-0' }, admin_save_text: { p_kind: 'type', p_model: 'disc', p_id: 'D', p_name: 'x', p_text: 'x' } };
it('toutes les fonctions refusent un compte ordinaire et un visiteur', async () => {
  const { rows } = await db.query("select proname from pg_proc where pronamespace='public'::regnamespace and proname like 'admin\\_%' and proname<>'admin_note'"); expect(rows.map(r => r.proname).sort()).toEqual(Object.keys(APPELS).sort());
  for (const [f, a] of Object.entries(APPELS)) { await expect(rpc(ami, f, a), f).rejects.toThrow(/Réservé aux administrateurs/); await expect(rpc(null, f, a), f).rejects.toThrow(/permission denied/); }
  await expect(rpc(ami, 'admin_note', { p_action: 'x', p_detail: 'x' })).rejects.toThrow(/permission denied/);
});
it("un compte ordinaire ne peut pas s'attribuer le rôle", async () => {
  await rpc(ami, 'save_profile', { p_pseudo: 'Ami', p_avatar: 1 }); await expect(db.transaction(async t => { await t.exec('set local role authenticated'); await t.query("update profiles set role='admin'"); })).rejects.toThrow(/permission denied/);
  expect((await rpc(ami, 'my_profile')).role).toBe('user');
});
it('questions : modifier, ajouter, retirer, sans casser la notation', async () => {
  let q = (await rpc(admin, 'admin_questions', { p_questionnaire: 'disc' }))[0];
  await rpc(admin, 'admin_save_question', { p_id: q.id, p_body: 'Nouvelle formulation.', p_other: '', p_options: JSON.stringify(q.options) });
  await rpc(admin, 'admin_add_question', { p_questionnaire: 'disc', p_body: 'Question ajoutée.', p_other: null, p_options: JSON.stringify(q.options) });
  let l = await rpc(admin, 'admin_questions', { p_questionnaire: 'disc' }); expect(l).toHaveLength(25); expect(l[0].body).toBe('Nouvelle formulation.');
  const t = await rpc(ami, 'start_test', { p_questionnaire: 'disc' }); for (const x of t.questions) await rpc(ami, 'save_answer', { p_session: t.session, p_option: x.options[x.id.startsWith('disc-D') || x.id.startsWith('q-') ? 4 : 0].id });
  await rpc(ami, 'finish_test', { p_session: t.session }); expect((await rpc(ami, 'get_result', { p_session: t.session })).scores).toEqual({ D: 100, I: 0, S: 0, C: 0 });
  await rpc(admin, 'admin_remove_question', { p_questionnaire: 'disc', p_question: l[24].id });
  for (const x of l.filter(x => x.id.startsWith('disc-D')).slice(1)) await rpc(admin, 'admin_remove_question', { p_questionnaire: 'disc', p_question: x.id });
  await expect(rpc(admin, 'admin_remove_question', { p_questionnaire: 'disc', p_question: q.id })).rejects.toThrow(/Dominant/);
  await expect(rpc(admin, 'admin_save_question', { p_id: q.id, p_body: 'Test', p_other: '', p_options: JSON.stringify(q.options.map(o => ({ ...o, dimension: 'ZZ' }))) })).rejects.toThrow(/Dimension/);
});
it('salles, comptes, textes et journal', async () => {
  const code = await rpc(ami, 'create_room', { p_name: 'S', p_mode: 'amis', p_questionnaire: 'bigfive', p_max: 4, p_public: true, p_seconds: null }); let s = await rpc(admin, 'admin_stats'); expect(s.salles[0].code).toBe(code); expect(s.tests).toBe(1); expect(JSON.stringify(s)).not.toMatch(/scores|type_id/);
  await rpc(admin, 'admin_close_room', { p_room: s.salles[0].id }); expect((await rpc(admin, 'admin_stats')).salles).toHaveLength(0);
  await expect(rpc(admin, 'admin_set_role', { p_user: admin, p_role: 'user' })).rejects.toThrow(/propre rôle/); const inv = await compte('Invité', true); await expect(rpc(admin, 'admin_set_role', { p_user: inv, p_role: 'admin' })).rejects.toThrow(/invité/);
  await rpc(admin, 'admin_save_text', { p_kind: 'type', p_model: 'disc', p_id: 'D', p_name: 'Meneur', p_text: 'Texte.' }); expect((await rpc(null, 'catalog')).types.find(t => t.model_id === 'disc' && t.id === 'D')).toMatchObject({ name: 'Meneur', content: { d: 'Texte.' } });
  await rpc(admin, 'admin_delete_user', { p_user: inv }); expect((await rpc(admin, 'admin_users', { p_search: '', p_offset: 0 })).map(u => u.pseudo)).toEqual(['Chef', 'Ami']);
  expect((await rpc(admin, 'admin_stats')).journal[0]).toMatchObject({ par: 'Chef', action: 'Compte supprimé' });
});
