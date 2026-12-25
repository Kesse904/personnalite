'use client';
import Link from 'next/link';
import { useState } from 'react';
import { msg, rpc, sb } from '@/lib/api';
import { useSession } from '@/hooks/useSession';
import { Avatar } from './Embleme';
export const Alerte = ({ children }: { children: React.ReactNode }) => children ? <p role="alert" className="mt-3 font-semibold text-mal">{children}</p> : null;
export const Attente = ({ texte = 'Chargement…' }) => <p role="status" className="py-16 text-center text-doux">{texte}</p>;
export const Liste = ({ titre, items }: { titre: string; items?: string[] }) => items?.length ? <section className="carte"><h3>{titre}</h3><ul className="mt-2 list-disc space-y-1 pl-5">{items.map(x => <li key={x}>{x}</li>)}</ul></section> : null;
export const Bloc = ({ titre, texte }: { titre: string; texte?: string }) => texte ? <section className="carte"><h3>{titre}</h3><p className="mt-2">{texte}</p></section> : null;
export function Barreau({ label, valeur, droite }: { label: string; valeur: number; droite: string }) {
  return <div><div className="flex justify-between gap-3"><span className="font-semibold">{label}</span><span className="text-doux tabular-nums">{droite}</span></div>
    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-bord"><div className="h-full rounded-full bg-gradient-to-r from-accent to-elec" style={{ width: `${valeur}%` }} /></div></div>;
}
export function ChoixAvatar({ valeur, onChange }: { valeur: number; onChange: (n: number) => void }) {
  return <fieldset><legend className="font-semibold">Votre emblème</legend><div className="mt-2 flex flex-wrap gap-2">{Array.from({ length: 12 }, (_, i) => <button type="button" key={i} aria-label={`Emblème ${i + 1}`} aria-pressed={valeur === i} onClick={() => onChange(i)} className={`rounded-full border-2 p-0.5 ${valeur === i ? 'border-accent' : 'border-transparent'}`}><Avatar n={i} /></button>)}</div></fieldset>;
}
/** Demande un pseudonyme (mode invité) ou une connexion avant d'afficher le contenu. */
export function Porte({ titre, children }: { titre: string; children: React.ReactNode }) {
  const { pret, user, recharger } = useSession();
  const [pseudo, setPseudo] = useState(''), [avatar, setAvatar] = useState(() => Math.floor(Math.random() * 12)), [erreur, setErreur] = useState(''), [envoi, setEnvoi] = useState(false);
  if (!pret) return <Attente />;
  if (user) return <>{children}</>;
  const entrer = async (e: React.FormEvent) => {
    e.preventDefault(); setErreur(''); setEnvoi(true);
    try { const { error } = await sb().auth.signInAnonymously({ options: { data: { pseudo: pseudo.trim() } } }); if (error) throw error; await rpc('save_profile', { p_pseudo: pseudo, p_avatar: avatar }); await recharger(); }
    catch (x) { setErreur(msg(x)); setEnvoi(false); }
  };
  return <form onSubmit={entrer} className="carte mx-auto max-w-lg space-y-5"><h1 className="!text-3xl">{titre}</h1>
    <label className="block font-semibold">Votre pseudonyme<input className="champ mt-1.5 font-normal" value={pseudo} onChange={e => setPseudo(e.target.value)} maxLength={24} required autoComplete="nickname" /></label>
    <ChoixAvatar valeur={avatar} onChange={setAvatar} />
    <button className="btn btn-plein w-full" disabled={envoi || !pseudo.trim()}>Continuer en invité</button><Alerte>{erreur}</Alerte>
    <p className="text-sm text-doux">En invité, vos résultats restent liés à ce navigateur : si vous effacez ses données, vous les perdez. Vous pourrez créer un compte plus tard sans rien perdre. <Link className="lien" href={`/compte?retour=${encodeURIComponent(typeof location === 'undefined' ? '/' : location.pathname)}`}>J'ai déjà un compte</Link></p></form>;
}
