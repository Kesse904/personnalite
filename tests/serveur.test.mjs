import { beforeAll, describe, expect, it } from 'vitest';
import { ouvrirBase, appeler } from '../scripts/base-locale.mjs';
let db; const rpc = (u, f, a) => appeler(db, u, f, a);
const compte = async (pseudo, anonyme = true) => (await db.query('insert into auth.users (is_anonymous, raw_user_meta_data) values ($1, $2) returning id', [anonyme, { pseudo }])).rows[0].id;
const avancer = (room, s = 60) => db.query("update game_rooms set phase_ends_at = phase_ends_at - make_interval(secs => $2) where id = $1", [room, s]);
const salle = async (hote, n, { mode = 'amis', q = 'temperaments', sec = 20, max = 20 } = {}) => {
  const code = await rpc(hote, 'create_room', { p_name: 'Test', p_mode: mode, p_questionnaire: q, p_max: max, p_public: true, p_seconds: sec });
  const amis = []; for (let i = 0; i < n; i++) amis.push(await compte('Ami' + i));
  const r = await Promise.all(amis.map(a => rpc(a, 'join_room', { p_code: code })));
  const { room } = await rpc(hote, 'join_room', { p_code: code });
  return { code, room, amis, r };
};
const lancer = async (hote, s) => { for (const a of s.amis) await rpc(a, 'set_ready', { p_room: s.room, p_ready: true }); await rpc(hote, 'start_room', { p_room: s.room }); await avancer(s.room); };
beforeAll(async () => { db = await ouvrirBase(); }, 60000);

describe('questionnaires et notation', () => {
  it('chaque questionnaire se termine et couvre toutes les dimensions', async () => {
    const u = await compte('A'); const c = await rpc(null, 'catalog');
    expect(c.questionnaires).toHaveLength(9);
    for (const q of c.questionnaires) {
      const t = await rpc(u, 'start_test', { p_questionnaire: q.id });
      for (const x of t.questions) await rpc(u, 'save_answer', { p_session: t.session, p_option: x.options.at(-1).id });
      await rpc(u, 'finish_test', { p_session: t.session });
      const r = await rpc(u, 'get_result', { p_session: t.session });
      expect(Object.keys(r.scores).length).toBe(c.models.find(m => m.id === q.model_id).dimensions.length);
      if (q.model_id !== 'bigfive') expect(c.types.some(x => x.model_id === q.model_id && x.id === r.type_id)).toBe(true);
    }
  }, 60000);
  it('des réponses choisies donnent exactement le type attendu', async () => {
    const u = await compte('B'); const t = await rpc(u, 'start_test', { p_questionnaire: 't16-rapide' });
    const veut = { EI: 'b', SN: 'b', TF: 'a', JP: 'a' }; // INTJ
    for (const x of t.questions) { const [, axe, p] = x.id.split('-'); await rpc(u, 'save_answer', { p_session: t.session, p_option: x.options[p.endsWith(veut[axe]) ? 4 : 0].id }); }
    await rpc(u, 'finish_test', { p_session: t.session });
    const r = await rpc(u, 'get_result', { p_session: t.session });
    expect(r.type_id).toBe('INTJ'); expect(r.scores).toEqual({ EI: 0, SN: 0, TF: 100, JP: 100 }); expect(r.tie).toBe(false);
  });
  it('signale une égalité, inverse les questions négatives, reprend un test', async () => {
    const u = await compte('C'); let t = await rpc(u, 'start_test', { p_questionnaire: 'disc' });
    for (const x of t.questions) await rpc(u, 'save_answer', { p_session: t.session, p_option: x.options[2].id });
    t = await rpc(u, 'start_test', { p_questionnaire: 'disc' }); expect(Object.keys(t.answers)).toHaveLength(24);
    await rpc(u, 'finish_test', { p_session: t.session }); expect((await rpc(u, 'get_result', { p_session: t.session })).tie).toBe(true);
    const b = await rpc(u, 'start_test', { p_questionnaire: 'bigfive' });
    for (const x of b.questions) await rpc(u, 'save_answer', { p_session: b.session, p_option: x.options[4].id });
    await rpc(u, 'finish_test', { p_session: b.session }); expect(new Set(Object.values((await rpc(u, 'get_result', { p_session: b.session })).scores))).toEqual(new Set([50]));
  });
  it('refuse un test trop incomplet', async () => {
    const u = await compte('D'); const t = await rpc(u, 'start_test', { p_questionnaire: 'disc' });
    await rpc(u, 'save_answer', { p_session: t.session, p_option: t.questions[0].options[0].id });
    await expect(rpc(u, 'finish_test', { p_session: t.session })).rejects.toThrow(/80 %/);
  });
});

