#!/usr/bin/env python3
"""
GSTF — Bannières Facebook et YouTube identiques à l'en-tête du site.

Principe du Préfet des études (30/11/2026) : IDENTIQUE AU SITE — même ciel, même maison, même ville,
mêmes lys, même devise, mêmes couleurs et polices. Rien n'est déplacé ni retouché.

679 :
  - Facebook (1640 × 624) : l'en-tête est dessiné par le code du site, à sa vraie hauteur (620 px)
    et sur la largeur de la couverture (1628 px). Toutes les places et tailles sont celles du site ;
    on voit seulement un peu plus de ville sur les côtés.
  - YouTube (2560 × 1440) : au milieu, l'en-tête du site à sa vraie hauteur, au format de la zone
    visible sur tous les écrans (2263 × 620 → 1546 × 424). Sur les côtés (vus sur ordinateur et
    télévision) : l'aube de la barre du haut du site, avec à gauche le logo et le nom du Séminaire,
    à droite le lieu et l'année, et le filet d'or avec son losange à la hauteur de la devise.
    Textes, polices, couleurs, logo et fond viennent du site lui-même.
  - Si l'accueil n'a pas l'en-tête marial (#heroBanner), on garde la pose 676 (en-tête posé tel quel).
  - JPEG qualité 95 sans sous-échantillonnage ; empreinte liée à la mise en page (MISE_EN_PAGE).

GitHub n'envoie que les images et leur empreinte à la fonction « inviter » de Supabase, qui garde
les jetons Facebook et YouTube et ne change une image que si l'en-tête a changé.
Secret GitHub : BANNIERES_SECRET. FORCER=1 pour renvoyer quand même.
Essai local sans rien publier :  python3 bannieres.py --essai DOSSIER
"""
import base64, hashlib, io, json, os, re, sys, time

import requests
from PIL import Image
from playwright.sync_api import sync_playwright

SITE = os.environ.get("SITE", "https://gstf-faliarivo.ovh/").rstrip("/") + "/"
SELECTEURS = [".mar-tete", "#heroBanner"]      # thème marial, sinon en-tête classique
FONCTION = "https://lznusbdqkzcxhskgdyip.supabase.co/functions/v1/inviter"
CLE_PUBLIQUE = "sb_publishable_o9nFSTGscnNs3K14ADejxA_X6hPgTDW"   # clé publique du site (déjà visible dans index.html)

FB_TAILLE, FB_HAUT_ENTETE = (1640, 624), 592      # Facebook n'affiche que les lignes 6 à 615 : 592 y tient
YT_TAILLE, YT_HAUT_ENTETE = (2560, 1440), 419     # bande YouTube visible : lignes 508 à 931 (423 px)
MISE_EN_PAGE = "679"                               # à changer si la pose change : l'empreinte change aussi
JPEG = {"format": "JPEG", "quality": 95, "subsampling": 0, "optimize": True}


FB_LARGE = 1628                # largeur de l'en-tête pour Facebook (620 × 2,628 = rapport de la couverture)
YT_MILIEU = 2263               # largeur de l'en-tête pour la zone visible YouTube (620 × 3,655)
YT_BANDE = 3751                # largeur totale de la bande YouTube (620 × 6,05)
YT_ZONE = (1546, 424)          # zone visible sur tous les écrans, centrée dans la bande (lignes 508 à 931)
FONDU = 150                    # fondu entre l'en-tête et les côtés (px à l'échelle du site)
ECHELLE = 2

POLICES = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:'
           'ital,wght@0,500;0,600;0,700;1,500&family=Source+Sans+3:wght@400;600;700&display=swap">')


def log(*a):
    print(*a, flush=True)


# ---------------------------------------------------------------- 1. attendre la mise en ligne
def attendre_version():
    """Après une publication, attendre que le site en ligne annonce la même version que le dépôt."""
    try:
        txt = open("index.html", encoding="utf-8").read()
    except OSError:
        return
    m = re.search(r"window\.GSTF_V\s*=\s*(\d+)", txt)
    if not m:
        return
    voulue = int(m.group(1))
    for i in range(30):                                  # jusqu'à 15 minutes
        try:
            v = requests.get(SITE + "version.json", params={"t": time.time()}, timeout=20).json().get("v")
        except Exception:
            v = None
        if v == voulue:
            log(f"Site en ligne en version {v}.")
            return
        log(f"Le site affiche {v}, on attend {voulue}…")
        time.sleep(30)
    log("Version attendue pas encore en ligne : on capture quand même le site actuel.")


# ---------------------------------------------------------------- 2. dessiner avec le code du site
def _image(png):
    return Image.open(io.BytesIO(png))


