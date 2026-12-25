'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { msg, rpc } from '@/lib/api';
import type { Catalogue, Dimension } from '@/lib/types';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useSession } from '@/hooks/useSession';
import { Avatar } from '@/components/Embleme';
import { Alerte, Attente, Barreau } from '@/components/ui';
type Stats = { comptes: number; invites: number; tests: number; tests_7j: number; parties: number; par_test: { titre: string; n: number }[]; salles: { id: string; code: string; nom: string; etat: string; public: boolean; hote: string | null; depuis: string; joueurs: number; max: number }[]; journal: { created_at: string; par: string; action: string; detail: string }[] };
type Compte = { id: string; pseudo: string; avatar: number; is_guest: boolean; role: string; created_at: string; moi: boolean; tests: number };
type Rep = { id?: string; label: string; dimension: string; weight: number | string };
type Q = { id: string; body: string; body_other: string | null; options: Rep[] };
type Agir = (fn: string, args: Record<string, unknown>, ok: string) => Promise<boolean>;
const quand = (d: string) => new Date(d).toLocaleString('fr', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const ETATS: Record<string, string> = { lobby: "Salle d'attente", countdown: 'Démarrage', question: 'En jeu', reveal: 'En jeu' };
const ONGLETS = [['suivi', 'Suivi'], ['questions', 'Questions'], ['textes', 'Textes'], ['comptes', 'Comptes'], ['journal', 'Journal']] as const;

function Suivi({ s, agir }: { s: Stats; agir: Agir }) {
  const max = Math.max(1, ...s.par_test.map(x => x.n)), C = [['Comptes', s.comptes], ['Invités', s.invites], ['Tests terminés', s.tests], ['Tests sur 7 jours', s.tests_7j], ['Parties terminées', s.parties]] as const;
  return <div className="space-y-6"><dl className="grid grid-cols-2 gap-3 md:grid-cols-5">{C.map(([t, n]) => <div key={t} className="carte flex flex-col-reverse"><dt className="text-sm text-doux">{t}</dt><dd className="font-titre text-3xl font-bold">{n.toLocaleString('fr')}</dd></div>)}</dl>
    <section className="carte"><h2>Salles ouvertes</h2>{!s.salles.length && <p className="mt-2 text-doux">Aucune salle ouverte.</p>}<ul className="mt-3 divide-y divide-bord">{s.salles.map(r => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="font-semibold">{r.nom}</p><p className="text-sm text-doux">{r.code} · {ETATS[r.etat]} · {r.joueurs}/{r.max} participants · {r.public ? 'publique' : 'privée'} · {r.hote ?? 'sans organisateur'} · {quand(r.depuis)}</p></div><button className="btn" onClick={() => { if (confirm(`Fermer la salle « ${r.nom} » pour tous ses participants ?`)) void agir('admin_close_room', { p_room: r.id }, 'Salle fermée.'); }}>Fermer</button></li>)}</ul></section>
    <section className="carte"><h2>Tests terminés par questionnaire</h2><div className="mt-4 space-y-3">{s.par_test.map(x => <Barreau key={x.titre} label={x.titre} valeur={x.n / max * 100} droite={String(x.n)} />)}</div></section></div>;
}
function Fiche({ q, dims, choix, onSave, onRetirer, onAnnuler }: { q: Q; dims: Dimension[]; choix: boolean; onSave: (q: Q) => Promise<boolean>; onRetirer?: () => void; onAnnuler: () => void }) {
  const [v, set] = useState(q), [envoi, setEnvoi] = useState(false), rep = (i: number, x: Partial<Rep>) => set({ ...v, options: v.options.map((o, k) => k === i ? { ...o, ...x } : o) });
  return <form className="space-y-4" onSubmit={async e => { e.preventDefault(); setEnvoi(true); if (!await onSave(v)) setEnvoi(false); }}>
    <label className="block font-semibold">Question<textarea className="champ mt-1.5 font-normal" rows={2} required minLength={3} maxLength={300} value={v.body} onChange={e => set({ ...v, body: e.target.value })} /></label>
    {choix && <label className="block font-semibold">La même, à propos d'un ami<textarea className="champ mt-1.5 font-normal" rows={2} maxLength={300} value={v.body_other ?? ''} onChange={e => set({ ...v, body_other: e.target.value })} /></label>}
    <fieldset><legend className="font-semibold">Réponses et notation</legend><div className="mt-2 space-y-3">{v.options.map((o, i) => <div key={i} className="grid grid-cols-[1fr_5.5rem] gap-2 md:grid-cols-[1fr_14rem_5.5rem]"><input aria-label={`Réponse ${i + 1}`} className="champ col-span-2 md:col-span-1" required maxLength={120} value={o.label} onChange={e => rep(i, { label: e.target.value })} /><select aria-label={`Dimension de la réponse ${i + 1}`} className="champ" value={o.dimension} onChange={e => rep(i, { dimension: e.target.value })}>{dims.map(d => <option key={d.id} value={d.id}>{d.high ? `${d.high} / ${d.low}` : d.label}</option>)}</select><input aria-label={`Coefficient de la réponse ${i + 1}`} type="number" min={0} max={10} step="any" required className="champ" value={o.weight} onChange={e => rep(i, { weight: e.target.value })} /></div>)}</div></fieldset>
    <div className="flex flex-wrap gap-3"><button className="btn btn-plein" disabled={envoi}>Enregistrer</button><button type="button" className="btn" onClick={onAnnuler}>Annuler</button>{onRetirer && <button type="button" className="btn !text-mal" onClick={onRetirer}>Retirer du questionnaire</button>}</div></form>;
}
function Questions({ cat, agir }: { cat: Catalogue; agir: Agir }) {
  const [id, setId] = useState(cat.questionnaires[0].id), [l, setL] = useState<Q[] | null>(null), [ouverte, setOuverte] = useState(''), [erreur, setErreur] = useState('');
  const qn = cat.questionnaires.find(q => q.id === id)!, dims = cat.models.find(m => m.id === qn.model_id)!.dimensions, choix = qn.format === 'choix';
  const lire = useCallback(() => rpc<Q[]>('admin_questions', { p_questionnaire: id }).then(setL, e => setErreur(msg(e))), [id]); useEffect(() => { setL(null); setOuverte(''); void lire(); }, [lire]);
  const fini = (ok: boolean) => { if (ok) { setOuverte(''); void lire(); } return ok; }, opts = (q: Q) => q.options.map(o => ({ ...o, weight: Number(o.weight) }));
  const neuve: Q = { id: '', body: '', body_other: null, options: choix ? [0, 1, 2, 3].map(k => ({ label: '', dimension: dims[k % dims.length].id, weight: 1 })) : ["Pas du tout d'accord", "Plutôt pas d'accord", 'Neutre', "Plutôt d'accord", "Tout à fait d'accord"].map((label, k) => ({ label, dimension: dims[0].id, weight: k })) };
  return <div className="space-y-4"><label className="block font-semibold">Questionnaire<select className="champ mt-1.5 font-normal" value={id} onChange={e => setId(e.target.value)}>{cat.questionnaires.map(q => <option key={q.id} value={q.id}>{q.title}</option>)}</select></label>
    <p className="text-doux">Une question partagée par plusieurs questionnaires change partout. Les résultats déjà calculés ne bougent pas.{qn.model_id === 'types16' && ' Pour les 16 types, un coefficient élevé va vers le premier pôle.'}</p><Alerte>{erreur}</Alerte>
    {!l ? <Attente /> : <><p className="font-semibold">{l.length} questions</p><ol className="space-y-3">{l.map((q, i) => <li key={q.id} className="carte">{ouverte === q.id ? <Fiche q={q} dims={dims} choix={choix} onAnnuler={() => setOuverte('')} onSave={async v => fini(await agir('admin_save_question', { p_id: q.id, p_body: v.body, p_other: v.body_other, p_options: opts(v) }, 'Question enregistrée.'))} onRetirer={async () => { if (confirm('Retirer cette question du questionnaire ?')) fini(await agir('admin_remove_question', { p_questionnaire: id, p_question: q.id }, 'Question retirée.')); }} /> : <div className="flex items-center justify-between gap-3"><p>{i + 1}. {q.body}</p><button className="btn" onClick={() => setOuverte(q.id)}>Modifier</button></div>}</li>)}</ol>
      {ouverte === 'neuve' ? <div className="carte"><h2 className="mb-4">Nouvelle question</h2><Fiche q={neuve} dims={dims} choix={choix} onAnnuler={() => setOuverte('')} onSave={async v => fini(await agir('admin_add_question', { p_questionnaire: id, p_body: v.body, p_other: v.body_other, p_options: opts(v) }, 'Question ajoutée.'))} /></div> : <button className="btn btn-plein" onClick={() => setOuverte('neuve')}>Ajouter une question</button>}</>}</div>;
}
function Texte({ nom, texte, onSave }: { nom: string; texte: string; onSave: (n: string, t: string) => void }) {
  const [n, setN] = useState(nom), [t, setT] = useState(texte), change = n !== nom || t !== texte;
  return <form className="carte space-y-3" onSubmit={e => { e.preventDefault(); onSave(n, t); }}><input aria-label="Nom" className="champ font-semibold" required maxLength={80} value={n} onChange={e => setN(e.target.value)} /><textarea aria-label={`Texte de ${nom}`} className="champ" rows={3} required maxLength={600} value={t} onChange={e => setT(e.target.value)} /><button className="btn" disabled={!change}>Enregistrer</button></form>;
}
function Textes({ agir }: { agir: Agir }) {
  const [cat, setCat] = useState<Catalogue | null>(null), [m, setM] = useState('questionnaire'), lire = useCallback(() => rpc<Catalogue>('catalog').then(setCat, () => {}), []); useEffect(() => { void lire(); }, [lire]);
  if (!cat) return <Attente />;
  const l = m === 'questionnaire' ? cat.questionnaires.map(q => ({ id: q.id, n: q.title, t: q.description })) : cat.types.filter(t => t.model_id === m && !t.content.niveaux).map(t => ({ id: t.id, n: t.name, t: t.content.d }));
  return <div className="space-y-4"><label className="block font-semibold">Textes à modifier<select className="champ mt-1.5 font-normal" value={m} onChange={e => setM(e.target.value)}><option value="questionnaire">Titres des questionnaires</option>{cat.models.filter(x => x.kind !== 'dimensions').map(x => <option key={x.id} value={x.id}>Fiches : {x.name}</option>)}</select></label>
    <div className="grid gap-3 md:grid-cols-2">{l.map(x => <Texte key={`${m}/${x.id}/${x.n}/${x.t}`} nom={x.n} texte={x.t} onSave={async (n, t) => { if (await agir('admin_save_text', { p_kind: m === 'questionnaire' ? m : 'type', p_model: m, p_id: x.id, p_name: n, p_text: t }, 'Texte enregistré.')) void lire(); }} />)}</div></div>;
}
function Comptes({ agir }: { agir: Agir }) {
  const [mot, setMot] = useState(''), [p, setP] = useState(0), [l, setL] = useState<Compte[] | null>(null), [erreur, setErreur] = useState('');
  const lire = useCallback(() => rpc<Compte[]>('admin_users', { p_search: mot, p_offset: p * 30 }).then(setL, e => setErreur(msg(e))), [mot, p]); useEffect(() => { const t = setTimeout(lire, 250); return () => clearTimeout(t); }, [lire]);
  const faire = async (fn: string, a: Record<string, unknown>, ok: string) => { if (await agir(fn, a, ok)) void lire(); };
  return <div className="space-y-4"><input type="search" aria-label="Rechercher un pseudonyme" placeholder="Rechercher un pseudonyme" className="champ" value={mot} onChange={e => { setMot(e.target.value); setP(0); }} /><p className="text-doux">Les réponses et les résultats de chacun restent privés : vous voyez seulement combien de tests ont été terminés.</p><Alerte>{erreur}</Alerte>
    {!l ? <Attente /> : <ul className="space-y-3">{l.map(u => <li key={u.id} className="carte flex flex-wrap items-center gap-3"><Avatar n={u.avatar} /><div className="mr-auto min-w-0"><p className="truncate font-semibold">{u.pseudo}{u.moi ? ' (vous)' : ''}</p><p className="text-sm text-doux">{u.role === 'admin' ? 'Administrateur' : u.is_guest ? 'Invité' : 'Compte'} · {quand(u.created_at)} · {u.tests} {u.tests > 1 ? 'tests' : 'test'}</p></div>
      {!u.moi && !u.is_guest && <button className="btn text-sm" onClick={() => { const a = u.role === 'admin'; if (confirm(a ? `Retirer le rôle d'administrateur à ${u.pseudo} ?` : `Donner à ${u.pseudo} tous les droits d'administration ?`)) void faire('admin_set_role', { p_user: u.id, p_role: a ? 'user' : 'admin' }, 'Rôle modifié.'); }}>{u.role === 'admin' ? 'Retirer le rôle' : 'Nommer administrateur'}</button>}
      {!u.moi && u.role !== 'admin' && <button className="btn text-sm !text-mal" onClick={() => { if (confirm(`Supprimer définitivement ${u.pseudo}, ses réponses et ses résultats ?`)) void faire('admin_delete_user', { p_user: u.id }, 'Compte supprimé.'); }}>Supprimer</button>}</li>)}</ul>}
    {l && !l.length && <p className="text-doux">Aucun compte trouvé.</p>}<div className="flex gap-3">{p > 0 && <button className="btn" onClick={() => setP(p - 1)}>Page précédente</button>}{l?.length === 30 && <button className="btn" onClick={() => setP(p + 1)}>Page suivante</button>}</div></div>;
}
function Admin() {
  const { pret, profil } = useSession(), { cat } = useCatalogue(), sp = useSearchParams(), [onglet, setOnglet] = useState(sp.get('onglet') ?? 'suivi'), [s, setS] = useState<Stats | null>(null), [erreur, setErreur] = useState(''), [info, setInfo] = useState('');
  const admin = profil?.role === 'admin', lire = useCallback(() => rpc<Stats>('admin_stats').then(setS, e => setErreur(msg(e))), []);
  useEffect(() => { if (!admin) return; void lire(); const t = setInterval(() => { if (!document.hidden) void lire(); }, 10000); return () => clearInterval(t); }, [admin, lire]);
  useEffect(() => { if (!info) return; const t = setTimeout(() => setInfo(''), 4000); return () => clearTimeout(t); }, [info]);
  const agir: Agir = useCallback(async (fn, a, ok) => { setErreur(''); setInfo(''); try { await rpc(fn, a); setInfo(ok); void lire(); return true; } catch (e) { setErreur(msg(e)); return false; } }, [lire]);
  if (!pret) return <Attente />;
  if (!admin) return <div className="carte"><h1>Accès réservé</h1><p className="mt-3">Cette page est réservée aux administrateurs. <Link className="lien" href="/compte">Se connecter</Link></p></div>;
  return <div className="space-y-6"><h1>Administration</h1><nav aria-label="Administration" className="flex flex-wrap gap-2">{ONGLETS.map(([k, t]) => <button key={k} aria-pressed={onglet === k} className={`btn ${onglet === k ? 'btn-plein' : ''}`} onClick={() => { setOnglet(k); setErreur(''); }}>{t}</button>)}</nav>
    <div aria-live="polite" className={`fixed inset-x-4 bottom-20 z-30 mx-auto max-w-md rounded-xl border border-bord bg-fond p-3 text-center font-semibold sm:bottom-6 ${erreur || info ? '' : 'sr-only'} ${erreur ? 'text-mal' : 'text-bien'}`}>{erreur || info}{erreur && <button className="lien ml-3" onClick={() => setErreur('')}>Fermer</button>}</div>
    {!s || !cat ? <Attente /> : onglet === 'questions' ? <Questions cat={cat} agir={agir} /> : onglet === 'textes' ? <Textes agir={agir} /> : onglet === 'comptes' ? <Comptes agir={agir} /> : onglet === 'journal' ? <section className="carte"><h2>Dernières actions</h2>{!s.journal.length && <p className="mt-2 text-doux">Aucune action pour le moment.</p>}<ul className="mt-3 divide-y divide-bord">{s.journal.map((j, i) => <li key={i} className="py-2.5"><p><strong>{j.action}</strong> : {j.detail}</p><p className="text-sm text-doux">{j.par} · {quand(j.created_at)}</p></li>)}</ul></section> : <Suivi s={s} agir={agir} />}</div>;
}
export default function Page() { return <Suspense fallback={<Attente />}><Admin /></Suspense>; }