describe('confidentialité', () => {
  it("un autre utilisateur ne peut ni lire un résultat, ni répondre à ma place, ni lire les tables", async () => {
    const a = await compte('E'), b = await compte('F'); const t = await rpc(a, 'start_test', { p_questionnaire: 'temperaments' });
    await expect(rpc(b, 'save_answer', { p_session: t.session, p_option: t.questions[0].options[0].id })).rejects.toThrow('refusée');
    for (const x of t.questions) await rpc(a, 'save_answer', { p_session: t.session, p_option: x.options[1].id });
    await rpc(a, 'finish_test', { p_session: t.session });
    expect(await rpc(b, 'get_result', { p_session: t.session })).toBeNull();
    for (const table of ['user_answers', 'game_answers', 'test_results', 'profiles', 'scoring_rules'])
      await expect(db.transaction(async tx => { await tx.exec('set local role authenticated'); await tx.query(`select * from ${table}`); })).rejects.toThrow(/permission denied/);
  });
  it('les fonctions internes et les appels sans compte sont refusés', async () => {
    const a = await compte('G');
    await expect(rpc(a, 'compute_result', { p_session: a })).rejects.toThrow(/permission denied/);
    await expect(rpc(a, 'finish_room', { p_room: a })).rejects.toThrow(/permission denied/);
    await expect(rpc(null, 'my_history')).rejects.toThrow(/permission denied/);
  });
  it('supprimer son compte efface ses réponses et résultats', async () => {
    const a = await compte('H'); const t = await rpc(a, 'start_test', { p_questionnaire: 'disc' });
    await rpc(a, 'save_answer', { p_session: t.session, p_option: t.questions[0].options[0].id }); await rpc(a, 'delete_account');
    expect((await db.query('select 1 from user_answers where session_id = $1', [t.session])).rows).toHaveLength(0);
  });
});

