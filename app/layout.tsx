import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import './globals.css';
import { Cadre } from '@/components/Cadre';
export const metadata: Metadata = { title: 'Personality Discovery', description: 'Découvrez votre personnalité, explorez celle des autres.' };
export const viewport: Viewport = { themeColor: '#0a0f2c' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr" data-theme="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('pd-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}" }} /></head><body><Cadre>{children}</Cadre></body></html>;
}
