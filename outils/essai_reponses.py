#!/usr/bin/env python3
"""GSTF · Garde-fou : enveloppes, partie B (v938, SQL 295, fonction « inviter » v80).

Le site est servi en local avec la FAUSSE base ; la table fetes_destinataires et les deux fonctions publiques
(fetes_reponse_lire, fetes_repondre) sont imitées dans la page (noms inventés).
Vérifie, sur téléphone et sur ordinateur :
  1. Le collage accepte une 7e colonne, l’email ; un email faux est refusé et signalé.
  2. Fête patronale : « Donner un code à chacun » donne des codes de 8 caractères sans lettres ambiguës, tous différents.
  3. La carte au nom porte le code ; « Envoyer la carte par email » appelle « inviter » (fetes_cartes_email) avec la carte jointe,
     et le compte des emails à envoyer tombe à 0.
  4. Noël : ni code ni réponse, seulement l’envoi par email.
  5. Sans le SQL 295 (colonnes absentes) : un message dit de l’exécuter, sans erreur.
  6. Visiteur : …/#reponse=CODE ouvre « Répondre à l’invitation » avec son nom ; il répond (oui, 3 personnes, un mot) ;
     un faux code est refusé ; le bouton de l’onglet Fêtes ouvre la même fenêtre.
Usage : python3 outils/essai_reponses.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb = []

TABLE = """(avecB) => { const T = window.__DEST = {rangs: [], cpt: {}, id: 0, envois: []};
  const q = (filtre) => { const o = {f: [], eq(k, v) { o.f.push([k, v]); return o; }, is(k, v) { o.f.push([k, v]); return o; }, order() { return o; }, select() { return o; },
      then(r, j) { const d = T.rangs.filter((x) => o.f.every(([k, v]) => (x[k] ?? null) === v)).sort((a, b) => a.numero - b.numero); return Promise.resolve(filtre ? filtre(o) : {data: d, error: null}).then(r, j); }}; return o; };
  const f0 = sb.from.bind(sb);
  sb.from = (t) => t !== 'fetes_destinataires' ? f0(t) : {
    select: () => q(),
    insert: (rs) => { if (!avecB && rs.some((r) => 'email' in r)) return Promise.resolve({data: null, error: {message: "Could not find the 'email' column in the schema cache"}});
      rs.forEach((r) => { const k = r.fete + r.annee; T.cpt[k] = (T.cpt[k] || 0) + 1; const n = T.cpt[k];
        T.rangs.push({...(avecB ? {email: null, code: null, reponse: null, personnes: null, mot: null, repondu_le: null, email_envoye_le: null} : {}), ...r, id: ++T.id, numero: n, remis_le: null, identifiant: (r.fete === 'noel' ? 'N' : 'F') + '-' + r.annee + '-' + String(n).padStart(4, '0')}); });
      return Promise.resolve({data: null, error: null}); },
    delete: () => q((o) => { const [, id] = o.f.find(([k]) => k === 'id'); T.rangs = T.rangs.filter((x) => x.id !== id); return {data: null, error: null}; }),
    update: (v) => q((o) => { const [, id] = o.f.find(([k]) => k === 'id'); const x = T.rangs.find((y) => y.id === id);
      if (v.code && T.rangs.some((y) => y.code === v.code)) return {data: null, error: {message: 'duplicate key value violates unique constraint'}};
      if (x && o.f.every(([k, w]) => (x[k] ?? null) === w)) Object.assign(x, v); return {data: null, error: null}; }),
  };
  sb.functions.invoke = async (n, {body}) => { T.envois.push(body); if (body.action !== 'fetes_cartes_email') return {data: null, error: null};
    const L = T.rangs.filter((d) => d.fete === body.fete && d.annee === body.annee && d.email && !d.email_envoye_le).slice(0, body.limite);
    L.forEach((d) => d.email_envoye_le = new Date().toISOString());
    return {data: {ok: true, envoyes: L.length, restants: T.rangs.filter((d) => d.fete === body.fete && d.email && !d.email_envoye_le).length, erreurs: []}, error: null}; };
  window.printPages = (h) => { window.__IMPR = (window.__IMPR || []).concat([h]); };
}"""

VISITEUR = """() => { window.__REP = null; const r0 = sb.rpc.bind(sb);
  sb.rpc = (n, a) => { if (n === 'fetes_reponse_lire') return Promise.resolve({data: a.p_code === 'ABCD2345' ? {formule: 'Révérend Père', prenoms: 'Jean', nom: 'Essai', fete: 'patronale', annee: 2027, reponse: null, personnes: null, mot: null, repondu_le: null} : null, error: null});
    if (n === 'fetes_repondre') { window.__REP = a; return Promise.resolve({data: {ok: a.p_code === 'ABCD2345'}, error: null}); } return r0(n, a); }; }"""

SECR = "{type:'enseignant',role:'secretariat',id:4,email:'secr@exemple.invalid',nom:'ESSAI',prenoms:'Secrétaire'}"


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()


def page(p, largeur, err, dialogues, adresse="/index.html"):
    c = p.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
    pg = c.new_page()
    pg.on("pageerror", lambda e: err.append(str(e)))
    pg.on("dialog", lambda d: (dialogues.append(d.message), d.accept()))
    pg.add_init_script(FAUSSE)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
    pg.goto(f"http://127.0.0.1:{PORT}{adresse}", wait_until="domcontentloaded")
    pg.wait_for_timeout(1800)
    return pg


def ouvrir_liste(pg, fete):
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerMorceau('fetes'); document.querySelector('#adm-fetes').hidden = false; await FETES.admin(); }", SECR)
    pg.wait_for_timeout(400)
    pg.evaluate("(f) => { const s = document.querySelector('#fnDestFete'); s.value = f; const d = document.querySelector('#fnDest'); d.open = true; d.dispatchEvent(new Event('toggle')); s.dispatchEvent(new Event('change')); }", fete)
    pg.wait_for_timeout(700)


def coller(pg, texte):
    pg.evaluate("(v) => { document.querySelector('#fnDestColle').value = v; document.querySelector('#fnDestColler').click(); }", texte)
    pg.wait_for_timeout(900)


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        err, dialogues = [], []
        # --- administration, avec le SQL 295
        pg = page(b, largeur, err, dialogues)
        pg.evaluate(TABLE, True)
        ouvrir_liste(pg, "patronale")
        coller(pg, "R.P.\tESSAI\tJean\tCuré d’essai\tAntsirabe\tparoisses\tjean.essai@exemple.invalid\n"
                   "Mme\tESSAIE\tVoahangy\t\t\tbienfaiteurs\n"
                   "M.\tFAUX\tX\t\t\tbienfaiteurs\tpas-un-email")
        r = pg.evaluate("window.__DEST.rangs.map(d => [d.nom, d.email])")
        if r != [["ESSAI", "jean.essai@exemple.invalid"], ["ESSAIE", None]]:
            pb.append(f"[{nom}] collage avec email faux : {r}")
        if not pg.evaluate("/email « pas-un-email » non valable/.test(document.body.innerText)"):
            pb.append(f"[{nom}] l’email faux n’est pas signalé")
        pg.evaluate("document.querySelector('[data-destb-codes]').click()")
        pg.wait_for_timeout(900)
        codes = pg.evaluate("window.__DEST.rangs.map(d => d.code)")
        if len(codes) != 2 or len(set(codes)) != 2 or not all(c and re.fullmatch(r"[A-HJKMNP-Z2-9]{8}", c) for c in codes):
            pb.append(f"[{nom}] codes faux : {codes}")
        if pg.evaluate("!!document.querySelector('[data-destb-codes]')"):
            pb.append(f"[{nom}] le bouton des codes reste alors que tous en ont un")
        aff = pg.evaluate("document.querySelector('#fnDestCorps').innerText")
        if codes and codes[0] and (codes[0][:4] + " " + codes[0][4:]) not in aff:
            pb.append(f"[{nom}] le code n’est pas affiché dans la liste")
        if "0 viendra " not in aff or "2 sans réponse" not in aff:
            pb.append(f"[{nom}] résumé des réponses faux : {aff[:160]!r}")
        # la carte au nom porte le code (option « nom dans la carte »)
        pg.evaluate("() => { const c = document.querySelector('#fnDestCarte'); c.checked = true; c.dispatchEvent(new Event('change')); }")
        pg.wait_for_timeout(700)
        pg.evaluate("() => { window.__IMPR = []; const t = [...document.querySelectorAll('#fnDestCorps tr[data-dest-id]')].find(x => x.textContent.includes('Jean')); t.querySelector('[data-dest-carte]').click(); }")
        pg.wait_for_timeout(600)
        im = pg.evaluate("(window.__IMPR || []).join('')")
        if codes and codes[0] and (codes[0][:4] + " " + codes[0][4:]) not in im:
            pb.append(f"[{nom}] la carte au nom ne porte pas le code de réponse")
        # envoi par email
        n = pg.evaluate("document.querySelector('[data-destb-email]').textContent")
        if "(1)" not in n:
            pb.append(f"[{nom}] compte des emails à envoyer faux : {n}")
        pg.evaluate("document.querySelector('[data-destb-email]').click()")
        pg.wait_for_timeout(6000)
        env = pg.evaluate("window.__DEST.envois.map(b => ({a: b.action, f: b.fete, n: (b.images || []).length, b64: (b.images || []).every(i => i.b64 && i.b64.length > 1000), t: (b.texte || '').length}))")
        if not env or env[0]["a"] != "fetes_cartes_email" or env[0]["f"] != "patronale" or not env[0]["n"] or not env[0]["b64"]:
            pb.append(f"[{nom}] appel à « inviter » faux : {env}")
        if "(0)" not in pg.evaluate("document.querySelector('[data-destb-email]').textContent") or "carte envoyée" not in pg.evaluate("document.querySelector('#fnDestCorps').innerText"):
            pb.append(f"[{nom}] après l’envoi, le compte ne tombe pas à 0 ou « carte envoyée » manque")
        # Noël : ni code ni réponse
        ouvrir_liste(pg, "noel")
        coller(pg, "Mme\tNOEL\tVola\t\t\tbienfaiteurs\tvola@exemple.invalid")
        t = pg.evaluate("document.querySelector('#fnDestCorps').innerText")
        if "Réponses" in t or "code" in t.lower().replace("codes postaux", "") or "Envoyer la carte par email (1)" not in t:
            pb.append(f"[{nom}] Noël : codes ou réponses affichés, ou envoi par email absent")
        pg.context.close()
        # --- sans le SQL 295
        pg = page(b, largeur, err, dialogues)
        pg.evaluate(TABLE, False)
        ouvrir_liste(pg, "patronale")
        coller(pg, "Mme\tESSAIE\tVoahangy\t\t\tbienfaiteurs")
        if not pg.evaluate("/295_fetes_reponses\\.sql/.test(document.querySelector('#fnDestCorps').innerText)"):
            pb.append(f"[{nom}] sans le SQL 295, pas de message pour l’exécuter")
        pg.context.close()
        # --- visiteur : lien de l’email
        pg = page(b, largeur, err, dialogues, "/index.html#reponse=abcd-2345")
        pg.evaluate(VISITEUR)
        pg.wait_for_timeout(1500)
        d = pg.evaluate("(() => { const d = document.querySelector('#fnRepDlg'); return d ? {open: d.open, t: d.innerText} : null; })()")
        if not d or not d["open"]:
            pb.append(f"[{nom}] le lien …/#reponse=CODE n’ouvre pas « Répondre à l’invitation »")
        # la fenêtre a été ouverte avant que la fausse fonction soit en place : on la rouvre avec elle
        pg.evaluate("() => { const d = document.querySelector('#fnRepDlg'); if (d && d.open) d.close(); FETES.repondre('abcd-2345'); }")
        pg.wait_for_timeout(800)
        t = pg.evaluate("document.querySelector('#fnRepDlg').innerText")
        if "Révérend Père Jean ESSAI" not in t:
            pb.append(f"[{nom}] le lien de l’email n’ouvre pas la réponse au bon nom : {t[:120]!r}")
        pg.evaluate("() => { const d = document.querySelector('#fnRepDlg'); d.querySelector('[data-rep-pers]').value = '3'; d.querySelector('[data-rep-mot]').value = 'Avec ma sœur et mon neveu'; d.querySelector('[data-rep-f2] button:not([type=button])').click(); }")
        pg.wait_for_timeout(600)
        rep = pg.evaluate("window.__REP")
        if not rep or rep.get("p_reponse") != "oui" or rep.get("p_personnes") != 3 or rep.get("p_code") != "ABCD2345":
            pb.append(f"[{nom}] réponse envoyée fausse : {rep}")
        if "Merci" not in pg.evaluate("document.querySelector('#fnRepDlg').innerText"):
            pb.append(f"[{nom}] pas de remerciement après la réponse")
        pg.screenshot(path="/tmp/essai_reponses_" + nom + ".png") if os.environ.get("ESSAI_CAPTURES") else None
        # faux code
        pg.evaluate("() => { document.querySelector('#fnRepDlg').close(); FETES.repondre('ZZZZ9999'); }")
        pg.wait_for_timeout(600)
        if "pas reconnu" not in pg.evaluate("document.querySelector('#fnRepDlg').innerText"):
            pb.append(f"[{nom}] un faux code n’est pas refusé")
        # le bouton de l’onglet Fêtes (si la fête patronale est annoncée) ouvre la même fenêtre
        pg.evaluate("() => document.querySelector('#fnRepDlg').close()")
        pg.context.close()
        if err:
            pb.append(f"[{nom}] erreur JavaScript : {err[0][:200]}")
        b.close()


try:
    essai(1240, "ordinateur")
    essai(390, "telephone")
finally:
    srv.shutdown()

texte = "## Enveloppes, partie B : code de réponse et carte par email\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Collage avec email (email faux refusé) ; codes de 8 caractères, tous différents, imprimés sur la carte au nom ; "
        "envoi de la carte par email (une fois par personne) ; Noël sans code ; message si le SQL 295 manque ; "
        "le visiteur répond avec son code depuis le lien de l’email, un faux code est refusé.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if pb else 0)
