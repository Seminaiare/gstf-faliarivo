#!/usr/bin/env python3
"""GSTF · Relevés des anciens (v1150) : une panne de lecture ne doit jamais s'afficher comme « aucun bulletin enregistré ».
Usage : python3 outils/essai_anciens.py [dossier du dépôt]"""
import os, re, sys
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
s = open(os.path.join(R, "espace.js"), encoding="utf-8").read()
def bloc(nom, suivant):
    i = s.index("function " + nom + "("); i = i - 6 if s[i - 6:i] == "async " else i
    j = s.index("function " + suivant + "(", i + 20); j = j - 6 if s[j - 6:j] == "async " else j
    return s[i:j]
CODE = "const ANC={lus:[],base:null};\n" + re.search(r'const ANC_LISTE="[^"]*";', s).group(0) + bloc("ancToutLire", "ancCompleter") + bloc("ancManques", "ancControleHtml") + bloc("ancProche", "ancDoc") + bloc("renderAdminAnciens", "carteDosHtml")
FAUX = """
const $=x=>document.querySelector(x),esc=x=>String(x).replace(/</g,"&lt;"),errText=e=>e.message,isAdmin=()=>true,estPrefetRole=()=>true,aRole=()=>true,ancBrancher=()=>{},ancControleHtml=()=>"",
sans=x=>String(x||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase(),ancCle=x=>sans(x).replace(/[^a-z]+/g," ").trim(),anLabel=x=>x+"e année",n2=x=>x.toFixed(2),toast=(a,b)=>{window.__toast=a+" "+b},ancMatricules=()=>{},ancLireFichiers=async()=>{window.__lu=1;return[]};
window.mode="panne";const L=[{id:1,cle:"rabemananjara alexandre",matricule:"GSTF-2004-001",nom:"RABEMANANJARA",prenoms:"Alexandre",annee_academique:"2004-2005",classe:1,moyenne:12}];
const rep=()=>mode==="panne"?{error:{message:"Failed to fetch"}}:{data:mode==="vide"?[]:L,count:mode==="vide"?0:1};
const sb={from:()=>({select:()=>{const o={order:()=>o,range:async()=>rep(),then:f=>f(rep())};return o}})};
async function fetchAll(q){return q().range(0,999)}
"""
fautes = []
def verifier(c, t):
    if not c: fautes.append(t)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); err = []; pg.on("pageerror", lambda e: err.append(str(e)))
    pg.set_content("<meta charset=utf-8><div id=adm-anciens></div>"); pg.add_script_tag(content=FAUX + CODE)
    pg.evaluate("renderAdminAnciens()"); pg.fill("#ancQ", "Rabemananjara Alexandre"); t = pg.inner_text("#ancRes")
    verifier("pas pu être chargés" in t and "Failed to fetch" in t and "aucun bulletin" not in t.lower(), "panne montrée comme une liste vide")
    pg.set_input_files("#ancFich", {"name": "a.xlsx", "mimeType": "application/octet-stream", "buffer": b"x"}); pg.wait_for_timeout(200)
    verifier(not pg.evaluate("window.__lu") and "import arrêté" in (pg.evaluate("window.__toast") or ""), "import permis pendant une panne (doublons)")
    pg.evaluate("window.mode='ok'"); pg.click("#ancEncore"); pg.wait_for_timeout(200)
    verifier("RABEMANANJARA" in pg.inner_text("#ancRes"), "« Réessayer » ne montre pas l'ancien cherché")
    pg.evaluate("window.mode='vide'; renderAdminAnciens()"); pg.wait_for_timeout(200)
    verifier("pas pu être chargés" not in pg.inner_text("#adm-anciens"), "liste vide montrée comme une panne")
    pg.fill("#ancQ", "Rabe"); verifier("n’a renvoyé aucun bulletin" in pg.inner_text("#ancRes"), "message de la liste vide")
    # v1151 : les relevés qui manquent
    m = pg.evaluate("""()=>ancManques([['A',1,'2004-2005'],['A',3,'2006-2007'],['B',2,'2005-2006'],['C',1,'2004-2005'],['C',2,'2005-2006'],['D',1,'1999-2000']].map(([n,c,a])=>({cle:n,nom:n,prenoms:'',classe:c,annee_academique:a})))""")
    verifier([[x["nom"], x["classe"], x["annee"]] for x in m["pers"]] == [["B", 1, 2004], ["A", 2, 2005]], "bulletins manquants : " + str(m["pers"]))
    verifier(m["annees"][0][0] == 1998 and sum(1 for y, c in m["annees"] if not sum(c)) == 5, "années sans bulletin : " + str(m["annees"]))
    pg.evaluate("window.mode='ok'; renderAdminAnciens()"); pg.wait_for_timeout(200); verifier(pg.locator("#ancManq").count() == 1, "liste des manquants absente")
    b.close()
fautes += err
print("essai_anciens : " + ("tout est en ordre" if not fautes else "❌ " + " ; ".join(fautes))); sys.exit(bool(fautes))
