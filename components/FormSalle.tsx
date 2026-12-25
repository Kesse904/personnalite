'use client';
import { useState } from 'react';
import { MODES } from '@/lib/modes';
import type { Catalogue, Mode, Reglages } from '@/lib/types';
export function FormSalle({ cat, depart, bouton, onValider, onAnnuler }: { cat: Catalogue; depart: Reglages; bouton: string; onValider: (r: Reglages) => Promise<void>; onAnnuler?: () => void }) {
  const [r, set] = useState(depart), [envoi, setEnvoi] = useState(false), maj = (x: Partial<Reglages>) => set({ ...r, ...x });
  const dispo = cat.questionnaires.filter(q => q.format === MODES[r.mode].format);
  return <form className="space-y-6" onSubmit={async e => { e.preventDefault(); setEnvoi(true); await onValider(r); setEnvoi(false); }}>
    <label className="block font-semibold">Nom de la salle<input className="champ mt-1.5 font-normal" required maxLength={40} value={r.name} onChange={e => maj({ name: e.target.value })} /></label>
    <fieldset><legend className="font-semibold">Mode de jeu</legend><div className="mt-2 grid gap-2.5 sm:grid-cols-2">{(Object.keys(MODES) as Mode[]).map(m => <button type="button" key={m} className="choix" aria-pressed={r.mode === m} onClick={() => maj({ mode: m, questionnaire_id: MODES[m].format === MODES[r.mode].format ? r.questionnaire_id : cat.questionnaires.find(q => q.format === MODES[m].format)!.id })}>{MODES[m].nom}<span className="mt-0.5 block text-sm font-normal text-doux">{MODES[m].aide}</span></button>)}</div></fieldset>
    <label className="block font-semibold">Questionnaire<select className="champ mt-1.5 font-normal" value={r.questionnaire_id} onChange={e => maj({ questionnaire_id: e.target.value })}>{dispo.map(q => <option key={q.id} value={q.id}>{q.title} ({q.count} questions)</option>)}</select></label>
    <div className="grid gap-5 sm:grid-cols-2"><label className="block font-semibold">Participants au maximum<select className="champ mt-1.5 font-normal" value={r.max_players} onChange={e => maj({ max_players: Number(e.target.value) })}>{Array.from({ length: 19 }, (_, i) => <option key={i}>{i + 2}</option>)}</select></label>
      <label className="block font-semibold">Temps par question<select className="champ mt-1.5 font-normal" value={r.seconds ?? 0} onChange={e => maj({ seconds: Number(e.target.value) || null })}><option value={0}>Sans chronomètre</option>{[10, 15, 20, 30, 45, 60, 90, 120].map(s => <option key={s} value={s}>{s} secondes</option>)}</select></label></div>
    <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--accent)]" checked={r.is_public} onChange={e => maj({ is_public: e.target.checked })} /><span><strong>Salle publique</strong> <span className="text-doux">: visible par tous dans la liste des parties</span></span></label>
    <div className="flex gap-3"><button className="btn btn-plein" disabled={envoi}>{bouton}</button>{onAnnuler && <button type="button" className="btn" onClick={onAnnuler}>Annuler</button>}</div></form>;
}
