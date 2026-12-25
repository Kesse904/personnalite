'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import type { Catalogue, Modele, Scores } from '@/lib/types';
import type { Resultat } from '@/lib/types';
import { de, niveau, penche, trouver } from '@/lib/analyse';
import { Barreau, Bloc, Liste } from './ui';
import { Embleme } from './Embleme';
export function Graphique({ modele, series }: { modele: Modele; series: { nom: string; scores: Scores }[] }) {
  if (modele.kind === 'bipolar') return <div className="space-y-6">{series.map(s => <div key={s.nom} className="space-y-4">{series.length > 1 && <h3>{s.nom}</h3>}{modele.dimensions.map(d => { const v = s.scores[d.id]; return <div key={d.id}>
    <div className="flex justify-between gap-2 font-semibold"><span className={v >= 50 ? '' : 'text-doux'}>{d.high}</span><span className={v <= 50 ? '' : 'text-doux'}>{d.low}</span></div>
    <div className="relative my-1.5 h-2.5 rounded-full bg-bord"><span className="absolute left-1/2 top-[-4px] h-[18px] w-0.5 bg-doux" /><span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-gradient-to-br from-accent to-elec" style={{ left: `${Math.min(97, Math.max(3, 100 - v))}%` }} /></div><p className="text-sm text-doux">{penche(d, v)}</p></div>; })}</div>)}</div>;
  const teintes = ['var(--accent)', 'var(--elec)'];
  return <div className="grid items-center gap-5 md:grid-cols-2"><div className="h-72" aria-hidden="true"><ResponsiveContainer><RadarChart data={modele.dimensions.map(d => ({ d: d.label.split(' ')[0] === 'Type' ? d.label : d.label.split(' ')[0], ...Object.fromEntries(series.map((s, i) => [`s${i}`, s.scores[d.id]])) }))} outerRadius="62%" margin={{ left: 34, right: 34 }}><PolarGrid stroke="var(--bord)" /><PolarAngleAxis dataKey="d" tick={{ fill: 'var(--doux)', fontSize: 12 }} /><PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />{series.map((s, i) => <Radar key={i} dataKey={`s${i}`} stroke={teintes[i]} strokeWidth={2} strokeDasharray={i ? '5 4' : undefined} fill={teintes[i]} fillOpacity={.22} />)}</RadarChart></ResponsiveContainer></div>
    <div className="space-y-3">{series.map((s, i) => <div key={i} className="space-y-3">{series.length > 1 && <h3 style={{ color: teintes[i] }}>{s.nom}{i ? ' (pointillés)' : ''}</h3>}{modele.dimensions.map(d => <Barreau key={d.id} label={d.label} valeur={s.scores[d.id]} droite={`${s.scores[d.id]} %`} />)}</div>)}</div></div>;
}
export function VueResultat({ r, cat }: { r: Resultat; cat: Catalogue }) {
  const calme = useReducedMotion(), m = cat.models.find(x => x.id === r.model_id)!, t = trouver(cat.types, r.model_id, r.type_id), t2 = trouver(cat.types, r.model_id, r.secondary_id), c = t?.content;
  return <div className="space-y-5"><motion.section className="carte grid items-center gap-5 sm:grid-cols-[auto_1fr]" initial={calme ? false : { opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .7 }}>
    <motion.div initial={calme ? false : { rotate: -120, scale: .4 }} animate={{ rotate: 0, scale: 1 }} transition={{ duration: 1.1, ease: 'easeOut' }}><Embleme nom={t ? `${t.model_id}-${t.id}` : `bigfive-${JSON.stringify(r.scores)}`} taille={150} /></motion.div>
    <div><p className="text-doux">{r.mine ? 'Votre résultat' : `Résultat ${de(r.pseudo)}`} · {r.questionnaire}</p><h1 className="mt-1">{t?.name ?? 'Cinq dimensions'}</h1><p className="mt-3 text-lg">{c?.d ?? 'Le Big Five ne range pas les personnes dans une case : lisez chaque dimension séparément.'}</p>{t2 && <p className="mt-2 text-doux">{r.tie ? 'À égalité avec' : 'Tendance secondaire'} : <strong className="text-texte">{t2.name}</strong></p>}{r.tie && !t2 && <p className="mt-2 text-doux">Au moins un axe est à égalité parfaite : lisez aussi les profils voisins.</p>}</div></motion.section>
    <section className="carte"><h2 className="mb-4">Les scores</h2><Graphique modele={m} series={[{ nom: r.pseudo, scores: r.scores }]} /><p className="mt-4 text-sm text-doux">Un pourcentage indique la part des points obtenus sur les questions de cette dimension ({r.answered} réponses sur {r.total}). Ce n'est pas une probabilité.</p></section>
    {m.kind === 'dimensions' ? <div className="grid gap-4 md:grid-cols-2">{m.dimensions.map(d => <Bloc key={d.id} titre={d.label} texte={trouver(cat.types, m.id, d.id)?.content.niveaux?.[niveau(r.scores[d.id])]} />)}</div>
      : c && <div className="grid gap-4 md:grid-cols-2"><Liste titre="Forces" items={c.f} /><Liste titre="Points de vigilance" items={c.v} /><Bloc titre="Manière de réfléchir" texte={c.pen} /><Bloc titre="Communication" texte={c.com} /><Bloc titre="Leadership" texte={c.lead} /><Bloc titre="Prise de décision" texte={c.dec} /><Bloc titre="Face aux désaccords" texte={c.conf} /><Bloc titre="En équipe" texte={c.eq} /><Liste titre="Pour progresser" items={c.c} /></div>}
    <p className="text-sm text-doux">{m.description}</p></div>;
}
