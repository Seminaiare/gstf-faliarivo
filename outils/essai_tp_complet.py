#!/usr/bin/env python3
"""GSTF · Garde-fou : travaux pratiques de bout en bout (11 décembre 2026, v965).

Le site est servi en local avec la FAUSSE base (noms inventés) ; rien n'est lu ni écrit dans la vraie base.
Les lecteurs Word et PDF du site (mammoth 1.8.0, pdf.js 3.11.174) sont pris sur leur CDN, avec leur empreinte SRI.

  A. Fiche de notes d'un directeur, imprimée en PDF par le navigateur (A4 et A5, portrait et paysage, 1 à 40 étudiants,
     noms longs, nombre de pages voulu 0, 1 ou 2) :
       - tous les étudiants sont sur la fiche, avec l'encadré d'engagement ;
       - jusqu'à 20 étudiants en A4 portrait : une seule page ;
       - la signature du directeur ne part jamais seule sur une page sans étudiant ;
       - le nombre de pages voulu est tenu quand c'est possible.
  B. « Lire une feuille » (répartition des TP) :
       - Word : un titre « T. P sur … » au-dessus de chaque tableau (forme de la feuille TP5_A3 du 11 décembre) ;
       - PDF : les fiches de notes imprimées par le site, relues (toutes les pages, directeur, numéros) ;
         un directeur qui a deux cours dans la classe est « à vérifier », jamais placé d'office ;
       - PDF de plusieurs pages en colonnes : les noms de la page 2 sont lus.
  C. Dépôt d'un TP par l'étudiant (Portail Étudiant) :
       - un PDF sans texte (scanné) est refusé, rien n'est envoyé ;
       - un PDF normal : l'engagement est montré, puis le fichier part et l'empreinte (plagiat_tp_depot) avec
         l'engagement ; refuser l'engagement n'envoie rien ;
       - (v971) le même fichier pour un autre travail de l'année : l'étudiant le confirme avant l'envoi ; « non » n'envoie rien.
  E. (v971) Même étudiant, deux travaux : sa propre source est hors du pourcentage (« reprise de son propre dépôt ») ;
     la même source d'un autre étudiant compte, avec trois questions préparées pour l'entretien (v974). Les métadonnées du fichier sont un indice, pas une ruse, hors de la gravité.
  F. (v983) Recherche internet : les phrases du paragraphe au style différent d'abord ; une phrase trouvée en ligne → ses phrases voisines.
  D. Plagiat : deux textes dont l'un recopie l'autre (même maquillé : lettres cyrilliques, caractères invisibles)
     partagent leurs empreintes ; deux textes différents n'en partagent presque pas ; signaux des métadonnées du PDF.
Usage : python3 outils/essai_tp_complet.py [dossier du dépôt]"""
import functools, http.server, io, json, os, re, sys, threading, zipfile
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []
CDN = ("https://cdn.jsdelivr.net/npm/mammoth@1.8.0/", "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/")


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
PREFET = "{type:'enseignant',role:'prefet',id:1,email:'prefet@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}"
ETU = "{type:'etudiant',id:801,nom:'RAKOTOESSAI',prenoms:'Jean',annee:3,numero:41,email:'etu@exemple.invalid'}"

# noms inventés, longs comme les vrais (deux lignes dans la colonne « Nom et prénoms »)
NOMS = [("RAKOTONDRAHALIARIVO", "Louis Nalison Fanomezantsoa"), ("RANDRIANAHARINIAINA", "Niels Euphrème"), ("RAFENOMANANTSOA", "Dina Parfait"),
        ("ANDRIAMALALA", "Toky Nomena Donatien"), ("RAZAFIMAHATRADRAIBE", "Honoré"), ("DENIS", "Armand"), ("FETY", "Andriamanana Mandelah Samson"),
        ("RATOJONIAINA", "Tsiry Jean Berthin"), ("SONINA", "Jhone"), ("RAKOTOMALALA", "Rojoniaina Tafitasoa Sylvain")]


