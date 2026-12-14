#!/usr/bin/env python3
"""GSTF · Garde-fou : Sakafom-pitiavana, répartition, ventes et contrôle à l’entrée (v1044).

Avec la fausse base (qui ignore la pagination : moins de 1000 lignes) : 900 billets, 3 par interne, aucun aux externes, « tout le reste » au Père Préfet ;
plage vendue « par » une personne, payée en espèces ; contrôle à l’entrée : billet valable (entrée enregistrée),
même billet une 2e fois (refusé), code QR faux, autre année, QR du plan, billet perdu, vendu non payé.
Aucune erreur JavaScript.
Usage : python3 outils/essai_sakafo.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def ok(c, m):
    if not c:
        pb.append(m)


def confirmer(pg):
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{const d=[...document.querySelectorAll('dialog[open], [role=dialog]')].pop();const b=d&&[...d.querySelectorAll('button')].filter(x=>!/annuler|fermer|✕/i.test(x.textContent)).pop();b&&b.click()}")
    pg.wait_for_timeout(700)


with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(service_workers="block")
    pg = c.new_page()
    err = []
    pg.on("pageerror", lambda e: err.append(str(e)))
    pg.add_init_script(FAUSSE)
    pg.goto(f"http://127.0.0.1:{PORT}/index.html")
    pg.wait_for_timeout(3000)
    pg.evaluate("()=>{state.profil={type:'enseignant',role:'prefet',id:1,email:'p@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}}")
    pg.evaluate("()=>chargerEspace()")
    pg.wait_for_timeout(2000)
    pg.evaluate("""()=>{const DB=window.__DB;DB.reglages=(DB.reglages||[]).filter(r=>r.cle!=='sakafo');
      DB.reglages.push({cle:'sakafo',valeur:{edition:'2027',date:'2027-05-23',numero_debut:1,numero_fin:900,montant:60000,billet_modele:'marial',qr_cle:'0123456789abcdef01234567',prefet_nom:'P. Préfet'}});
      DB.sakafo_billets=[];const D=['Antananarivo','Antsirabe','Miarinarivo'];
      DB.etudiants=[...Array(10)].map((_,i)=>({id:1000+i,nom:'NOM'+i,prenoms:'Frère'+i,origine:i<8?D[i%3]:'Congrégation X',telephone:'',annee:1+i%3,actif:true}))}""")
    pg.evaluate("()=>{let z=document.getElementById('adm-sakafo');if(!z){z=document.createElement('div');z.id='adm-sakafo';document.body.appendChild(z)}z.hidden=false;return renderAdminSakafo()}")
    pg.wait_for_timeout(1500)
    ok(pg.locator("#skPrefReste").count() == 1, "case « tout le reste » absente")
    pg.evaluate("()=>{document.querySelectorAll('[data-sk-par$=e]').forEach(x=>x.value=0);document.querySelectorAll('[data-sk-par$=i]').forEach(x=>x.value=3);document.querySelector('#skPrefReste').checked=true;document.querySelector('#skRepartir').click()}")
    confirmer(pg)
    pg.wait_for_timeout(1000)
    r = pg.evaluate("()=>{const B=window.__DB.sakafo_billets;return{n:B.length,pref:B.filter(x=>x.vendeur_nom==='P. Préfet').length,ext:B.filter(x=>x.diocese==='Congrégation X').length,etu:B.filter(x=>x.vendeur_type==='etudiant').length,max:Math.max(...B.map(x=>x.numero))}}")
    ok(r["n"] == 900 and r["etu"] == 24 and r["pref"] == 876 and r["ext"] == 0 and r["max"] == 900, f"répartition inattendue : {r}")
    # la base a le SQL 335 : nouvelles colonnes avec leurs valeurs par défaut
    pg.evaluate("()=>{window.__DB.sakafo_billets.forEach(x=>Object.assign(x,{vendu:!!x.vendu,paiement:x.paiement||'',vendu_par:'',mvola_ref:'',encaisse_par:'',perdu:false,entre_le:null,entre_par:''}));SK_335=null;return renderAdminSakafo()}")
    pg.wait_for_timeout(800)
    # vente d’une plage par le Préfet
    pg.evaluate("()=>{const q=s=>document.querySelector(s);q('#skVDe').value=800;q('#skVA').value=804;q('#skVPar').value='P. Jean';q('#skVPaie').value='especes';q('#skVOk').click()}")
    confirmer(pg)
    r = pg.evaluate("()=>window.__DB.sakafo_billets.filter(x=>x.numero>=800&&x.numero<=804).map(x=>[x.vendu,x.paiement,x.vendu_par,x.encaisse_par])")
    ok(all(x[0] and x[1] == "especes" and x[2] == "P. Jean" and x[3] for x in r), f"plage vendue mal enregistrée : {r}")
    ok("P. Jean" in pg.inner_text("#skVentes"), "tableau « vendus par » sans P. Jean")
    # billet perdu et billet vendu non payé
    pg.evaluate("()=>{const B=window.__DB.sakafo_billets;B.find(x=>x.numero===810).perdu=true;Object.assign(B.find(x=>x.numero===811),{vendu:true});return renderAdminSakafo()}")
    pg.wait_for_timeout(800)
    # v1046 : impression, un seul #mCadre visible (sinon cadre doré et fondu crème perdus à l’impression)
    pg.evaluate("()=>{try{localStorage.setItem('gstf-pdf-su','1')}catch{};window.print=()=>{};return skImprimer(skMarRectos([1,2,3,4]))}")
    pg.wait_for_timeout(1500)
    n = pg.evaluate("()=>document.querySelectorAll('[id=mCadre]').length")
    ok(n == 1, f"impression : {n} éléments #mCadre dans la page (il en faut 1, celui de la feuille imprimée)")
    pg.evaluate("()=>{window.dispatchEvent(new Event('afterprint'));document.getElementById('printArea').innerHTML=''}")
    # contrôle à l’entrée
    pg.evaluate("()=>skEntree()")
    pg.wait_for_timeout(1200)
    ok(pg.locator("#skE").count() == 1, "écran du contrôle à l’entrée absent")

    def montrer(t):
        pg.evaluate("t=>skEntreeMontrer(skEntreeLire(t))", t)
        pg.wait_for_timeout(700)
        return pg.inner_text("#skE [data-ske-res]")
    q = pg.evaluate("()=>skMarQrTexte(800)")
    t = montrer(q)
    ok("ENTRÉE ENREGISTRÉE" in t, f"billet payé non admis : {t!r}")
    ok(pg.evaluate("()=>!!window.__DB.sakafo_billets.find(x=>x.numero===800).entre_le"), "entrée non enregistrée dans la base")
    t = montrer(q)
    ok("DÉJÀ ENTRÉ" in t, f"2e passage non refusé : {t!r}")
    t = montrer(q[:-3] + ("AAA" if not q.endswith("AAA") else "BBB"))
    ok("FAUX" in t, f"code QR faux non refusé : {t!r}")
    t = montrer(pg.evaluate("()=>skMarQrTexte(801)").replace("SK2027", "SK2026"))
    ok("autre année" in t, f"billet d’une autre année non refusé : {t!r}")
    t = montrer("https://maps.app.goo.gl/x")
    ok("plan" in t, f"QR du plan mal expliqué : {t!r}")
    t = montrer(pg.evaluate("()=>skMarQrTexte(810)"))
    ok("perdu" in t.lower(), f"billet perdu non refusé : {t!r}")
    t = montrer(pg.evaluate("()=>skMarQrTexte(811)"))
    ok("argent pas encore remis" in t and "Faire entrer" in t, f"vendu non payé : {t!r}")
    t = montrer(pg.evaluate("()=>skMarQrTexte(812)"))
    ok("Pas encore marqué vendu" in t, f"billet non vendu : {t!r}")
    pg.evaluate("()=>document.querySelector('#skE [data-ske-x]').click()")
    pg.wait_for_timeout(800)
    for e in err:
        pb.append("erreur JavaScript : " + e)
    b.close()
srv.shutdown()
if pb:
    print("⛔ Sakafom-pitiavana :")
    for x in pb:
        print(" -", x)
    sys.exit(1)
print("✅ Sakafom-pitiavana : répartition (reste au Préfet), ventes « vendu par » et contrôle à l’entrée conformes.")
