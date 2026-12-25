"""Essai complet dans un vrai navigateur. Lancer « npm run local » et « npm start », puis : python tests/navigateur.py [dossier des captures]"""
import asyncio, re, sys, time
from playwright.async_api import async_playwright
U = 'http://localhost:3000'; D = sys.argv[1] if len(sys.argv) > 1 else None; N = 10
async def cap(p, n, full=True):
    if D: await p.wait_for_timeout(1300); await p.screenshot(path=f'{D}/{n}.png', full_page=full)
async def debordement(p, n):
    d = await p.evaluate('document.documentElement.scrollWidth - innerWidth'); assert d <= 0, f'{n} déborde de {d}px'
async def invite(p, nom, k):
    await p.get_by_label('Votre pseudonyme').fill(nom); await p.get_by_label(f'Emblème {k + 1}', exact=True).click(); await p.get_by_role('button', name='Continuer en invité').click()
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); err = []
        async def page(w=390, h=844):
            c = await b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR'); p = await c.new_page()
            p.on('pageerror', lambda e: err.append(str(e))); p.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'WebSocket' not in m.text and 'realtime' not in m.text else None); return p
        h = await page(); g = await page(1280, 900)
        for x, n in ((h, 'accueil-tel'), (g, 'accueil')): await x.goto(U); await x.get_by_text('Les 16 types').last.wait_for(); await debordement(x, n); await cap(x, n)
        # test individuel, interruption et reprise
        await h.goto(f'{U}/test/t16-rapide'); await invite(h, 'Awa', 0)
        for i in range(15):
            await h.get_by_text(f'Question {i + 1} sur 15').wait_for()
            if i == 5: await h.reload(); await h.get_by_text('Question 6 sur 15').wait_for()
            await h.locator('.choix').nth([4, 3, 1, 0][i % 4]).click(); await h.get_by_text(re.compile(f'^{i + 1} réponse')).wait_for()
            if i == 7: await cap(h, 'question')
        await h.get_by_role('button', name='Voir mon résultat').click(); await h.get_by_text('Les scores').wait_for(); await debordement(h, 'résultat'); await cap(h, 'resultat16')
        # partie à 10
        await h.goto(f'{U}/creer'); await h.get_by_label('Questionnaire').select_option('temperaments'); await h.get_by_label('Participants au maximum').select_option('10'); await cap(h, 'creer')
        await h.get_by_role('button', name='Créer la salle').click(); await h.wait_for_url('**/salle/PD-*'); lien = h.url
        amis = [await page() for _ in range(N - 1)]
        async def entrer(p, i): await p.goto(lien); await invite(p, f'Ami {i + 1}', i + 1); await p.get_by_role('button', name='Je suis prêt').click()
        await asyncio.gather(*[entrer(p, i) for i, p in enumerate(amis)])
        await h.get_by_text('Tout le monde est prêt.').wait_for(); await debordement(h, 'salon'); await cap(h, 'salon')
        await h.get_by_role('button', name='Démarrer la partie').click(); tous = [h, *amis]; ecarts = []
        for i in range(20):
            async def vu(p): await p.get_by_text(f'Question {i + 1} sur 20').wait_for(); return time.time(), await p.locator('main h1').inner_text()
            r = await asyncio.gather(*[vu(p) for p in tous]); assert len({x[1] for x in r}) == 1; ecarts.append(max(x[0] for x in r) - min(x[0] for x in r))
            if i == 3: await amis[2].reload(); await amis[2].get_by_text('Question 4 sur 20').wait_for()
            if i == 2: await tous[0].locator('.choix').first.click(); await h.get_by_text('On attend les autres').wait_for(); await cap(h, 'partie')
            await asyncio.gather(*[p.locator('.choix').nth((i * 3 + k) % 5).click() for k, p in enumerate(tous) if not (i == 2 and k == 0)])
        await asyncio.gather(*[p.get_by_role('heading', name='Le groupe').wait_for() for p in tous])
        for p in (h, amis[0]): await p.get_by_role('button', name='Partager mon profil').click(); await p.get_by_role('button', name='Ne plus partager').wait_for()
        await h.get_by_role('link', name='Ami 1').wait_for(); await h.get_by_label('Personne 1').select_option(label='Awa'); await h.get_by_label('Personne 2').select_option(label='Ami 1'); await h.get_by_text('Pour mieux se comprendre').wait_for()
        await debordement(h, 'groupe'); await cap(h, 'groupe'); assert await amis[5].get_by_role('link', name='Ami 2').count() == 0
        # qui me connaît le mieux
        await h.goto(f'{U}/creer'); await h.get_by_role('button', name=re.compile('^Qui me connaît')).click(); await h.get_by_role('button', name='Créer la salle').click(); await h.wait_for_url('**/salle/PD-*'); a = amis[0]
        await a.goto(h.url); await a.get_by_role('button', name='Je suis prêt').click(); await h.get_by_role('button', name='Démarrer la partie').click()
        for i in range(15):
            for p in (h, a): await p.get_by_text(f'Question {i + 1} sur 15').wait_for(); await p.locator('.choix').nth(i % 4 if p is h or i % 3 else (i + 1) % 4).click()
            await a.get_by_text('Bien deviné' if i % 3 else 'Ce n’était pas').wait_for()
            if i == 1: await cap(a, 'devine')
        await a.get_by_text('10 sur 15').wait_for(); await cap(a, 'classement')
        # invité -> compte -> connexion ailleurs
        mail = f'awa{int(time.time())}@exemple.test'
        await h.goto(f'{U}/compte'); await h.get_by_label('E-mail').fill(mail); await h.get_by_label('Mot de passe').fill('essai-local-1'); await h.get_by_role('button', name='Créer mon compte').click(); await h.wait_for_url('**/espace')
        await g.goto(f'{U}/compte'); await g.get_by_label('E-mail').fill(mail); await g.get_by_label('Mot de passe').fill('essai-local-1'); await g.get_by_role('button', name='Se connecter').click(); await g.wait_for_url('**/espace'); await g.get_by_text('Les quatre tempéraments').wait_for(); await cap(g, 'espace')
        await g.goto(f'{U}/encyclopedie?modele=types16&fiche=INFJ'); await g.get_by_text('Le conseiller').or_(g.get_by_text('INFJ : le conseiller')).first.wait_for(); await cap(g, 'fiche')
        await g.goto(f'{U}/comparer'); await g.get_by_text('En bref').wait_for(); await cap(g, 'comparer')
        await h.goto(f'{U}/comparer'); await h.get_by_text('En bref').wait_for(); await debordement(h, 'comparer'); await h.get_by_role('button', name='Mode clair').click(); await h.goto(f'{U}/tests'); await h.get_by_text('Choisir un test').wait_for(); await debordement(h, 'tests'); await cap(h, 'tests-clair', False)
        # suppression du compte
        g.on('dialog', lambda d: d.accept()); await g.goto(f'{U}/espace'); await g.get_by_role('button', name='Supprimer mon compte').click(); await g.get_by_label('Votre pseudonyme').wait_for()
        print('Réussi. Écart maximal entre 10 écrans : %.2f s. Erreurs :' % max(ecarts), err); assert not err
asyncio.run(main())
