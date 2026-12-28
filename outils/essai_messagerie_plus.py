#!/usr/bin/env python3
"""GSTF · v1135 : photo de groupe, messages programmés, liste de diffusion, titre des liens, dessins d'appel (base simulée, aucune donnée réelle).

  1. photo : proposée au créateur du groupe et à l'administration (salons) seulement ; carré de 256 points ; l'ancienne est effacée ;
  2. programmer : heure du téléphone envoyée en heure universelle, heure du Séminaire affichée si elle est différente ; liste ; annulation ;
  3. diffusion : professeurs et administration ; renvoi après une coupure avec la même clé ; notification pour chaque message ;
  4. liens : seules les adresses http(s) se touchent ; titre demandé une fois, par l'auteur ; jamais de balise fabriquée par un titre ;
  5. sans le SQL 364 : rien ne casse ;
  6. couleurs des discussions : bleu clair au départ, couleur liturgique du jour, textes lisibles (contraste 4,5 au moins), clair et sombre.
Usage : python3 outils/essai_messagerie_plus.py [dossier du dépôt]     (GSTF_CAPTURES=dossier garde des images)"""
import io, json, os, re, shutil, sys, tempfile
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAPTURES = os.environ.get("GSTF_CAPTURES")
ICI = os.path.dirname(os.path.abspath(__file__))
FAUX = re.search(r'FAUX = r"""(.*?)"""', open(os.path.join(ICI, "essai_messagerie.py"), encoding="utf-8").read(), re.S).group(1)
SUITE = r"""
window.__t = { msg_programmes: [], msg_listes: [] }; window.__rpc = []; window.__signes = []; window.__effaces = [];
const run0 = Q.prototype.run;
Q.prototype.run = function () {
  if (this.t === "msg_programmes" || this.t === "msg_listes") {
    if (window.__sans364) return { data: null, error: { code: "PGRST205", message: "Could not find the table 'public." + this.t + "' in the schema cache" } };
    if (this.op === "upsert") { window.__t[this.t].push(Object.assign({ id: 1 }, this.ligne)); return { data: null, error: null }; }
    if (this.op === "delete") { window.__t[this.t] = window.__t[this.t].filter(x => x.id !== this.f.id); return { data: null, error: null }; }
    return { data: window.__t[this.t].slice(), error: null };
  }
  if (["msg_rangement", "msg_importants", "msg_bloques", "msg_suivis"].includes(this.t)) return { data: [], error: null };
  return run0.call(this);
};
const rpc0 = sb.rpc;
sb.rpc = async function (n, a) {
  const f = { msg_photo_groupe: () => { const s = D.salons.find(x => x.id === a.p_salon), v = s.photo; s.photo = a.p_photo; return v || null; },
    msg_programmer: () => { window.__t.msg_programmes.push({ id: 7, salon_id: a.p_salon, texte: a.p_texte, partir_le: a.p_le, etat: "attente", raison: null }); return 7; },
    msg_programme_annuler: () => { window.__t.msg_programmes = window.__t.msg_programmes.filter(x => x.id !== a.p_id); return true; },
    msg_diffuser: () => a.p_membres.map((u, i) => ({ user_id: u, message_id: u === "u-master" ? null : 500 + i, raison: u === "u-master" ? "discussion bloquée" : null })),
    msg_apercus_lire: () => [{ url: "https://connu.org/a", titre: "<img src=x onerror=window.__pirate=1>Titre connu", site: "Connu" }].filter(x => a.p_urls.includes(x.url)), msg_photos: () => [] }[n];
  if (!f) return rpc0.apply(this, arguments);
  window.__rpc.push([n, a]);
  if (window.__sans364) return { data: null, error: { code: "PGRST202", message: "Could not find the function public." + n } };
  if (window.__coupe === n) { window.__coupe = ""; return { data: null, error: { message: "TypeError: Failed to fetch" } }; }
  return { data: f(), error: null };
};
const st0 = sb.storage.from("x");
sb.storage = { from: ou => Object.assign({}, st0, { createSignedUrls: async l => { window.__signes.push([ou, l]); return { data: l.map(p => ({ path: p, signedUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='9'%3E%3Crect width='9' height='9' fill='%2317767a'/%3E%3C/svg%3E" })), error: null }; }, remove: async l => { window.__effaces.push(...l); return { data: null, error: null }; } }) };
const inv0 = sb.functions.invoke;
sb.functions.invoke = async (n, o) => { await inv0(n, o); return { data: o.body.action === "msg_apercu" ? { ok: true, titre: "Vatican News en français", site: "Vatican News" } : { ok: true }, error: null }; };
window.confirm = () => true; window.prompt = () => "Mes élèves";
"""
G = "10000000-0000-0000-0000-000000000003"
def page_html(prof, theme):
    msgs = [{"id": 1, "salon_id": G, "user_id": "u-e1", "texte": "Lisez https://connu.org/a. (et https://b.org/x_(y)) puis javascript:alert(1)", "supprime": False, "cree_le": "2026-12-20T06:00:00Z", "cle": "a1"},
            {"id": 2, "salon_id": G, "user_id": "moi", "texte": "Merci à tous", "supprime": False, "cree_le": "2026-12-20T06:01:00Z", "cle": "a2"}]
    dn = {"connecte": True, "moi": "moi", "prof": "u-p", "messages": msgs, "non_lus": [], "salons": [
        {"id": "s-gen", "cle": "general", "nom": "Général", "kind": "salon", "cree_le": "2026-12-01T08:00:00Z", "photo": None}, {"id": G, "cle": None, "nom": "2e année", "kind": "groupe", "cree_par": "moi", "cree_le": "2026-12-02T08:00:00Z", "photo": None},
        {"id": "g-autre", "cle": None, "nom": "Chorale", "kind": "groupe", "cree_par": "u-p", "cree_le": "2026-12-02T08:00:00Z", "photo": "g-autre/photo-1790000000000.webp"}, {"id": "s-priv", "cle": None, "nom": "Privé", "kind": "prive", "cree_par": "moi", "cree_le": "2026-12-03T08:00:00Z", "photo": None}],
        "membres": [{"salon_id": G, "user_id": "moi"}, {"salon_id": G, "user_id": "u-e1"}, {"salon_id": "g-autre", "user_id": "moi"}, {"salon_id": "s-priv", "user_id": "moi"}, {"salon_id": "s-priv", "user_id": "u-e1"}],
        "annuaire": [{"user_id": "moi", "nom": "Père Essai", "role": "enseignant", "type": "enseignant"}, {"user_id": "u-e1", "nom": "Jean PREMIER", "role": "etudiant", "type": "etudiant", "annee": "1"}, {"user_id": "u-e2", "nom": "Paul SECOND", "role": "etudiant", "type": "etudiant", "annee": "2"}, {"user_id": "u-master", "nom": "Marc MASTER", "role": "master", "type": "master"}]}
    profil = {"type": "enseignant", "nom": "Essai", "role": prof} if prof else {"type": "etudiant", "nom": "Essai", "prenoms": "Un", "role": None}
    style = '<link rel=stylesheet href=site.css>' if theme else '<style>:root{--line:#ccc;--muted:#666;--ink:#111;--accent:#13295c;--accent-ink:#fff;--accent-soft:#eef;--gold:#c90}</style>'
    return ('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">' + style + '<body><div id=msgApp></div><script>window.__DONNEES=' + json.dumps(dn) + ';window.state={profil:' + json.dumps(profil) +
            '};</script><script src=faux.js></script><script src=suite.js></script><script src=m-messagerie.js></script>')
