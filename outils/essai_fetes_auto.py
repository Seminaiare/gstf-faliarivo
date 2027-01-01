#!/usr/bin/env python3
"""GSTF · Garde-fou : la page « Fêtes » se met à jour seule (fausse base, rien ne sort vers Internet).

À des dates choisies (heure de Madagascar) : Noël paraît de l'Avent au Baptême du Seigneur avec les bonnes années, puis se cache ;
le lendemain de la fête patronale, l'édition suivante (dernier dimanche d'octobre) est annoncée sans l'ancien programme ;
« Non » rend tout à la main ; l'administration voit l'état, prépare l'édition suivante et rien n'est écrit sans « Enregistrer ».
Usage : python3 outils/essai_fetes_auto.py [dossier du dépôt] [dossier des captures]"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAPT = sys.argv[2] if len(sys.argv) > 2 else ""
FAUSSE = open(os.path.join(R, "outils/fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=R))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_address[1]}"
fautes, vus = [], 0


def ouvrir(b, jour, regl=None, l=1240):
    pg = b.new_page(viewport={"width": l, "height": 900}, service_workers="block")
    pg.err = []
    pg.on("pageerror", lambda e: pg.err.append(str(e)[:200]))
    pg.add_init_script(f"window.__HORLOGE_ESSAI='{jour}';" + FAUSSE + "try{localStorage.setItem('gstf-visite-admin','1')}catch(e){}")
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.fulfill(status=204, body=""))
    pg.goto(BASE + "/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(1500)
    if regl: pg.evaluate("async v => { await sb.from('reglages').upsert({cle:'fetes',valeur:v}); window.__appels.length = 0; }", regl)
    return pg


def page(b, jour, regl=None, l=1240, nom=""):
    pg = ouvrir(b, jour, regl, l)
    pg.evaluate("() => showTab('fetes')"); pg.wait_for_timeout(1500)
    t = pg.evaluate("() => document.querySelector('#fetesApp').textContent")
    if pg.evaluate("() => document.documentElement.scrollWidth > innerWidth + 1"): fautes.append(f"{jour} : la page déborde en largeur")
    if pg.err: fautes.append(f"{jour} : erreur {pg.err[0]}")
    if CAPT and nom: os.makedirs(CAPT, exist_ok=True); pg.locator("#fetesApp").screenshot(path=os.path.join(CAPT, nom + ".png"))
    pg.close(); return t


def voir(quoi, t, oui=(), non=()):
    global vus
    for x in oui:
        vus += 1
        if x not in t: fautes.append(f"{quoi} : « {x} » manque")
    for x in non:
        vus += 1
        if x in t: fautes.append(f"{quoi} : « {x} » ne devrait pas paraître")


with sync_playwright() as p:
    b = p.chromium.launch()
    N, F27, F28 = "Joyeux Noël", "Dimanche 31 octobre 2027", "Dimanche 29 octobre 2028"
    voir("10 janvier 2027 (Baptême)", page(b, "2027-01-10T09:00:00Z"), [N, "Noël 2026", "2027", F27], ["Noël 2027"])
    voir("11 janvier 2027, 0 h 30 à Madagascar", page(b, "2027-01-10T21:30:00Z", nom="apres_noel"), [F27, "9 h 30"], [N, "Répondre à l’invitation"])
    voir("invitation publiée", page(b, "2027-10-01T09:00:00Z", {"fp_carte": "oui"}, nom="invitation"), [F27, "Répondre à l’invitation"], [N])
    voir("invitation publiée, lendemain de la fête", page(b, "2027-11-01T09:00:00Z", {"fp_carte": "oui"}), [F28, "Programme à venir."], ["Répondre à l’invitation"])
    pg = ouvrir(b, "2027-09-01T09:00:00Z"); pg.goto(BASE + "/index.html?e=1#reponse=abcd-2345", wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
    voir("lien de l’email, invitation pas publiée", pg.evaluate("() => { const d = document.querySelector('#fnRepDlg'); return d && d.open ? d.innerText : ''; }"), ["Répondre à l’invitation"])
    if pg.locator("[data-fn-repondre]").count(): fautes.append("lien de l’email : le bouton paraît alors que l’invitation n’est pas publiée")
    pg.close()
    voir("jour de la fête", page(b, "2027-10-31T09:00:00Z"), [F27, "sainte messe"], [N, "à venir"])
    voir("lendemain de la fête", page(b, "2027-11-01T09:00:00Z", nom="lendemain"), [F28, "Fête patronale 2028", "Programme à venir."], [F27, "sainte messe", "9 h 30", "Répondre à l’invitation", N])
    voir("27 novembre 2027", page(b, "2027-11-27T09:00:00Z"), [F28], [N])
    voir("1er dimanche de l’Avent 2027", page(b, "2027-11-28T09:00:00Z", nom="avent"), [N, "Noël 2027", "2028", F28], ["Noël 2026", "2026"])
    voir("2 janvier 2028", page(b, "2028-01-02T09:00:00Z", l=390), [N, "Noël 2027"], ["Noël 2028"])
    voir("Avent 2030, réglages de 2026", page(b, "2030-12-02T09:00:00Z"), [N, "Noël 2030", "2031", "Dimanche 26 octobre 2031"], ["2026", "2027"])
    voir("date choisie à la main, pas passée", page(b, "2027-06-01T09:00:00Z", {"fp_date": "2027-10-24"}), ["Dimanche 24 octobre 2027"], [F27])
    voir("date à la main, lendemain", page(b, "2027-10-25T09:00:00Z", {"fp_date": "2027-10-24"}), [F28], [F27])
    voir("automatique sur Non", page(b, "2027-11-01T09:00:00Z", {"fetes_auto": "non"}), [N, "Noël 2026", F27])
    voir("Noël refusé par le réglage", page(b, "2027-12-20T09:00:00Z", {"noel_afficher": "non"}), [F28], [N])
    # administration
    pg = ouvrir(b, "2027-11-10T09:00:00Z", {"fp_participation": "20 000 Ar"})
    pg.evaluate("async () => { await chargerMorceau('membre'); state.profil = {type:'enseignant',role:'prefet',id:1,nom:'ESSAI',prenoms:'Préfet'}; showTab('admin'); document.querySelector('[data-adm=\"fetes\"]').click(); }")
    pg.wait_for_timeout(2500)
    val = lambda k: pg.evaluate("k => document.querySelector(`[data-fn=\"${k}\"]`).value", k)
    voir("administration, état", pg.inner_text("#fnAuto"), ["28 novembre 2027", "29 octobre 2028", "programme à venir"])
    voir("administration, Noël prêt", val("noel_annee") + " " + val("noel_nouvel_an"), ["Noël 2027", "2028"])
    voir("administration, fête gardée", val("fp_date") + val("fp_participation"), ["2027-10-31", "20 000 Ar"])
    pg.evaluate("() => document.querySelector('#fnAnnee').click()"); voir("bouton d’année", val("noel_annee"), ["Noël 2027"])
    pg.evaluate("() => document.querySelector('#fnSuite').click()"); voir("édition préparée", val("fp_date") + val("fp_titre") + val("fp_programme"), ["2028-10-29", "2028", "sainte messe"])
    ecrits = lambda: pg.evaluate("() => window.__appels.filter(x => x.table === 'reglages').length")
    if ecrits(): fautes.append("administration : un réglage a été écrit sans « Enregistrer »")
    pg.evaluate("() => document.querySelector('#fnSauver').click()"); pg.wait_for_timeout(600)
    if ecrits() != 1: fautes.append("administration : « Enregistrer » n’écrit pas une fois")
    voir("après enregistrement", pg.inner_text("#fnAuto"), ["29 octobre 2028"], ["programme à venir"])
    if pg.is_visible("#fnSuite"): fautes.append("administration : le bouton de préparation reste après l’enregistrement")
    if pg.err: fautes.append("administration : erreur " + pg.err[0])
    if CAPT: pg.locator("#fnAuto").screenshot(path=os.path.join(CAPT, "admin.png"))
    b.close()
srv.shutdown()
print("## Fêtes : mise à jour automatique\n\n" + ("\n".join("- ❌ " + x for x in fautes) if fautes else f"- ✅ {vus} contrôles : Noël en son temps, années justes, fête patronale suivante, réglage à la main, administration."))
sys.exit(1 if fautes else 0)
