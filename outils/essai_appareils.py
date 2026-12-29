#!/usr/bin/env python3
"""GSTF · v1154 : connexion par le nom depuis un appareil déjà utilisé (vraie page, fausse base ; SQL 373 imité).
  - l'appareil d'un étudiant est retenu une fois connecté, une seule demande par 60 jours ; jamais pour un professeur ni un appareil prêté ;
  - à la connexion suivante, son numéro part avec le nom ; pas avec « Ce téléphone n'est pas à moi » ;
  - base sans le SQL 373 : la connexion marche comme avant ; « Trop d'essais » dit d'écrire l'identifiant, et l'identifiant passe.
Usage : python3 outils/essai_appareils.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "."); pb = []
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=R)); threading.Thread(target=S.serve_forever, daemon=True).start(); BASE = f"http://127.0.0.1:{S.server_port}"
def verifier(c, t):
    if not c: pb.append(t)
IMITER = """() => { window.__J = []; window.__M = {sql: true, bloque: false, connus: []};
  const avant = sb.rpc; sb.rpc = (n, a) => {
    if (n === 'appareil_retenir') { __J.push([n, a]); if (!__M.sql) return Promise.resolve({data: null, error: {message: 'Could not find the function public.appareil_retenir'}}); if (__M.plus_tard) return Promise.resolve({data: null, error: null}); __M.connus.push(a.p_appareil); return Promise.resolve({data: true, error: null}); }
    if (n === 'identifiant_verifie') { __J.push([n, a]);
      if ('p_appareil' in a && !__M.sql) return Promise.resolve({data: null, error: {message: 'Could not find the function public.identifiant_verifie(p_appareil, p_mdp, p_saisi) in the schema cache'}});
      if (__M.bloque && !__M.connus.includes(a.p_appareil)) return Promise.resolve({data: null, error: {message: 'trop_essais', hint: 'Beaucoup d’essais'}});
      return Promise.resolve({data: a.p_mdp === 'bon' ? 'rakoto@gstf-faliarivo.ovh' : null, error: null}); }
    return avant(n, a); };
  sb.auth.signInWithPassword = async (a) => { __J.push(['entree', a.email]); return {data: {}, error: null}; };
  window.deuxiemeCodeSiBesoin = async () => true; window.afterAuthChange = async () => { __J.push(['connecte']); }; }"""
PROFIL = "(p) => { APPAREIL_RETENU = false; state.profil = p; appareilRetenir(); }"
with sync_playwright() as p:
    b = p.chromium.launch()
    for largeur in (390, 1280):
        n = f"[{largeur}] "
        pg = b.new_context(viewport={"width": largeur, "height": 800}, service_workers="block").new_page(); pg.on("pageerror", lambda e: pb.append(n + "erreur de page : " + str(e)[:200]))
        pg.add_init_script(FAUSSE); pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.fulfill(status=204, body=""))
        pg.goto(BASE + "/index.html", wait_until="domcontentloaded"); pg.wait_for_function("typeof chargerMorceau === 'function' && document.querySelector('[data-login=etudiant] form')"); pg.wait_for_timeout(1500)
        pg.evaluate("async () => { await chargerMorceau('membre') }"); pg.evaluate(IMITER)
        J = lambda: pg.evaluate("window.__J.splice(0)")
        def connecter(nom, mdp="bon", prete=False, qui="etudiant"):
            J(); pg.evaluate("""([q, n, m, x]) => { const e = document.querySelector(`[data-login=${q}]`); e.querySelector('.lg-email').value = n; e.querySelector('.lg-pass').value = m; e.querySelector('.lg-pret').checked = x; e.querySelector('form').requestSubmit(); }""", [qui, nom, mdp, prete]); pg.wait_for_timeout(350)
            return J(), pg.evaluate("q => { const x = document.querySelector(`[data-login=${q}] .lg-err`); return x.hidden ? '' : x.textContent; }", qui)
        entre = lambda j: ["entree", "rakoto@gstf-faliarivo.ovh"] in j
        ETU = {"type": "etudiant", "id": 7, "nom": "RAKOTO", "prenoms": "Jean", "annee": 1}
        # appareil neuf : rien n'est envoyé ni créé avant la première connexion
        pg.evaluate("localStorage.removeItem('gstf-appareil')")
        j, err = connecter("Rakoto"); verifier(entre(j) and "p_appareil" not in j[0][1] and pg.evaluate("localStorage.getItem('gstf-appareil')") is None, n + f"appareil neuf : {j} {err}")
        pg.evaluate("__M.bloque = true"); j, err = connecter("Rakoto"); verifier(not entre(j) and "à la place de votre nom" in err and "@gstf-faliarivo.ovh" in err, n + f"message « Trop d’essais » : {j} {err}")
        j, err = connecter("rakoto@gstf-faliarivo.ovh"); verifier(entre(j) and all(x[0] != "identifiant_verifie" for x in j), n + f"l’identifiant ne passe pas pendant l’attaque : {j} {err}")
        # jamais retenu : appareil prêté, professeur
        pg.evaluate("sessionStorage.setItem('gstf-pas-a-moi', '1')"); pg.evaluate(PROFIL, ETU); pg.wait_for_timeout(150); verifier(not J(), n + "appareil prêté retenu"); pg.evaluate("sessionStorage.removeItem('gstf-pas-a-moi')")
        pg.evaluate(PROFIL, {"type": "enseignant", "id": "x", "nom": "P. ESSAI"}); pg.wait_for_timeout(150); verifier(not [x for x in J() if x[0] == "appareil_retenir"], n + "appareil d’un professeur retenu")
        # limite atteinte dans la base : redemandé à la prochaine ouverture
        pg.evaluate("__M.plus_tard = true"); pg.evaluate(PROFIL, ETU); pg.wait_for_timeout(150); verifier(len(J()) == 1 and pg.evaluate("localStorage.getItem('gstf-appareil-retenu-etudiant-7')") is None, n + "refus passager pris pour un accord"); pg.evaluate("__M.plus_tard = false")
        # étudiant : retenu une fois
        pg.evaluate(PROFIL, ETU); pg.wait_for_timeout(150); j = J(); num = pg.evaluate("localStorage.getItem('gstf-appareil')"); verifier(len(j) == 1 and j[0] == ["appareil_retenir", {"p_appareil": num}] and len(num) >= 32, n + f"appareil non retenu : {j}")
        pg.evaluate(PROFIL, ETU); pg.wait_for_timeout(150); verifier(not J(), n + "demande répétée avant 60 jours")
        pg.evaluate("localStorage.setItem('gstf-appareil-retenu-etudiant-7', String(Date.now() - 61 * 864e5))"); pg.evaluate(PROFIL, ETU); pg.wait_for_timeout(150); verifier(len(J()) == 1, n + "pas renouvelé après 60 jours")
        # pendant l'attaque
        pg.evaluate("state.profil = null"); j, err = connecter("Rakoto"); verifier(entre(j) and j[0][1].get("p_appareil") == num and not err, n + f"appareil connu bloqué pendant l’attaque : {j} {err}")
        j, err = connecter("Rakoto", prete=True); verifier(not entre(j) and "p_appareil" not in j[0][1], n + f"numéro envoyé avec « pas à moi » : {j}"); pg.evaluate("sessionStorage.removeItem('gstf-pas-a-moi'); localStorage.removeItem('gstf-nettoyer')")
        # base sans le SQL 373
        pg.evaluate("__M.sql = false; __M.bloque = false"); j, err = connecter("Rakoto"); verifier(entre(j) and [x[0] for x in j].count("identifiant_verifie") == 2 and "p_appareil" not in j[1][1], n + f"sans le SQL 373 : {j} {err}")
        j, err = connecter("Rakoto", "faux"); verifier(not entre(j) and "mot de passe incorrect" in err, n + f"mauvais mot de passe : {err}")
        # vieux navigateur sans randomUUID : numéro solide quand même
        verifier(pg.evaluate("(() => { localStorage.removeItem('gstf-appareil'); Object.defineProperty(crypto, 'randomUUID', {value: undefined, configurable: true}); return /^[0-9a-f]{32}$/.test(appareilId()); })()"), n + "numéro trop faible sur un vieux navigateur")
    b.close()
verifier('chargerMorceau("membre").then(()=>appareilRetenir())' in open(os.path.join(R, "app.js"), encoding="utf-8").read(), "app.js ne retient plus l’appareil après la connexion")
if pb: print("essai_appareils : ÉCHEC"); [print("  ❌", x) for x in dict.fromkeys(pb)]; sys.exit(1)
print("essai_appareils : tout est en ordre (retenu une fois, reconnu pendant une attaque, jamais sur un appareil prêté, base sans le SQL 373)")