def _entete_large(nav, largeur, cacher=()):
    """L'en-tête du site dessiné par la page elle-même, à 620 px de haut et à la largeur voulue."""
    page = nav.new_page(viewport={"width": largeur + 10, "height": 900}, device_scale_factor=ECHELLE,
                        reduced_motion="reduce", locale="fr-FR", timezone_id="Indian/Antananarivo")
    page.goto(SITE + "?banniere=" + str(int(time.time())), wait_until="networkidle", timeout=90000)
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(3000)
    if not page.query_selector(".mar-tete"):
        page.close()
        return None
    css = ("html{overflow:hidden!important} body .mar-tete{position:fixed!important;left:0!important;top:0!important;"
           "width:%dpx!important;max-width:none!important;z-index:2147483000!important}" % largeur)
    css += "".join("body .mar-tete %s{display:none!important}" % c for c in cacher)
    page.evaluate("css=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);scrollTo(0,0)}", css)
    page.wait_for_timeout(1500)
    haut = page.evaluate("document.querySelector('.mar-tete').getBoundingClientRect().height")
    png = page.screenshot(clip={"x": 0, "y": 0, "width": largeur, "height": haut}, animations="disabled")
    page.close()
    log(f"En-tête du site dessiné en {largeur}×{round(haut)}.")
    return _image(png).convert("RGB")


def _cotes_youtube(nav):
    """Les côtés de la bande YouTube : l'aube de la barre du site, le logo et le nom, le lieu et l'année, le filet d'or."""
    page = nav.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=ECHELLE)
    page.goto(SITE, wait_until="networkidle", timeout=90000)
    page.wait_for_timeout(1500)
    s = page.evaluate("""()=>{const h=document.querySelector('header');const cs=getComputedStyle(h);
        const lg=document.getElementById('siteLogo');
        const tx=[...h.querySelectorAll('*')].filter(e=>e.children.length===0).map(e=>e.textContent.trim());
        return {fond:cs.backgroundImage,logo:lg?lg.src:'',
                nom:tx.find(t=>/^Grand S/.test(t))||'Grand Séminaire de Théologie',
                sous:tx.find(t=>/^Sainte Th/.test(t))||'Sainte Thérèse de l’Enfant-Jésus',
                annee:tx.find(t=>/^[0-9]{4}[–-][0-9]{4}$/.test(t))||''}}""")
    page.close()
    W, H, cote = YT_BANDE, 620, (YT_BANDE - YT_MILIEU) // 2
    y = round(H * 0.215)
    nom = s["nom"].replace(" de Th", "<br>de Th", 1)
    annee = ("Année " + s["annee"]) if s["annee"] else ""
    html = f"""<html><head>{POLICES}<style>
      html,body{{margin:0;background:transparent}}
      .c{{position:absolute;left:0;top:0;width:{W}px;height:{H}px}}
      .bloc{{position:absolute;top:0;height:{H}px;width:{cote}px;display:flex;align-items:center;justify-content:center}}
      .nom{{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;color:#2366E0;font-size:58px;line-height:1.05}}
      .sous{{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;color:#8A6A12;font-size:44px;line-height:1.2}}
      .lieu{{font-family:'Source Sans 3',system-ui,sans-serif;color:#5B6475;font-size:30px;letter-spacing:.04em;margin-top:10px}}
      .marq{{display:flex;align-items:center;gap:26px}}
      .marq img{{width:150px;height:150px;border-radius:50%;background:#fff;object-fit:contain;box-shadow:0 0 0 3px #F0C64E}}
      .filet{{position:absolute;top:{y}px;height:2px}}
      .losange{{position:absolute;top:{y-7}px;width:16px;height:16px;background:#F0C64E;transform:rotate(45deg)}}
    </style></head><body>
      <div id="aube" class="c" style="background:{s['fond']};background-color:#F6FAFF"></div>
      <div id="signes" class="c" style="display:none">
        <div class="bloc" style="left:0"><div class="marq">{'<img src="'+s['logo']+'">' if s['logo'] else ''}
          <div><div class="nom">{nom}</div><div class="sous">{s['sous']}</div></div></div></div>
        <div class="bloc" style="right:0"><div style="text-align:center"><div class="nom" style="font-size:52px">Faliarivo · Ambanidia</div>
          <div class="sous">Antananarivo</div><div class="lieu">{annee}</div></div></div>
        <div class="filet" style="left:60px;width:{cote-20}px;background:linear-gradient(90deg,rgba(240,198,78,0),#F0C64E)"></div>
        <div class="losange" style="left:48px"></div>
        <div class="filet" style="right:60px;width:{cote-20}px;background:linear-gradient(270deg,rgba(240,198,78,0),#F0C64E)"></div>
        <div class="losange" style="right:48px"></div>
      </div></body></html>"""
    q = nav.new_page(viewport={"width": W, "height": H}, device_scale_factor=ECHELLE)
    q.set_content(html, wait_until="networkidle")
    q.evaluate("document.fonts.ready")
    q.wait_for_timeout(1500)
    aube = _image(q.screenshot(clip={"x": 0, "y": 0, "width": W, "height": H})).convert("RGB")
    q.evaluate("()=>{document.getElementById('aube').style.display='none';document.getElementById('signes').style.display='block'}")
    q.wait_for_timeout(500)
    signes = _image(q.screenshot(clip={"x": 0, "y": 0, "width": W, "height": H}, omit_background=True)).convert("RGBA")
    q.close()
    return aube, signes