d = tempfile.mkdtemp()
for f in ("m-messagerie.js", "site.css", "serasera-entete.webp"): shutil.copy(os.path.join(R, f), d)
open(d + "/faux.js", "w", encoding="utf-8").write(FAUX); open(d + "/suite.js", "w", encoding="utf-8").write(SUITE)
fautes = []; erreurs = []
def verifier(c, t):
    if not c: fautes.append(t)
with sync_playwright() as p:
    b = p.chromium.launch()
    image = b.new_page(viewport={"width": 600, "height": 400}); image.set_content('<body style="margin:0;background:linear-gradient(120deg,#17767a,#e3b341)"><div style="font:700 120px sans-serif;color:#fff;text-align:center;line-height:400px">2e</div>'); png = image.screenshot(); image.close()
    def neuf(role="prefet", fuseau="Europe/Rome", avant=""):
        open(d + "/p.html", "w", encoding="utf-8").write(page_html(role, bool(CAPTURES)))
        pg = b.new_context(viewport={"width": 360, "height": 740}, device_scale_factor=2 if CAPTURES else 1, timezone_id=fuseau, locale="fr-FR", is_mobile=True, has_touch=True).new_page(); pg.set_default_timeout(5000)
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.goto("file://" + d + "/p.html")
        if avant: pg.evaluate(avant)
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(500); return pg
    def aller(pg, nom): pg.click(f"#msgList .msg-it:has-text('{nom}')"); pg.wait_for_timeout(500)
    def menu(pg, mot): pg.click("#msgMenuD summary"); pg.wait_for_timeout(100); pg.click(f"#msgMenuD button:has-text('{mot}')"); pg.wait_for_timeout(200)
    def liste(pg, id): pg.click("#msgMenu summary"); pg.wait_for_timeout(100); pg.click(id); pg.wait_for_timeout(400)
    def garder(pg, n):
        if CAPTURES: pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(CAPTURES, n + ".png"))
    def essai(nom, f):
        try: f()
        except Exception as e: fautes.append(nom + " : " + str(e).split("\n")[0])

    def photo():
        pg = neuf(); verifier(["messagerie", ["g-autre/photo-1790000000000.webp"]] in pg.evaluate("__signes"), "1. la photo d'un groupe n'est pas demandée au bon endroit")
        verifier(pg.locator(".msg-it:has-text('Chorale') .msg-av img").count() == 1, "1. la photo d'un groupe ne s'affiche pas dans la liste")
        aller(pg, "Chorale"); pg.click("#msgMenuD summary"); verifier(pg.locator("#msgMenuD button:has-text('Photo du groupe')").count() == 0, "1. photo proposée à un simple membre"); pg.keyboard.press("Escape"); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        aller(pg, "2e année"); menu(pg, "Photo du groupe"); verifier(not pg.is_visible("#msgPhotoOk"), "1. on peut garder une photo sans l'avoir choisie")
        pg.set_input_files("#msgPhotoFi", {"name": "a.png", "mimeType": "image/png", "buffer": png}); pg.wait_for_selector("#msgPhotoOk:visible"); garder(pg, "photo"); pg.click("#msgPhotoOk"); pg.wait_for_timeout(500)
        f = pg.evaluate("__fichiers"); k = list(f)
        verifier(len(k) == 1 and re.fullmatch(G + r"/photo-\d{13}\.(webp|jpg)", k[0]) and (f[k[0]]["l"], f[k[0]]["h"]) == (256, 256), f"1. photo mal rangée ou mal réduite : {f}")
        verifier(pg.locator(".msg-head .msg-av img").count() == 1, "1. la nouvelle photo ne s'affiche pas en haut"); garder(pg, "groupe")
        menu(pg, "Photo du groupe"); pg.click("#msgPhotoNon"); pg.wait_for_timeout(300)
        verifier(pg.evaluate("__effaces") == k and pg.locator(".msg-head .msg-av img").count() == 0, "1. photo retirée : fichier non effacé ou image encore là")
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); aller(pg, "Général"); pg.click("#msgMenuD summary"); verifier(pg.locator("#msgMenuD button:has-text('Photo du salon')").count() == 1, "1. administration : photo du salon absente")
        pg = neuf("enseignant"); aller(pg, "Général"); pg.click("#msgMenuD summary"); verifier(pg.locator("#msgMenuD button:has-text('Photo du salon')").count() == 0, "1. photo du salon proposée hors administration")
        pg.keyboard.press("Escape"); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); aller(pg, "Jean PREMIER"); verifier(pg.locator("#msgAppelVoix svg").count() == 1 and pg.locator("#msgAppelVideo svg").count() == 1, "1. dessins d'appel absents")
        verifier(pg.evaluate("getComputedStyle(document.querySelector('#msgAppelVoix')).color") == "rgb(255, 255, 255)", "1. dessins d'appel pas en blanc"); garder(pg, "appels")
    essai("1", photo)

    def programme():
        pg = neuf(); aller(pg, "2e année"); pg.fill("#msgTxt", "Messe à 6 h"); pg.click("#msgJoindre"); garder(pg, "trombone"); pg.click("button[aria-label='Programmer']"); pg.wait_for_timeout(100)
        verifier(pg.input_value("#msgProgTxt") == "Messe à 6 h", "2. le texte commencé n'est pas repris")
        pg.fill("#msgProgLe", "2027-01-05T07:00"); verifier("09:00" in pg.inner_text("#msgProgInfo") and "Séminaire" in pg.inner_text("#msgProgInfo"), "2. heure du Séminaire absente ou fausse : " + pg.inner_text("#msgProgInfo")); garder(pg, "programmer")
        pg.click("#msgProgOk"); pg.wait_for_timeout(200); a = pg.evaluate("__rpc.find(x => x[0] === 'msg_programmer')[1]")
        verifier(a == {"p_salon": G, "p_texte": "Messe à 6 h", "p_le": "2027-01-05T06:00:00.000Z"}, f"2. envoi programmé faux : {a}"); verifier(pg.input_value("#msgTxt") == "" and pg.evaluate("__envoyes.length") == 0, "2. le message est parti tout de suite ou reste dans le champ")
        pg.evaluate("__t.msg_programmes.push({ id: 8, salon_id: 's-gen', texte: 'Ancien', partir_le: '2026-12-20T06:00:00Z', etat: 'refuse', raison: 'Vous ne pouvez plus écrire dans cette discussion.' })")
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); liste(pg, "#msgProgs"); t = pg.inner_text("#msgChat"); verifier("2e année" in t and "Messe à 6 h" in t and "Pas parti" in t and "plus écrire" in t, "2. liste des programmés incomplète"); garder(pg, "programmes")
        pg.click(".msg-prog:has-text('Messe') button"); pg.wait_for_timeout(300); verifier(pg.evaluate("__t.msg_programmes.map(x => x.id)") == [8], "2. annulation sans effet")
        pg = neuf(fuseau="Indian/Antananarivo"); aller(pg, "2e année"); pg.click("#msgJoindre"); pg.click("button[aria-label='Programmer']"); verifier("Séminaire" not in pg.inner_text("#msgProgInfo") and "Départ" in pg.inner_text("#msgProgInfo"), "2. à Madagascar, l'heure est donnée deux fois")
    essai("2", programme)

    def diffusion():
        pg = neuf("enseignant"); liste(pg, "#msgDif"); verifier(pg.locator(".msg-dif label").count() == 3, "3. personnes absentes")
        pg.fill("#msgChat .msg-cherche", "1e annee"); pg.click("#msgDifTous"); pg.fill("#msgChat .msg-cherche", ""); verifier("1 personne choisie" in pg.inner_text("#msgDifNb"), "3. choix par année faux : " + pg.inner_text("#msgDifNb"))
        pg.check(".msg-dif input[value='u-master']"); pg.check(".msg-dif input[value='u-e2']"); pg.click("#msgDifGarder"); pg.wait_for_timeout(400)
        verifier(sorted(pg.evaluate("__t.msg_listes[0].membres")) == ["u-e1", "u-e2", "u-master"], "3. liste mal gardée"); pg.click(".msg-difl button:has-text('Mes élèves')"); verifier("3 personnes" in pg.inner_text("#msgDifNb"), "3. la liste gardée ne coche pas ses membres")
        pg.fill("#msgDifTxt", "Cours déplacé à 10 h"); garder(pg, "diffusion"); pg.evaluate("window.__coupe = 'msg_diffuser'"); pg.click("#msgDifOk"); pg.wait_for_timeout(200); pg.click("#msgDifOk"); pg.wait_for_timeout(600)
        a = pg.evaluate("__rpc.filter(x => x[0] === 'msg_diffuser').map(x => x[1])"); verifier(len(a) == 2 and a[0] == a[1] and len(a[0]["p_membres"]) == 3, "3. renvoi après une coupure : la clé a changé (message en double)")
        t = pg.inner_text("#msgChat"); verifier("Envoyé à 2 personnes" in t and "Pas reçu : Marc MASTER" in t, "3. compte rendu faux : " + t); verifier(pg.evaluate("__invocations.filter(x => x[1].action === 'msg_push').length") == 2, "3. notifications fausses"); garder(pg, "diffusion_faite")
        pg = neuf(None); pg.click("#msgMenu summary"); verifier(pg.locator("#msgDif").count() == 0, "3. diffusion proposée à un étudiant")
    essai("3", diffusion)

    def liens():
        pg = neuf(); aller(pg, "2e année"); pg.wait_for_timeout(500); l = pg.evaluate("[...document.querySelectorAll('.msg-b .tx a')].map(x => x.getAttribute('href') + x.rel)")
        verifier(l == ["https://connu.org/anoopener noreferrer", "https://b.org/x_(y)noopener noreferrer"], f"4. liens mal reconnus : {l}")
        verifier("Titre connu" in pg.inner_text(".msg-lien") and "<img" in pg.inner_text(".msg-lien b") and not pg.evaluate("window.__pirate"), "4. un titre a fabriqué une balise")
        pg.fill("#msgTxt", "Voir https://www.vaticannews.va/fr.html"); pg.click("[aria-label='Envoyer']"); pg.wait_for_timeout(900)
        verifier(pg.evaluate("__invocations.filter(x => x[1].action === 'msg_apercu').map(x => x[1].url)") == ["https://www.vaticannews.va/fr.html"], "4. titre pas demandé, ou demandé pour un autre message"); verifier(pg.locator(".msg-lien").count() == 2, "4. titre de mon lien absent"); garder(pg, "liens")
        n = pg.evaluate("__rpc.length"); pg.fill("#msgTxt", "Merci"); pg.click("[aria-label='Envoyer']"); pg.wait_for_timeout(500); verifier(pg.evaluate("__rpc.slice(%d).filter(x => x[0] === 'msg_apercus_lire').length" % n) == 0, "4. les titres sont redemandés à chaque message")
    essai("4", liens)

    def couleurs():
        pg = neuf(avant="window.liturgieDuJour = d => ({ couleur: window.__lit || 'rouge' })"); fond = "getComputedStyle(document.querySelector('.msg-b.moi')).backgroundColor"
        aller(pg, "2e année"); verifier(pg.evaluate(fond) == "rgb(207, 224, 250)", "6. bleu clair absent au départ : " + pg.evaluate(fond))
        lum = """() => { const l = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
          const px = c => { const k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
          const r = (a, b) => { a = l(px(a)); b = l(px(b)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }, m = document.querySelector('.msg-b.moi'), h = document.querySelector('.msg-head'), f = getComputedStyle(m).backgroundColor;
          return [r(getComputedStyle(m.querySelector('.tx')).color, f), r(getComputedStyle(m.querySelector('.h')).color, f), r('#fff', getComputedStyle(h).backgroundColor)].map(x => Math.round(x * 10) / 10); }"""
        vus = set()
        for sombre in (False, True):
            pg.evaluate("s => document.documentElement.classList.toggle('mar-sombre', s)", sombre)
            for k in ("clair", "vatican", "marine", "verte", "bordeaux", "violette", "liturgie:verte", "liturgie:violette", "liturgie:rouge", "liturgie:blanche", "liturgie:rose"):
                nom, _, lit = k.partition(":"); pg.evaluate("l => { window.__lit = l; }", lit); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(150); liste(pg, "#msgTeinte"); pg.click(f"[data-choix='{nom}']"); pg.wait_for_timeout(150)
                if k == "liturgie:rouge" and not sombre: verifier("Aujourd’hui : rouge" in pg.inner_text("#msgChat"), "6. la couleur du jour n'est pas dite"); garder(pg, "couleurs")
                pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(150); aller(pg, "2e année"); c = pg.evaluate(lum); verifier(min(c) >= 4.5, f"6. {k}{' (sombre)' if sombre else ''} : texte peu lisible {c}")
                if not sombre: vus.add(pg.evaluate(fond)); garder(pg, "c_" + k.replace(":", "_"))
        verifier(len(vus) >= 9, f"6. des couleurs se ressemblent trop : {len(vus)}")
        pg.evaluate("window.__lit = 'inconnue'; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(400); aller(pg, "2e année"); verifier(pg.evaluate("document.querySelector('#msgWrap').dataset.teinte") == "clair", "6. calendrier muet : pas de bleu clair")
    essai("6", couleurs)

    def sans():
        pg = neuf(avant="window.__sans364 = 1; __DONNEES.salons.forEach(s => delete s.photo)"); aller(pg, "2e année"); pg.click("#msgMenuD summary"); verifier(pg.locator("#msgMenuD button:has-text('Photo du groupe')").count() == 0, "5. photo proposée sans le SQL 364"); pg.keyboard.press("Escape")
        verifier(pg.locator(".msg-b .tx a").count() == 2, "5. sans le SQL 364, les liens ne se touchent plus")
        pg.fill("#msgTxt", "Gardé"); pg.click("#msgJoindre"); pg.click("button[aria-label='Programmer']"); pg.click("#msgProgOk"); pg.wait_for_timeout(200); verifier(any("Pas encore activé" in x for x in pg.evaluate("window.__toasts || []")) and pg.input_value("#msgTxt") == "Gardé", "5. sans le SQL 364 : message perdu ou pas d'explication")
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); liste(pg, "#msgDif"); verifier("pas encore activée" in pg.inner_text("#msgChat"), "5. diffusion : pas d'explication")
    essai("5", sans)
    b.close()
if erreurs: fautes.append("erreurs dans la page : " + " | ".join(sorted(set(erreurs))[:4]))
if fautes: print("ÉCHEC essai_messagerie_plus :\n  - " + "\n  - ".join(fautes)); sys.exit(1)
print("essai_messagerie_plus : tout est en ordre (photo de groupe, dessins d'appel, messages programmés, diffusion, liens, couleurs, sans le SQL 364)")