DONNEES = r"""() => {
  window.__DB.etudiants = [
    {id: 701, nom: 'RAKOTO', prenoms: 'Jean', annee: 1, actif: true, numero: 4},
    {id: 702, nom: 'ANDRIA', prenoms: 'Marc', annee: 1, actif: true, numero: 2}];
  window.__DB.travaux_tp = [];
  window.__DB.reglages = (window.__DB.reglages || []).filter((r) => r.cle !== 'tp_reglages');
  TPD.reg = null;
  window.printPages = (h) => { window.__IMPR = (window.__IMPR || []).concat([h]); };
}"""


def npages(pdf):
    return len(re.findall(rb"/Type\s*/Page[^s]", pdf))


def pdf_de(ctx, html, largeur_mm=190):
    """Imprime un morceau de HTML comme le fait le site (zone #printArea, média « print »)."""
    p = ctx.new_page()
    p.set_viewport_size({"width": int(largeur_mm / 25.4 * 96), "height": 1000})
    p.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
    p.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
    p.wait_for_timeout(1200)
    p.evaluate("(h) => { document.querySelector('#printArea').innerHTML = h; }", html)
    p.emulate_media(media="print")
    p.wait_for_timeout(300)
    b = p.pdf(prefer_css_page_size=True, print_background=True)
    p.close()
    return b


def fiche(pg, o):
    return pg.evaluate("(x) => { const o = Object.assign({}, window.__O, x.o); const l0 = window.__O.lignes[0]; o.lignes = x.n.map(([N, P, k]) => Object.assign({}, l0, {e: Object.assign({}, l0.e, {nom: N, prenoms: P, numero: k}), r: {}})); return tpFicheAjustee(o); }", o)


def essai_fiches(pg, ctx):
    # une vraie fiche, faite par le dialogue du site, sert de modèle (window.__O)
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerEspace(); }", PREFET)
    pg.evaluate("""() => { const f = window.tpFicheNotesHtml; window.tpFicheNotesHtml = o => { window.__O = window.__O || o; return f(o); }; }""")
    pg.evaluate("tpFicheNotesDlg()")
    pg.wait_for_timeout(700)
    pg.evaluate("""() => { const s = (n, v) => { const x = document.querySelector(`dialog [data-tpf="${n}"]`); x.value = v; x.dispatchEvent(new Event('change')); };
        s('tr', '2'); s('dir', document.querySelector('dialog [data-tpf="dir"] option:nth-child(2)').value); s('mat', 'dogmatique'); }""")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { document.querySelectorAll('dialog [data-tpe] input').forEach(c => c.checked = true); document.querySelector('dialog [data-tpf=\"imp\"]').click(); }")
    pg.wait_for_timeout(800)
    if not pg.evaluate("!!window.__O"):
        pb.append("A. fiche : le dialogue « Fiche de notes d’un directeur » n’a rien imprimé")
        return
    pg.evaluate("() => document.querySelectorAll('dialog').forEach(d => d.close())")
    cas = []
    for nb in (1, 6, 12, 16, 20):
        cas.append(("A4", "portrait", 0, nb, 1))
        cas.append(("A4", "portrait", 1, nb, 1))
    cas += [("A4", "portrait", 0, 25, None), ("A4", "portrait", 2, 40, 2), ("A4", "paysage", 0, 6, 1), ("A4", "paysage", 1, 12, 1),
            ("A4", "paysage", 0, 20, None), ("A5", "portrait", 0, 6, None), ("A5", "portrait", 1, 8, None)]
    for papier, orient, pv, nb, voulu in cas:
        noms = [[NOMS[k % len(NOMS)][0], NOMS[k % len(NOMS)][1], k + 1] for k in range(nb)]
        h = fiche(pg, {"o": {"papier": papier, "orient": orient, "pages_voulues": pv, "directeur": "P. Jean ESSAI", "pages": "12-15", "limite": "2026-12-11"}, "n": noms})
        nom = f"{papier} {orient}, {nb} étudiant(s), pages voulues {pv or 'libre'}"
        n_tr = len(re.findall(r"<tr style=\"break-inside:avoid\"", h))
        if n_tr != nb:
            pb.append(f"A. {nom} : {n_tr} étudiant(s) sur la fiche au lieu de {nb}")
        if "ENGAGEMENT DE L’ÉTUDIANT" not in h or "Ma signature ci-dessous vaut lecture" not in h:
            pb.append(f"A. {nom} : encadré d’engagement absent")
        larg = (148 if papier == "A5" else 210) if orient == "portrait" else (210 if papier == "A5" else 297)
        b = pdf_de(ctx, h, larg - 20)
        n = npages(b)
        # sans la signature et le pied : si la fiche a alors une page de moins, la signature partait seule
        sans = re.sub(r'<div style="display:flex;justify-content:space-between;margin-top:3mm;break-inside:avoid">.*$', "</div></div>", h, flags=re.S)
        n2 = npages(pdf_de(ctx, sans, larg - 20)) if sans != h else n
        if voulu and n > voulu:
            pb.append(f"A. {nom} : {n} pages au lieu de {voulu}")
        if n > n2:
            pb.append(f"A. {nom} : la signature du directeur part seule sur la page {n}")
        vus.append(f"{nom} → {n} page(s)")


