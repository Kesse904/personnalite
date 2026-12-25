'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { configure } from '@/lib/api';
import { SessionProvider, useSession } from '@/hooks/useSession';
import { Avatar, Embleme } from './Embleme';
const LIENS = [['/tests', 'Tests'], ['/jouer', 'Jouer'], ['/encyclopedie', 'Profils'], ['/espace', 'Mon espace']] as const;
function Theme() {
  const [sombre, set] = useState(true);
  useEffect(() => set(document.documentElement.dataset.theme !== 'light'), []);
  return <button className="btn !min-h-11 !px-3 text-sm" onClick={() => { const t = sombre ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('pd-theme', t); } catch {} set(!sombre); }}>{sombre ? 'Mode clair' : 'Mode sombre'}</button>;
}
function Barre() {
  const p = usePathname(), { profil } = useSession();
  const liens = (cls: string) => LIENS.map(([h, t]) => <Link key={h} href={h} aria-current={p.startsWith(h) ? 'page' : undefined} className={`${cls} ${p.startsWith(h) ? 'text-accent' : 'text-doux hover:text-texte'} font-semibold`}>{t}</Link>);
  return <><header className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-4">
    <Link href="/" className="mr-auto flex items-center gap-2.5 font-titre text-lg font-bold leading-tight"><Embleme nom="Personality Discovery" taille={38} /><span>Personality<br className="sm:hidden" /> Discovery</span></Link>
    <nav aria-label="Menu" className="hidden gap-6 sm:flex">{liens('')}</nav><Theme />
    {profil && <Link href="/espace" aria-label={`Mon espace, ${profil.pseudo}`}><Avatar n={profil.avatar} taille={40} /></Link>}</header>
    <nav aria-label="Menu" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-bord bg-fond pb-[env(safe-area-inset-bottom)] sm:hidden">{liens('grid min-h-14 place-items-center text-center text-sm')}</nav></>;
}
export function Cadre({ children }: { children: React.ReactNode }) {
  return <SessionProvider><Barre /><main className="mx-auto max-w-5xl px-4 pb-28 pt-4 sm:pb-16">{configure ? children : <div className="carte"><h1>Il reste à relier la base de données</h1><p className="mt-3">Renseignez <code>NEXT_PUBLIC_SUPABASE_URL</code> et <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, puis relancez l'application. Le fichier README explique où les trouver.</p></div>}</main>
    <footer className="mx-auto max-w-5xl px-4 pb-24 text-sm text-doux sm:pb-10">Un outil de découverte personnelle et de jeu, pas un diagnostic. <Link href="/confidentialite" className="lien">Confidentialité</Link></footer></SessionProvider>;
}
