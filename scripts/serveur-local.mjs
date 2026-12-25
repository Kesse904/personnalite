// Remplace Supabase sur votre ordinateur : « npm run local », puis « npm run dev ».
// Réservé à l'essai : pas d'envoi d'e-mails, pas de Realtime (l'application interroge le serveur à la place).
import { createServer } from 'node:http';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { ouvrirBase, appeler } from './base-locale.mjs';
const PORT = Number(process.env.PORT_LOCAL ?? 54321), SECRET = randomBytes(32), refresh = new Map();
const db = await ouvrirBase(process.env.BASE_LOCALE);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const signer = c => { const t = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(c)}`; return `${t}.${createHmac('sha256', SECRET).update(t).digest('base64url')}`; };
const lire = req => { const t = (req.headers.authorization ?? '').replace('Bearer ', '').split('.'); if (t.length !== 3) return null;
  if (createHmac('sha256', SECRET).update(`${t[0]}.${t[1]}`).digest('base64url') !== t[2]) return null;
  const c = JSON.parse(Buffer.from(t[1], 'base64url')); return c.exp * 1000 > Date.now() ? c.sub : null; };
const publicUser = u => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email ?? '', is_anonymous: u.is_anonymous, user_metadata: u.raw_user_meta_data, app_metadata: {}, created_at: u.created_at });
const session = u => { const r = randomBytes(24).toString('hex'); refresh.set(r, u.id); const exp = Math.floor(Date.now() / 1000) + 3600;
  return { access_token: signer({ sub: u.id, role: 'authenticated', aud: 'authenticated', exp }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: r, user: publicUser(u) }; };
const hacher = (m, sel = randomBytes(16).toString('hex')) => `${sel}:${scryptSync(m, sel, 32).toString('hex')}`;
const user = async (sql, v) => (await db.query(`select * from auth.users where ${sql}`, [v])).rows[0];
class Refus extends Error { constructor(code, m) { super(m); this.code = code; } }
async function traiter(req, chemin, params, corps) {
  if (chemin.startsWith('/rest/v1/rpc/')) return appeler(db, lire(req), chemin.slice(13), corps);
  if (chemin === '/auth/v1/signup') {
    if (corps.email && String(corps.password ?? '').length < 8) throw new Refus(422, 'Mot de passe trop court (8 caractères minimum).');
    if (corps.email && await user('email = $1', corps.email)) throw new Refus(422, 'User already registered');
    const { rows } = await db.query('insert into auth.users (email, encrypted_password, is_anonymous, raw_user_meta_data) values ($1,$2,$3,$4) returning *', [corps.email ?? null, corps.email ? hacher(corps.password) : null, !corps.email, corps.data ?? {}]);
    if (corps.email && corps.email === process.env.ADMIN_LOCAL) await db.query("update profiles set role = 'admin' where id = $1", [rows[0].id]);
    return session(rows[0]);
  }
  if (chemin === '/auth/v1/token') {
    if (params.get('grant_type') === 'refresh_token') { const id = refresh.get(corps.refresh_token), u = id && await user('id = $1', id); if (!u) throw new Refus(400, 'Invalid Refresh Token'); return session(u); }
    const u = await user('email = $1', corps.email); const [sel, h] = (u?.encrypted_password ?? hacher('x')).split(':');
    if (!timingSafeEqual(scryptSync(String(corps.password), sel, 32), Buffer.from(h, 'hex')) || !u) throw new Refus(400, 'Invalid login credentials');
    return session(u);
  }
  if (chemin === '/auth/v1/logout') return null;
  if (chemin === '/auth/v1/user') {
    const u = await user('id = $1', lire(req)); if (!u) throw new Refus(401, 'Session expirée');
    if (req.method === 'PUT') { if (corps.email && await user('email = $1', corps.email)) throw new Refus(422, 'User already registered');
      return publicUser((await db.query('update auth.users set email = coalesce($2, email), encrypted_password = coalesce($3, encrypted_password), is_anonymous = is_anonymous and $2::text is null where id = $1 returning *', [u.id, corps.email ?? null, corps.password ? hacher(corps.password) : null])).rows[0]); }
    return publicUser(u);
  }
  if (chemin === '/auth/v1/recover') throw new Refus(501, "L'envoi d'e-mails n'existe pas en local.");
  throw new Refus(404, 'Inconnu en local');
}
createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*, authorization, apikey, content-type, x-client-info, x-supabase-api-version, content-profile, accept-profile, prefer'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
  if (req.method === 'OPTIONS') return res.end();
  let s = ''; req.on('data', d => { s += d; if (s.length > 1e5) req.destroy(); }); req.on('end', async () => {
    const u = new URL(req.url, 'http://l'); res.setHeader('Content-Type', 'application/json');
    try { res.end(JSON.stringify(await traiter(req, u.pathname, u.searchParams, s ? JSON.parse(s) : {}))); }
    catch (e) { res.statusCode = typeof e.code === 'number' ? e.code : e.code === '42501' ? 403 : 400; res.end(JSON.stringify({ message: e.message, msg: e.message, code: String(e.code ?? '') })); }
  });
}).listen(PORT, () => console.log(`Serveur local prêt : http://localhost:${PORT}`));
