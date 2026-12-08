#!/usr/bin/env python3
"""GSTF · Garde-fou : « 🎓 Me former » (C1, module Premiers pas) marche-t-il encore ?

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - un compte « secrétariat » voit le bouton dans l'Aide, ouvre le module Premiers pas et chacune de ses leçons ;
  - chaque leçon a son but, 3 à 6 étapes, son « pourquoi », et sa fiche de l'Aide existe encore ;
  - chaque leçon vue et le contrôle réussi sont envoyés à la base (aide_progression_noter), et la progression
    reste affichée après rechargement de la page ;
  - un contrôle faux n'est pas « réussi » ;
  - un compte étudiant et un visiteur ne voient pas le bouton ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_former.py [dossier du dépôt]"""
import json, subprocess
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []
SECR = "{type:'enseignant',role:'secretariat',id:'s1',email:'essai.secr@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Secrétaire'}"
ETU = "{type:'etudiant',id:7,annee:2,email:'etu@exemple.mg',nom:'ESSAI',prenoms:'Étudiant'}"


def connecter(pg, profil):
    pg.evaluate(f"() => {{ state.profil = {profil}; }}")


def ouvrir_aide(pg):
    pg.evaluate("() => { const p = document.querySelector('#aidePanel'); p.hidden = true; return aideOuvrir(); }")
    pg.wait_for_timeout(900)


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)

        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"):
                return r.fulfill(status=404, body="")
            if not u.startswith(f"http://127.0.0.1:{PORT}"):
                return r.fulfill(status=204, body="")
            return r.continue_()
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)

        # v883 : la formation (m-formation.js) ne se télécharge pas pour un visiteur ni pour un étudiant
        charges = []
        pg.on("request", lambda r: charges.append(r.url) if "m-formation.js" in r.url else None)
        # 1. visiteur, puis étudiant : pas de bouton
        ouvrir_aide(pg)
        if pg.locator("#aideFormer").count():
            pb.append(f"[{nom}] un visiteur voit « Me former »")
        connecter(pg, ETU)
        ouvrir_aide(pg)
        if pg.locator("#aideFormer").count():
            pb.append(f"[{nom}] un étudiant voit « Me former »")

        if charges:
            pb.append(f"[{nom}] la formation se télécharge pour un visiteur ou un étudiant")
        # 2. secrétariat : le parcours
        connecter(pg, SECR)
        ouvrir_aide(pg)
        if not pg.locator("#aideFormer").count():
            pb.append(f"[{nom}] le secrétariat ne voit pas « Me former »")
            b.close()
            return
        pg.click("#aideFormer")
        pg.wait_for_timeout(300)
        if not charges:
            pb.append(f"[{nom}] la formation ne se charge pas pour le secrétariat")
        mods = pg.locator("#aideRes [data-mod]").count()
        if mods < 1:
            pb.append(f"[{nom}] aucun module ouvert dans « Me former »")
        pg.click("#aideRes [data-mod='0']")
        pg.wait_for_timeout(200)
        n = pg.locator("#aideRes [data-lec]").count()
        if n != 6:
            pb.append(f"[{nom}] Premiers pas : {n} leçons au lieu de 6")
        verif = pg.evaluate("""() => AIDE_LECONS.flatMap(m => m.lecons).map(l => [l.id, !!AIDE.find(a => a.q === l.fiche),
            l.etapes.length, !!l.but, !!l.pourquoi])""")
        ctl = pg.evaluate("() => AIDE_LECONS.filter(m => m.lecons.length && !(m.controle && m.controle.length === 5)).map(m => m.titre)")
        if ctl:
            pb.append(f"[{nom}] module(s) sans contrôle de 5 questions : {ctl}")
        for i, f, e, bu, po in verif:
            if not f:
                pb.append(f"[{nom}] leçon {i} : sa fiche de l'Aide n'existe plus")
            if not (3 <= e <= 6) or not bu or not po:
                pb.append(f"[{nom}] leçon {i} : but, 3 à 6 étapes et « pourquoi » attendus")
        for j in range(n):
            pg.evaluate(f"formerLecon(0,{j})")
            pg.wait_for_timeout(150)
            t = pg.inner_text("#aideRes")
            if "But :" not in t or "Le pourquoi" not in t:
                pb.append(f"[{nom}] leçon {j + 1} : écran incomplet")
            w = pg.evaluate("document.querySelector('#aideRes').scrollWidth > document.querySelector('#aideRes').clientWidth + 2")
            if w:
                pb.append(f"[{nom}] leçon {j + 1} : déborde en largeur")
        # « Y aller et me montrer » de la leçon 4 (Affichage, visible sans connexion réelle)
        pg.evaluate("formerLecon(0,3)")
        pg.click("#aideRes [data-montrer]")
        pg.wait_for_timeout(1200)
        if not pg.locator(".visite-bulle").count():
            pb.append(f"[{nom}] « Y aller et me montrer » n'ouvre pas la visite")
        pg.keyboard.press("Escape")
        # 3. contrôle : faux, puis juste
        pg.evaluate("document.querySelector('#aidePanel').hidden = false; formerControle(0)")
        pg.click("#aideRes [data-ctrl-f] button[type=submit]")
        pg.wait_for_timeout(300)
        if "maîtrisé" in pg.inner_text("#aideRes [data-res]"):
            pb.append(f"[{nom}] un contrôle sans réponse est « maîtrisé »")
        bons = pg.evaluate("AIDE_LECONS[0].controle.map(c => c.r)")
        for k, r in enumerate(bons):
            pg.check(f"#aideRes input[name=q{k}][value='{r}']")
        pg.click("#aideRes [data-ctrl-f] button[type=submit]")
        pg.wait_for_timeout(400)
        if "maîtrisé" not in pg.inner_text("#aideRes [data-res]"):
            pb.append(f"[{nom}] le contrôle juste n'est pas « maîtrisé »")
        appels = pg.evaluate("window.__appels.filter(a => a.rpc === 'aide_progression_noter').map(a => a.a.p_lecon + ':' + a.a.p_statut)")
        if len({a.split(':')[0] for a in appels if not a.startswith('controle')}) < 6:
            pb.append(f"[{nom}] les leçons vues ne sont pas toutes envoyées à la base ({len(appels)} envois)")
        if "controle-pp:reussie" not in appels:
            pb.append(f"[{nom}] le contrôle réussi n'est pas envoyé à la base")
        # C5 : le guide imprimé contient chaque leçon et la version du site
        g = pg.evaluate("""() => { let h = ''; const o = window.open; window.open = () => ({ document: { write: x => { h += x; }, close() {} }, focus() {}, print() {} });
            formerGuide(); window.open = o; const n = AIDE_LECONS.flatMap(m => m.lecons).filter(l => h.includes(l.titre)).length;
            return [n, AIDE_LECONS.flatMap(m => m.lecons).length, h.includes('version ' + VERSION_SITE), h.includes('secours.gstf-faliarivo.ovh')]; }""")
        if g[0] != g[1] or not g[2] or not g[3]:
            pb.append(f"[{nom}] guide imprimé incomplet ({g})")
        # K4 : le guide complet, une page par écran de la couverture (D0), à l'écran et sur papier
        pg.evaluate("document.querySelector('#aidePanel').hidden = false; formerAccueil()")
        pg.wait_for_timeout(300)
        if not pg.locator("#aideRes [data-guide-complet]").count():
            pb.append(f"[{nom}] « 📘 Guide complet » absent de « Me former »")
        else:
            pg.click("#aideRes [data-guide-complet]")
            pg.wait_for_timeout(300)
            np_ = pg.locator("#aideRes [data-guide-p]").count()
            n_cov = len(json.load(open(os.path.join(RACINE, "outils", "couverture_aide.json"), encoding="utf-8"))["entrees"])
            if np_ != n_cov:
                pb.append(f"[{nom}] guide complet : {np_} pages au lieu de {n_cov} (une par écran de la couverture)")
            for k in range(np_):
                pg.evaluate(f"guideVoir({k})")
                t = pg.inner_text("#aideRes")
                if "À quoi sert cet écran" not in t or "Où le trouver" not in t or "Comment faire" not in t:
                    pb.append(f"[{nom}] guide complet, page {k + 1} : incomplète")
                    break
                if pg.evaluate("document.querySelector('#aideRes').scrollWidth > document.querySelector('#aideRes').clientWidth + 2"):
                    pb.append(f"[{nom}] guide complet, page {k + 1} : déborde en largeur")
                    break
            pg.evaluate("guideVoir(0)")
            pg.click("#aideRes [data-guide-aller]")
            pg.wait_for_timeout(400)
            if not pg.evaluate("document.querySelector('#aidePanel').hidden"):
                pb.append(f"[{nom}] guide complet : « Y aller » ne mène pas à l'écran")
            # depuis une réponse de l'Aide : « ⚙ Générer : le guide complet » (administration)
            pg.evaluate("""() => { document.querySelector('#aidePanel').hidden = false; document.querySelector('#aideQ').value = 'guide complet du site';
                document.querySelector('#aideForm').requestSubmit(); }""")
            pg.wait_for_timeout(500)
            if pg.locator('#aideRes [data-aide-gen="guide_complet"]').count():
                pg.locator('#aideRes [data-aide-gen="guide_complet"]').last.click()
                pg.wait_for_timeout(300)
                if pg.locator("#aideRes [data-guide-p]").count() != np_:
                    pb.append(f"[{nom}] « ⚙ Générer : le guide complet » n'ouvre pas le guide")
            else:
                pb.append(f"[{nom}] « guide complet du site » : pas de bouton « ⚙ Générer : le guide complet »")
            gc = pg.evaluate("""() => { let h = ''; const o = window.open; window.open = () => ({ document: { write: x => { h += x; }, close() {} }, focus() {}, print() {} });
                guideImprimer(); window.open = o; return [AIDE_GUIDE.pages.filter(p => h.includes(p.nom)).length, AIDE_GUIDE.pages.length,
                h.includes('version ' + VERSION_SITE), h.includes('Lexique'), h.includes('Index'), /<script|\\son[a-z]+=/i.test(h)]; }""")
            if gc[0] != gc[1] or not gc[2] or not gc[3] or not gc[4] or gc[5]:
                pb.append(f"[{nom}] guide complet imprimé incomplet ou avec du code ({gc})")
        # K1 : une leçon par écran de l'administration (tirée du guide complet), question, défis, épreuve chronométrée
        pg.evaluate("document.querySelector('#aidePanel').hidden = false; formerAccueil()")
        pg.wait_for_timeout(300)
        if not pg.locator("#aideRes [data-k1-acc]").count():
            pb.append(f"[{nom}] « 🧭 Maîtrise du site » absent de « Me former »")
        else:
            pg.click("#aideRes [data-k1-acc]")
            pg.wait_for_timeout(400)
            nk = pg.evaluate("k1Pages().length")
            if nk < 40 or pg.locator("#aideRes [data-k1]").count() < nk:
                pb.append(f"[{nom}] maîtrise du site : {nk} écrans, boutons incomplets")
            if pg.locator("#aideRes [data-k1-epreuve]").count() != 1:
                pb.append(f"[{nom}] maîtrise du site : pas de bouton d'épreuve")
            pg.evaluate("k1Lecon(3)")
            pg.wait_for_timeout(200)
            pg.check("#aideRes input[name=k1r][value='3']")
            pg.click("#aideRes [data-k1-q] button[type=submit]")
            pg.wait_for_timeout(400)
            if "maîtrisé" not in pg.inner_text("#aideRes [data-k1-res]"):
                pb.append(f"[{nom}] maîtrise du site : la bonne réponse n'est pas reconnue")
            pg.evaluate("k1Epreuve()")
            pg.wait_for_timeout(300)
            fs = pg.evaluate("[...document.querySelectorAll('#aideRes [data-k1-i]')].map(f => f.dataset.k1I)")
            if len(fs) != min(20, nk):
                pb.append(f"[{nom}] épreuve : {len(fs)} situations au lieu de {min(20, nk)}")
            for k, i in enumerate(fs):
                pg.check(f"#aideRes input[name=e{k}][value='{i}']")
            pg.click("#aideRes [data-k1-ep] button[type=submit]")
            pg.wait_for_timeout(400)
            if "réussie" not in pg.inner_text("#aideRes [data-k1-res]"):
                pb.append(f"[{nom}] épreuve : toutes justes mais pas réussie")
            ap = pg.evaluate("window.__appels.filter(a => a.rpc === 'aide_progression_noter').map(a => a.a.p_lecon + ':' + a.a.p_statut)")
            if "k1-epreuve:reussie" not in ap or not any(x.startswith("k1-") and x.endswith(":reussie") and x != "k1-epreuve:reussie" for x in ap):
                pb.append(f"[{nom}] maîtrise du site : progression non envoyée à la base")
        # K0 : bilan de départ proposé, jamais obligatoire ; parcours ordonné ; score noté dans la progression
        pg.evaluate("document.querySelector('#aidePanel').hidden = false; formerAccueil()")
        pg.wait_for_timeout(300)
        if not pg.locator("#aideRes [data-k0-bilan]").count():
            pb.append(f"[{nom}] bilan de départ non proposé à un compte qui ne l'a pas fait")
        else:
            pg.click("#aideRes [data-k0-bilan]")
            pg.wait_for_timeout(300)
            nq = pg.locator("#aideRes [data-k0-m]").count()
            if nq != 15:
                pb.append(f"[{nom}] bilan : {nq} questions de modules au lieu de 15")
            pg.check("#aideRes input[name=fond_b][value='0']")
            r = pg.evaluate("[...document.querySelectorAll('#aideRes [data-k0-m]')].map(f => f.dataset.k0R)")
            for k, v in enumerate(r):
                pg.check(f"#aideRes input[name=m{k}][value='{v if k == 1 else -1}']")
            pg.click("#aideRes [data-k0-f] button[type=submit]")
            pg.wait_for_timeout(600)
            t0 = pg.inner_text("#aideRes")
            if "Il reste environ" not in t0 or "déjà su" not in t0 or "à commencer en premier" not in t0:
                pb.append(f"[{nom}] parcours : ordre ou estimation absents")
            ap = pg.evaluate("window.__appels.filter(a => a.rpc === 'aide_progression_noter').map(a => a.a.p_lecon + ':' + a.a.p_statut)")
            if "k0-bilan:reussie" not in ap:
                pb.append(f"[{nom}] bilan : non noté dans la progression")
            pg.evaluate("formerAccueil()")
            pg.wait_for_timeout(300)
            if pg.locator("#aideRes [data-k0-bilan]").count():
                pb.append(f"[{nom}] bilan fait mais encore proposé")
        # Partie K : révision espacée (J+3), certificats, indicateurs, ligne de « À faire aujourd'hui »
        pg.evaluate("""() => { const k = fcCle(), d = JSON.parse(localStorage.getItem(k) || '{}'), v = new Date(Date.now() - 4 * 864e5).toISOString().slice(0, 10);
            for (const x of Object.keys(d)) d[x] = v; localStorage.setItem(k, JSON.stringify(d)); }""")
        nr = pg.evaluate("fcRevisionsDues(FORMER_P).length")
        if nr < 1:
            pb.append(f"[{nom}] révision : rien n'est dû 4 jours après un contrôle réussi")
        else:
            rep = pg.evaluate("fcRevisionsDues(FORMER_P).slice(0, 5).map(fcQuestions).map(Q => Q.map(q => q.r))")
            pg.evaluate("document.querySelector('#aidePanel').hidden = false; fcRevision()")
            pg.wait_for_timeout(400)
            for k, Q in enumerate(rep):
                for n, r in enumerate(Q):
                    pg.check(f"#aideRes input[name=f{k}_{n}][value='{r}']")
            pg.click("#aideRes [data-fc-f] button[type=submit]")
            pg.wait_for_timeout(500)
            ap = pg.evaluate("window.__appels.filter(a => a.rpc === 'aide_progression_noter').map(a => a.a.p_lecon + ':' + a.a.p_statut)")
            if not any(x.startswith("rev-") and x.endswith("-3:reussie") for x in ap):
                pb.append(f"[{nom}] révision : la réussite de J+3 n'est pas envoyée à la base")
            if pg.evaluate("fcRevisionsDues(FORMER_P).length") >= nr and nr <= 5:
                pb.append(f"[{nom}] révision : la révision réussie reste due")
        pg.evaluate("fcCertificats()")
        pg.wait_for_timeout(400)
        t = pg.inner_text("#aideRes").lower()
        if "mes certificats" not in t or "premiers pas" not in t or "mes indicateurs" not in t or "niveaux certifiés" not in t:
            pb.append(f"[{nom}] certificats : écran incomplet")
        ce = pg.evaluate("""() => { let h = ''; const o = window.open; window.open = () => ({ document: { write: x => { h += x; }, close() {} }, focus() {}, print() {} });
            document.querySelector('#aideRes [data-fc-imp]').click(); window.open = o; return [h.includes('Visa du Père Préfet'), h.includes('Premiers pas'), /<script/i.test(h)]; }""")
        if not ce[0] or not ce[1] or ce[2]:
            pb.append(f"[{nom}] certificats : impression incomplète ({ce})")
        pg.evaluate("""() => { const k = fcCle(), d = JSON.parse(localStorage.getItem(k) || '{}'); d['controle-pp'] = new Date(Date.now() - 11 * 864e5).toISOString().slice(0, 10); localStorage.setItem(k, JSON.stringify(d)); }""")
        lf = pg.evaluate("async () => { const c = document.createElement('div'); await formationLigneAFaire(c); return c.innerText; }")
        if "Révisions de formation" not in lf:
            pb.append(f"[{nom}] « À faire aujourd'hui » : pas de ligne de révision ({lf[:80]})")
        # K2 bis, règles 6 et 7 : « refais la même » propose les derniers documents ; le document de la saison dans la liste du jour
        pg.evaluate("""() => { document.querySelector('#aidePanel').hidden = false; document.querySelector('#aideQ').value = 'Refais l’attestation de RAKOTO Jean';
            document.querySelector('#aideForm').requestSubmit(); }""")
        pg.wait_for_timeout(600)
        if pg.locator('#aideRes [data-aide-gen="att"]').count():
            pg.locator('#aideRes [data-aide-gen="att"]').last.click()
            pg.wait_for_timeout(800)
            pg.evaluate("aideOuvrir()")
            pg.wait_for_timeout(400)
            pg.evaluate("""() => { document.querySelector('#aideQ').value = 'refais la meme attestation'; document.querySelector('#aideForm').requestSubmit(); }""")
            pg.wait_for_timeout(1200)
            if not pg.locator("#aideRes [data-docs-refaire] [data-docs-i]").count():
                pb.append(f"[{nom}] « refais la même » : pas de proposition du dernier document")
        else:
            pb.append(f"[{nom}] « Refais l’attestation de… » : pas de bouton « ⚙ Générer : attestation »")
        sa = pg.evaluate("""() => { const D = Date; window.Date = class extends D { constructor(...a) { return a.length ? new D(...a) : new D(2026, 10, 20); } };
            const c = document.createElement('div'); try { docSaisonLigneAFaire(c); } finally { window.Date = D; } return c.innerText; }""")
        if "Carte de vœux de Noël" not in sa:
            pb.append(f"[{nom}] document de la saison : rien en novembre ({sa[:60]})")
        # Partie K (v880) : le Père Préfet voit les certificats de chaque personne (fichier 277) ; personne d'autre
        if pg.locator("#aideRes [data-fc-equipe]").count() or pg.evaluate("formerAccueil().then(() => !!document.querySelector('#aideRes [data-fc-equipe]'))"):
            pb.append(f"[{nom}] le secrétariat voit « Certificats de l’équipe »")
        pg.evaluate("""() => { window.__PROFIL_AVANT = state.profil; state.profil = {type:'enseignant',role:'prefet',id:'p1',email:'prefet@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'};
            window.__FORM_SUIVI = [{email:'essai.secr@gstf-faliarivo.ovh'}];
            window.__FORM_DETAIL = [{lecon_id:'controle-pp',statut:'reussie',score:5,le:'2026-11-01T10:00:00Z'},{lecon_id:'pp1',statut:'vue'}]; }""")
        pg.evaluate("document.querySelector('#aidePanel').hidden = false; formerAccueil()")
        pg.wait_for_timeout(400)
        if not pg.locator("#aideRes [data-fc-equipe]").count():
            pb.append(f"[{nom}] le Père Préfet ne voit pas « Certificats de l’équipe »")
        else:
            pg.evaluate("document.querySelector('#aideRes [data-fc-equipe]').click()")
            pg.wait_for_timeout(600)
            te = pg.inner_text("#aideRes")
            if "essai.secr@gstf-faliarivo.ovh" not in te or "nov. 2026" not in te or "Niveaux certifiés" not in te:
                pb.append(f"[{nom}] certificats de l'équipe : tableau incomplet ({te[:80]})")
            ap = pg.evaluate("window.__appels.filter(a => a.rpc === 'formation_detail').map(a => a.a.p_email)")
            if "essai.secr@gstf-faliarivo.ovh" not in ap:
                pb.append(f"[{nom}] certificats de l'équipe : formation_detail non appelée")
            pg.evaluate("window.__FORM_ERR = 'function formation_detail does not exist'; fcEquipeVoir('essai.secr@gstf-faliarivo.ovh')")
            pg.wait_for_timeout(400)
            if "fichier 277" not in pg.inner_text("#aideRes"):
                pb.append(f"[{nom}] certificats de l'équipe : pas de message sans le fichier 277")
        pg.evaluate("() => { state.profil = window.__PROFIL_AVANT; window.__FORM_ERR = null; }")
        # 4. après rechargement : la progression reste
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        connecter(pg, SECR)
        ouvrir_aide(pg)
        pg.click("#aideFormer")
        pg.wait_for_timeout(300)
        t = pg.inner_text("#aideRes")
        if "6 / 6 leçons vues" not in t or "maîtrisé" not in t:
            pb.append(f"[{nom}] la progression n'est pas gardée après rechargement")
        pg.screenshot(path=os.path.join(RACINE, "captures", f"former-{nom}.png")) if os.path.isdir(os.path.join(RACINE, "captures")) else None
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


_g = subprocess.run([sys.executable, os.path.join(RACINE, "outils", "construire_guide.py"), RACINE, "--verifier"], capture_output=True, text=True)
if _g.returncode:
    pb.append((_g.stdout + _g.stderr).strip()[:300])
try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## « 🎓 Me former » (C1, Premiers pas)", ""]
lignes.append("- ✅ secrétariat : 6 leçons, visite, contrôle, progression gardée, guide imprimé complet, guide complet (une page par écran, à jour), maîtrise du site (leçon par écran, épreuve), bilan de départ et parcours, révision espacée, certificats et indicateurs, documents à refaire et de la saison, certificats de l’équipe pour le Père Préfet ; étudiant et visiteur sans bouton ni formation téléchargée (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
