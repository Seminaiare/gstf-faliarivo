#!/usr/bin/env python3
"""GSTF · Relecture des réponses de « Aide » par Grammalecte (v716).

Passe le correcteur Grammalecte du site (grammalecte/correcteur.js, sur la machine : rien ne sort)
sur le titre et les étapes de chaque réponse de aide.js, et liste les fautes trouvées.
Depuis F1 (« zéro faute »), ce contrôle BLOQUE la version : toute faute signalée fait échouer le garde-fou,
sauf si elle figure dans ACCEPTEES (fausse alerte relue, avec sa raison). Les mots du site connus pour être
justes sont dans IGNORER. Toute nouvelle entrée d’ACCEPTEES ou d’IGNORER se relit avant l’envoi.
Usage : python3 outils/relire_aide.py [dossier du dépôt]
"""
import functools, http.server, json, os, re, subprocess, sys, threading, unicodedata
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
# mots propres au site, justes mais absents du dictionnaire
IGNORER = """gstf faliarivo supabase github ovh netlify cloudflare whatsapp facebook youtube gmail drive pdf excel word powerpoint
qr ects syllabus syllabi ibid id mvola yas sakafom pitiavana romazava ucm cei vatican lodi vespri secondi primi liturgia ore
sql json csv url wifi email emails https www recto verso copyleaks grammalecte madagascar antananarivo mgr tp tps
webographie usuel annales recteur préfet prefet séminariste séminaristes""".split()

# Fausses alertes relues (F1, 6 décembre 2026) : (texte signalé, début de la question, raison).
# Une entrée ne vaut que pour cette question : la même faute ailleurs reste bloquante.
ACCEPTEES = [
    ("A A", "Imprimer en une fois les fiches", "lettres-exemples de l’ordre d’impression (A A A, B B B)"),
    ("B B", "Imprimer en une fois les fiches", "lettres-exemples de l’ordre d’impression"),
    ("A", "Voir tous les livres du GSTF", "les lettres A B C… Z de l’index"),
    ("Cours", "Changer le semestre, la classe", "message du site cité : « Cours enregistré »"),
    ("enlève", "Fixer la date limite de saisie", "« l’enlève » : pronom + verbe, phrase juste"),
    ("Absents", "Marquer les absents avec les numéros", "nom de la case à l’écran : « Absents : n° … »"),
    ("Grand", "Relier de nouveau la chaîne YouTube", "nom de la chaîne : « Grand Séminaire… »"),
    ("Anciens", "Où voir les archives et l’histoire", "nom de la page : « Anciens du Séminaire »"),
    ("Anciens", "Voir ou ajouter les anciens", "nom de l’onglet : « Anciens »"),
    ("Onglet", "Voir ou ajouter les anciens", "nom de l’onglet : « Anciens »"),
    ("Sainte Thérèse", "Adresse du Séminaire", "nom officiel du Séminaire, écrit ainsi sur ses documents (changement : décision du Préfet)"),
    ("Sainte Thérèse", "Qu’est-ce que le Grand Séminaire", "nom officiel du Séminaire (changement : décision du Préfet)"),
    ("memoires", "Master II : suivre les mémoires", "nom de fichier : 202_memoires_master.sql"),
    ("., ", "Normes du GSTF : deuxième citation", "abréviations « Ibid., Id. » des normes du GSTF"),
    (".,", "Normes du GSTF : deuxième citation", "abréviations « Ibid., Id. » des normes du GSTF"),
    (", .", "Le site ou l’application peut-il", "extensions de fichiers citées (.exe, .apk…)"),
    (" .", "Le site ou l’application peut-il", "extensions de fichiers citées (.exe, .apk…)"),
    ("Cochez la", "Demander une attestation de scolarité", "« Cochez la ou les années » : phrase juste"),
    ("et", "Corriger ma bibliographie", "après l’abréviation « Ibid. »"),
]

TYPO = re.compile(r"^(Typographie|Nombre ordinal|Écriture épicène|Points superflus|Pas d’espace|Il manque un espace|Tiret d’incise|Pour indiquer une troncature|Ou il faut une virgule|Espace)")