def docx(paras):
    """Un .docx minimal : une suite de ('p', texte) et ('t', [[case, case], …])."""
    esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;")
    corps = []
    for k, v in paras:
        if k == "p":
            corps.append(f"<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space=\"preserve\">{esc(v)}</w:t></w:r></w:p>")
        else:
            rows = "".join("<w:tr>" + "".join(f"<w:tc><w:p><w:r><w:t xml:space=\"preserve\">{esc(c)}</w:t></w:r></w:p></w:tc>" for c in r) + "</w:tr>" for r in v)
            corps.append(f"<w:tbl><w:tblPr><w:tblW w:w=\"0\" w:type=\"auto\"/></w:tblPr>{rows}</w:tbl><w:p/>")
    doc = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
           + "".join(corps) + "</w:body></w:document>")
    z = io.BytesIO()
    with zipfile.ZipFile(z, "w") as f:
        f.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        f.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        f.writestr("word/document.xml", doc)
    return z.getvalue()


LIRE = """async (x) => { const by = Uint8Array.from(atob(x.b), c => c.charCodeAt(0)); const f = new File([by], x.nom, {type: x.type});
  const G = await tprLireRangees(f, 0, () => {}); const C = (COURS || []).filter(c => !/latin|grec|hebra/i.test(c.nom)); TPR_NOMS_CLASSE = new Set();
  const R = G.rows ? tprGrilleLignes(G.rows, C, 3) : tprGrillePlacee(G.items || [], C, 3);
  return R.map(r => ({c: r.cours ? r.cours.nom : null, prof: r.cours ? r.cours.prof : null, sur: !!(r.ent && r.ent.sur), t: r.txt})); }"""


def b64(b):
    import base64
    return base64.b64encode(b).decode()


