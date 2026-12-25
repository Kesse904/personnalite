# Personality Discovery

Tests de personnalité, seul ou à plusieurs en temps réel (2 à 20 personnes). Next.js, TypeScript, Tailwind, Supabase.

## Essayer sur son ordinateur, sans compte

Il faut Node.js 20.19 ou plus récent (22 conseillé).

1. `npm install`
2. Copier `.env.example` en `.env.local` et y mettre `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321` et `NEXT_PUBLIC_SUPABASE_ANON_KEY=local`
3. Dans un terminal : `npm run local` (base PostgreSQL embarquée, effacée à l'arrêt)
4. Dans un autre : `npm run dev`, puis ouvrir http://localhost:3000

Pour jouer à plusieurs sur le même ordinateur, ouvrir une fenêtre privée par joueur.

## Mettre en ligne

1. **Supabase** : créer un projet sur supabase.com.
2. **Base** : dans *SQL Editor*, exécuter dans l'ordre tous les fichiers de `database/migrations/`. Autre possibilité : `DATABASE_URL="…" npm run migrer`, avec l'adresse *Session pooler* du bouton *Connect*.
3. **Mode invité** : dans *Authentication > Sign In / Providers*, activer *Allow anonymous sign-ins*.
4. **Adresses** : dans *Authentication > URL Configuration*, mettre l'adresse du site dans *Site URL*, et `https://votre-site/compte` dans *Redirect URLs*.
5. **Vercel** : importer le dépôt GitHub, ajouter `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (*Project Settings > API*), déployer.

Ne mettez jamais la clé `service_role` ni `DATABASE_URL` dans Vercel : l'application n'en a pas besoin.
Pour envoyer des e-mails à de vrais utilisateurs, configurez votre propre SMTP dans Supabase : l'envoi fourni d'office est très limité.
Pour freiner les faux comptes invités, activez aussi le CAPTCHA de Supabase quand le site sera connu (cela demande un petit ajout dans `components/ui.tsx`).

## Devenir administrateur

Créer un compte avec un e-mail sur le site, puis exécuter dans *SQL Editor* :
`update profiles set role = 'admin' where id = (select id from auth.users where email = 'vous@exemple.com');`
L'administrateur peut ensuite en nommer d'autres depuis la page `/admin`. En local : `ADMIN_LOCAL=vous@exemple.com npm run local`, puis s'inscrire avec cet e-mail.

## Organisation

| Dossier | Rôle |
|---|---|
| `app/`, `components/`, `hooks/` | pages, affichage, lecture de l'état |
| `lib/` | appels à la base, types, comparaison de profils |
| `database/migrations/` | tables, règles d'accès, notation, moteur de jeu |
| `database/contenu/` | questions et fiches ; `npm run seed` régénère le fichier 0003 |
| `tests/` | `npm test` pour la base, `navigateur.py` pour une partie à 10 écrans, `concurrence.mjs` pour les demandes simultanées |

**Le serveur décide de tout.** Le navigateur n'a accès à aucune table, sauf sa propre salle. Questions, chronomètre, points et scores sont calculés par des fonctions SQL.

**Notation.** Chaque réponse donne des points à une dimension (`scoring_rules`). Score = points obtenus ÷ maximum possible sur les questions répondues. Il faut 80 % de réponses. Les égalités sont signalées.

## Pas encore fait

Assistant IA, rapports PDF, anglais, favoris, invitations internes et demandes de comparaison, tests à thème (leadership, communication, créativité…), duel à deux sens et quiz collectif avec podium.
