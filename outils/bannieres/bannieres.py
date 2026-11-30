#!/usr/bin/env python3
"""
GSTF — Bannières Facebook et YouTube identiques à l'en-tête du site.

Principe (validé par le préfet des études le 30/11/2026, « 20 sur 20 ») :
  l'en-tête du site est photographié TEL QUEL (aucune retouche, aucun
  déplacement), puis seulement mis à l'échelle et posé sur la couleur de
  fond du site :
    - Facebook : 1640 × 624, en-tête haut de 592 px, centré ;
    - YouTube  : 2560 × 1440, en-tête haut de 419 px (676 ; 399 avant),
      centré dans la bande visible sur ordinateur et téléphone
      (lignes 508 à 931, zone sûre 1546 × 423).

677 (choix du Préfet des études, 30/11 au soir : « 1 ») : la couverture et la
bannière prennent TOUTE la largeur, comme l'en-tête sur le site. L'en-tête est
dessiné par le code du site lui-même, dans un cadre moins haut ; seuls deux
réglages changent : la devise remonte dans le ciel, et (Facebook) sainte
Thérèse se rapproche du centre pour rester visible dans l'application.
    - Facebook : en-tête de 1280 × 487 (rapport de la couverture), × 3, réduit
      à 1640 × 624 ;
    - YouTube  : en-tête de 1280 × 353 (rapport de la zone sûre), × 3, réduit
      à 1546 × 426, centré dans la bande visible (lignes 507 à 933).
Si l'accueil n'est pas au thème marial (#heroBanner), on garde la pose 676.

676 : rien ne change dans l'en-tête. Seulement : en-tête YouTube 5 % plus
grand (419 px, la bande en fait 423) ; images plus nettes (JPEG qualité 95
sans sous-échantillonnage des couleurs : le bleu de la devise et l'or du
cadre ne bavent plus) ; l'empreinte tient compte de la mise en page, pour
que la nouvelle mise en page soit posée une fois, même si l'en-tête n'a
pas changé.

GitHub n'envoie que les images et leur empreinte à la fonction « inviter »
de Supabase, qui garde les jetons Facebook et YouTube et ne change une
image que si l'en-tête a changé.

Secret GitHub : BANNIERES_SECRET (le même que dans Supabase ; il ne permet
que de changer les bannières). FORCER=1 pour renvoyer quand même.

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
MISE_EN_PAGE = "678"                               # à changer si la pose change : l'empreinte change aussi
# 677 : formats « toute la largeur » (thème marial). Seuls ces réglages changent ; tout le reste vient du site.
FORMATS = {
    "facebook": {"haut": 487, "logo": 215, "css": "body .mar-tete .mar-titre{top:26px!important} body .mar-hd{right:215px!important}"},
    "youtube":  {"haut": 353, "logo": None, "css": "body .mar-tete .mar-titre{top:16px!important}"},
}
FB_LARGEUR = (1640, 624)
YT_ENTETE = (1546, 426)
YT_MEDAILLON_HAUT = 300      # 678 : logo (gauche) et sainte Thérèse (droite) dans les deux côtés de la bande YouTube
JPEG = {"format": "JPEG", "quality": 95, "subsampling": 0, "optimize": True}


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


# ---------------------------------------------------------------- 2. photographier l'en-tête tel quel
def capturer():
    """Photographie l'en-tête tel quel (1280 de large) et, au thème marial, les deux formats « toute la largeur »."""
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
        if s == ".mar-tete":
            for nom, f in FORMATS.items():
                css = "body .mar-tete{min-height:0!important;height:%dpx!important} %s" % (f["haut"], f["css"])
                # 678 : le logo du Séminaire (celui du site), dans le même médaillon que sainte Thérèse, en miroir.
                # Le logo est chargé de force (eager + decode) ; s'il ne charge pas, on continue sans lui.
                ok = page.evaluate("""async g=>{const t=document.querySelector('.mar-tete');let c=t.querySelector('.mar-hd-logo');
                    if(!c){const hd=t.querySelector('.mar-hd');c=hd.cloneNode(true);c.classList.add('mar-hd-logo');t.appendChild(c);
                      const im=c.querySelector('img');im.alt='Logo du Grand Séminaire';im.loading='eager';im.decoding='sync';
                      im.style.cssText='object-fit:contain!important;object-position:50% 50%!important;background:#fff;transform:scale(.86)';
                      const nav=(document.querySelector('img[alt="Logo du Grand Séminaire"]')||{}).src||'';
                      const pleine=(typeof APPARENCE!=='undefined'&&APPARENCE.logo&&typeof photoUrl==='function')?photoUrl(APPARENCE.logo):'';
                      let charge=false;
                      for(const src of [pleine,nav].filter(Boolean)){
                        try{im.src=src;await Promise.race([im.decode(),new Promise((_,r)=>setTimeout(()=>r('lent'),25000))]);
                            if(im.naturalWidth>0){charge=true;break}}catch(e){}
                      }
                      c.dataset.charge=charge?'1':'0';}
                    const hd=t.querySelector('.mar-hd:not(.mar-hd-logo)');const cs=getComputedStyle(hd);
                    const vu=c.dataset.charge==='1'&&g!==null;
                    c.style.cssText=vu?'position:absolute;top:'+cs.top+';right:auto;left:'+g+'px;z-index:2':'display:none';
                    return c.dataset.charge==='1';}""", f["logo"])
                if not ok:
                    log("Logo du site introuvable ou trop lent : images posées sans le logo.")
                page.evaluate("""css=>{let st=document.getElementById('bannFormat');if(!st){st=document.createElement('style');
                    st.id='bannFormat';document.head.appendChild(st)}st.textContent=css;
                    document.querySelector('.mar-tete').scrollIntoView({block:'center'})}""", css)
                page.wait_for_timeout(1200)
                formats[nom] = Image.open(io.BytesIO(el.screenshot(animations="disabled"))).convert("RGB")
                log(f"Format {nom} : {formats[nom].size[0]}×{formats[nom].size[1]} px.")
            logo_charge = page.evaluate("()=>{const c=document.querySelector('.mar-hd-logo');return !!c&&c.dataset.charge==='1'}")
            # 678 : les deux médaillons seuls, sur fond transparent, pour les côtés de la bande YouTube
            page.evaluate("""()=>{const t=document.querySelector('.mar-tete');const c=t.querySelector('.mar-hd-logo');c.style.display='';
                let st=document.getElementById('bannSeul');if(!st){st=document.createElement('style');st.id='bannSeul';document.head.appendChild(st)}
                st.textContent='html,body{background:transparent!important} body *{visibility:hidden!important} .mar-med,.mar-med *{visibility:visible!important}';}""")
            page.wait_for_timeout(600)
            for nom, sel, logo_vu in (("logo", ".mar-hd-logo .mar-med", "visible"), ("therese", ".mar-hd:not(.mar-hd-logo) .mar-med", "hidden")):
                if nom == "logo" and not logo_charge:
                    continue
                page.evaluate("v=>{const c=document.querySelector('.mar-hd-logo');c.style.setProperty('display',v==='visible'?'block':'none','important')}", logo_vu)
                page.wait_for_timeout(300)
                m = page.query_selector(sel)
                formats["med_" + nom] = Image.open(io.BytesIO(m.screenshot(animations="disabled", omit_background=True))).convert("RGBA")
                log(f"Médaillon {nom} : {formats['med_' + nom].size[0]}×{formats['med_' + nom].size[1]} px.")
        nav.close()
    rgb = tuple(int(x) for x in re.findall(r"\d+", fond)[:3]) if fond and "rgb" in fond else (246, 250, 255)
    if fond and "rgba" in fond and fond.strip().endswith(", 0)"):     # fond transparent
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


