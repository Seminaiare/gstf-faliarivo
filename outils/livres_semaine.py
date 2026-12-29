#!/usr/bin/env python3
"""GSTF · 100 livres à valider chaque semaine, 2 par sujet du programme (outils/livres_cours.json : 50 sujets pour les cours du Séminaire).
Lancé le lundi par « Livres de la semaine » (livres.yml), gratuit, aucun secret, rien dans Supabase.

Sources : catalogue de la Bibliothèque nationale de France (notices sous Licence ouverte) ; 
          outils/livres_depart.json (textes de l'Église sur vatican.va, liens relevés le 29/12/2026).
Écrit : livres-a-valider.json (les 8 dernières semaines, lu par le portail des professeurs) et outils/livres_deja.txt (tout ce qui a
été proposé : un livre n'est jamais proposé deux fois). Les validations sont dans la base (SQL « livres_choix »).
Le programme trie par matière et par éditeur ; il NE JUGE PAS le contenu : c'est le travail du professeur ou du Préfet.
Usage : python3 outils/livres_semaine.py [dossier]   (LIVRES_FORCER=oui : même si la semaine est déjà faite ; LIVRES_FAUX=dossier : réponses d'essai ; LIVRES_APERCU=oui : montre la liste, n'écrit rien)"""
import datetime, html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
SORTIE, DEJA = os.path.join(R, "livres-a-valider.json"), os.path.join(R, "outils", "livres_deja.txt")
FAUX = os.environ.get("LIVRES_FAUX")
COURS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "livres_cours.json"), encoding="utf-8"))
TOTAL, PAR_SUJET = 100, 2
SEMAINES, ANNEES, DEMANDES_MAX, SECONDES = 8, 15, 200, 40 * 60   # SECONDES : en tout (le travail a 50 minutes)
sans = lambda t: "".join(c for c in unicodedata.normalize("NFD", str(t or "").lower()) if not unicodedata.combining(c)).replace("œ", "oe")
# éditeurs de théologie reconnus (A) et autres éditeurs religieux ou universitaires (B) ; les autres ne servent qu'à compléter, avec la mention « éditeur à vérifier »
EDIT_A = r"\bcerf\b|\bloyola\b|parole et silence|lessius|facultes jesuites|artege|lethielleux|desclee|\bddb\b|salvator|ad solem|beauchesne|peeters|brepols|\bvrin\b|ecole biblique|gabalda|academic press|institut catholique|presses universitaires|universite catholique|mediaspaul|bellarmin|novalis|libreria editrice vaticana|domuni|nouvelle theologie|\bcld\b|editions jesuites|karthala"
EDIT_B = r"bayard|\bmame\b|tequi|\bemmanuel\b|carmel|\bedb\b|nouvelle cite|saint-paul|paulines|harmattan|labor et fides|olivetan|belles lettres|gallimard|\bseuil\b|albin michel|\bpuf\b|droz|classiques garnier|beatitudes|verbe et vie"
SERIEUX = r"theolog|exeges|commentaire|introduction|traite|manuel|sacrement|eucharist|bapt|liturg|christolog|trinit|ecclesi|bibl|testament|evangile|epitre|psaume|proph|moral|ethique|bioeth|pastoral|catech|homilet|mission|patrist|concile|magistere|doctrine|dogm|histoire|etude"
ECARTER = r"jeunesse|coloriage|albums? |bandes? dessinee|romans?\b|agenda|calendrier|enfants|pour les petits|cahier d'activites|voyance|astrolog|tarot|occult|mediumn|channel|ufolog|temoins de jehovah|mormon|scientolog|prophetie.* fin du monde|livres? audio"
FRANC = r"franc-macon|macon+ique|esoter|kabbal|chamanis|reincarn|police|policier|faits divers|criminel|tourisme|guides? de voyage|cuisine|rhum"   # hors sujet
PIETE = r"chemins? de croix|neuvaine|prieres?\b|miracle|apparition|pelerin|sanctuaire|du ciel|quiz|temoignage|livret|carnet|petit guide|meditations?\b|belles? histoires?|biograph|entretiens"   # bon, mais après les ouvrages d'étude
RELIG = r"theolog|bibl|chret|christ|eglise|catholi|evang|\bdieu\b|jesus|sacrement|eucharist|bapt|liturg|\bsaints?\b|pretre|pastoral|catech|apotre|testament|psaume|prophet|\bfoi\b|genese|exode|pentateuque|epitre|trinit|vatican|concile|\bpape|jesuit|patrist|homel|diacon|paroiss|missionnaire|peche|vertu|spiritual|careme|salut|resurrection|messe|priere|religi"
# mots envoyés au catalogue : seulement des éditeurs de théologie (le numéro « 259 » rend aussi « 641.259 », un livre sur les rhums, vu le 29/12/2026)
MAISONS = "cerf salvator artege lessius loyola lethielleux desclee beauchesne peeters brepols karthala mediaspaul novalis bellarmin domuni gabalda tequi emmanuel bayard olivetan fides carmel vaticana silence jesuites beatitudes harmattan"
nb, muets, FIN = 0, {}, time.time() + SECONDES   # muets : catalogue qui ne répond pas (4 demandes de suite perdues) ; on ne l'attend plus
def lire(url, nom, essais=3, attente=30):
    global nb
    cat = nom.split("_")[0]
    if FAUX:
        p = os.path.join(FAUX, nom); return open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    nb += 1
    if nb > DEMANDES_MAX or muets.get(cat, 0) >= 4 or time.time() > FIN: return ""
    t0 = time.time()
    for essai in range(essais):
        try:
            FAUX or time.sleep(2.5)
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "GSTF-bibliotheque (gstf-faliarivo.ovh)"}), timeout=attente) as r: t = r.read().decode("utf-8", "replace")
            muets[cat] = 0; return t
        except Exception as e:
            print(f"  {nom} : {e} ({time.time() - t0:.0f} s)", flush=True)
            if essai < essais - 1: time.sleep(25 if "429" in str(e) else 3)   # 429 : le catalogue demande de ralentir
    muets[cat] = muets.get(cat, 0) + 1; return ""
