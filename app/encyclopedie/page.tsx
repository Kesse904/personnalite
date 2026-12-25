'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Embleme } from '@/components/Embleme';
import { Alerte, Attente, Bloc, Liste } from '@/components/ui';
import { useCatalogue } from '@/hooks/useCatalogue';
const plat = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function Encyclopedie() {
  const sp = useSearchParams(), { cat, erreur } = useCatalogue(), [modele, setModele] = useState(sp.get('modele') ?? ''), [mot, setMot] = useState(''), [ouverte, setOuverte] = useState(sp.get('modele') && sp.get('fiche') ? `${sp.get('modele')}/${sp.get('fiche')}` : ''), haut = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (ouverte) haut.current?.focus(); }, [ouverte, cat]);
  if (!cat) return erreur ? <Alerte>{erreur}</Alerte> : <Attente />;
  const f = cat.types.find(t => `${t.model_id}/${t.id}` === ouverte);
  if (f) { const c = f.content; return <article><button className="btn" onClick={() => setOuverte('')}>Toutes les fiches</button><div className="mt-6 flex flex-wrap items-center gap-5"><Embleme nom={`${f.model_id}-${f.id}`} taille={130} /><div className="min-w-0 flex-1 basis-64"><p className="text-doux">{cat.models.find(m => m.id === f.model_id)!.name}</p><h1 ref={haut} tabIndex={-1} className="outline-none">{f.name}</h1>{!c.niveaux && <p className="mt-2 text-lg">{c.d}</p>}</div></div>
    <div className="mt-6 grid gap-4 md:grid-cols-2">{c.niveaux?.map((t, i) => <Bloc key={i} titre={['Score élevé', 'Score moyen', 'Score bas'][i]} texte={t} />)}<Liste titre="Qualités" items={c.f} /><Liste titre="Points de vigilance" items={c.v} /><Bloc titre="Manière de réfléchir" texte={c.pen} /><Bloc titre="Communication" texte={c.com} /><Bloc titre="Leadership" texte={c.lead} /><Bloc titre="Prise de décision" texte={c.dec} /><Bloc titre="Collaboration" texte={c.eq} /><Liste titre="Conseils" items={c.c} /></div></article>; }
  const l = cat.types.filter(t => (!modele || t.model_id === modele) && plat(t.name + ' ' + t.content.d).includes(plat(mot.trim())));
  return <><h1>Les profils</h1><div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]"><input type="search" aria-label="Rechercher un profil" placeholder="Rechercher un profil" className="champ" value={mot} onChange={e => setMot(e.target.value)} /><select aria-label="Modèle" className="champ" value={modele} onChange={e => setModele(e.target.value)}><option value="">Tous les modèles</option>{cat.models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
    {!l.length && <p className="mt-6 text-doux">Aucun profil ne correspond à cette recherche.</p>}<div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{l.map(t => <button key={`${t.model_id}/${t.id}`} className="carte flex items-center gap-4 text-left hover:border-elec" onClick={() => { setOuverte(`${t.model_id}/${t.id}`); scrollTo(0, 0); }}><Embleme nom={`${t.model_id}-${t.id}`} taille={64} className="shrink-0" /><span><strong className="font-titre">{t.name}</strong><span className="block text-sm text-doux">{t.content.d}</span></span></button>)}</div></>;
}
export default function Page() { return <Suspense fallback={<Attente />}><Encyclopedie /></Suspense>; }
