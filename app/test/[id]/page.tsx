'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { msg, rpc } from '@/lib/api';
import type { Question } from '@/lib/types';
import { Alerte, Attente, Porte } from '@/components/ui';
type Test = { session: string; questions: Question[] | null; answers: Record<string, string> };
function Passation() {
  const { id } = useParams<{ id: string }>(), nav = useRouter();
  const [t, setT] = useState<Test | null>(null), [i, setI] = useState(0), [erreur, setErreur] = useState(''), [envoi, setEnvoi] = useState(false), titre = useRef<HTMLHeadingElement>(null);
  const charger = async () => { try { const x = await rpc<Test>('start_test', { p_questionnaire: id }); setT(x); const k = x.questions?.findIndex(q => !x.answers[q.id]) ?? 0; setI(k < 0 ? x.questions!.length - 1 : k); } catch (e) { setErreur(msg(e)); } };
  useEffect(() => { void charger(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t) return erreur ? <Alerte>Ce test est introuvable ou indisponible. {erreur}</Alerte> : <Attente />;
  if (!t.questions) return <Alerte>Ce test n'existe pas.</Alerte>;
  const q = t.questions[i], n = t.questions.length, faites = Object.keys(t.answers).length, dernier = i === n - 1;
  const aller = (k: number) => { setI(k); setErreur(''); setTimeout(() => titre.current?.focus(), 0); };
  const repondre = async (o: string) => {
    if (envoi) return; setEnvoi(true); setErreur('');
    try { await rpc('save_answer', { p_session: t.session, p_option: o }); setT({ ...t, answers: { ...t.answers, [q.id]: o } }); if (!dernier) setTimeout(() => aller(i + 1), 220); }
    catch (e) { setErreur(`Réponse non enregistrée. ${msg(e)}`); } finally { setEnvoi(false); }
  };
  const finir = async () => { setEnvoi(true); try { await rpc('finish_test', { p_session: t.session }); nav.replace(`/resultat/${t.session}`); } catch (e) { setErreur(msg(e)); setEnvoi(false); } };
  return <div className="mx-auto max-w-2xl"><div className="flex justify-between text-doux"><span>Question {i + 1} sur {n}</span><span>{faites} {faites > 1 ? 'réponses enregistrées' : 'réponse enregistrée'}</span></div>
    <div role="progressbar" aria-label="Progression" aria-valuemin={0} aria-valuemax={n} aria-valuenow={faites} className="mt-2 h-2 overflow-hidden rounded-full bg-bord"><div className="h-full bg-gradient-to-r from-accent to-elec transition-[width]" style={{ width: `${faites / n * 100}%` }} /></div>
    <h1 ref={titre} tabIndex={-1} className="mt-8 min-h-24 !text-3xl outline-none">{q.body}</h1><div className="mt-4 space-y-2.5">{q.options.map(o => <button key={o.id} className="choix" aria-pressed={t.answers[q.id] === o.id} onClick={() => repondre(o.id)}>{o.label}</button>)}</div><Alerte>{erreur}</Alerte>
    <div className="mt-6 flex justify-between gap-3"><button className="btn" disabled={i === 0} onClick={() => aller(i - 1)}>Précédent</button>{dernier || faites === n ? <button className="btn btn-plein" disabled={envoi || !faites} onClick={finir}>Voir mon résultat</button> : <button className="btn" onClick={() => aller(i + 1)}>Suivant</button>}</div>
    {faites > 0 && <p className="mt-8 text-center"><button className="lien" onClick={async () => { if (confirm('Effacer vos réponses à ce test et recommencer ?')) { await rpc('restart_test', { p_questionnaire: id }); void charger(); } }}>Recommencer depuis le début</button></p>}</div>;
}
export default function Page() { return <Porte titre="Avant de commencer"><Passation /></Porte>; }