net = lambda t, n: re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\u200b-\u200f\u202a-\u202e<>]", " ", html.unescape(str(t or "")))).strip()[:n].strip()
def isbn13(t):
    m = re.search(r"97[89][0-9]{10}", re.sub(r"[ -]", "", t)); return m.group(0) if m else ""
def notice(rec, annee_min, langue=False):
    dc = "{http://purl.org/dc/elements/1.1/}"; v = lambda k: [x.text or "" for x in rec.iter(dc + k)]
    if not any("texte imprime" in sans(t) for t in v("type")) or [x for x in v("language") if x][:1] != ["fre"]: return None   # ni revue, ni site, ni disque
    isbn = next((isbn13(x) for x in v("identifier") if "ISBN" in x and isbn13(x)), ""); ark = next((x for x in v("identifier") if "/ark:/" in x), "")
    an = re.search(r"(19|20)\d\d", " ".join(v("date"))); pages = re.search(r"(\d+)\s*(?:-\s*\d+\s*)?p\.", " ".join(v("format")))
    if not isbn or not ark or not an or int(an.group(0)) < annee_min: return None
    brut = (v("title") or [""])[0]; titre = net(brut.split(" / ")[0], 220); sujets = [net(x.replace(" -- ", ", "), 80) for x in v("subject")][:4]
    tout = sans(" ".join([brut, *v("subject"), *v("description"), *v("publisher")]))
    quoi = sans(" ".join([brut, *v("subject"), *v("description")]))
    if len(titre) < 4 or re.search(ECARTER, tout) or re.search(FRANC, tout) or not (langue or re.search(RELIG, quoi)) or (pages and int(pages.group(1)) < 90): return None
    auteurs = [net(re.sub(r"\s*\((?:\d{4}|[^)]*\.\.\.)[^)]*\)", "", re.split(r"\.\s+(?:Auteur|Traduct|Directeur|Éditeur|Préfac|Collab)", a)[0]), 80) for a in v("creator")][:3]
    ed = net(re.sub(r"\s*\([^)]*\)\s*$", "", (v("publisher") or [""])[0]), 80); e = sans(ed)
    note = (6 if re.search(EDIT_A, e) else 3 if re.search(EDIT_B, e) else 0) + 2 * min(4, len(set(re.findall(SERIEUX, sans(titre + " " + " ".join(sujets)))))) - (6 if re.search(PIETE, sans(titre)) else 0) + (int(an.group(0)) - annee_min) / 5
    return dict(cle="isbn:" + isbn, titre=titre, auteur=" ; ".join(a for a in auteurs if a), editeur=ed, annee=int(an.group(0)), pages=int(pages.group(1)) if pages else None, isbn=isbn,
                url=re.sub(r"^http:", "https:", ark), sujets=sujets, acces="achat", verifier=not (re.search(EDIT_A, e) or re.search(EDIT_B, e)), _n=note, _t=sans(titre + " ; " + " ; ".join(net(x, 200) for x in v("subject"))))