LIRE = r"""
const fs=require('fs');global.window={};const s=fs.readFileSync(process.argv[1]+'/aide.js','utf8');
const i=s.indexOf('window.AIDE_DONNEES=');let j=i+'window.AIDE_DONNEES='.length,d=0,k=j,q=null;
for(;k<s.length;k++){const c=s[k];if(q){if(c==='\\'){k++;continue}if(c===q)q=null;continue}
 if(c==='"'||c==="'"||c==='`'){q=c;continue}if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(d===0){k++;break}}}
const A=eval(s.slice(j,k));
/* C1 : les leçons de « Me former » sont relues comme les réponses */
const il=s.indexOf('window.AIDE_LECONS=');
if(il>=0){let a=il+'window.AIDE_LECONS='.length,dd=0,kk=a,qq=null;
 for(;kk<s.length;kk++){const c=s[kk];if(qq){if(c==='\\'){kk++;continue}if(c===qq)qq=null;continue}
  if(c==='"'||c==="'"||c==='`'){qq=c;continue}if(c==='['||c==='{')dd++;else if(c===']'||c==='}'){dd--;if(dd===0){kk++;break}}}
 for(const m of eval(s.slice(a,kk))){for(const l of m.lecons)A.push({q:"Leçon : "+l.titre,e:[l.but,...l.etapes,l.pourquoi,...l.montrer.map(x=>x[2])]});
  for(const c of m.controle||[])A.push({q:"Contrôle "+m.titre+" : "+c.q,e:c.c})}}
/* v883 : les modules de la formation (m-formation.js, window.AIDE_LECONS.push(…)) sont relus aussi */
try{const f=fs.readFileSync(process.argv[1]+'/m-formation.js','utf8'),ip=f.indexOf('window.AIDE_LECONS.push(');
 if(ip>=0){let a=ip+'window.AIDE_LECONS.push('.length,dd=1,kk=a,qq=null;
  for(;kk<f.length;kk++){const c=f[kk];if(qq){if(c==='\\'){kk++;continue}if(c===qq)qq=null;continue}
   if(c==='"'||c==="'"||c==='`'){qq=c;continue}if(c==='('||c==='['||c==='{')dd++;else if(c===')'||c===']'||c==='}'){dd--;if(dd===0)break}}
  for(const m of eval('['+f.slice(a,kk)+']')){for(const l of m.lecons)A.push({q:"Leçon : "+l.titre,e:[l.but,...l.etapes,l.pourquoi,...l.montrer.map(x=>x[2])]});
   for(const c of m.controle||[])A.push({q:"Contrôle "+m.titre+" : "+c.q,e:c.c})}}}catch(e){if(e.code!=='ENOENT')throw e}
process.stdout.write(JSON.stringify(A));
"""


def textes():
    A = json.loads(subprocess.run(["node", "-e", LIRE, RACINE], capture_output=True, text=True, check=True).stdout)
    out = []
    for a in A:
        for t in [a["q"]] + list(a.get("e") or []):
            t = re.sub(r"^\[admin\]\s*", "", str(t))
            t = re.sub(r"\{\{[^}]*\}\}", "…", t)
            out.append((a["q"], t))
    return out


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def relire():
    T = textes()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            pg.goto(f"http://127.0.0.1:{port}/robots.txt")
            res = pg.evaluate("""async ([paras, ign]) => {
                const w = new Worker('/grammalecte/correcteur.js');
                await new Promise(ok => { w.onmessage = e => { if (e.data && e.data.pret) ok(); }; });
                return await new Promise((ok, ko) => { w.onmessage = e => { if (e.data && e.data.id === 1) e.data.ok ? ok(e.data.out) : ko(e.data.err); };
                    w.postMessage({ id: 1, paras, ignorer: ign }); });
            }""", [[t for _, t in T], IGNORER])
            b.close()
    finally:
        srv.shutdown()
    fautes = []
    for (q, t), errs in zip(T, res):
        for e in errs:
            extrait = t[e["d"]:e["f"]]
            if e["type"] == "o":
                # mot inconnu : signalé seulement s'il manque un accent (« memoires » → « mémoires ») ;
                # noms propres, mots latins ou italiens, sigles : pas des fautes
                sans = lambda x: unicodedata.normalize("NFD", x).encode("ascii", "ignore").decode().lower()
                if not any(sans(x) == sans(extrait) and x.lower() != extrait.lower() for x in (e.get("sug") or [])):
                    continue
            elif TYPO.search(e["msg"]):
                continue   # choix typographiques du site (4e, …, tirets) : pas des fautes de français
            if any(extrait == a and q.startswith(d) for a, d, _ in ACCEPTEES):
                continue
            fautes.append({"reponse": q, "extrait": extrait, "message": e["msg"], "suggestions": e.get("sug") or []})
    return len(T), fautes


if __name__ == "__main__":
    n, F = relire()
    lignes = ["## Relecture des réponses de « Aide » (Grammalecte)", ""]
    if not F:
        lignes.append(f"- ✅ {n} textes relus : aucune faute ({len(ACCEPTEES)} fausses alertes relues, voir ACCEPTEES).")
    else:
        lignes.append(f"- ❌ {n} textes relus : {len(F)} faute(s). Corriger le texte, ou, si c’est une fausse alerte (nom propre, libellé cité), l’ajouter à ACCEPTEES avec sa raison :")
        for f in F[:80]:
            sug = (" → " + " / ".join(f["suggestions"][:3])) if f["suggestions"] else ""
            lignes.append(f"  - « {f['extrait']} »{sug} : {f['message']} — dans « {f['reponse'][:70]} »")
    texte = "\n".join(lignes)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
    sys.exit(1 if F else 0)
