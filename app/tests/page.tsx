'use client';
import Link from 'next/link';
import { useCatalogue } from '@/hooks/useCatalogue';
import { Alerte, Attente } from '@/components/ui';
export default function Tests() {
  const { cat, erreur } = useCatalogue();
  if (!cat) return erreur ? <Alerte>{erreur}</Alerte> : <Attente />;
  return <><h1>Choisir un test</h1><p className="mt-3 text-doux">Vos réponses sont enregistrées au fur et à mesure : vous pouvez vous arrêter et reprendre.</p>
    <div className="mt-6 grid gap-4 md:grid-cols-2">{cat.questionnaires.map(q => <article key={q.id} className="carte flex flex-col"><h2>{q.title}</h2><p className="mt-1 text-doux">{q.description}</p><p className="mb-4 mt-2 text-sm text-doux">{cat.models.find(m => m.id === q.model_id)!.description}</p><Link className="btn btn-plein mt-auto self-start" href={`/test/${q.id}`}>Commencer</Link></article>)}</div></>;
}