describe('partie multijoueur', () => {
  it('10 participants : mêmes questions, réponse unique, résultats privés sauf accord', async () => {
    const h = await compte('Hôte'); const s = await salle(h, 9, { max: 10 }); expect(s.r.every(x => x.room === s.room)).toBe(true);
    expect((await rpc(await compte('Onzième'), 'join_room', { p_code: s.code })).error).toMatch(/complète/);
    await expect(rpc(h, 'start_room', { p_room: s.room })).rejects.toThrow(/pas encore prêt/);
    await lancer(h, s); const tous = [h, ...s.amis];
    for (let i = 0; i < 20; i++) {
      const etats = await Promise.all(tous.map(u => rpc(u, 'room_state', { p_room: s.room })));
      expect(new Set(etats.map(e => e.question.id)).size).toBe(1); expect(etats[0].room.q_index).toBe(i);
      await Promise.all(tous.map((u, k) => rpc(u, 'room_answer', { p_room: s.room, p_option: etats[k].question.options[(i + k) % 5].id })));
    }
    expect((await rpc(h, 'room_state', { p_room: s.room })).room.status).toBe('finished');
    const r = await rpc(h, 'room_results', { p_room: s.room });
    expect(r.count).toBe(10); expect(Object.values(r.types).reduce((a, b) => a + b)).toBe(10); expect(r.shared).toHaveLength(1);
    await rpc(s.amis[0], 'set_share', { p_room: s.room, p_share: true });
    const apres = await rpc(h, 'room_results', { p_room: s.room }); expect(apres.shared).toHaveLength(2);
    const autre = apres.shared.find(x => x.id === s.amis[0]); expect(await rpc(h, 'get_result', { p_session: autre.session })).not.toBeNull();
    await rpc(s.amis[0], 'set_share', { p_room: s.room, p_share: false }); expect(await rpc(h, 'get_result', { p_session: autre.session })).toBeNull();
  }, 60000);
  it('le chronomètre du serveur passe à la suite ; doublon et réponse tardive sont écartés', async () => {
    const h = await compte('H'); const s = await salle(h, 1); await lancer(h, s);
    const e = await rpc(h, 'room_state', { p_room: s.room }); const [o1, o2] = e.question.options;
    await rpc(h, 'room_answer', { p_room: s.room, p_option: o1.id }); await rpc(h, 'room_answer', { p_room: s.room, p_option: o2.id });
    expect((await rpc(h, 'room_state', { p_room: s.room })).my_answer).toBe(o1.id);
    await avancer(s.room, 21); await expect(rpc(s.amis[0], 'room_answer', { p_room: s.room, p_option: o1.id })).rejects.toThrow(/Trop tard/);
    expect((await rpc(h, 'room_state', { p_room: s.room })).room.q_index).toBe(1);
  });
  it('une déconnexion ne bloque pas la partie et le joueur retrouve sa place', async () => {
    const h = await compte('H'); const s = await salle(h, 1, { sec: null }); await lancer(h, s);
    const e = await rpc(h, 'room_state', { p_room: s.room }); await rpc(s.amis[0], 'room_state', { p_room: s.room });
    await rpc(h, 'room_answer', { p_room: s.room, p_option: e.question.options[0].id }); expect((await rpc(h, 'room_state', { p_room: s.room })).room.q_index).toBe(0);
    await db.query("update room_participants set last_seen = now() - interval '20 seconds' where user_id = $1", [s.amis[0]]);
    expect((await rpc(h, 'room_state', { p_room: s.room })).room.q_index).toBe(1);
    expect((await rpc(s.amis[0], 'join_room', { p_code: s.code })).room).toBe(s.room); expect((await rpc(s.amis[0], 'room_state', { p_room: s.room })).room.q_index).toBe(1);
  });
  it("commandes de l'organisateur, exclusion, verrou, essais de codes limités", async () => {
    const h = await compte('H'); const s = await salle(h, 2); const [a, b] = s.amis;
    await expect(rpc(a, 'kick_player', { p_room: s.room, p_user: b })).rejects.toThrow(/organisateur/);
    await rpc(h, 'kick_player', { p_room: s.room, p_user: b }); expect((await rpc(b, 'room_state', { p_room: s.room })).status).toBe('kicked'); expect((await rpc(b, 'join_room', { p_code: s.code })).error).toMatch(/retiré/);
    await rpc(h, 'lock_room', { p_room: s.room, p_locked: true }); const x = await compte('X'); expect((await rpc(x, 'join_room', { p_code: s.code })).error).toMatch(/verrouillé/);
    for (let i = 0; i < 8; i++) await rpc(x, 'join_room', { p_code: 'PD-ZZZZZ' + i }); expect((await rpc(x, 'join_room', { p_code: 'PD-AAAAAA' })).error).toMatch(/Trop/);
    await rpc(h, 'leave_room', { p_room: s.room }); expect((await rpc(a, 'room_state', { p_room: s.room })).room.host_id).toBe(a);
  });
  it('« Qui me connaît le mieux ? » compte les bonnes prédictions', async () => {
    const h = await compte('Sujet'); const s = await salle(h, 2, { mode: 'devine', q: 'situations' }); await lancer(h, s); const [bon, mauvais] = s.amis;
    for (let i = 0; i < 15; i++) {
      const e = await rpc(h, 'room_state', { p_room: s.room }); const g = await rpc(bon, 'room_state', { p_room: s.room }); expect(g.question.body).not.toBe(e.question.body); expect(g.truth).toBeUndefined();
      const o = e.question.options; await rpc(h, 'room_answer', { p_room: s.room, p_option: o[1].id }); await rpc(bon, 'room_answer', { p_room: s.room, p_option: o[1].id }); await rpc(mauvais, 'room_answer', { p_room: s.room, p_option: o[2].id });
      const v = await rpc(bon, 'room_state', { p_room: s.room }); expect(v.room.status).toBe('reveal'); expect(v.truth).toBe(o[1].id); await avancer(s.room, 6);
    }
    expect((await rpc(bon, 'room_state', { p_room: s.room })).room.status).toBe('finished');
    expect((await rpc(bon, 'room_results', { p_room: s.room })).ranking.map(x => x.points)).toEqual([15, 0]);
  });
  it('les salles inactives se ferment', async () => {
    const h = await compte('H'); const s = await salle(h, 1); await db.query("update game_rooms set active_at = now() - interval '31 minutes' where id = $1", [s.room]);
    await rpc(h, 'public_rooms'); expect((await db.query('select status from game_rooms where id = $1', [s.room])).rows[0].status).toBe('cancelled');
  });
});