def capturer():
    """En-tête tel quel (empreinte, repli) et, au thème marial, les images 679."""
    formats = {}
    with sync_playwright() as p:
        chemin = os.environ.get("NAVIGATEUR")
        nav = p.chromium.launch(**({"executable_path": chemin} if chemin else {}))
        page = nav.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=3,
                            reduced_motion="reduce", locale="fr-FR", timezone_id="Indian/Antananarivo")
        page.goto(SITE + "?banniere=" + str(int(time.time())), wait_until="networkidle", timeout=90000)
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(3000)
        el, s = None, None
        for sel in SELECTEURS:
            e = page.query_selector(sel)
            if e and e.is_visible():
                el, s = e, sel
                break
        if not el:
            raise SystemExit("En-tête introuvable sur la page d'accueil.")
        page.evaluate("()=>{const e=document.querySelector('" + s + "');e.scrollIntoView({block:'center'})}")
        page.wait_for_timeout(800)
        fond = page.evaluate("getComputedStyle(document.body).backgroundColor")
        png = el.screenshot(animations="disabled")
        page.close()
        if s == ".mar-tete":
            formats["facebook"] = _entete_large(nav, FB_LARGE)
            formats["youtube"] = _entete_large(nav, YT_MILIEU, cacher=(".mar-cadre",))
            formats["cotes"] = _cotes_youtube(nav)
        nav.close()
    rgb = tuple(int(x) for x in re.findall(r"\d+", fond)[:3]) if fond and "rgb" in fond else (246, 250, 255)
    if fond and "rgba" in fond and fond.strip().endswith(", 0)"):
        rgb = (246, 250, 255)
    tete = Image.open(io.BytesIO(png)).convert("RGB")
    log(f"En-tête « {s} » capturé : {tete.size[0]}×{tete.size[1]} px, fond {rgb}.")
    return tete, rgb, formats


def empreinte(tete):
    """Empreinte robuste : ignore les écarts de rendu d'un pixel près."""
    petit = tete.resize((96, 53), Image.LANCZOS)
    data = MISE_EN_PAGE.encode() + bytes(v >> 3 for v in petit.tobytes())
    return hashlib.sha256(data).hexdigest()[:16]


def miniature(jpeg, largeur=640, bande=False):
    """Petite copie pour l'Administration (v672). YouTube : la bande visible sur ordinateur (2560 × 423)."""
    im = Image.open(io.BytesIO(jpeg))
    if bande:
        im = im.crop((0, 508, 2560, 931))
    im = im.resize((largeur, round(im.height * largeur / im.width)), Image.LANCZOS)
    t = io.BytesIO(); im.save(t, "JPEG", quality=82, optimize=True)
    return t.getvalue()


