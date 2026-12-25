'use client';
import { useState } from 'react';
import { Embleme } from '@/components/Embleme';
import { Alerte, Attente } from '@/components/ui';
import { useCatalogue } from '@/hooks/useCatalogue';
import type { Contenu } from '@/lib/types';
const L: [keyof Contenu, string][] = [['d', 'En bref'], ['f', 'Forces'], ['v', 'Vigilance'], ['com', 'Communication'], ['lead', 'Leadership'], ['eq', 'Collaboration'], ['c', 'Conseils']];
export default function Comparer() {
  const { cat, erreur } = useCatalogue(), [m, setM] = useState('types16'), [ab, setAb] = useState<[string, string]>(['INTJ', 'ENFP']);
  if (!cat) return erreur ? <Alerte>{erreur}</Alerte> : <Attente />;
  const t = cat.types.filter(x => x.model_id === m), d = ab.map(i => t.find(x => x.id === i)!);
  return <><h1>Comparer deux profils</h1><p className="mt-3 text-doux">Pour comparer deux vraies personnes, jouez ensemble : la comparaison apparaît à la fin, si chacune accepte de partager.</p>
    <label className="mt-5 block font-semibold">Modèle<select className="champ mt-1.5 font-normal" value={m} onChange={e => { const l = cat.types.filter(x => x.model_id === e.target.value); setM(e.target.value); setAb([l[0].id, l[1].id]); }}>{cat.models.filter(x => x.kind !== 'dimensions').map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-6">{d.map((x, k) => <div key={k} className="min-w-0"><select aria-label={`Profil ${k + 1}`} className="champ" value={ab[k]} onChange={e => setAb(k ? [ab[0], e.target.value] : [e.target.value, ab[1]])}>{t.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}</select><Embleme nom={`${m}-${x.id}`} taille={110} className="mx-auto mt-4" /></div>)}</div>
    <div className="mt-4">{L.map(([k, nom]) => <section key={k} className="border-t border-bord py-4"><h3 className="text-accent">{nom}</h3><div className="mt-1 grid grid-cols-2 gap-3 sm:gap-6">{d.map((x, i) => { const v = x.content[k]; return Array.isArray(v) ? <ul key={i} className="space-y-1">{v.map(y => <li key={y}>{y}</li>)}</ul> : <p key={i}>{v}</p>; })}</div></section>)}</div></>;
}
