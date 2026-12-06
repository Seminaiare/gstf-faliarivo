#!/usr/bin/env python3
"""GSTF · Garde-fou : le moteur commun du hors connexion (v781).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
« Sans réseau » est simulé : l'appareil passe hors ligne et la fausse base répond « Failed to fetch ».
Vérifie, sur téléphone, avec un professeur :
  1. la liste de l'appel ouverte avec Internet est gardée ; sans réseau, elle se rouvre avec « à jour au … » ;
  2. un appel saisi sans réseau va dans la file : compteur « 📤 1 en attente d'envoi » ;
  3. au retour du réseau, il part tout seul, une seule fois (pas de doublon), et le compteur disparaît ;
  4. une saisie refusée par le site reste visible (« ⚠️ 1 refusé ») avec sa raison ; « Abandonner » la retire ;
  5. la déconnexion avertit s'il reste des saisies, et efface la file et les copies de ce compte ;
  6. avec le fichier 240 (fonction appel_enregistrer, imitée ici) : l'appel part par la fonction avec le numéro
     unique de la saisie ; un second envoi du même numéro ne crée rien ; « notes verrouillées » revient comme refus ;
  7. aucune erreur JavaScript.
Usage : python3 outils/essai_file_hl.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
# la fausse base « sans réseau » : chaque requête répond comme un fetch qui échoue ; « refus » : comme un refus du site
PANNE = """(()=>{const t=setInterval(()=>{try{if(typeof sb==='undefined'||!sb||sb.__panne)return;const f=sb.from.bind(sb),r=sb.rpc.bind(sb);
  const err=m=>{const p=new Proxy({}, {get:(o,k)=>k==='then'?(ok)=>Promise.resolve({data:null,error:{message:m}}).then(ok):()=>p});return p};
  sb.auth.signOut=sb.auth.signOut||(async()=>({error:null}));sb.from=x=>window.__panne?err(window.__panne):f(x);sb.rpc=(x,a)=>window.__panne?err(window.__panne):r(x,a);sb.__panne=1;clearInterval(t)}catch(e){}},50)})();"""


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block")
        pg = c.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        pg.add_init_script(FAUSSE); pg.add_init_script(PANNE)
        pg.route("**/*", lambda r: r.fulfill(status=404, body="") if ("supabase" in r.request.url and r.request.url.endswith(".js"))
                 else (r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body="")))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
        cours = pg.evaluate("""()=>{const k=COURS.find(c=>c.an===1);__DB.etudiants=[{id:31,numero:1,nom:"ANDRY",prenoms:"Paul",annee:1,actif:true},{id:32,numero:2,nom:"RABE",prenoms:"Jean",annee:1,actif:true}];
            __DB.notes=[{etudiant_id:31,cours_id:k.id,note:14}];__DB.presences=[];__DB.notes_verrous=[];
            state.profil={type:'enseignant',role:'enseignant',id:k.prof,email:'essai.prof@gstf',prenoms:'Essai',nom:'PROF'};window.isAdmin=()=>false;
            try{renderSessionChip()}catch(e){}showTab('professeur');fillCourses();const s=document.querySelector('#courseSelect');s.value=k.id;return k}""")
        pg.evaluate("async()=>{await loadRoster()}"); pg.wait_for_timeout(500)
        noms = lambda: pg.evaluate("()=>[...document.querySelectorAll('#rosterBody tr[data-id]')].map(t=>t.dataset.id)")
        if noms() != ["31", "32"]: pb.append(f"1. la liste ne s'ouvre pas avec Internet : {noms()}")
        # 1. sans réseau : la liste revient de la copie
        c.set_offline(True); pg.evaluate("()=>{window.__panne='TypeError: Failed to fetch'}")
        pg.evaluate("async()=>{await loadRoster()}"); pg.wait_for_timeout(300)
        if noms() != ["31", "32"]: pb.append(f"1. sans réseau, la liste gardée ne se rouvre pas : {noms()}")
        if "à jour au" not in pg.inner_text("#rosterBarre"): pb.append("1. sans réseau, la date « à jour au … » ne s'affiche pas")
        # 2. appel sans réseau : n° 2 absent, puis « Enregistrer »
        pg.evaluate("()=>{const r=document.querySelector('#rosterBody tr[data-id=\"32\"]');r.dataset.pres='A';r.dataset.sale='1'}")
        pg.evaluate("()=>{window.confirm=()=>true;document.querySelector('#saveRoster').click()}"); pg.wait_for_timeout(800)
        txt = lambda: pg.evaluate("()=>{const b=document.getElementById('hlPastille');return b&&!b.hidden?b.textContent:''}")
        if "1 en attente" not in txt(): pb.append(f"2. après un appel sans réseau, le compteur ne dit pas « 1 en attente » : « {txt()} »")
        # 3. retour du réseau : envoi seul, une fois
        avant = pg.evaluate("()=>__appels.filter(a=>a.table==='presences'&&a.op==='upsert').length")
        c.set_offline(False); pg.evaluate("()=>{window.__panne=null;dispatchEvent(new Event('online'))}"); pg.wait_for_timeout(2500)
        pg.evaluate("async()=>{await FILE_HL.envoyer()}"); pg.wait_for_timeout(500)   # un second envoi ne doit rien renvoyer
        n = pg.evaluate("()=>__appels.filter(a=>a.table==='presences'&&a.op==='upsert').length") - avant
        if n != 1: pb.append(f"3. au retour du réseau, l'appel est envoyé {n} fois au lieu d'une")
        if txt(): pb.append(f"3. le compteur reste affiché après l'envoi : « {txt()} »")
        # 4. refus par le site
        pg.evaluate("""()=>{window.__panne='permission denied for table presences';const e={cid:document.querySelector('#courseSelect').value,date:'2026-12-01',duree:2,upNotes:[],delNotes:[],upPres:[{etudiant_id:31,cours_id:'x',date_seance:'2026-12-01',statut:'A'}],delPres:[]};
            FILE_HL.mettre('appel',e,'Essai de refus')}"""); pg.wait_for_timeout(1500)
        if "1 refusé" not in txt(): pb.append(f"4. une saisie refusée n'apparaît pas comme « refusé » : « {txt()} »")
        pg.evaluate("()=>{window.__panne=null;document.getElementById('hlPastille').click()}"); pg.wait_for_timeout(300)
        if "Raison :" not in pg.inner_text("#hlDlg") or "Essai de refus" not in pg.inner_text("#hlDlg"): pb.append("4. la saisie refusée et sa raison ne sont pas montrées")
        pg.evaluate("()=>{window.confirm=()=>true;const b=document.querySelector('#hlDlg [data-hl-ab]');b&&b.click()}"); pg.wait_for_timeout(300)
        if txt() or pg.evaluate("()=>FILE_HL.lire().length"): pb.append("4. « Abandonner » ne retire pas la saisie refusée")
        pg.evaluate("()=>{const d=document.querySelector('#hlDlg');d&&d.open&&d.close()}")
        # 5. déconnexion avec une saisie en attente : avertissement ; refus de l'utilisateur = rien ne change ; accord = tout effacé
        pg.evaluate("()=>{window.__panne='TypeError: Failed to fetch';FILE_HL.mettre('appel',{cid:'x',date:'2026-12-02',duree:2,upNotes:[],delNotes:[],upPres:[{etudiant_id:31,cours_id:'x',date_seance:'2026-12-02',statut:'A'}],delPres:[]},'Essai de déconnexion')}"); pg.wait_for_timeout(600)
        pg.evaluate("()=>{window.__vu='';window.confirm=m=>{window.__vu=m;return false};document.querySelector('#logoutBtn').click()}"); pg.wait_for_timeout(500)
        if "pas encore envoyée" not in pg.evaluate("()=>window.__vu"): pb.append("5. la déconnexion n'avertit pas des saisies non envoyées")
        if not pg.evaluate("()=>FILE_HL.lire().length"): pb.append("5. en refusant l'avertissement, la saisie a quand même été effacée")
        pg.evaluate("()=>{window.confirm=()=>true;document.querySelector('#logoutBtn').click()}"); pg.wait_for_timeout(800)
        reste = pg.evaluate("()=>Object.keys(localStorage).filter(k=>/^gstf-(file|hl)-essai\\.prof/.test(k)||k==='gstf-profil-hl')")
        if reste: pb.append(f"5. après la déconnexion, des copies de ce compte restent sur l'appareil : {reste}")
        # 6. avec le fichier 240 : une fausse fonction appel_enregistrer qui retient les numéros reçus
        pg.evaluate("""()=>{window.__panne=null;state.profil={type:'enseignant',role:'enseignant',id:'x',email:'essai.prof2@gstf'};window.__recus=[];const r0=sb.rpc.bind(sb);
            sb.rpc=(n,a)=>{if(n!=='appel_enregistrer')return r0(n,a);if(window.__panne)return Promise.resolve({data:null,error:{message:window.__panne}});
              const deja=__recus.includes(a.p_id);deja||__recus.push(a.p_id);
              return Promise.resolve({data:{ok:true,deja,notes_refusees:a.p_notes.length&&a.p_cours==='VERROU'?'notes verrouillées le 05/12/2026 par P. Préfet':null},error:null})};ROSTER_RPC=null;
            const e={cid:'1MET',date:'2026-12-01',duree:2,upNotes:[],delNotes:[],upPres:[{etudiant_id:31,cours_id:'1MET',date_seance:'2026-12-01',statut:'A'}],delPres:[]};
            window.__panne='TypeError: Failed to fetch';window.__it=FILE_HL.mettre('appel',e,'Essai 240')}""")
        pg.wait_for_timeout(600)
        pg.evaluate("()=>{window.__panne=null}"); pg.evaluate("async()=>{await FILE_HL.envoyer();await FILE_HL.envoyer()}"); pg.wait_for_timeout(300)
        r = pg.evaluate("()=>({recus:__recus,id:__it.id,reste:FILE_HL.lire().length})")
        if r["recus"] != [r["id"]]: pb.append(f"6. l'appel ne part pas par la fonction avec le numéro de la saisie : {r}")
        if r["reste"]: pb.append("6. la saisie reste dans la file après un envoi accepté")
        pg.evaluate("async()=>{await rosterEnvoyer({cid:'1MET',date:'2026-12-01',duree:2,upNotes:[],delNotes:[],upPres:[],delPres:[]},__it.id)}")
        if pg.evaluate("()=>__recus.length") != 1: pb.append("6. un second envoi du même numéro a créé une deuxième saisie")
        pg.evaluate("()=>FILE_HL.mettre('appel',{cid:'VERROU',date:'2026-12-01',duree:2,upNotes:[{etudiant_id:31,cours_id:'VERROU',note:12}],delNotes:[],upPres:[],delPres:[]},'Essai verrou')"); pg.wait_for_timeout(1500)
        v = pg.evaluate("()=>FILE_HL.lire().map(x=>x.etat+' : '+(x.raison||''))")
        if not v or "notes verrouillées" not in v[0]: pb.append(f"6. des notes d'un cours verrouillé ne reviennent pas comme refus avec la raison : {v}")
        if err: pb.append("7. erreurs JavaScript : " + " | ".join(err[:3]))
        b.close()
finally:
    srv.shutdown()

texte = "## Hors connexion : le moteur commun\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Liste de l'appel gardée et rouverte sans réseau ; appel mis en file, compteur, envoi au retour du réseau sans doublon ; refus visible avec sa raison, « Abandonner » ; déconnexion avertie, file et copies effacées ; avec le fichier 240, envoi par la fonction avec le numéro unique, sans doublon, notes verrouillées refusées avec la raison.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
