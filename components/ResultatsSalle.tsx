'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { msg, rpc } from '@/lib/api';
import { comparer, trouver } from '@/lib/analyse';
import type { Catalogue, Collectif, Etat, Resultat } from '@/lib/types';
import { Avatar } from './Embleme';
import { Graphique, VueResultat } from './Resultat';
import { Alerte, Attente, Barreau, Liste } from './ui';
export function ResultatsSalle({ etat, cat }: { etat: Etat; cat: Catalogue }) {
  const [c, setC] = useState<Collectif | null>(null), [mien, setMien] = useState<Resultat | null>(null), [erreur, setErreur] = useState(''), [duo, setDuo] = useState(['', '']);
  const room = etat.room.id;
  const lire = useCallback(() => rpc<Collectif>('room_results', { p_room: room }).then(setC, e => setErreur(msg(e))), [room]);
  useEffect(() => { void lire(); const t = setInterval(lire, 4000); return () => clearInterval(t); }, [lire]);
  const id = c?.mine; useEffect(() => { if (id) rpc<Resultat>('get_result', { p_session: id }).then(setMien, () => {}); }, [id]);
  if (!c) return erreur ? <Alerte>{erreur}</Alerte> : <Attente texte="Calcul des résultats…" />;
  const m = cat.models.find(x => x.id === c.model)!;
  if (c.ranking) { const rang = (p: number) => 1 + c.ranking!.filter(x => x.points > p).length; return <div className="space-y-6"><section className="carte"><h1 className="!text-3xl">Qui connaît le mieux {c.subject} ?</h1><p className="mt-2 text-doux">Réponses bien devinées</p><ol className="mt-5 space-y-3">{c.ranking.map(j => <li key={j.id} className="flex items-center gap-3"><span className="w-10 font-titre text-2xl font-bold text-accent">{rang(j.points)}</span><Avatar n={j.avatar} /><span className="mr-auto font-semibold">{j.pseudo}</span><span className="whitespace-nowrap font-semibold tabular-nums">{j.points} sur {etat.total}</span></li>)}</ol><p className="mt-4 text-sm text-doux">Le classement porte sur les prédictions, jamais sur les personnalités.</p></section>{mien && <><h2>Votre style, visible par vous seul</h2><VueResultat r={mien} cat={cat} /></>}</div>; }
  const autres = c.shared, a = autres.find(x => x.session === duo[0]), b = autres.find(x => x.session === duo[1]), cmp = a && b && a !== b ? comparer(m, a.scores, b.scores) : null;
  const top = c.average && m.kind !== 'bipolar' ? [...m.dimensions].sort((x, y) => c.average![y.id] - c.average![x.id]) : [];
  return <div className="space-y-6">
    {mien ? <VueResultat r={mien} cat={cat} /> : <div className="carte"><h1 className="!text-3xl">Pas assez de réponses</h1><p className="mt-2">Il faut répondre à au moins 80 % des questions pour calculer un résultat fiable. Vous pouvez refaire ce test seul.</p></div>}
    {mien && <section className="carte"><h2>Partager mon résultat avec cette salle ?</h2><p className="mt-2 text-doux">{c.share ? 'Les participants de cette salle voient votre profil et vos scores. Vos réponses restent privées.' : 'Pour l’instant, vous seul voyez votre profil.'} Vous pouvez changer d’avis à tout moment.</p><button className={`btn mt-4 ${c.share ? '' : 'btn-plein'}`} onClick={async () => { await rpc('set_share', { p_room: room, p_share: !c.share }).catch(e => setErreur(msg(e))); void lire(); }}>{c.share ? 'Ne plus partager' : 'Partager mon profil'}</button><Alerte>{erreur}</Alerte></section>}
    <section className="carte"><h2>Le groupe</h2><p className="mt-1 text-doux">{new Date(etat.room.created_at).toLocaleDateString('fr', { dateStyle: 'long' })} · {c.count} {c.count > 1 ? 'résultats' : 'résultat'}</p>
      {c.average ? <div className="mt-5 space-y-6"><Graphique modele={m} series={[{ nom: 'Moyenne du groupe', scores: c.average }]} />{c.types && <div><h3 className="mb-3">Répartition des profils</h3><div className="space-y-3">{Object.entries(c.types).sort((x, y) => y[1] - x[1]).map(([t, n]) => <Barreau key={t} label={trouver(cat.types, m.id, t)?.name ?? t} valeur={n / c.count * 100} droite={`${n} ${n > 1 ? 'personnes' : 'personne'}`} />)}</div></div>}
        {top.length > 0 && c.average[top[0].id] - c.average[top.at(-1)!.id] >= 5 && <p><strong>Tendance la plus forte :</strong> {top[0].label}. <strong>La moins présente :</strong> {top.at(-1)!.label}. Pour bien collaborer, confiez volontiers ce second aspect à la personne du groupe qui s'y sent à l'aise.</p>}</div> : <p className="mt-3">Le portrait du groupe s'affiche à partir de trois résultats, pour ne pas dévoiler les réponses de chacun.</p>}</section>
    <section className="carte"><h2>Profils partagés</h2><ul className="mt-3 space-y-2">{autres.map(p => <li key={p.session} className="flex items-center gap-3"><Avatar n={p.avatar} /><Link className="lien" href={`/resultat/${p.session}`}>{p.pseudo}{p.id === etat.me ? ' (vous)' : ''}</Link><span className="text-doux">{trouver(cat.types, m.id, p.type)?.name ?? ''}</span></li>)}</ul>
      {autres.length < 2 ? <p className="mt-3 text-doux">Quand d'autres participants partageront leur profil, vous pourrez les comparer ici.</p> : <><h3 className="mt-6">Comparer deux personnes</h3><div className="mt-2 grid gap-3 sm:grid-cols-2">{[0, 1].map(k => <select key={k} aria-label={`Personne ${k + 1}`} className="champ" value={duo[k]} onChange={e => setDuo(k ? [duo[0], e.target.value] : [e.target.value, duo[1]])}><option value="">Choisir…</option>{autres.map(p => <option key={p.session} value={p.session} disabled={p.session === duo[1 - k]}>{p.pseudo}</option>)}</select>)}</div></>}
      {cmp && a && b && <div className="mt-6 space-y-5"><Graphique modele={m} series={[{ nom: a.pseudo, scores: a.scores }, { nom: b.pseudo, scores: b.scores }]} /><div className="grid gap-4 md:grid-cols-2"><Liste titre="Réponses proches" items={cmp.proches} /><Liste titre="Réponses différentes" items={cmp.differents} /><Liste titre="Pour mieux se comprendre" items={cmp.conseils} /></div><p className="text-sm text-doux">Une comparaison de scores donne des sujets de discussion. Elle ne mesure ni l'amitié ni l'entente.</p></div>}</section></div>;
}
