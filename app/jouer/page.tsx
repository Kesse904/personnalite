'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { rpc } from '@/lib/api';
import { MODES } from '@/lib/modes';
import type { Mode } from '@/lib/types';
import { useSession } from '@/hooks/useSession';
type P = { code: string; name: string; mode: Mode; title: string; max_players: number; host: string; players: number };
export default function Jouer() {
  const nav = useRouter(), { user } = useSession(), [code, setCode] = useState(''), [salles, setSalles] = useState<P[] | null>(null);
  useEffect(() => { if (!user) return; const f = () => rpc<P[]>('public_rooms').then(setSalles, () => {}); void f(); const t = setInterval(f, 6000); return () => clearInterval(t); }, [user]);
  return <div className="space-y-8"><h1>Jouer ensemble</h1><div className="grid gap-4 md:grid-cols-2"><form className="carte" onSubmit={e => { e.preventDefault(); const c = code.trim().toUpperCase(); nav.push(`/salle/${c.startsWith('PD-') ? c : `PD-${c}`}`); }}><h2>Rejoindre une partie</h2><label className="mt-3 block font-semibold">Code reçu<input className="champ mt-1.5 text-xl uppercase tracking-widest" value={code} onChange={e => setCode(e.target.value)} placeholder="PD-…" required maxLength={9} autoCapitalize="characters" autoComplete="off" /></label><button className="btn btn-plein mt-4 w-full">Rejoindre</button></form>
    <section className="carte flex flex-col"><h2>Créer une partie</h2><p className="mt-2 text-doux">De 2 à 20 personnes, chacune sur son appareil. Vous recevez un code, un lien et un QR code à partager.</p><Link className="btn btn-plein mt-auto" href="/creer">Créer une salle</Link></section></div>
    {user && <section><h2>Salles publiques</h2>{salles && !salles.length && <p className="mt-2 text-doux">Aucune salle ouverte pour le moment.</p>}<ul className="mt-4 grid gap-3 md:grid-cols-2">{salles?.map(s => <li key={s.code} className="carte flex items-center justify-between gap-3"><div><h3>{s.name}</h3><p className="text-sm text-doux">{MODES[s.mode].nom} · {s.title}<br />{s.host} · {s.players}/{s.max_players} participants</p></div><Link className="btn" href={`/salle/${s.code}`}>Entrer</Link></li>)}</ul></section>}</div>;
}