def essai_lecture(pg, ctx):
    # B1. Word : un titre au-dessus de chaque tableau (forme de la feuille TP5_A3)
    d = docx([("p", "T. P sur La Patrologie"), ("t", [["Noms et prénoms", "Numéros"], ["Rakotoessai Toky Nomena", "1"], ["Randriaessai Jean Claude", "2"]]),
              ("p", "T. P sur la Trinité"), ("t", [["Noms et Prénoms", "Numéros"], ["Heninessai Gabriel", "9"], ["Rabeessai Georges", "19"], ["Andriaessai Henri", "92"]]),
              ("p", "T. P sur la Théologie de Saint Marc"), ("t", [["Noms et Prénoms", "Numéros"], ["Minoessai José", "15"]])])
    try:
        R = pg.evaluate(LIRE, {"b": b64(d), "nom": "TP5.docx", "type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"})
    except Exception as e:
        pb.append(f"B1. Word : lecture impossible ({str(e)[:120]})")
        R = []
    par = {}
    for r in R:
        par.setdefault(r["c"], []).append(r["t"])
    att = {"Patrologie II": 2, "Trinité": 3, "Théologie de saint Marc": 1}
    if {k: len(v) for k, v in par.items()} != att:
        pb.append(f"B1. Word (titres au-dessus des tableaux) : {json.dumps({k: len(v) for k, v in par.items()}, ensure_ascii=False)} au lieu de {att}")
    vus.append(f"Word, titres au-dessus des tableaux : {json.dumps({k: len(v) for k, v in par.items()}, ensure_ascii=False)}")
    # B2. Les fiches de notes du site, relues : un directeur à un cours, un directeur à deux cours dans la classe
    info = pg.evaluate("""() => { const C = (COURS || []).filter(c => c.an === 3 && c.prof && PROFS[c.prof]), n = {};
        C.forEach(c => n[c.prof] = (n[c.prof] || 0) + 1); const un = Object.keys(n).find(p => n[p] === 1), deux = Object.keys(n).find(p => n[p] >= 2);
        return {un: un && PROFS[un].n, deux: deux && PROFS[deux].n, idUn: un, idDeux: deux}; }""")
    if not info["un"] or not info["deux"]:
        pb.append(f"B2. données : pas de professeur de 3e année à un et à deux cours ({info})")
    else:
        pages = []
        for nomDir, k0, nb in ((info["un"], 1, 6), (info["deux"], 20, 7)):
            noms = [[f"{NOMS[(k0 + i) % len(NOMS)][0]}", f"Essai {i}", k0 + i] for i in range(nb)]
            pages.append(fiche(pg, {"o": {"papier": "A4", "orient": "portrait", "pages_voulues": 1, "directeur": nomDir, "matiere": "Dogmatique"}, "n": noms}))
        pdf = pdf_de(ctx, "".join(pages))
        if npages(pdf) != 2:
            pb.append(f"B2. les deux fiches font {npages(pdf)} pages au lieu de 2")
        R = pg.evaluate(LIRE, {"b": b64(pdf), "nom": "Fiches.pdf", "type": "application/pdf"})
        p1 = [r for r in R if r["prof"] == info["idUn"]]
        p2 = [r for r in R if r["prof"] == info["idDeux"]]
        if len(p1) != 6 or not all(r["sur"] for r in p1):
            pb.append(f"B2. fiche de {info['un']} relue : {len(p1)} étudiant(s) au lieu de 6, sûrs : {[r['sur'] for r in p1]}")
        if len(p2) != 7:
            pb.append(f"B2. fiche de {info['deux']} (page 2) relue : {len(p2)} étudiant(s) au lieu de 7")
        if any(r["sur"] for r in p2):
            pb.append(f"B2. {info['deux']} a deux cours dans la classe : ses étudiants sont placés d’office au lieu d’être « à vérifier »")
        if len(R) != 13:
            pb.append(f"B2. fiches relues : {len(R)} ligne(s) au lieu de 13 : {[r['t'] for r in R][:20]}")
        vus.append(f"fiches du site relues : {len(p1)} + {len(p2)} étudiants, deux cours à vérifier : {not any(r['sur'] for r in p2)}")
    # B3. PDF en colonnes sur deux pages : les noms de la page 2 sont lus
    lignes = "".join(f"<tr><td>Patroessai{i}</td><td>Triniessai{i}</td></tr>" for i in range(45))
    pdf = pdf_de(ctx, f"<div style='font-size:12pt'><table style='width:100%'><tr><th>Patrologie</th><th>Trinité</th></tr>{lignes}</table></div>")
    R = pg.evaluate(LIRE, {"b": b64(pdf), "nom": "repartition.pdf", "type": "application/pdf"})
    lus = {r["t"] for r in R}
    if npages(pdf) < 2:
        pb.append("B3. le PDF d’essai ne fait qu’une page")
    if "Patroessai44" not in lus or "Triniessai44" not in lus:
        pb.append(f"B3. PDF de {npages(pdf)} pages : la page 2 n’est pas lue ({len(R)} nom(s) lus sur 90)")
    vus.append(f"PDF en colonnes sur {npages(pdf)} pages : {len(R)} nom(s) lus sur 90")


