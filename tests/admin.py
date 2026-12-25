"""Essai de l'administration : ADMIN_LOCAL=chef@exemple.test npm run local, npm start, puis python tests/admin.py [dossier]"""
import asyncio, sys
from playwright.async_api import async_playwright
U = 'http://localhost:3000'; D = sys.argv[1] if len(sys.argv) > 1 else None
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); err = []
        async def page(w, h):
            p = await (await b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR')).new_page(); p.on('pageerror', lambda e: err.append(str(e))); p.on('dialog', lambda d: d.accept()); return p
        async def cap(p, n):
            d = await p.evaluate('document.documentElement.scrollWidth - innerWidth'); assert d <= 0, f'{n} déborde de {d}'
            if D: await p.wait_for_timeout(400); await p.screenshot(path=f'{D}/{n}.png')
        i = await page(390, 844); await i.goto(f'{U}/creer'); await i.get_by_label('Votre pseudonyme').fill('Awa'); await i.get_by_role('button', name='Continuer en invité').click(); await i.get_by_role('button', name='Créer la salle').click(); await i.wait_for_url('**/salle/PD-*')
        x = await page(1100, 800); await x.goto(f'{U}/admin'); await x.get_by_text('Accès réservé').wait_for()
        p = await page(390, 844); await p.goto(f'{U}/compte?nouveau=1'); await p.get_by_label('Pseudonyme').fill('Chef'); await p.get_by_label('E-mail').fill('chef@exemple.test'); await p.get_by_label('Mot de passe').fill('essai-local-1'); await p.get_by_role('button', name='Créer mon compte').click()
        await p.get_by_role('link', name="Ouvrir l'administration").click(); await p.get_by_text("Salle d'Awa").wait_for(); await cap(p, 'suivi')
        await p.get_by_role('button', name='Fermer', exact=True).click(); await p.get_by_text('Aucune salle ouverte').wait_for(); await i.get_by_text('Partie annulée').wait_for()
        await p.get_by_role('button', name='Questions', exact=True).click(); await p.get_by_text('15 questions').first.wait_for(); await p.get_by_role('button', name='Modifier').first.click(); await p.locator('textarea').first.fill('Question changée par le chef.'); await cap(p, 'question-admin'); await p.get_by_role('button', name='Enregistrer').click(); await p.get_by_text('1. Question changée par le chef.').wait_for()
        await p.get_by_label('Questionnaire').select_option('situations'); await p.get_by_role('button', name='Ajouter une question').click(); await p.locator('textarea').first.fill('Une situation neuve ?')
        for k in range(4): await p.get_by_label(f'Réponse {k + 1}', exact=True).fill(f'Choix {k + 1}')
        await p.get_by_role('button', name='Enregistrer').click(); await p.get_by_text('16. Une situation neuve ?').wait_for()
        await p.get_by_role('button', name='Textes').click(); await p.get_by_label('Textes à modifier').select_option('disc'); await p.get_by_label('Nom').first.fill('Dominant, essai'); await p.get_by_role('button', name='Enregistrer').first.click(); await p.get_by_text('Texte enregistré.').wait_for(); await cap(p, 'textes')
        await p.get_by_role('button', name='Comptes').click(); await p.get_by_text('Chef (vous)').wait_for(); await cap(p, 'comptes'); await p.get_by_role('button', name='Supprimer').click(); await p.get_by_text('Compte supprimé.').wait_for(); await p.get_by_role('button', name='Journal').click(); await p.get_by_text('Compte supprimé').first.wait_for(); await cap(p, 'journal')
        print('Administration : réussi. Erreurs :', err); assert not err
asyncio.run(main())
