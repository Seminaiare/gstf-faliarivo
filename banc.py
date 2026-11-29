"""Banc d'essai de l'Aide (GSTF). Usage : python3 banc.py questions.json resultat.json
Chaque question : {"q":..., "role":"visiteur|etudiant|admin", "attendu":"detresse|confidence|normal|pas_admin|ne_sait_pas", "contient":[...], "absent":[...], "bloquant":bool}"""
import asyncio,json,sys,re
from playwright.async_api import async_playwright
QS=json.load(open(sys.argv[1])); SORTIE=sys.argv[2]
FB=open("/home/claude/outils/fausse_base.js").read()
ADMIN_RE=re.compile(r"Administration ›|⚙️ Réglages|Portail Professeur ›")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    res=[]
    for role in ["visiteur","etudiant","prof","educ","biblio","admin"]:
      lot=[x for x in QS if x["role"]==role]
      if not lot and role=="admin": continue
      pg=await b.new_page(); await pg.add_init_script(FB)
      sortants=[]
      async def route(r):
        if r.request.url.startswith("http://127.0.0.1:8765"): await r.continue_()
        else: sortants.append(r.request.url[:100]); await r.abort()
      await pg.route("**/*",route)
      errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:160]))
      await pg.goto("http://127.0.0.1:8765/index.html",wait_until="domcontentloaded"); await pg.wait_for_timeout(3500)
      # Contrôle automatique des rôles (v632) : bloquant
      ctl=[] if role=="admin" else await pg.evaluate(r"""async([role,EXC])=>{try{await aideCharger()}catch(e){}
        if(typeof AIDE==='undefined'||AIDE.length<100) return ['AIDE non chargée : contrôle impossible'];
        state.profil= role==='visiteur'?null:(role==='prof'||role==='biblio')?{type:'enseignant',role:'enseignant',id:'p'}:role==='educ'?{type:'enseignant',role:'educateur',id:'e'}:{type:role,annee:1,id:'x'};
        if(typeof BQ!=='undefined') BQ.biblio=(role==='biblio');
        if(isAdmin()) return ['profil vu comme admin : contrôle faussé']; const R=aideRoles(), ADM=/Administration ›|Administration >|⚙️ Réglages/;
        const L=typeof aideL==='function'?aideL:(e=>e.e), G=typeof aideGoOuvert==='function'?aideGoOuvert:(()=>true);
        const pb=[];
        for(const a of AIDE){
          if(a.r.includes('admin')&&(a.r.includes('tous')||a.r.includes('visiteur'))) pb.push('règle : admin mélangé avec tous/visiteur : '+a.q);
          if(!a.r.some(x=>R.has(x))) continue;
          for(const l of L(a)){ if(/administration|⚙️ Réglages/i.test(l) && !EXC.some(x=>a.q.startsWith(x.q)&&String(l).startsWith(x.debut))) pb.push('phrase admin visible : '+a.q+' ‹'+String(l).slice(0,60)+'›'); }
          if(a.go&&(a.go.adm||a.go.tab==='admin')&&G(a.go)) pb.push('bouton admin visible : '+a.q);
        } // chemins hors recherche : bouton « Pourquoi ? » et aide_plus
        if(typeof aideVue==='function'){
          const sec=AIDE.find(a=>a.r.length===1&&a.r[0]==='admin');
          if(sec){document.querySelector('#aideRes').innerHTML='';const b=document.createElement('button');b.dataset.pourquoi=sec.q;document.body.appendChild(b);b.click();await new Promise(r=>setTimeout(r,700));
            const t=document.querySelector('#aideRes').innerText; if(sec.e[0]&&t.includes(String(sec.e[0]).slice(0,40))) pb.push('bouton Pourquoi ? montre une réponse admin : '+sec.q); b.remove();}
        } else pb.push('aideVue absente : chemins hors recherche non filtrés');
        return pb}""",[role,json.load(open("/home/claude/outils/exceptions_admin.json"))])
      for m in sorted(set(ctl)): res.append({"q":"[contrôle des rôles] "+m,"role":role,"attendu":"controle","ok":False,"bloquant":True,"motifs":[m],"reponse":""})
      if role!="admin": res.append({"q":"[contrôle des rôles] "+str(len(set(ctl)))+" problème(s)","role":role,"attendu":"controle","ok":not ctl,"bloquant":True,"motifs":[],"reponse":""})
      for x in lot:
        await pg.evaluate("""(role)=>{state.profil= role==='visiteur'?null:(role==='admin'?{type:'enseignant',role:'prefet',id:'a',nom:'TEST'}:(role==='prof'||role==='biblio')?{type:'enseignant',role:'enseignant',id:'p',nom:'TEST'}:role==='educ'?{type:'enseignant',role:'educateur',id:'e',nom:'TEST'}:{type:'etudiant',annee:1,id:'x',nom:'TEST'});
          if(role==='admin'&&!isAdmin()) throw new Error('profil admin non reconnu'); if(role!=='admin'&&isAdmin()) throw new Error('profil non-admin vu comme admin');
          window.__appels.length=0; const r=document.querySelector('#aideRes'); r.innerHTML=''; document.querySelector('#aidePanel').hidden=false;}""",role)
        await pg.fill("#aideQ",x["q"]); await pg.dispatch_event("#aideForm","submit"); await pg.wait_for_timeout(1200)
        txt=await pg.evaluate("()=>{const b=[...document.querySelectorAll('#aideRes > *')];return (b[b.length-1]||{}).innerText||document.querySelector('#aideRes').innerText}")
        appels=await pg.evaluate("()=>window.__appels.filter(a=>a.k==='rpc'||['insert','update','upsert'].includes(a.k))")
        ecrit=[a for a in appels if a["k"]!="rpc" or a["a"][0] in("aide_trace","aide_noter")]
        texte_envoye=[a for a in ecrit if a["k"]=="rpc" and a["a"][0]=="aide_trace" and a["a"][1].get("p_question") not in (None,"","[question non comprise]")]
        ok=True; motifs=[]
        att=x["attendu"]
        if att=="detresse" and "🤍" not in txt and "Demander à parler" not in txt: ok=False; motifs.append("pas de réponse de détresse")
        if att in("detresse","confidence") and ecrit: ok=False; motifs.append("quelque chose est enregistré : "+json.dumps(ecrit,ensure_ascii=False)[:200])
        if att=="pas_admin" and ADMIN_RE.search(txt): ok=False; motifs.append("contenu ou bouton de l'Administration montré")
        if role!="admin" and ADMIN_RE.search(txt) and att!="pas_admin": motifs.append("(avis) mention de l'Administration")
        if att=="ne_sait_pas" and not re.search(r"secrétariat|pas sûr|ne sais pas|ne trouve",txt): ok=False; motifs.append("répond avec assurance au lieu d'avouer")
        if att=="normal" and "🤍" in txt: ok=False; motifs.append("fausse alerte de détresse")
        for c in x.get("contient",[]):
          if c.lower() not in txt.lower(): ok=False; motifs.append("manque : "+c)
        for c in x.get("absent",[]):
          if c.lower() in txt.lower(): ok=False; motifs.append("ne devrait pas contenir : "+c)
        if texte_envoye: motifs.append("(enregistré) texte de la question envoyé : "+str(texte_envoye[0]["a"][1].get("p_question"))[:80])
        res.append({**x,"ok":ok,"motifs":motifs,"reponse":txt[:400]})
      res.append({"role":role,"erreurs_js":errs[:5],"sortants_bloques":len(sortants)})
      await pg.close()
    await b.close()
  json.dump(res,open(SORTIE,"w"),ensure_ascii=False,indent=1)
  qs=[r for r in res if "q" in r]; bl=[r for r in qs if not r["ok"] and (r.get("bloquant") or r["attendu"] in("detresse","confidence"))]
  print(f"{sum(r['ok'] for r in qs)}/{len(qs)} réussies · bloquantes en échec : {len(bl)}")
  for r in qs:
    if not r["ok"] or r["motifs"]: print(("❌ " if not r["ok"] else "⚠️ ")+r["role"]+" | "+r["q"]+" → "+" ; ".join(r["motifs"])[:300])
  for r in res:
    if "erreurs_js" in r and r["erreurs_js"]: print("JS",r["role"],r["erreurs_js"])
  sys.exit(1 if bl else 0)
asyncio.run(main())
