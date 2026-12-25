import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Catalogue } from './types';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const configure = Boolean(url && cle);
let client: SupabaseClient | null = null;
export const sb = () => (client ??= createClient(url!, cle!));
/** Toute lecture ou écriture passe par une fonction de la base (voir database/migrations/0002). */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb().rpc(fn, args);
  if (error) throw new Error(/fetch|network/i.test(error.message) ? 'Connexion impossible. Vérifiez votre réseau.' : error.message);
  return data as T;
}
let cat: Promise<Catalogue> | null = null;
export const catalogue = () => (cat ??= rpc<Catalogue>('catalog').catch(e => { cat = null; throw e; }));
export const msg = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  if (/Invalid login/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if (/already (been )?registered/i.test(m)) return 'Un compte existe déjà avec cet e-mail.';
  if (/not confirmed/i.test(m)) return "Confirmez d'abord votre e-mail grâce au lien reçu.";
  if (/anonymous sign-ins/i.test(m)) return "Le mode invité n'est pas activé dans Supabase.";
  if (/password should/i.test(m)) return 'Mot de passe trop court ou trop simple.';
  if (/rate limit/i.test(m)) return "Trop d'essais. Patientez un peu.";
  return m;
};
