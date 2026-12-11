#!/usr/bin/env python3
"""GSTF · Garde-fou : Administration › Demandes d’inscription (11 décembre 2026, v976).

Le site est servi en local avec la FAUSSE base (noms inventés) ; rien n'est lu ni écrit dans la vraie base.

  A. Seules les demandes « en attente » s’affichent ; une demande acceptée ou refusée n’est plus dans la liste.
     « Voir les demandes déjà traitées » les montre, puis « Masquer » les cache de nouveau.
  B. Une nouvelle demande d’une personne déjà acceptée (même email, même téléphone ou même nom), même si cette
     personne a été retirée ensuite, est classée doublon tout de suite et disparaît ; les autres demandes restent.
  C. Refuser une demande la fait disparaître aussitôt.
Usage : python3 outils/essai_demandes.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

DONNEES = r"""async () => {
  state.profil = {type: 'enseignant', role: 'admin', id: 'ad', email: 'admin@exemple.invalid', nom: 'ESSAI Admin', prenoms: ''};
  const d = (j, h) => '2026-12-' + j + 'T' + h + ':00:00';
  window.__DB.demandes_inscription = [
    {id: 11, nom: 'RAESSAI', prenoms: 'Jean', email: 'jean.essai@exemple.invalid', telephone: '+261 34 00 000 01', annee: 2, statut: 'acceptee', etudiant_id: 990, recu_le: d('10', '15'), fichiers: []},
    {id: 12, nom: 'RAESSAI', prenoms: 'Jean', email: 'JEAN.essai@exemple.invalid ', telephone: '034 00 000 01', annee: 2, statut: 'en_attente', recu_le: d('11', '17'), fichiers: []},
    {id: 21, nom: 'ANDRIESSAI', prenoms: 'Paul', email: 'paul.essai@exemple.invalid', telephone: '+261 33 11 111 11', annee: 1, statut: 'en_attente', recu_le: d('11', '16'), fichiers: []},
    {id: 31, nom: 'SOAESSAI', prenoms: 'Marc', email: 'marc.essai@exemple.invalid', telephone: '+261 32 22 222 22', annee: 1, statut: 'en_attente', recu_le: d('11', '14'), fichiers: []},
    {id: 41, nom: 'HERYESSAI', prenoms: 'Luc', email: 'luc.essai@exemple.invalid', telephone: '+261 32 33 333 33', annee: 3, statut: 'refusee', recu_le: d('09', '10'), fichiers: []}];
  window.confirm = () => true; window.prompt = () => 'essai';
  showTab('admin'); try { await showAdm('demandes') } catch (e) {}
  await renderAdminDemandes();
  return true;
}"""

LISTE = "() => [...document.querySelectorAll('#adm-demandes [data-dem]')].map((x) => x.dataset.dem).sort()"


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1280, "height": 900}, service_workers="block")
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        try:
            pg.evaluate("async () => { try { await chargerEspace() } catch (e) {} }")
            pg.evaluate(DONNEES)
            pg.wait_for_timeout(400)
            l = pg.evaluate(LISTE)
            st = pg.evaluate("() => Object.fromEntries(window.__DB.demandes_inscription.map((x) => [x.id, x.statut]))")
            if l != ["21", "31"]:
                pb.append(f"A/B. liste affichée {l} (attendu : 21 et 31 seulement)")
            else:
                vus.append("liste : seulement les demandes en attente (acceptée, refusée et doublon cachés)")
            if st != {"11": "acceptee", "12": "refusee", "21": "en_attente", "31": "en_attente", "41": "refusee"}:
                pb.append(f"B. statuts après chargement {st} (12 doit être classée doublon, 21 et 31 rester en attente)")
            else:
                vus.append("demande d’une personne déjà acceptée (email en majuscules, téléphone écrit autrement) : classée doublon aussitôt")
            n = pg.evaluate("() => (window.__DB.demandes_inscription.find((x) => x.id === 12) || {}).note_admin || ''")
            if "Doublon" not in n:
                pb.append(f"B. note du doublon absente : « {n} »")
            c = pg.evaluate("() => document.querySelector('#admDemCount').textContent.trim()")
            if c != "(2)":
                pb.append(f"A. compteur de l’onglet « {c} » (attendu (2))")
            pg.evaluate("() => document.querySelector('#demTout').click()")
            pg.wait_for_timeout(600)
            l2 = pg.evaluate(LISTE)
            if l2 != ["11", "12", "21", "31", "41"]:
                pb.append(f"A. « Voir les demandes déjà traitées » montre {l2}")
            else:
                vus.append("« Voir les demandes déjà traitées » : toutes visibles ; « Masquer » : de nouveau cachées")
            pg.evaluate("() => document.querySelector('#demTout').click()")
            pg.wait_for_timeout(600)
            if pg.evaluate(LISTE) != ["21", "31"]:
                pb.append(f"A. « Masquer » laisse {pg.evaluate(LISTE)}")
            pg.evaluate("() => document.querySelector('#adm-demandes [data-dem=\"31\"] .dem-no').click()")
            for _ in range(40):
                if pg.evaluate(LISTE) == ["21"]:
                    break
                pg.wait_for_timeout(100)
            if pg.evaluate(LISTE) != ["21"]:
                pb.append(f"C. après « Refuser » 31, la liste montre {pg.evaluate(LISTE)}")
            else:
                vus.append("« Refuser » : la demande disparaît aussitôt")
        except Exception as e:
            pb.append(f"essai interrompu : {str(e)[:200]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## Demandes d’inscription (seulement celles en attente, doublons classés aussitôt)", ""]
lignes.append("- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
lignes += ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