def essai_depot(pg, ctx):
    # C. Dépôt d'un TP (v956, v957, v975) : sujet d'abord ; scanné → refus ; la confirmation nomme le travail ; engagement refusé → rien ;
    #    accepté → TP + empreinte ; même fichier pour un autre travail → refusé ; travaux pas encore ouverts → pas de bouton.
    texte = " ".join(["La théologie des religions cherche à comprendre la place des autres traditions dans le dessein de salut de Dieu."] * 40)
    normal = pdf_de(ctx, f"<div style='font-size:12pt'><p>{texte}</p></div>")
    scanne = pdf_de(ctx, "<div><svg width='600' height='800'><rect width='600' height='800' fill='#eee'/><circle cx='300' cy='300' r='120' fill='#999'/></svg></div>")
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); }", ETU)
    pg.evaluate("""(taille) => { window.__DB.etudiants.push({id: 801, nom: 'RAKOTOESSAI', prenoms: 'Jean', annee: 3, actif: true, numero: 41});
        window.__DB.travaux_tp = (window.__DB.travaux_tp || []).filter(r => r.etudiant_id !== 801); TPD.parEtu = {}; window.__appels = []; window.__T = [];
        const t = window.toast; window.toast = (a, b, c) => { window.__T.push(a); return t && t(a, b, c); };
        const st = sb.storage.from; sb.storage.from = (b) => { const o = st.call(sb.storage, b); return {...o, list: async () => ({data: (window.__DB.travaux_tp || []).filter(r => r.fichier).map(r => ({name: String(r.fichier).split('/').pop(), metadata: {size: taille}})), error: null})}; };
        const d = document.createElement('div'); d.id = 'stpEssai'; document.body.appendChild(d); }""", len(normal))
    pg.evaluate("async () => { await chargerMorceau('portail'); await renderStuTpCases(document.querySelector('#stpEssai')); }")
    pg.wait_for_timeout(900)
    if not pg.evaluate("!!document.querySelector('#stpEssai [data-stp-f]')"):
        pb.append("C. Portail Étudiant : pas de bouton « Déposer mon TP (PDF) » (aucune date fixée : tout doit rester ouvert)")
        return
    reponse = {"v": True}
    questions = []
    pg.on("dialog", lambda dl: (questions.append(dl.message), dl.accept() if reponse["v"] else dl.dismiss()))

    def deposer(b, nom, sujet="Le salut dans les religions", rang=0):
        pg.evaluate("() => { window.__appels = []; window.__T = []; }")
        questions.clear()
        if sujet is not None:
            pg.fill(f"#stpEssai [data-stp] >> nth={rang} >> [data-f=\"sujet\"]", sujet)
        pg.set_input_files(f"#stpEssai [data-stp] >> nth={rang} >> [data-stp-f]", files=[{"name": nom, "mimeType": "application/pdf", "buffer": b}])
        pg.wait_for_timeout(3500)
        r = pg.evaluate("({rpc: window.__appels.filter(a => a.rpc).map(a => [a.rpc, a.a]), toasts: window.__T, tp: (window.__DB.travaux_tp || []).filter(r => r.etudiant_id === 801 && r.fichier).length})")
        r["q"] = list(questions)
        return r

    r = deposer(normal, "tp.pdf", sujet="")
    if "Écrivez d’abord le sujet" not in r["toasts"] or r["tp"]:
        pb.append(f"C. dépôt sans sujet : pas refusé (messages {r['toasts']}, TP déposés {r['tp']})")
    r = deposer(scanne, "scanne.pdf")
    if "PDF sans texte lisible" not in r["toasts"] or r["tp"]:
        pb.append(f"C. PDF scanné : pas refusé (messages {r['toasts']}, TP déposés {r['tp']})")
    reponse["v"] = False
    r = deposer(normal, "tp.pdf")
    if r["tp"] or any(x[0] == "plagiat_tp_depot" for x in r["rpc"]):
        pb.append("C. engagement refusé : le TP est quand même parti")
    if not r["q"] or "Vous déposez « Le salut dans les religions »" not in r["q"][0] or "comme :" not in r["q"][0]:
        pb.append(f"C. la confirmation ne nomme pas le sujet et le travail : {r['q'][:1]}")
    reponse["v"] = True
    r = deposer(normal, "tp.pdf")
    dep = [x[1] for x in r["rpc"] if x[0] == "plagiat_tp_depot"]
    if not r["tp"]:
        pb.append(f"C. PDF normal, engagement accepté : le TP n’est pas déposé (messages {r['toasts']})")
    if not dep:
        pb.append("C. PDF normal : l’empreinte n’est pas envoyée (plagiat_tp_depot non appelé)")
    elif len(dep[0].get("p_hashes") or []) < 5 or "certifie" not in (dep[0].get("p_engagement") or "") or not dep[0].get("p_tp"):
        pb.append(f"C. empreinte envoyée incomplète : {len(dep[0].get('p_hashes') or [])} nombres")
    # le même fichier pour un autre travail : refusé
    n0 = r["tp"]
    r = deposer(normal, "tp.pdf", rang=0)
    if "Ce fichier est déjà déposé" not in r["toasts"] or r["tp"] != n0:
        pb.append(f"C. même fichier pour un autre travail : pas refusé (messages {r['toasts']}, TP déposés {r['tp']} au lieu de {n0})")
    vus.append(f"dépôt : sans sujet refusé, scanné refusé, confirmation nommée, engagement refusé → rien, accepté → TP et empreinte ({len(dep[0].get('p_hashes') or []) if dep else 0} nombres), même fichier ailleurs refusé")
    # travaux pas encore ouverts : une date fixée pour un seul travail de la classe → seul lui garde le bouton
    pg.evaluate("""async () => { const T = tpCasesTout(await tpReglages(), state.profil)[3] || []; window.__cles = T.map(tpCle);
        window.__DB.reglages = (window.__DB.reglages || []).filter(r => !String(r.cle).startsWith('tp_consignes_'));
        const v = {}; v['3:' + window.__cles[1]] = {limite: TODAY, pages: '12-15'}; v['3:' + window.__cles[2]] = {limite: '2030-05-10'};
        window.__DB.reglages.push({cle: 'tp_consignes_' + ANNEE, valeur: v}); if (typeof REG_CACHE !== 'undefined' && REG_CACHE && REG_CACHE.clear) REG_CACHE.clear();
        await renderStuTpCases(document.querySelector('#stpEssai')); }""")
    pg.wait_for_timeout(900)
    o = pg.evaluate("""() => [...document.querySelectorAll('#stpEssai [data-stp]')].map(d => [d.dataset.stp, !!d.querySelector('[data-stp-f]'), !!d.querySelector('[data-stp-ferme]')])""")
    cles = pg.evaluate("window.__cles")
    ouv = {k: f for k, f, _ in o}
    if len(cles) > 2 and (ouv.get(cles[1]) is not True or ouv.get(cles[2]) is not False):
        pb.append(f"C. travaux ouverts : attendu {cles[1]} ouvert, {cles[2]} fermé (date à plus de deux mois) ; vu {o}")
    vus.append(f"travaux ouverts au dépôt : {[k for k, f, _ in o if f]} ; fermés : {[k for k, f, _ in o if not f]}")