def poser(tete, fond, taille, haut):
    W, H = taille
    w = round(tete.width * haut / tete.height)
    toile = Image.new("RGB", (W, H), fond)
    toile.paste(tete.resize((w, haut), Image.LANCZOS), ((W - w) // 2, (H - haut) // 2))
    tampon = io.BytesIO()
    toile.save(tampon, **JPEG)
    return tampon.getvalue()


# ---------------------------------------------------------------- 3. envoi à la fonction « inviter » de Supabase
def envoyer(fb, yt, emp, forcer):
    """Les jetons Facebook et YouTube restent dans Supabase : GitHub n'envoie que les images."""
    r = requests.post(FONCTION, timeout=300, headers={
        "apikey": CLE_PUBLIQUE, "Authorization": "Bearer " + CLE_PUBLIQUE,
        "x-bannieres": os.environ["BANNIERES_SECRET"], "Content-Type": "application/json"},
        data=json.dumps({"action": "bannieres_reseaux", "empreinte": emp, "forcer": forcer,
                         "facebook": base64.b64encode(fb).decode(), "youtube": base64.b64encode(yt).decode(),
                         "facebook_mini": base64.b64encode(miniature(fb)).decode(),
                         "youtube_mini": base64.b64encode(miniature(yt, bande=True)).decode()}))
    try:
        rep = r.json()
    except ValueError:
        raise SystemExit(f"Réponse illisible de Supabase ({r.status_code}) : {r.text[:300]}")
    return r.status_code, rep


def _jpeg(toile):
    tampon = io.BytesIO(); toile.convert("RGB").save(tampon, **JPEG)
    return tampon.getvalue()


def poser_facebook(img):
    return _jpeg(img.resize(FB_TAILLE, Image.LANCZOS))


def poser_youtube(milieu, cotes, fond):
    aube, signes = cotes
    W, H = aube.size
    x0 = (W - milieu.width) // 2
    f = FONDU * ECHELLE
    ligne = Image.new("L", (milieu.width, 1), 255)
    for i in range(f):                                   # fondu à gauche et à droite (sans numpy)
        v = round(255 * i / (f - 1))
        ligne.putpixel((i, 0), v); ligne.putpixel((milieu.width - 1 - i, 0), v)
    masque = ligne.resize((milieu.width, milieu.height))
    bande = aube.copy()
    bande.paste(milieu, (x0, 0), masque)
    bande.paste(signes, (0, 0), signes)
    bande = bande.resize((YT_TAILLE[0], round(YT_TAILLE[0] * H / W)), Image.LANCZOS)
    toile = Image.new("RGB", YT_TAILLE, fond)
    toile.paste(bande, (0, (YT_TAILLE[1] - bande.height) // 2))
    return _jpeg(toile)


# ---------------------------------------------------------------- programme
def main():
    essai = "--essai" in sys.argv
    if not essai and os.environ.get("GITHUB_EVENT_NAME") == "push":
        attendre_version()

    tete, fond, formats = capturer()
    emp = empreinte(tete)
    if formats.get("facebook") is not None:              # thème marial : 679
        fb = poser_facebook(formats["facebook"])
        yt = poser_youtube(formats["youtube"], formats["cotes"], fond)
    else:                                                # autre en-tête : pose 676
        fb = poser(tete, fond, FB_TAILLE, FB_HAUT_ENTETE)
        yt = poser(tete, fond, YT_TAILLE, YT_HAUT_ENTETE)
    log(f"Empreinte de l'en-tête : {emp}")

    if essai:
        d = sys.argv[sys.argv.index("--essai") + 1] if len(sys.argv) > sys.argv.index("--essai") + 1 else "."
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "facebook.jpg"), "wb").write(fb)
        open(os.path.join(d, "youtube.jpg"), "wb").write(yt)
        log(f"Essai : images écrites dans {d}, rien n'a été publié.")
        return

    if not os.environ.get("BANNIERES_SECRET"):
        raise SystemExit("Secret BANNIERES_SECRET absent dans GitHub.")
    code, rep = envoyer(fb, yt, emp, os.environ.get("FORCER") == "1")
    log(f"Réponse de Supabase ({code}) : " + json.dumps(rep, ensure_ascii=False))
    # Depuis la fonction « inviter » v76 (6 décembre 2026), Supabase répond simplement {"ok": true, "inchange": true}
    # quand l'en-tête n'a pas changé : les deux bannières sont déjà à jour, rien à poser. Ce n'est pas un échec.
    if code == 200 and rep.get("ok") and rep.get("inchange") and not rep.get("erreur"):
        log("facebook : déjà à jour (en-tête inchangé).")
        log("youtube : déjà à jour (en-tête inchangé).")
        return
    # v937 : la fonction « inviter » récente répond {"ok": true, "etat": {"facebook": {"le", "essai", "erreur"}, …}} :
    # une bannière est posée quand son essai vient d’aboutir (« le » = « essai ») sans erreur.
    etat = rep.get("etat") or {}
    for nom in ("facebook", "youtube"):
        e = etat.get(nom) or {}
        if not rep.get(nom) and e:
            rep[nom] = {"ok": True} if e.get("le") and e.get("le") == e.get("essai") and not e.get("erreur") else {"erreur": e.get("erreur")}
    for nom in ("facebook", "youtube"):
        x = rep.get(nom) or {}
        if x.get("deja"):
            log(f"{nom} : déjà à jour.")
        elif x.get("ok"):
            log(f"{nom} : nouvelle image posée.")
        else:
            log(f"{nom} : PAS changé — {x.get('erreur') or rep.get('erreur') or 'raison inconnue'}")
    if code != 200 or rep.get("erreur"):
        raise SystemExit("Échec de l'appel à Supabase.")
    if not rep.get("facebook", {}).get("ok"):
        raise SystemExit("Facebook n'a pas été mis à jour.")    # YouTube peut attendre d'être relié


if __name__ == "__main__":
    main()