def bnf(c, deja):
    """Les livres du catalogue pour un sujet : éditeurs de théologie d'abord ; s'il n'y en a pas assez, les autres éditeurs, avec la mention « éditeur à vérifier »."""
    an, vus, annees = datetime.date.today().year, {}, ANNEES + (15 if c["famille"] in ("outils", "histoire") else 0)
    sujet = " or ".join(f'bib.subject all "{x}"' for x in c["chercher"])
    for maisons in ("oui", "non"):
        debut = 1
        while debut <= 101:
            q = f'({sujet})' + (f' and bib.publisher any "{MAISONS}"' if maisons == "oui" else "") + f' and bib.publicationdate >= "{an - annees}" and bib.language any "fre"'
            t = lire("https://catalogue.bnf.fr/api/SRU?" + urllib.parse.urlencode(dict(version="1.2", operation="searchRetrieve", query=q, recordSchema="dublincore", maximumRecords="100", startRecord=str(debut))), f"bnf_{c['cle']}_{maisons}_{debut}.xml", 2, 45)
            try: x = ET.fromstring(t.encode("utf-8")) if t else None
            except ET.ParseError: x = None
            if x is None: break
            for rec in x.iter("{http://www.loc.gov/zing/srw/}record"):
                n = notice(rec, an - annees, c.get("langue"))
                if n and n["cle"] not in deja and re.search(c["mots"], n["_t"]) and (maisons == "non" or not n["verifier"]): vus.setdefault(n["cle"], n)
            total = next((int(e.text) for e in x.iter("{http://www.loc.gov/zing/srw/}numberOfRecords") if (e.text or "").isdigit()), 0); debut += 100
            if debut > total: break
        if len(vus) >= PAR_SUJET * 2: break
    dans = lambda n: 4 if re.search(c["mots"], sans(n["titre"])) else 0   # le sujet est dans le titre même
    return sorted(vus.values(), key=lambda n: (n["verifier"], -n["_n"] - dans(n), n["titre"]))
def depart(cle, deja):
    l = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "livres_depart.json"), encoding="utf-8")).get(cle, [])
    return [dict(cle="url:" + u.split("//", 1)[1][-150:], titre=t, auteur=a, editeur="Saint-Siège", annee=y, pages=None, isbn="", url=u, sujets=[], acces="libre", verifier=False) for t, a, y, u in l if "url:" + u.split("//", 1)[1][-150:] not in deja]
def main():
    apercu = os.environ.get("LIVRES_APERCU") == "oui"; lundi = datetime.date.today() - datetime.timedelta(days=datetime.date.today().weekday())
    try: avant = json.load(open(SORTIE, encoding="utf-8"))
    except (OSError, ValueError): avant = {"semaines": []}
    if any(s["le"] == lundi.isoformat() for s in avant["semaines"]) and os.environ.get("LIVRES_FORCER") != "oui" and not apercu: print("Semaine déjà faite."); return 0
    deja = set(open(DEJA, encoding="utf-8").read().split("\n")) if os.path.exists(DEJA) else set()
    choix, reserve, vus = {}, {}, set()
    def prendre(k, n):
        t = sans(n["titre"])[:60]
        if n["cle"] in deja or t in vus: return False
        vus.add(t); deja.add(n["cle"]); m = {a: b for a, b in n.items() if a[0] != "_"}; choix.setdefault(k, []).append({**m, "matiere": COURS[k]["famille"], "sujet": k}); return True
    for k, c in COURS.items():
        c["cle"] = k; libres = depart(k, deja); l = libres[:1] + bnf(c, deja) + libres[1:]; reserve[k] = l
        while l and len(choix.get(k, [])) < PAR_SUJET: prendre(k, l.pop(0))
        print(f"{c['nom']} : {len(choix.get(k, []))} ({sum(x['verifier'] for x in choix.get(k, []))} à vérifier), {len(l)} en réserve", flush=True)
    # places libres : d'abord les sujets enseignés dans plusieurs cours, puis les autres, un livre à la fois ; jamais un éditeur inconnu pour remplir
    ordre, encore = sorted(COURS, key=lambda k: -len(COURS[k]["cours"])), True
    while encore and sum(map(len, choix.values())) < TOTAL:
        encore = False
        for k in ordre:
            if sum(map(len, choix.values())) >= TOTAL: break
            while reserve[k]:
                n = reserve[k].pop(0)
                if not n["verifier"] and prendre(k, n): encore = True; break
    livres = [x for k in COURS for x in choix.get(k, [])]
    if apercu:
        for x in livres: print(f"  {COURS[x['sujet']]['nom']} | {x['annee']} | {x['titre'][:90]} | {x['editeur'][:25]}{' | À VÉRIFIER' if x['verifier'] else ''}")
        print(f"Aperçu : {len(livres)} livres, {nb} demandes ; rien n'est écrit."); return 0
    if len(livres) < 40: print("❌ Moins de 40 livres trouvés : rien n'est écrit (catalogue en panne ?)."); return 1
    avant["semaines"] = ([{"le": lundi.isoformat(), "livres": livres}] + [s for s in avant["semaines"] if s["le"] != lundi.isoformat()])[:SEMAINES]
    avant["sujets"] = {k: dict(nom=c["nom"], famille=c["famille"], cours=c["cours"]) for k, c in COURS.items()}
    json.dump(avant, open(SORTIE, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":")); open(DEJA, "w", encoding="utf-8").write("\n".join(sorted(x for x in deja if x)))
    print(f"✅ {len(livres)} livres proposés, {os.path.getsize(SORTIE) // 1024} Ko, {nb} demandes"); return 0
if __name__ == "__main__": sys.exit(main())
