#!/usr/bin/env python3
"""GSTF · Relecture des réponses de « Aide » par Grammalecte (v716).

Passe le correcteur Grammalecte du site (grammalecte/correcteur.js, sur la machine : rien ne sort)
sur le titre et les étapes de chaque réponse de aide.js, et liste les fautes trouvées.
Ce contrôle AVERTIT seulement (il ne bloque pas la version) : un nom propre ou un mot technique
peut être signalé à tort. Les mots du site connus pour être justes sont dans IGNORER.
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

TYPO = re.compile(r"^(Typographie|Nombre ordinal|Écriture épicène|Points superflus|Pas d’espace|Il manque un espace|Tiret d’incise|Pour indiquer une troncature|Ou il faut une virgule|Espace)")

LIRE = r"""
const fs=require('fs');global.window={};const s=fs.readFileSync(process.argv[1]+'/aide.js','utf8');
const i=s.indexOf('window.AIDE_DONNEES=');let j=i+'window.AIDE_DONNEES='.length,d=0,k=j,q=null;
for(;k<s.length;k++){const c=s[k];if(q){if(c==='\\'){k++;continue}if(c===q)q=null;continue}
 if(c==='"'||c==="'"||c==='`'){q=c;continue}if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(d===0){k++;break}}}
process.stdout.write(JSON.stringify(eval(s.slice(j,k))));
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
            fautes.append({"reponse": q, "extrait": extrait, "message": e["msg"], "suggestions": e.get("sug") or []})
    return len(T), fautes


if __name__ == "__main__":
    n, F = relire()
    lignes = ["## Relecture des réponses de « Aide » (Grammalecte)", ""]
    if not F:
        lignes.append(f"- ✅ {n} textes relus : aucune faute signalée.")
    else:
        lignes.append(f"- ⚠️ {n} textes relus : {len(F)} faute(s) possible(s) (à vérifier ; un nom propre peut être signalé à tort) :")
        for f in F[:80]:
            sug = (" → " + " / ".join(f["suggestions"][:3])) if f["suggestions"] else ""
            lignes.append(f"  - « {f['extrait']} »{sug} : {f['message']} — dans « {f['reponse'][:70]} »")
    texte = "\n".join(lignes)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
    sys.exit(0)
