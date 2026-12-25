'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { configure, rpc, sb } from '@/lib/api';
import type { Profil } from '@/lib/types';
type S = { pret: boolean; user: User | null; profil: Profil | null; recharger: () => Promise<void> };
const Ctx = createContext<S>({ pret: false, user: null, profil: null, recharger: async () => {} });
export const useSession = () => useContext(Ctx);
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [pret, setPret] = useState(false), [user, setUser] = useState<User | null>(null), [profil, setProfil] = useState<Profil | null>(null);
  const recharger = useCallback(async () => {
    const { data } = await sb().auth.getSession(); const u = data.session?.user ?? null;
    let p: Profil | null = null;
    if (u) try { p = await rpc<Profil | null>('my_profile'); if (!p) await sb().auth.signOut({ scope: 'local' }); } catch { /* hors ligne : on garde la session */ }
    setUser(p || !u ? u : null); setProfil(p); setPret(true);
  }, []);
  useEffect(() => {
    if (!configure) { setPret(true); return; }
    void recharger();
    // Supabase interdit d'appeler l'API dans ce rappel : on diffère.
    const { data } = sb().auth.onAuthStateChange(ev => { if (ev !== 'INITIAL_SESSION' && ev !== 'TOKEN_REFRESHED') setTimeout(() => void recharger(), 0); });
    return () => data.subscription.unsubscribe();
  }, [recharger]);
  return <Ctx.Provider value={{ pret, user, profil, recharger }}>{children}</Ctx.Provider>;
}
