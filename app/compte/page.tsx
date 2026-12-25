'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { msg, sb } from '@/lib/api';
import { useSession } from '@/hooks/useSession';
import { Alerte, Attente } from '@/components/ui';
function Compte() {
  const sp = useSearchParams(), nav = useRouter(), { pret, user, profil, recharger } = useSession(), [creer, setCreer] = useState(sp.get('nouveau') === '1');
  const [email, setEmail] = useState(''), [passe, setPasse] = useState(''), [pseudo, setPseudo] = useState(''), [erreur, setErreur] = useState(''), [info, setInfo] = useState(''), [envoi, setEnvoi] = useState(false);
  useEffect(() => { // lien d'e-mail déjà utilisé ou expiré
    if (/error/.test(location.hash)) setErreur("Ce lien a déjà servi ou n'est plus valable. Si vous l'avez déjà ouvert une fois, votre adresse est confirmée.");
  }, []);
  if (!pret) return <Attente />;
  const r = sp.get('retour') ?? '', retour = /^\/(?![\/\\])/.test(r) ? r : '/espace', invite = Boolean(user && profil?.is_guest), membre = Boolean(user && !profil?.is_guest), nouveau = invite || creer;
  const lancer = (f: () => Promise<void>) => async (e?: React.FormEvent) => { e?.preventDefault(); setErreur(''); setInfo(''); setEnvoi(true); try { await f(); } catch (x) { setErreur(msg(x)); } setEnvoi(false); };
  const verifier = <T extends { error: Error | null }>(x: T) => { if (x.error) throw x.error; return x; };
  const valider = lancer(async () => {
    if (membre) { verifier(await sb().auth.updateUser({ password: passe })); setPasse(''); setInfo('Mot de passe modifié.'); return; }
    if (invite) { // le même compte garde les résultats déjà obtenus
      verifier(await sb().auth.updateUser({ email }, { emailRedirectTo: `${location.origin}/compte` }));
      const { error } = await sb().auth.updateUser({ password: passe });
      if (error) { setInfo('Ouvrez le lien envoyé à votre adresse, puis revenez ici choisir votre mot de passe.'); return; }
    } else if (creer) { const { data } = verifier(await sb().auth.signUp({ email, password: passe, options: { data: { pseudo: pseudo.trim() }, emailRedirectTo: `${location.origin}/compte` } })); if (!data.session) { setInfo('Compte créé. Ouvrez le lien envoyé à votre adresse pour le confirmer.'); return; } }
    else verifier(await sb().auth.signInWithPassword({ email, password: passe }));
    await recharger(); nav.push(retour);
  });
  return <div className="mx-auto max-w-lg"><form className="carte space-y-4" onSubmit={valider}><h1 className="!text-3xl">{membre ? 'Mot de passe' : nouveau ? 'Créer un compte' : 'Se connecter'}</h1>{invite && <p>Vos résultats d'invité seront conservés.</p>}{membre && <p>Choisissez votre mot de passe. Il vous servira à vous connecter sur un autre appareil.</p>}
    {creer && !user && <label className="block font-semibold">Pseudonyme<input className="champ mt-1.5 font-normal" required maxLength={24} value={pseudo} onChange={e => setPseudo(e.target.value)} autoComplete="nickname" /></label>}
    {!membre && <label className="block font-semibold">E-mail<input type="email" className="champ mt-1.5 font-normal" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>}
    <label className="block font-semibold">{membre ? 'Nouveau mot de passe' : 'Mot de passe'}<input type="password" className="champ mt-1.5 font-normal" required minLength={nouveau || membre ? 8 : undefined} value={passe} onChange={e => setPasse(e.target.value)} autoComplete={nouveau || membre ? 'new-password' : 'current-password'} />{(nouveau || membre) && <span className="text-sm font-normal text-doux">8 caractères au minimum</span>}</label>
    <button className="btn btn-plein w-full" disabled={envoi}>{membre ? 'Changer le mot de passe' : nouveau ? 'Créer mon compte' : 'Se connecter'}</button><Alerte>{erreur}</Alerte><p role="status" className="font-semibold text-bien">{info}</p></form>
    {!user && <div className="mt-5 space-y-2 text-center"><button className="lien" onClick={() => setCreer(!creer)}>{creer ? "J'ai déjà un compte" : 'Créer un compte'}</button>{!creer && <p><button className="lien" onClick={lancer(async () => { if (!email) throw new Error("Écrivez d'abord votre e-mail."); verifier(await sb().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/compte` })); setInfo('Si un compte existe, un lien vient de partir à cette adresse.'); })}>Mot de passe oublié</button></p>}</div>}
    {invite && <p className="mt-5 text-center"><button className="lien" onClick={async () => { if (confirm('Se connecter à un autre compte ? Les résultats de cet invité ne seront plus accessibles.')) { await sb().auth.signOut({ scope: 'local' }); setCreer(false); await recharger(); } }}>J'ai déjà un compte</button></p>}</div>;
}
export default function Page() { return <Suspense fallback={<Attente />}><Compte /></Suspense>; }