def essai_plagiat(pg):
    r = pg.evaluate("""() => { const A = 'Depuis le concile Vatican II, l’Église reconnaît que les religions non chrétiennes contiennent souvent des éléments de vérité et de sainteté qui reflètent un rayon de la vérité. Cette reconnaissance ne signifie pas que toutes les voies se valent, car le Christ demeure l’unique médiateur entre Dieu et les hommes. Les théologiens ont proposé plusieurs modèles pour articuler ces deux affirmations.';
        const P = 'Dans mon diocèse, la rencontre avec les familles qui pratiquent le culte des ancêtres pose chaque semaine des questions concrètes au catéchiste, et les fidèles attendent une parole claire et patiente de leurs pasteurs.';
        const cyr = A.replace(/a/g, 'а').replace(/o/g, 'о'), inv = A.replace(/(\\S{3})(\\S)/g, '$1\\u200B$2');
        const H = t => new Set(plagEmpreinte(t).hashes), part = (x, y) => { const a = H(x), b = H(y); return Math.round([...a].filter(h => b.has(h)).length / Math.max(1, a.size) * 100); };
        const m = (au, cree) => plagMetaSignaux({info: {auteur: au, cree}}, 'Jean RAKOTOESSAI').map(s => s[0]);
        return {copie: part(P + ' ' + A, A), cyr: part(P + ' ' + cyr, A), inv: part(P + ' ' + inv, A), propre: part(P, A),
                autre: m('Paul RANDRIA', 'D:20261201'), soi: m('Rakotoessai', 'D:20261201'), vieux: m('HP', 'D:20230105'), rien: m('', '')}; }""")
    if r["copie"] < 40 or r["cyr"] < 40 or r["inv"] < 40:
        pb.append(f"D. copie non vue : {r['copie']} % (maquillée : cyrillique {r['cyr']} %, invisibles {r['inv']} %)")
    if r["propre"] > 5:
        pb.append(f"D. texte personnel vu comme copie : {r['propre']} %")
    if r["autre"] != ["Auteur du fichier différent"] or r["soi"] or r["vieux"] != ["Fichier ancien"] or r["rien"]:
        pb.append(f"D. signaux des métadonnées faux : {r}")
    vus.append(f"empreintes : copie {r['copie']} %, cyrillique {r['cyr']} %, invisibles {r['inv']} %, texte personnel {r['propre']} %")