def poser_largeur(img, fond):
    """Facebook 677 : l'en-tête au rapport de la couverture remplit toute l'image."""
    toile = img.resize(FB_LARGEUR, Image.LANCZOS)
    tampon = io.BytesIO(); toile.save(tampon, **JPEG)
    return tampon.getvalue()


def poser_bande(img, fond, medaillons=None):
    """YouTube 677 : l'en-tête au rapport de la zone sûre la remplit, centré dans la bande visible.
    678 : le logo dans le côté gauche, sainte Thérèse dans le côté droit (visibles sur ordinateur et télévision)."""
    W, H = YT_TAILLE
    toile = Image.new("RGB", (W, H), fond)
    x0 = (W - YT_ENTETE[0]) // 2
    toile.paste(img.resize(YT_ENTETE, Image.LANCZOS), (x0, (H - YT_ENTETE[1]) // 2))
    for cle, centre in (("logo", x0 // 2), ("therese", W - x0 // 2)):
        m = (medaillons or {}).get(cle)
        if m is None:
            continue
        h = YT_MEDAILLON_HAUT; w = round(m.width * h / m.height)
        m = m.resize((w, h), Image.LANCZOS)
        toile.paste(m, (centre - w // 2, H // 2 - h // 2), m)
    tampon = io.BytesIO(); toile.save(tampon, **JPEG)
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


# ---------------------------------------------------------------- programme
def main():
    essai = "--essai" in sys.argv
    if not essai and os.environ.get("GITHUB_EVENT_NAME") == "push":
        attendre_version()

    tete, fond, formats = capturer()
    emp = empreinte(tete)
    if formats:                                          # thème marial : toute la largeur (677)
        fb = poser_largeur(formats["facebook"], fond)
        yt = poser_bande(formats["youtube"], fond, {"logo": formats.get("med_logo"), "therese": formats.get("med_therese")})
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
