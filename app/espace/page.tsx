'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { msg, rpc, sb } from '@/lib/api';
import { MODES } from '@/lib/modes';
import { trouver } from '@/lib/analyse';
import type { Mode } from '@/lib/types';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useSession } from '@/hooks/useSession';
import { Alerte, Attente, ChoixAvatar, Porte } from '@/components/ui';
type H = { results: { session: string; model: string; type: string | null; title: string; at: string; room: boolean }[]; open: { questionnaire: string; title: string; done: number; total: number }[]; rooms: { code: string; name: string; mode: Mode; status: string; at: string }[] };
const jour = (d: string) => new Date(d).toLocaleDateString('fr', { day: 'numeric', month: 'long', year: 'numeric' });
function Espace() {
  const { profil, recharger } = useSession(), { cat } = useCatalogue(), [h, setH] = useState<H | null>(null), [erreur, setErreur] = useState(''), [ok, setOk] = useState(''), [pseudo, setPseudo] = useState(profil?.pseudo ?? ''), [avatar, setAvatar] = useState(profil?.avatar ?? 0);
  const lire = useCallback(() => rpc<H>('my_history').then(setH, e => setErreur(msg(e))), []); useEffect(() => { void lire(); }, [lire]);
  if (!h || !cat || !profil) return erreur ? <Alerte>{erreur}</Alerte> : <Attente />;
  return <div className="space-y-8"><div><h1>{profil.pseudo}</h1>{profil.role === 'admin' && <Link className="btn btn-plein mt-4" href="/admin">Ouvrir l'administration</Link>}{profil.is_guest && <p className="mt-3">Vous êtes en mode invité. <Link className="lien" href="/compte">Créez un compte</Link> pour retrouver vos résultats sur un autre appareil.</p>}</div><Alerte>{erreur}</Alerte>
    {h.open.length > 0 && <section><h2>À reprendre</h2><ul className="mt-3 grid gap-3 md:grid-cols-2">{h.open.map(o => <li key={o.questionnaire} className="carte flex items-center justify-between gap-3"><div><h3>{o.title}</h3><p className="text-doux">{o.done} réponses sur {o.total}</p></div><Link className="btn" href={`/test/${o.questionnaire}`}>Reprendre</Link></li>)}</ul></section>}
    <section><h2>Mes résultats</h2>{!h.results.length && <p className="mt-2 text-doux">Aucun résultat pour le moment. <Link className="lien" href="/tests">Choisir un test</Link></p>}<ul className="mt-3 grid gap-3 md:grid-cols-2">{h.results.map(r => <li key={r.session} className="carte"><h3><Link className="lien" href={`/resultat/${r.session}`}>{trouver(cat.types, r.model, r.type)?.name ?? 'Cinq dimensions'}</Link></h3><p className="text-doux">{r.title} · {jour(r.at)}{r.room ? ' · en groupe' : ''}</p><button className="lien mt-2 text-sm" onClick={async () => { if (confirm('Supprimer définitivement ce résultat et ses réponses ?')) { await rpc('delete_result', { p_session: r.session }).catch(e => setErreur(msg(e))); void lire(); } }}>Supprimer</button></li>)}</ul></section>
    <section><h2>Mes parties</h2>{!h.rooms.length && <p className="mt-2 text-doux">Aucune partie. <Link className="lien" href="/jouer">Jouer ensemble</Link></p>}<ul className="mt-3 grid gap-3 md:grid-cols-2">{h.rooms.map(r => <li key={r.code} className="carte flex items-center justify-between gap-3"><div><h3>{r.name}</h3><p className="text-sm text-doux">{MODES[r.mode].nom} · {jour(r.at)}</p></div><Link className="btn" href={`/salle/${r.code}`}>{r.status === 'finished' ? 'Résultats' : 'Revenir'}</Link></li>)}</ul></section>
    <section className="carte max-w-2xl space-y-5"><h2>Mon profil</h2><label className="block font-semibold">Pseudonyme<input className="champ mt-1.5 font-normal" maxLength={24} value={pseudo} onChange={e => setPseudo(e.target.value)} /></label><ChoixAvatar valeur={avatar} onChange={setAvatar} /><button className="btn btn-plein" onClick={async () => { setErreur(''); try { await rpc('save_profile', { p_pseudo: pseudo, p_avatar: avatar }); await recharger(); setOk('Profil enregistré.'); } catch (e) { setErreur(msg(e)); } }}>Enregistrer</button><p role="status" className="text-bien">{ok}</p></section>
    <section className="flex flex-wrap gap-3">{!profil.is_guest && <><Link className="btn" href="/compte">Changer de mot de passe</Link><button className="btn" onClick={async () => { await sb().auth.signOut({ scope: 'local' }); await recharger(); }}>Se déconnecter</button></>}<button className="btn !text-mal" onClick={async () => { if (!confirm('Supprimer votre compte, vos réponses et vos résultats ? Cette action est définitive.')) return; try { await rpc('delete_account'); await sb().auth.signOut({ scope: 'local' }); await recharger(); } catch (e) { setErreur(msg(e)); } }}>Supprimer mon compte et mes données</button></section></div>;
}
export default function Page() { return <Porte titre="Mon espace"><Espace /></Porte>; }