def essai_propre(pg):
    # E (v971). Même étudiant, deux travaux : sa propre source ne compte pas ; une autre main compte. Métadonnées : indice, pas ruse.
    r = pg.evaluate("""async () => { const sy = ['ba', 'ri', 'to', 'ma', 'lu', 'ne', 'so', 'fi', 'da', 'ke'], T = Array.from({length: 400}, (_, i) => sy[i % 10] + sy[Math.floor(i / 10) % 10] + sy[Math.floor(i / 100) % 10] + 'r').join(' ') + '.';  // 400 mots tous différents
        const H = plagEmpreinte(T).hashes, un = async (auteur) => { window.__appels.length = 0;
          window.__RPC = {plagiat_comparer2: [{source_id: 1, source: 'tp', titre: 'Symposium', auteur, annee: ANNEE, commun: H.length, communs: H, commun2: 0}]}; window.__RPC.plagiat_comparer = window.__RPC.plagiat_comparer2;
          document.querySelectorAll('.plag-fond').forEach((x) => x.remove());
          rapportPlagiat({texte: T, titre: 'TP n° 1', auteur: 'Luc RABEESSAI', etudiant: 703, tp: 4, propre: (g) => g.source === 'tp' && sans(String(g.auteur || '')).toLowerCase() === 'luc rabeessai'});
          for (let i = 0; i < 50 && !window.__appels.some((x) => x.rpc === 'plagiat_tp_resultat'); i++) await new Promise((q) => setTimeout(q, 100));
          const x = window.__appels.find((y) => y.rpc === 'plagiat_tp_resultat'), b = !!document.querySelector('.plag-fond [data-plag-propre]'), nq = document.querySelectorAll('.plag-fond [data-plag-questions] li').length, q1 = (document.querySelector('.plag-fond [data-plag-questions] li') || {}).textContent || '';
          document.querySelectorAll('.plag-fond').forEach((y) => y.remove()); return {pct: x ? x.a.p_pct : null, avis: b, nq, q1}; };
        const soi = await un('Luc RABEESSAI'), autre = await un('Paul RANDRIAESSAI'); window.__RPC = {};
        const ev = plagEvaluer({pct: 0, pct2: 0, sources: [], parMot: new Uint8Array(400), nbHashes: 300, nbHashes2: 0, resWeb: null, sig: [], decs: [], etu: false, nbMots: 400, ruses: [],
          meta: [['Auteur du fichier différent', 'x', []], ['Fichier ancien', 'y', []]]});
        const ligne = (n) => (ev.types.find((y) => y.nom.startsWith(n)) || {});
        return {soi, autre, g: ev.g, meta: ligne('Métadonnées').ok, ruse: ligne('Ruse').ok}; }""")
    if r["soi"]["pct"] != 0 or not r["soi"]["avis"]:
        pb.append(f"E. même étudiant, autre travail : {r['soi']['pct']} % au lieu de 0, avis « reprise de son propre dépôt » {'oui' if r['soi']['avis'] else 'absent'}")
    if (r["autre"]["pct"] or 0) < 40 or r["autre"]["avis"]:
        pb.append(f"E. autre étudiant : {r['autre']['pct']} % (attendu 40 % au moins), avis propre {r['autre']['avis']}")
    if not 3 <= r["autre"]["nq"] <= 5 or "Expliquez cette idée" not in r["autre"]["q1"] or r["soi"]["nq"]:
        pb.append(f"E. questions d’entretien : {r['autre']['nq']} pour une copie (attendu 3 à 5, la 1re : « {r['autre']['q1'][:60]} »), {r['soi']['nq']} pour son propre dépôt (attendu 0)")
    if r["g"] != "aucun" or not r["meta"] or r["ruse"]:
        pb.append(f"E. métadonnées seules : gravité {r['g']}, ligne métadonnées {r['meta']}, ligne ruse {r['ruse']} (attendu : aucun, oui, non)")
    vus.append(f"même étudiant : {r['soi']['pct']} % (reprise de son propre dépôt) ; autre étudiant : {r['autre']['pct']} % ; métadonnées seules : gravité {r['g']}")


