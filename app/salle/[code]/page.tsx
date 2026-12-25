'use client';
import { useParams, useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import { msg, rpc } from '@/lib/api';
import { de } from '@/lib/analyse';
import { MODES } from '@/lib/modes';
import type { Catalogue, Etat } from '@/lib/types';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useSalle } from '@/hooks/useSalle';
import { Avatar } from '@/components/Embleme';
import { FormSalle } from '@/components/FormSalle';
import { ResultatsSalle } from '@/components/ResultatsSalle';
import { Alerte, Attente, Porte } from '@/components/ui';
type Agir = (fn: string, a?: Record<string, unknown>) => Promise<boolean>;
const Message = ({ titre, texte }: { titre: string; texte: string }) => { const nav = useRouter(); return <div className="carte mx-auto max-w-lg"><h1 className="!text-3xl">{titre}</h1><p className="mt-3">{texte}</p><button className="btn btn-plein mt-5" onClick={() => nav.push('/jouer')}>Retour aux parties</button></div>; };
function Invitation({ etat }: { etat: Etat }) {
  const [qr, setQr] = useState(''), [copie, setCopie] = useState(''), lien = `${location.origin}/salle/${etat.room.code}`, texte = `Rejoins ma partie sur Personality Discovery : ${lien}`;
  useEffect(() => { void QRCode.toDataURL(lien, { margin: 2, width: 360 }).then(setQr); }, [lien]);
  return <section className="carte"><h2>Inviter</h2><div className="mt-3 flex flex-wrap items-center gap-5">{qr && <img src={qr} alt="QR code de la salle" width={150} height={150} className="rounded-xl" />}<div><p className="text-doux">Code de la salle</p><p className="font-titre text-3xl font-bold tracking-wide">{etat.room.code}</p></div></div>
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn" onClick={() => navigator.clipboard.writeText(lien).then(() => setCopie('Lien copié.'), () => setCopie(lien))}>Copier le lien</button><a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(texte)}`}>WhatsApp</a><a className="btn" target="_blank" rel="noreferrer" href={`https://t.me/share/url?url=${encodeURIComponent(lien)}&text=${encodeURIComponent('Rejoins ma partie sur Personality Discovery')}`}>Telegram</a><a className="btn" href={`mailto:?subject=${encodeURIComponent('Invitation à jouer')}&body=${encodeURIComponent(texte)}`}>E-mail</a></div><p role="status" className="mt-2 break-all text-bien">{copie}</p></section>;
}
function Attendre({ etat, cat, agir, quitter }: { etat: Etat; cat: Catalogue; agir: Agir; quitter: () => void }) {
  const { room, players, me } = etat, hote = room.host_id === me, moi = players.find(p => p.id === me)!, q = cat.questionnaires.find(x => x.id === room.questionnaire_id)!, [reglage, setReglage] = useState(false);
  const attendus = players.filter(p => !p.ready && p.id !== room.host_id).length;
  if (reglage && hote) return <div className="carte mx-auto max-w-2xl"><h1 className="mb-5 !text-3xl">Modifier la partie</h1><FormSalle cat={cat} depart={room} bouton="Enregistrer" onAnnuler={() => setReglage(false)} onValider={async r => { if (await agir('update_room', { p_name: r.name, p_mode: r.mode, p_questionnaire: r.questionnaire_id, p_max: r.max_players, p_public: r.is_public, p_seconds: r.seconds })) setReglage(false); }} /></div>;
  return <div className="space-y-5"><div><h1>{room.name}</h1><p className="mt-2 text-doux">{MODES[room.mode].nom} · {q.title} · {q.count} questions · {room.seconds ? `${room.seconds} secondes par question` : 'sans chronomètre'}</p><p className="mt-1">{MODES[room.mode].aide}</p></div>
    <div className="grid items-start gap-5 md:grid-cols-2"><section className="carte"><h2>Participants, {players.length} sur {room.max_players}</h2><ul className="mt-3 space-y-3">{players.map(p => <li key={p.id} className="flex items-center gap-3"><Avatar n={p.avatar} /><div className="mr-auto min-w-0"><p className="truncate font-semibold">{p.pseudo}{p.id === me ? ' (vous)' : ''}</p><p className={`text-sm ${!p.online ? 'text-mal' : p.ready ? 'text-bien' : 'text-doux'}`}>{!p.online ? 'Déconnecté' : p.id === room.host_id ? 'Organisateur' : p.ready ? 'Prêt' : 'Pas encore prêt'}</p></div>{hote && p.id !== me && <button className="btn !min-h-11 !px-3 text-sm" onClick={() => { if (confirm(`Retirer ${p.pseudo} de la salle ?`)) void agir('kick_player', { p_user: p.id }); }}>Retirer</button>}</li>)}</ul>
      {hote ? <><button className="btn btn-plein mt-5 w-full" disabled={players.length < 2 || attendus > 0} onClick={() => agir('start_room')}>Démarrer la partie</button><p className="mt-2 text-sm text-doux">{players.length < 2 ? 'Il faut au moins deux participants.' : attendus ? `Encore ${attendus} ${attendus > 1 ? 'personnes' : 'personne'} à attendre.` : 'Tout le monde est prêt.'}</p></>
        : <button className={`btn mt-5 w-full ${moi.ready ? '' : 'btn-plein'}`} onClick={() => agir('set_ready', { p_ready: !moi.ready })}>{moi.ready ? 'Finalement, pas encore prêt' : 'Je suis prêt'}</button>}</section><Invitation etat={etat} /></div>
    <div className="flex flex-wrap gap-3">{hote && <><button className="btn" onClick={() => setReglage(true)}>Modifier les réglages</button><button className="btn" onClick={() => agir('lock_room', { p_locked: !room.locked })}>{room.locked ? 'Déverrouiller la salle' : 'Verrouiller la salle'}</button><button className="btn" onClick={() => { if (confirm('Annuler la partie pour tout le monde ?')) void agir('cancel_room'); }}>Annuler la partie</button></>}<button className="btn" onClick={quitter}>Quitter</button></div>{room.locked && <p className="text-doux">La salle est verrouillée : personne d'autre ne peut entrer.</p>}</div>;
}
function Partie({ etat, agir, restant, quitter }: { etat: Etat; agir: Agir; restant: () => number | null; quitter: () => void }) {
  const { room, players, question: q, me } = etat, [, tic] = useState(0), [choix, setChoix] = useState<{ q: string; o: string } | null>(null);
  useEffect(() => { const t = setInterval(() => tic(n => n + 1), 200); return () => clearInterval(t); }, []);
  const s = restant(), sec = s === null ? null : Math.ceil(s);
  if (room.status === 'countdown' || !q) return <div className="grid min-h-[60dvh] place-items-center text-center"><div><p className="text-xl text-doux">La partie commence dans</p><p role="timer" className="font-titre text-9xl font-bold text-accent">{Math.min(5, Math.max(1, sec ?? 1))}</p></div></div>;
  const mien = etat.my_answer ?? (choix?.q === q.id ? choix.o : null), revele = room.status === 'reveal', sujet = players.find(p => p.id === room.subject_id), estSujet = room.subject_id === me, en = players.filter(p => p.answered).length;
  return <div className="mx-auto max-w-2xl"><div className="flex justify-between gap-3 text-doux"><span>Question {room.q_index + 1} sur {etat.total}</span>{sec !== null && !revele && <span role="timer" className={`font-bold tabular-nums ${sec <= 5 ? 'text-mal' : 'text-texte'}`}>{sec} s</span>}</div>
    {room.seconds && !revele && <div className="mt-2 h-2 overflow-hidden rounded-full bg-bord"><div className="h-full bg-gradient-to-r from-accent to-elec" style={{ width: `${(s ?? 0) / room.seconds * 100}%` }} /></div>}
    {sujet && <p className="mt-6 font-semibold text-accent">{estSujet ? 'Répondez pour vous : vos amis essaient de deviner.' : `Devinez la réponse ${de(sujet.pseudo)}.`}</p>}<h1 className="mt-4 !text-3xl" aria-live="polite">{q.body}</h1>
    <div className="mt-6 space-y-2.5">{q.options.map(o => <button key={o.id} className="choix" aria-pressed={mien === o.id} disabled={Boolean(mien) || revele} onClick={async () => { setChoix({ q: q.id, o: o.id }); if (!await agir('room_answer', { p_option: o.id })) setChoix(null); }}>{o.label}{revele && etat.truth === o.id && <span className="ml-2 font-bold text-bien">{estSujet ? 'Votre réponse' : `Réponse ${de(sujet?.pseudo)}`}</span>}</button>)}</div>
    <p className="mt-5" role="status">{revele ? (!etat.truth ? `${sujet?.pseudo ?? 'La personne'} n'a pas répondu à temps.` : estSujet ? 'La question suivante arrive.' : etat.my_answer === etat.truth ? 'Bien deviné, un point pour vous.' : 'Ce n’était pas cette réponse.') : mien ? 'Réponse enregistrée. On attend les autres.' : ' '}</p>
    <div className="mt-6 border-t border-bord pt-4"><p className="font-semibold">Ont répondu : {en} sur {players.length}</p><ul className="mt-3 flex flex-wrap gap-3">{players.map(p => <li key={p.id} className={`w-20 text-center text-sm ${p.online ? '' : 'opacity-50'}`}><span className={`inline-block rounded-full border-[3px] ${p.answered ? 'border-bien' : 'border-transparent'}`}><Avatar n={p.avatar} /></span><span className="block truncate">{p.pseudo}</span><span className="block text-doux">{!p.online ? 'Déconnecté' : room.mode === 'devine' && p.id !== room.subject_id ? `${p.points} pt${p.points > 1 ? 's' : ''}` : p.answered ? 'A répondu' : 'Réfléchit'}</span></li>)}</ul></div>
    <button className="lien mt-8" onClick={() => { if (confirm('Quitter la partie en cours ?')) quitter(); }}>Quitter la partie</button></div>;
}
function Salle() {
  const { code } = useParams<{ code: string }>(), nav = useRouter(), { cat } = useCatalogue(), [room, setRoom] = useState<string | null>(null), [refus, setRefus] = useState(''), fait = useRef(false);
  useEffect(() => { if (fait.current) return; fait.current = true; rpc<{ room?: string; error?: string }>('join_room', { p_code: decodeURIComponent(code) }).then(r => r.room ? setRoom(r.room) : setRefus(r.error!), e => setRefus(msg(e))); }, [code]);
  const { etat, horsLigne, erreur, agir, restant } = useSalle(room), avant = useRef<Map<string, string> | null>(null), [avis, setAvis] = useState('');
  useEffect(() => { // annonce des arrivées et des départs
    if (!etat?.players) return; const m = new Map(etat.players.map(p => [p.id, p.pseudo])), a = avant.current; avant.current = m; if (!a) return;
    const plus = [...m].filter(([i]) => !a.has(i)).map(x => x[1]), moins = [...a].filter(([i]) => !m.has(i)).map(x => x[1]);
    const dire = (l: string[], un: string, n: string) => l.length === 1 ? `${l[0]} ${un}.` : l.length ? `${l.length} personnes ${n}.` : '';
    if (plus.length + moins.length) setAvis([dire(plus, 'a rejoint la salle', 'ont rejoint la salle'), dire(moins, 'a quitté la salle', 'ont quitté la salle')].join(' ').trim());
  }, [etat]);
  useEffect(() => { if (!avis) return; const t = setTimeout(() => setAvis(''), 5000); return () => clearTimeout(t); }, [avis]);
  if (refus) return <Message titre="Impossible d'entrer" texte={refus} />;
  if (!etat || !cat) return <Attente texte={horsLigne ? 'Connexion perdue. Nouvel essai en cours…' : 'Entrée dans la salle…'} />;
  if (etat.status !== 'active') return <Message titre="Vous n'êtes plus dans la salle" texte={etat.status === 'kicked' ? "L'organisateur vous a retiré de cette salle." : 'Vous avez quitté cette salle.'} />;
  if (etat.room.status === 'cancelled') return <Message titre="Partie annulée" texte="La salle a été fermée." />;
  const quitter = async () => { if (await agir('leave_room')) nav.push('/jouer'); };
  return <>{horsLigne && <p role="alert" className="mb-4 rounded-xl border border-mal p-3 font-semibold text-mal">Connexion perdue. Vos réponses déjà envoyées sont gardées, nouvel essai en cours…</p>}<p role="status" className={`fixed inset-x-4 top-4 z-30 mx-auto max-w-sm rounded-xl border border-bord bg-fond p-3 text-center font-semibold ${avis ? '' : 'sr-only'}`}>{avis}</p><Alerte>{erreur}</Alerte>
    {etat.room.status === 'lobby' ? <Attendre {...{ etat, cat, agir, quitter }} /> : etat.room.status === 'finished' ? <ResultatsSalle etat={etat} cat={cat} /> : <Partie {...{ etat, agir, restant, quitter }} />}</>;
}
export default function Page() { return <Porte titre="Rejoindre la partie"><Salle /></Porte>; }
