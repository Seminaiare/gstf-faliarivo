#!/usr/bin/env python3
"""GSTF · Relevés des anciens (v1150, v1155) : une panne de lecture ne doit jamais s'afficher comme « aucun bulletin enregistré ».
Usage : python3 outils/essai_anciens.py [dossier du dépôt]"""
import os, re, sys
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
s = open(os.path.join(R, "espace.js"), encoding="utf-8").read()
def bloc(nom, suivant):
    i = s.index("function " + nom + "("); i = i - 6 if s[i - 6:i] == "async " else i
    j = s.index("function " + suivant + "(", i + 20); j = j - 6 if s[j - 6:j] == "async " else j
    return s[i:j]
CODE = "const ANC={lus:[],base:null};\n" + re.search(r'const ANC_LISTE="[^"]*";', s).group(0) + bloc("ancToutLire", "ancCompleter") + bloc("ancMots", "ancControleHtml") + bloc("ancProche", "ancDoc") + bloc("renderAdminAnciens", "carteDosHtml")
FAUX = """
const $=x=>document.querySelector(x),esc=x=>String(x).replace(/</g,"&lt;"),errText=e=>e.message,isAdmin=()=>true,estPrefetRole=()=>true,aRole=()=>true,ancBrancher=()=>{},ancControleHtml=()=>"",
sans=x=>String(x||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase(),ancCle=x=>sans(x).replace(/[^a-z]+/g," ").trim(),anLabel=x=>x+"e année",n2=x=>x.toFixed(2),toast=(a,b)=>{window.__toast=a+" "+b},ancMatricules=()=>{},ancLireFichiers=async()=>{window.__lu=1;return[]};
window.mode="panne";const L=[{id:1,cle:"rabemananjara alexandre",matricule:"GSTF-2004-001",nom:"RABEMANANJARA",prenoms:"Alexandre",annee_academique:"2004-2005",classe:1,moyenne:12}];
const rep=()=>mode==="panne"?{error:{message:"Failed to fetch"}}:{data:mode==="vide"?[]:L,count:mode==="vide"?0:1};
window.__maj=[];function localStorageFaux(){const m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m[k]||null,setItem:(k,v)=>{m[k]=v}}})}
const sb={from:()=>({update:v=>({in:(c,ids)=>({select:async()=>{if(window.__refus)return{data:[]};__maj.push([v,ids]);return{data:ids.map(id=>({id}))}}})}),select:()=>{const o={order:()=>o,range:async()=>rep(),then:f=>f(rep())};return o}})};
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
    # v1155 : classes à chercher, « même personne ? », réunir, annuler, « deux personnes »
    pg.evaluate("""()=>{localStorageFaux();let id=100;const b=(mat,nom,pre,l)=>l.map(([c,a])=>({id:id++,cle:ancCle(nom+' '+pre),matricule:mat,nom,prenoms:pre,annee_academique:a+'-'+(a+1),classe:c,moyenne:12}));
      ANC.base=[...b('GSTF-2004-001','RABEMANANJARA','Éric Paul',[[1,2004]]),...b('GSTF-2005-001','RABEMANANJARA','Eric-Paul',[[2,2007],[3,2008]]),   /* même nom, études interrompues */
        ...b('GSTF-2004-002','RANDRIANASOLO','Luc Marie',[[1,2004],[2,2005]]),...b('GSTF-2004-003','RANDRIANASOLOO','Luc',[[3,2006]]),   /* une lettre, un prénom en moins : 2 manques, 1 paire */
        ...b('GSTF-2004-004','RAKOTO','Jean Pierre',[[1,2004]]),...b('GSTF-2004-005','RAKOTO','Jean Claude',[[2,2005]]),   /* un seul prénom commun : à vérifier de près */
        ...b('GSTF-2004-006','SOLO','Jean Marie',[[1,2004]]),...b('GSTF-2004-007','RABE','Jean Marie',[[2,2005]]),   /* autre nom de famille : vrai manque */
        ...b('GSTF-2004-008','HERY','Tiana Fidy',[[1,2004],[2,2005]]),...b('GSTF-2003-009','HERY','Tiana Fidy',[[2,2005],[3,2006]]),   /* tous deux en 2005-2006 : deux personnes */
        ...['UN','DEUX','TROIS','QUATRE','CINQ','SIX'].flatMap((n,k)=>b('GSTF-2015-01'+k,'PROMO'+n,'Test',[[2,2016]]))]}""")
    m = pg.evaluate("ancManques(ANC.base)"); P = [[x["a"][0]["nom"], x["sur"], x["manque"]] for x in m["memes"]]
    verifier(P == [["RABEMANANJARA", 2, 1], ["RANDRIANASOLOO", 2, 2], ["RAKOTO", 1, 1]], f"« même personne ? » : {P}")
    verifier([[x["annee"], x["classe"], x["manque"], x["ici"]] for x in m["classes"]][0] == [2015, 1, 6, 0] and len(m["pers"]) == 8 and m["faux"] == 4, "classes à chercher : " + str(m["classes"]))
    pg.evaluate("ancManquesMaj(document.querySelector('#adm-anciens'))"); t = pg.inner_text("#ancManq summary >> nth=0")
    verifier("8 bulletin(s), surtout dans 1 classe(s)" in t and "3 « même personne ? »" in t, "résumé : " + t)
    pg.click("#ancManq summary >> nth=0"); verifier("2015-2016" in pg.inner_text("#ancClasses") and "aucun" in pg.inner_text("#ancClasses"), "tableau des classes")
    if os.environ.get("GSTF_CAPTURES"): pg.screenshot(path=os.environ["GSTF_CAPTURES"] + "/anciens.png", full_page=True)
    mats = lambda nom: pg.evaluate("n=>ANC.base.filter(x=>x.nom.startsWith(n)).map(x=>x.matricule)", nom)
    dial = []; pg.on("dialog", lambda d: (dial.append(d.message), d.dismiss() if len(dial) == 1 else d.accept()))
    pg.click("[data-anc-meme='0']"); verifier(len(set(mats("RABEMAN"))) == 2 and not pg.evaluate("window.__maj.length"), "« Annuler » de la question ignoré")
    pg.evaluate("window.__refus=1"); pg.click("[data-anc-meme='0']"); pg.wait_for_timeout(100); verifier(len(set(mats("RABEMAN"))) == 2 and "Non enregistré" in pg.evaluate("window.__toast"), "refus de la base non signalé")
    pg.evaluate("window.__refus=0;window.__maj=[]"); pg.click("[data-anc-meme='0']"); pg.wait_for_timeout(100)
    verifier(mats("RABEMAN") == ["GSTF-2004-001"] * 3 and pg.evaluate("window.__maj") == [[{"matricule": "GSTF-2004-001"}, [101, 102]]], "réunion : " + str(pg.evaluate("window.__maj")))
    verifier(pg.locator("[data-anc-paire]").count() == 2 and "Réunis" in pg.inner_text("#ancManq") and pg.locator("#ancManq[open]").count() == 1, "après la réunion")
    pg.click("[data-anc-defaire]"); pg.wait_for_timeout(100); verifier(mats("RABEMAN") == ["GSTF-2004-001", "GSTF-2005-001", "GSTF-2005-001"] and pg.locator("[data-anc-paire]").count() == 3, "« Annuler » ne remet pas l'ancien matricule")
    pg.click("[data-anc-autre='2']"); verifier(pg.locator("[data-anc-paire]").count() == 2 and pg.evaluate("ancManques(ANC.base,ancAutres()).pers.length") == 9 and not [x for x in pg.evaluate("window.__maj") if "RAKOTO" in str(x)], "« Deux personnes »")
    pg.evaluate("window.mode='ok'; renderAdminAnciens()"); pg.wait_for_timeout(200); verifier(pg.locator("#ancManq").count() == 1, "liste des manquants absente")
    b.close()
fautes += err
print("essai_anciens : " + ("tout est en ordre" if not fautes else "❌ " + " ; ".join(fautes))); sys.exit(bool(fautes))