def essai_web(pg):
    # F (v983, C2). Recherche internet : d’abord les phrases du paragraphe au style différent ; une phrase trouvée → ses voisines cherchées aussi
    r = pg.evaluate("""async () => { const court = (k) => Array.from({length: 6}, (_, j) => `Le pere dit que la foi de mon pays est une vie simple et bonne pour tous ${k} ${j} et nous la vivons chaque jour.`).join(' ');
        const long = 'Considerablement transformationnelle, ' + Array.from({length: 6}, (_, j) => `La problematisation epistemologique contemporaine reconsidere fondamentalement linterpretation hermeneutique traditionnelle numero ${j} concernant lincommensurabilite ontologique.`).join(' ');
        const T = [court(1), court(2), court(3), long, court(4), court(5), court(6)].join('\\n\\n'), P = plagPhrasesWeb(T);
        const vus = []; const inv = sb.functions.invoke; sb.functions.invoke = async (n, {body}) => { vus.push(...body.phrases); return {data: {ok: true, resultats: body.phrases.map((phrase) => ({phrase, resultats: [{site: 'exemple.org', lien: 'https://exemple.org', titre: 'x'}]}))}}; };
        const Q = plagPhrasesDe(T), k = Q.findIndex((q) => /numero 2/.test(q)), cible = plagPhraseCourte(Q[k]);
        const R = await plagWebVoisines(T, {ok: true, resultats: [{phrase: cible, resultats: [{site: 'exemple.org'}]}, {phrase: plagPhraseCourte(Q[0]), resultats: []}]});
        sb.functions.invoke = inv;
        return {premiere: P[0] || '', n: P.length, voisins: vus, attendus: [plagPhraseCourte(Q[k - 1]), plagPhraseCourte(Q[k + 1])], total: R.length, marquees: R.filter((x) => x.voisine).length}; }""")
    if "epistemologique" not in r["premiere"] or r["n"] > 12:
        pb.append(f"F. recherche internet : la première phrase cherchée n’est pas celle du paragraphe au style différent (« {r['premiere'][:60]} », {r['n']} phrases)")
    if sorted(r["voisins"]) != sorted(r["attendus"]) or r["total"] != 4 or r["marquees"] != 2:
        pb.append(f"F. phrases voisines : cherchées {len(r['voisins'])} (attendu les 2 voisines), résultat {r['total']} lignes dont {r['marquees']} voisines")
    else:
        vus.append(f"recherche internet : paragraphe au style différent cherché d’abord ; une phrase trouvée → ses 2 voisines cherchées et marquées")


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, service_workers="block")
        pg = ctx.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") or r.request.url.startswith(CDN) else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerMorceau('membre'); }", PREFET)
        pg.evaluate(DONNEES)
        for f in (lambda: essai_fiches(pg, ctx), lambda: essai_lecture(pg, ctx), lambda: essai_plagiat(pg), lambda: essai_propre(pg), lambda: essai_web(pg), lambda: essai_depot(pg, ctx)):
            try:
                f()
            except Exception as e:
                pb.append(f"essai interrompu : {str(e)[:200]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## Travaux pratiques de bout en bout (fiches, lecture des feuilles, dépôt, plagiat)", ""]
lignes.append("- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
lignes += ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
