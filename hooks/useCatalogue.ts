'use client';
import { useEffect, useState } from 'react';
import { catalogue, msg } from '@/lib/api';
import type { Catalogue } from '@/lib/types';
export function useCatalogue() {
  const [cat, setCat] = useState<Catalogue | null>(null), [erreur, setErreur] = useState('');
  useEffect(() => { catalogue().then(setCat, e => setErreur(msg(e))); }, []);
  return { cat, erreur };
}
