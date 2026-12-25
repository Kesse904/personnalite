'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { msg, rpc, sb } from '@/lib/api';
import type { Etat } from '@/lib/types';
/**
 * État de la salle. Le serveur décide de tout : cette fonction ne fait que relire son état,
 * dès que Realtime signale un changement, à la fin de chaque phase, et régulièrement en secours (toutes les 0,7 s si Realtime ne répond pas, sinon toutes les 1,4 s).
 */
export function useSalle(room: string | null) {
  const [etat, setEtat] = useState<Etat | null>(null), [horsLigne, setHorsLigne] = useState(false), [erreur, setErreur] = useState('');
  const decalage = useRef(0), enCours = useRef(false), encore = useRef(false);
  const lire = useCallback(async () => {
    if (!room) return;
    if (enCours.current) { encore.current = true; return; }
    enCours.current = true;
    try {
      const t0 = Date.now(), e = await rpc<Etat>('room_state', { p_room: room });
      if (e.now) decalage.current = Date.parse(e.now) - (t0 + Date.now()) / 2;
      setEtat(e); setHorsLigne(false);
    } catch { setHorsLigne(true); }
    enCours.current = false;
    if (encore.current) { encore.current = false; void lire(); }
  }, [room]);
  useEffect(() => {
    if (!room) return;
    void lire(); let direct = false, dernier = 0;
    const t = setInterval(() => { if (Date.now() - dernier >= (direct ? 1200 : 650)) { dernier = Date.now(); void lire(); } }, 700), retour = () => { if (!document.hidden) void lire(); };
    document.addEventListener('visibilitychange', retour); window.addEventListener('online', lire);
    const canal = sb().channel(`salle-${room}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${room}` }, () => void lire()).subscribe(s => { direct = s === 'SUBSCRIBED'; });
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', retour); window.removeEventListener('online', lire); void sb().removeChannel(canal); };
  }, [room, lire]);
  const fin = etat?.room?.phase_ends_at ?? null;
  useEffect(() => { if (!fin) return; const t = setTimeout(lire, Math.max(0, Date.parse(fin) - Date.now() - decalage.current) + 60); return () => clearTimeout(t); }, [fin, lire]);
  const agir = useCallback(async (fn: string, args: Record<string, unknown> = {}) => {
    setErreur(''); try { await rpc(fn, { p_room: room, ...args }); return true; } catch (e) { setErreur(msg(e)); return false; } finally { void lire(); }
  }, [room, lire]);
  const restant = useCallback(() => fin ? Math.max(0, (Date.parse(fin) - Date.now() - decalage.current) / 1000) : null, [fin]);
  return { etat, horsLigne, erreur, agir, restant };
}
