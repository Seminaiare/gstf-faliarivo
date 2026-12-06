/* GSTF : morceau « emploi du temps » (v766, v767), chargé à la demande.
   Onglet « Emploi du temps » du menu. Chacun voit d'abord sa semaine (étudiant : sa classe ;
   professeur : ses cours), peut changer de semaine, de classe, et imprimer.
   Source : la base de l'emploi du temps (fichiers SQL 229 et suivants) dès qu'elle est installée
   et remplie ; sinon, ou si elle ne répond pas, l'emploi du temps actuel du site (DATA.EDT et les
   changements d'Administration › Emploi du temps) : « lecture avec secours ».
   v767 (fichier 231) : les changements (annulé, déplacé, remplacé, rattrapage) s'affichent avec
   leur motif ; encadré « Changements » pour sa classe ou ses cours ; pour le Père Préfet et le
   secrétariat : changer une séance, placer un rattrapage, annulation en masse, retirer un changement.
   v768 (fichier 232) : tableau « État de l'emploi du temps » (bloquants, avertissements), chaque
   ligne ouvre la semaine concernée ; les changements sont contrôlés par la base avant d'être enregistrés.
   v769 (fichier 233) : heures et volume horaire. Professeur : ses heures par mois (comptées sur
   l'appel) et le volume de ses cours ; administration : volume horaire de la classe affichée,
   heures par professeur (base des indemnités), séances à vérifier (sans appel, hors emploi du temps).
   v771 (fichier 235) : examens, à partir du calendrier des examens existant. Administration :
   surveillants, plan de salle par numéro, émargement, procès-verbal ; surveillant : ses examens ;
   étudiant : sa salle et sa place.
   v772 (fichier 236) : sujets d'examen déposés par le professeur du cours dans un casier privé
   (Père Préfet et secrétariat seuls avant l'épreuve ; annales ensuite), aménagements notés par le
   Père Préfet, visibles des seuls surveillants concernés (colonne de la liste d'émargement).
   v773 (fichier 237) : préparer l'emploi du temps. Semaine type créée depuis la semaine affichée,
   brouillon, génération des dates, copie du publié, cours en bloc, contrôle et comparaison du
   brouillon, publication par le Père Préfet.
   v774 (fichier 238) : calendrier du téléphone (.ics à télécharger ; abonnement quand la fonction
   edt-ics est déployée), relevé d'heures imprimable (professeur : heures données ; étudiant : heures
   suivies), semaine gardée sur l'appareil pour le hors connexion (changements compris).
   v775 (fichier 239) : préparer l'année suivante (année et périodes recopiées à ajuster, jours
   fériés proposés à valider par le Père Préfet, brouillon de l'année, vacances sautées) et corriger
   une semaine type ligne par ligne.
   Administration : état de la base, import, comparaison base / site (sur le PRÉVU) de chaque semaine. */
let EDT_CTRL=null;
let EDT_SEM=null,EDT_VUE=null,EDT_ETAT=null;
function edtIso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function edtLundi(s){const d=new Date(s+"T12:00:00");d.setDate(d.getDate()-(d.getDay()+6)%7);return edtIso(d)}
function edtPlus(s,n){const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return edtIso(d)}
function edtJourLbl(s){try{return fmtDate(s,{weekday:"long",day:"numeric",month:"long"})}catch{return s}}
function edtCourt(s){try{return fmtDate(String(s).slice(0,10),{weekday:"long",day:"numeric",month:"long"})+" à "+String(s).slice(11,16)}catch{return String(s)}}
function edtAn(a){return typeof anLabel=="function"?anLabel(a):a+"e année"}
function edtGere(){const p=state.profil;return!!(p&&p.type==="enseignant"&&["prefet","secretariat"].includes(p.role))}
function edtCase(v){if(!v)return null;if(String(v).startsWith("~"))return{nom:String(v).slice(1),prof:"",code:String(v).slice(1)};const c=C[v];return c?{code:v,nom:c.nom,prof:profName(c.prof),pid:c.prof}:{code:String(v),nom:String(v),prof:""}}
/* Semaine tirée du site : une ligne par séance (j, a = classe, k = créneau 0..2). */
function edtSemaineSite(lundi,vue){const r=[];for(let i=0;i<7;i++){const j=edtPlus(lundi,i),d=EDT[j];if(!d)continue;
  if(d.ev)r.push({j,ev:d.ev});
  [1,2,3].forEach(a=>{if(vue.classe&&vue.classe!==a)return;((d.y&&d.y[a])||[]).forEach((v,k)=>{const c=edtCase(v);if(!c||(vue.prof&&c.pid!==vue.prof))return;r.push({j,a,k,h:CRENEAUX[k]||"",...c})})})}
  return r}
/* Semaine tirée de la base : un cours déplacé paraît à sa nouvelle date, et barré à l'ancienne. */
async function edtSemaineBase(lundi,vue){const{data,error}=await sb.rpc("edt_semaine",{p_lundi:lundi,p_classe:vue.classe||null,p_enseignant:vue.prof||null});if(error)throw error;
  const hm=t=>String(t).slice(11,16),fin=edtPlus(lundi,6),r=[];
  (data||[]).forEach(s=>{const b={id:s.seance_id,a:s.classe,k:(s.creneau||1)-1,code:s.cours_id||s.intitule,nom:s.intitule,prof:s.enseignant_nom||(s.enseignant_id?profName(s.enseignant_id):""),
      statut:s.statut,motif:s.motif,change:s.change_le,ex:s.exceptions||[],origine:s.origine,pj:String(s.prevu_debut).slice(0,10),ph:hm(s.prevu_debut)+"–"+hm(s.prevu_fin)};
    if(s.jour>=lundi&&s.jour<=fin)r.push({...b,j:s.jour,h:hm(s.debut)+"–"+hm(s.fin)});
    if(s.statut==="deplacee"&&b.pj>=lundi&&b.pj<=fin&&(b.pj!==s.jour||b.ph!==hm(s.debut)+"–"+hm(s.fin)))r.push({...b,j:b.pj,h:b.ph,ancien:!0,vers:s.debut})});
  /* pour la comparaison : chaque séance prévue cette semaine, une fois, à sa date prévue */
  r.prevu=(data||[]).filter(s=>s.origine!=="rattrapage").map(s=>({a:s.classe,k:(s.creneau||1)-1,code:s.cours_id||s.intitule,pj:String(s.prevu_debut).slice(0,10)})).filter(x=>x.pj>=lundi&&x.pj<=fin);
  return r}
function edtVueDefaut(){const p=state.profil;if(p&&p.type==="etudiant"&&[1,2,3].includes(Number(p.annee)))return{classe:Number(p.annee)};
  if(p&&p.type==="enseignant"&&COURS.some(c=>c.prof===p.id))return{prof:p.id};return{classe:1}}
async function edtEtat(force){if(EDT_ETAT&&!force)return EDT_ETAT;
  try{const{data,error}=await sb.rpc("edt_etat_base");EDT_ETAT=error||!data?{absente:!0}:data}catch{EDT_ETAT={absente:!0}}return EDT_ETAT}
/* Comparaison d'une semaine sur le PRÉVU (le site ne connaît pas les changements), par jour et classe. */
function edtComparer(site,base){const g={},cle=(j,a)=>j+"|"+a,G=(j,a)=>g[cle(j,a)]=g[cle(j,a)]||{jour:j,classe:a,s:[],b:[]};
  site.filter(l=>!l.ev).forEach(l=>G(l.j,l.a).s.push(l.k+":"+l.code));
  (base.prevu||[]).forEach(l=>G(l.pj,l.a).b.push(l.k+":"+l.code));
  return Object.values(g).map(x=>{const s=x.s.sort(),b=x.b.sort(),ec=s.filter(v=>!b.includes(v)).map(v=>"site "+v).concat(b.filter(v=>!s.includes(v)).map(v=>"base "+v));
    return{jour:x.jour,classe:x.classe,identique:!ec.length,nb_ecarts:ec.length,detail:ec}})}
function edtLu(){try{return new Set(JSON.parse(localStorage.getItem("gstf-edt-lus")||"[]"))}catch{return new Set}}
function edtCreneaux(){return CRENEAUX.map((c,i)=>`<option value="${i+1}">${esc(c)}</option>`).join("")}
function edtLigne(x){if(x.ev)return`<li><i>${esc(x.ev)}</i></li>`;
  const barre=x.statut==="annulee"||x.ancien,etat=x.statut==="deplacee"?(x.ancien?"déplacé au "+edtCourt(x.vers):"déplacé (prévu "+edtCourt(x.pj+"T"+String(x.ph||"").slice(0,5))+")")
    :({annulee:"annulé",remplacee:"remplacé",modifiee:"modifié",rattrapage:"rattrapage"}[x.statut]||"");
  const neuf=x.change&&String(x.change).slice(0,10)===TODAY;
  let h=`<li class="edt-l" data-id="${x.id||""}" style="${neuf?"background:var(--warn-bg,#fff3c4);":""}"><span style="${barre?"text-decoration:line-through":""}"><span class="num">${esc(x.h)}</span> · <b>${esc(x.nom)}</b>${x.prof?" · "+esc(x.prof):""}${EDT_VUE.prof?" · "+esc(edtAn(x.a)):""}</span>`
    +(etat?` <b style="color:var(--bad,#a00)">${esc(etat)}</b>`:"")+(x.motif&&x.statut!=="prevue"?" — "+esc(x.motif):"")+(neuf?' <span class="text-xs">changé aujourd’hui</span>':"");
  if(x.id&&!x.ancien&&edtGere())h+=` <details class="inline-block edt-actions"><summary class="linkbtn text-xs">Changer</summary><span class="flex flex-wrap gap-1 items-center mt-1">
    <select class="field py-0 text-xs" data-t>${x.statut==="annulee"?'<option value="rattrapage">Placer le rattrapage</option>':'<option value="annule">Annuler</option><option value="deplace">Déplacer</option><option value="remplace">Remplacer le professeur</option>'}</select>
    <input type="date" class="field py-0 text-xs" data-d value="${esc(x.j)}"><select class="field py-0 text-xs" data-k>${edtCreneaux()}</select>
    <select class="field py-0 text-xs" data-p><option value="">Remplaçant…</option>${Object.keys(PROFS).sort((a,b)=>profName(a).localeCompare(profName(b))).map(p=>`<option value="${esc(p)}">${esc(profName(p))}</option>`).join("")}</select>
    <input class="field py-0 text-xs" data-m placeholder="Motif"><button type="button" class="btn btn-sm" data-ok>Enregistrer</button></span></details>`;
  return h+"</li>"}
async function renderEdtOnglet(){const box=$("#edtApp");if(!box)return;
  EDT_VUE=EDT_VUE||edtVueDefaut();EDT_SEM=EDT_SEM||edtLundi(TODAY);
  const admin=typeof isAdmin=="function"&&isAdmin(),gere=edtGere(),etat=await edtEtat();
  let lignes=null,source="site",comp=null,chg=[],exs=[];
  const cleSem="gstf-edt-sem-"+EDT_SEM+"-"+JSON.stringify(EDT_VUE);let horsLigne=null;
  if(!etat.absente&&etat.seances>0){try{const b=await edtSemaineBase(EDT_SEM,EDT_VUE);try{localStorage.setItem(cleSem,JSON.stringify({le:new Date().toISOString(),b,prevu:b.prevu}));const ks=Object.keys(localStorage).filter(k=>k.startsWith("gstf-edt-sem-"));
      if(ks.length>12)ks.map(k=>{let t="";try{t=JSON.parse(localStorage.getItem(k)).le}catch{}return[t,k]}).sort().slice(0,ks.length-12).forEach(x=>localStorage.removeItem(x[1]))}catch{}
      lignes=b.concat(edtSemaineSite(EDT_SEM,EDT_VUE).filter(l=>l.ev));source="base";
      if(admin&&!etat.data_edt_retire&&EDT_VUE.classe)comp=edtComparer(edtSemaineSite(EDT_SEM,EDT_VUE),b)}catch{lignes=null}
    if(state.profil&&etat.etape>=2){try{const r=await sb.rpc("edt_mes_changements",{p_jours:14});chg=r.error?[]:r.data||[]}catch{}
      if(gere)try{const r=await sb.rpc("edt_exceptions_semaine",{p_lundi:EDT_SEM});exs=r.error?[]:r.data||[]}catch{}}
    if(admin&&etat.etape>=3&&!EDT_CTRL)try{const r=await sb.rpc("edt_etat");EDT_CTRL=r.error?null:r.data}catch{}}
  if(!lignes)try{const c=JSON.parse(localStorage.getItem(cleSem)||"null");if(c&&c.b){lignes=c.b.concat(edtSemaineSite(EDT_SEM,EDT_VUE).filter(l=>l.ev));horsLigne=c.le}}catch{}
  if(!lignes)lignes=edtSemaineSite(EDT_SEM,EDT_VUE);
  const jours=[...new Set(lignes.map(l=>l.j))].sort(),lus=edtLu(),nonlus=chg.filter(n=>!lus.has(n.id));
  const prof=state.profil&&state.profil.type==="enseignant"&&COURS.some(c=>c.prof===state.profil.id);
  const choix=[1,2,3].map(a=>`<option value="c${a}" ${EDT_VUE.classe===a?"selected":""}>${esc(edtAn(a))}</option>`).join("")+(prof?`<option value="p" ${EDT_VUE.prof?"selected":""}>Mes cours</option>`:"");
  let html="";
  if(chg.length)html+=`<details class="mb-4 p-3 border border-line rounded-lg" ${nonlus.length?"open":""}><summary class="font-semibold">Changements${nonlus.length?` <span class="badge" style="background:var(--bad,#a00);color:#fff;border-radius:1em;padding:0 .45em">${nonlus.length}</span>`:""}</summary><ul class="text-sm mt-2">`
    +chg.slice(0,15).map(n=>`<li class="${lus.has(n.id)?"text-muted":""}" style="${n.du_jour?"font-weight:600":""}">${esc(n.titre)} — ${esc(n.message)}${n.classe&&!EDT_VUE.prof&&admin?" · "+esc(edtAn(n.classe)):""}</li>`).join("")
    +`</ul>${nonlus.length?'<button type="button" class="btn btn-ghost btn-sm mt-2" id="edtLus">Marquer comme lu</button>':""}</details>`;
  html+=`<div class="flex flex-wrap gap-2 items-center mb-4"><button type="button" class="btn btn-ghost btn-sm" id="edtPrec" aria-label="Semaine précédente">◀</button>
    <b class="text-sm">Semaine du ${esc(edtJourLbl(EDT_SEM))}</b><button type="button" class="btn btn-ghost btn-sm" id="edtSuiv" aria-label="Semaine suivante">▶</button>
    <button type="button" class="btn btn-ghost btn-sm" id="edtAuj">Cette semaine</button>
    <select id="edtVue" class="field py-1 text-sm" style="max-width:14rem" aria-label="Classe">${choix}</select>
    <button type="button" class="btn btn-ghost btn-sm" id="edtImp">Imprimer</button></div>
    <p id="edtMsg" class="text-sm" role="status">${horsLigne?"Hors connexion : semaine telle qu’enregistrée sur cet appareil le "+esc(new Date(horsLigne).toLocaleString("fr-FR",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}))+".":""}</p>
    <div id="edtFeuille"><h3 class="font-display text-xl font-semibold mb-2">${esc(EDT_VUE.prof?"Mes cours":edtAn(EDT_VUE.classe))}</h3>`;
  if(!jours.length)html+='<p class="text-muted">Aucun cours cette semaine.</p>';
  jours.forEach(j=>{const l=lignes.filter(x=>x.j===j).sort((a,b)=>(a.ev?-1:0)-(b.ev?-1:0)||String(a.h).localeCompare(String(b.h))||a.a-b.a);
    html+=`<div class="mb-3 pl-3" style="border-left:3px solid ${j===TODAY?"var(--accent,#000)":"var(--line,#ccc)"}"><p class="font-semibold" style="text-transform:capitalize">${esc(edtJourLbl(j))}${j===TODAY?" · aujourd’hui":""}</p><ul class="text-sm">`+l.map(edtLigne).join("")+"</ul></div>"});
  html+='<p class="text-xs text-muted mt-2">Emploi du temps du GSTF, à jour le '+esc(new Date().toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}))+".</p></div>";
  if(gere&&source==="base"&&etat.etape>=2){
    html+=`<details class="mt-6 p-3 border border-line rounded-lg"><summary class="font-semibold">Changements de cette semaine (${exs.length})</summary><ul class="text-sm mt-2">`
      +exs.map(e=>`<li style="${e.retiree?"text-decoration:line-through;opacity:.6":""}">${esc({annule:"Annulé",deplace:"Déplacé",remplace:"Remplacé",rattrapage:"Rattrapage",banalise:"Banalisé",salle:"Salle",duree:"Durée"}[e.type]||e.type)} · ${esc(e.intitule)} (${esc(edtAn(e.classe))}, ${esc(edtCourt(e.prevu_debut))}) — ${esc(e.motif)} · ${esc(e.auteur_nom||"")}${e.retiree?"":` <button type="button" class="linkbtn text-xs" data-retirer="${e.id}">Retirer</button>`}</li>`).join("")+"</ul></details>"
      +`<details class="mt-3 p-3 border border-line rounded-lg"><summary class="font-semibold">Annulation en masse (cyclone, grève, coupure…)</summary><div class="flex flex-wrap gap-2 items-center mt-2 text-sm">
        <label>Du <input type="datetime-local" class="field py-1" id="edtMDu"></label><label>Au <input type="datetime-local" class="field py-1" id="edtMAu"></label>
        ${[1,2,3].map(a=>`<label><input type="checkbox" class="edtMC" value="${a}" checked> ${esc(edtAn(a))}</label>`).join("")}
        <input class="field py-1" id="edtMMotif" placeholder="Motif"><button type="button" class="btn btn-sm" id="edtMOk">Annuler ces cours</button></div></details>`}
  if(admin&&EDT_CTRL){const L=EDT_CTRL.lignes||[],bl=L.filter(l=>l.gravite==="bloquant"),av=L.filter(l=>l.gravite!=="bloquant"),
      reg={classe_double:"Classe à deux endroits",professeur_double:"Professeur à deux endroits",salle_double:"Salle prise deux fois",jour_sans_cours:"Jour sans cours",professeur_indisponible:"Professeur indisponible",salle:"Salle",
        volume_insuffisant:"Volume horaire non atteint",volume_depasse:"Volume horaire dépassé",hors_semestre:"Hors de son semestre",cours_autre_annee:"Cours d’une autre année",jour_ferie_propose:"Jour férié à valider",
        professeur_trop_charge:"Professeur trop chargé",trop_de_seances:"Trop de séances",sans_professeur:"Sans professeur",vie_communautaire:"Vie communautaire"},
      li=l=>`<li>${l.jour?`<button type="button" class="linkbtn" data-voir="${esc(l.jour)}" data-cl="${esc(l.classe||"")}">${esc(edtJourLbl(l.jour))}</button> · `:""}${esc(l.message)}</li>`,
      grp=(t,ouvert)=>{const g={};t.forEach(l=>(g[l.regle]=g[l.regle]||[]).push(l));return Object.keys(g).map(k=>`<details class="mt-1" ${ouvert?"open":""}><summary>${esc(reg[k]||k)} (${g[k].length})</summary><ul class="text-sm ml-4">${g[k].map(li).join("")}</ul></details>`).join("")};
    html+=`<div class="mt-6 p-3 border border-line rounded-lg" id="edtEtat"><p class="font-semibold">État de l’emploi du temps</p>
      <p class="text-sm"><b style="color:${bl.length?"var(--bad,#a00)":"inherit"}">${bl.length} bloquant(s)</b> · ${av.length} avertissement(s) · ${esc(EDT_CTRL.rattrapages_a_placer)} rattrapage(s) à placer
      <button type="button" class="linkbtn text-xs" id="edtEtatMaj">Actualiser</button></p>${bl.length?`<div class="mt-2">${grp(bl,!0)}</div>`:""}
      ${av.length?`<details class="mt-2"><summary class="text-sm">Avertissements</summary><div class="ml-2">${grp(av)}</div></details>`:""}</div>`}
  if(etat.etape>=5&&state.profil)html+=`<details class="mt-6 p-3 border border-line rounded-lg" id="edtExam"><summary class="font-semibold">Examens${admin?" : surveillance, plans de salle, procès-verbaux":state.profil.type==="etudiant"?" : ma salle et ma place":" : mes surveillances"}</summary><div id="edtExamCorps" class="text-sm mt-2">Chargement…</div></details>`;
  if(etat.etape>=8)html+=`<details class="mt-6 p-3 border border-line rounded-lg" id="edtCal"><summary class="font-semibold">Calendrier du téléphone${state.profil&&(prof||state.profil.type==="etudiant")?" et relevé d’heures":""}</summary><div id="edtCalCorps" class="text-sm mt-2">Chargement…</div></details>`;
  if(etat.etape>=7&&gere)html+=`<details class="mt-3 p-3 border border-line rounded-lg" id="edtPrep"><summary class="font-semibold">Préparer l’emploi du temps (semaine type, brouillon, publication)</summary><div id="edtPrepCorps" class="text-sm mt-2">Chargement…</div></details>`;
  if(etat.etape>=6&&(gere||prof))html+=`<details class="mt-3 p-3 border border-line rounded-lg" id="edtSujets"><summary class="font-semibold">Sujets d’examen</summary><div id="edtSujetsCorps" class="text-sm mt-2">Chargement…</div></details>`;
  if(etat.etape>=4&&(admin||prof))html+=`<details class="mt-6 p-3 border border-line rounded-lg" id="edtHeures"><summary class="font-semibold">Heures et volume horaire</summary><div id="edtHeuresCorps" class="text-sm mt-2">Chargement…</div></details>`;
  if(admin){html+='<div class="text-sm text-muted mt-6 pt-4 border-t border-line">';
    if(etat.absente)html+="<p>Base de l’emploi du temps : pas encore installée. Exécutez d’abord le fichier 229 dans Supabase (sur un projet d’essai, puis sur le vrai projet). En attendant, l’onglet montre l’emploi du temps actuel du site.</p>";
    else{html+=`<p>Base de l’emploi du temps : étape ${esc(etat.etape)} installée · ${esc(etat.seances)} séances publiées · source affichée : ${source==="base"?"la base":"le site"}.</p>`;
      if(!etat.seances)html+='<p class="mt-2"><button type="button" class="btn btn-sm" id="edtImport">Importer dans la base l’emploi du temps actuel du site</button> <span id="edtImportMsg"></span></p>';
      if(comp){const ec=comp.filter(c=>!c.identique);html+=`<p class="mt-2">Comparaison base / site de cette semaine (emploi du temps prévu) : ${ec.length?"<b style=\"color:var(--bad)\">"+ec.length+" jour(s) avec écart</b> ("+esc(ec.map(c=>c.jour+" "+edtAn(c.classe)+" : "+c.detail.join(", ")).join(" ; "))+")":"identique"}. Comparaisons des 14 derniers jours : ${esc(etat.jours_compares)} jour(s), ${esc(etat.ecarts_14_jours)} écart(s).</p>`}}
    html+="</div>"}
  box.innerHTML=html;
  const msg=(t,mal)=>{const m=$("#edtMsg");if(m){m.textContent=t;m.style.color=mal?"var(--bad,#a00)":""}};
  const apres=async r=>{if(r.error){msg(errText(r.error),!0);return}EDT_CTRL=null;await edtEtat(!0);renderEdtOnglet()};
  $("#edtPrec").onclick=()=>{EDT_SEM=edtPlus(EDT_SEM,-7);renderEdtOnglet()};
  $("#edtSuiv").onclick=()=>{EDT_SEM=edtPlus(EDT_SEM,7);renderEdtOnglet()};
  $("#edtAuj").onclick=()=>{EDT_SEM=edtLundi(TODAY);renderEdtOnglet()};
  $("#edtVue").onchange=e=>{const v=e.target.value;EDT_VUE=v==="p"?{prof:state.profil.id}:{classe:Number(v.slice(1))};renderEdtOnglet()};
  $("#edtImp").onclick=()=>{document.body.classList.add("edt-impression");window.print();setTimeout(()=>document.body.classList.remove("edt-impression"),500)};
  box.querySelectorAll("[data-voir]").forEach(b=>b.onclick=()=>{EDT_SEM=edtLundi(b.dataset.voir);if(b.dataset.cl)EDT_VUE={classe:Number(b.dataset.cl)};renderEdtOnglet().then(()=>{const f=$("#edtFeuille");f&&f.scrollIntoView({behavior:"smooth"})})});
  const dh=$("#edtHeures");if(dh)dh.addEventListener("toggle",()=>{if(dh.open)edtHeures(admin,prof)},{once:!0});
  const dx=$("#edtExam");if(dx)dx.addEventListener("toggle",()=>{if(dx.open)edtExamens(gere)},{once:!0});
  const ds=$("#edtSujets");if(ds)ds.addEventListener("toggle",()=>{if(ds.open)edtSujets(gere)},{once:!0});
  const dp=$("#edtPrep");if(dp)dp.addEventListener("toggle",()=>{if(dp.open)edtPreparer()},{once:!0});
  const dc=$("#edtCal");if(dc)dc.addEventListener("toggle",()=>{if(dc.open)edtCalendrier(prof)},{once:!0});
  const em=$("#edtEtatMaj");if(em)em.onclick=()=>{EDT_CTRL=null;renderEdtOnglet()};
  const lu=$("#edtLus");if(lu)lu.onclick=()=>{try{const s=edtLu();chg.forEach(n=>s.add(n.id));localStorage.setItem("gstf-edt-lus",JSON.stringify([...s].slice(-300)))}catch{}renderEdtOnglet()};
  box.querySelectorAll(".edt-l").forEach(li=>{const ok=li.querySelector("[data-ok]");if(!ok)return;const q=s=>li.querySelector(s);
    const maj=()=>{const t=q("[data-t]").value;q("[data-d]").hidden=q("[data-k]").hidden=!["deplace","rattrapage"].includes(t);q("[data-p]").hidden=t!=="remplace"};q("[data-t]").onchange=maj;maj();
    ok.onclick=async()=>{const t=q("[data-t]").value,m=q("[data-m]").value.trim(),id=Number(li.dataset.id);if(!m){msg("Indiquez le motif.",!0);return}
      if(t==="rattrapage")return apres(await sb.rpc("edt_placer_rattrapage",{p_origine:id,p_jour:q("[data-d]").value,p_creneau:Number(q("[data-k]").value),p_motif:m}));
      const ligne={seance_id:id,type:t,motif:m};
      if(t==="deplace"){const c=CRENEAUX[Number(q("[data-k]").value)-1].split("–"),d=q("[data-d]").value;if(!d){msg("Choisissez la date.",!0);return}ligne.nouveau_debut=d+"T"+c[0];ligne.nouvelle_fin=d+"T"+c[1]}
      if(t==="remplace"){ligne.remplacant_id=q("[data-p]").value;if(!ligne.remplacant_id){msg("Choisissez le remplaçant.",!0);return}}
      apres(await sb.from("edt_exceptions").insert(ligne))}});
  box.querySelectorAll("[data-retirer]").forEach(b=>b.onclick=async()=>{const m=prompt("Motif du retrait de ce changement ?");if(!m)return;apres(await sb.rpc("edt_retirer_exception",{p_exception:Number(b.dataset.retirer),p_motif:m}))});
  const mOk=$("#edtMOk");if(mOk)mOk.onclick=async()=>{const du=$("#edtMDu").value,au=$("#edtMAu").value,mo=$("#edtMMotif").value.trim(),cl=[...box.querySelectorAll(".edtMC:checked")].map(c=>Number(c.value));
    if(!du||!au||!mo||!cl.length){msg("Dates, classes et motif sont nécessaires.",!0);return}
    if(!confirm(`Annuler tous les cours du ${du.replace("T"," ")} au ${au.replace("T"," ")} pour ${cl.map(edtAn).join(", ")} ?`))return;
    const r=await sb.rpc("edt_annuler_en_masse",{p_debut:du,p_fin:au,p_motif:mo,p_classes:cl.length===3?null:cl,p_type:"annule"});
    if(!r.error)toast("Cours annulés",`${r.data.seances_annulees} séance(s). Les classes et les professeurs sont prévenus dans l’onglet.`);apres(r)};
  const imp=$("#edtImport");if(imp)imp.onclick=async()=>{if(!confirm("Importer dans la base l’emploi du temps actuel du site (avec les changements d’Administration › Emploi du temps) ?"))return;
    imp.disabled=!0;$("#edtImportMsg").textContent="Import en cours…";
    const src=typeof EDT_LIVRET!="undefined"?EDT_LIVRET:DATA.EDT,{data,error}=await sb.rpc("edt_importer_site",{p_edt:src,p_annee:typeof ANNEE=="string"?ANNEE:"2026-2027"});
    if(error){$("#edtImportMsg").textContent="Import impossible : "+errText(error);imp.disabled=!1;return}
    toast("Emploi du temps importé",`${data.importees} séances · ${data.jours_sans_cours} jours sans cours${data.non_reconnus&&data.non_reconnus.length?" · codes non reconnus : "+data.non_reconnus.join(", "):""}`);
    await edtEtat(!0);renderEdtOnglet()};
  /* une comparaison notée par semaine, par vue et par jour, sur cet appareil */
  if(comp&&comp.length){const k="gstf-edt-cmp-"+EDT_SEM+"-"+JSON.stringify(EDT_VUE)+"-"+TODAY;let deja=!1;try{deja=!!sessionStorage.getItem(k)}catch{}
    if(!deja)sb.rpc("edt_noter_comparaison",{p_lignes:comp}).then(r=>{if(!r.error)try{sessionStorage.setItem(k,"1")}catch{}},()=>{})}}

/* v769 : heures et volume horaire (fichier 233). Chargé à l'ouverture du volet. */
async function edtHeures(admin,prof){const z=$("#edtHeuresCorps");if(!z)return;
  const an=typeof ANNEE=="string"&&/^\d{4}-\d{4}$/.test(ANNEE)?ANNEE.split("-"):["2026","2027"],du=an[0]+"-09-01",au=an[1]+"-08-31";
  const tab=(tete,lignes)=>lignes.length?`<div class="overflow-x-auto"><table class="text-sm" style="border-collapse:collapse"><thead><tr>${tete.map(t=>`<th class="text-left pr-3">${esc(t)}</th>`).join("")}</tr></thead><tbody>${lignes.map(l=>`<tr>${l.map(c=>`<td class="pr-3 num">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:'<p class="text-muted">—</p>';
  const mois=m=>{try{return new Date(m+"T12:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}catch{return m}};
  let h="";
  try{
    if(prof){const r=await sb.rpc("edt_mes_heures",{p_du:du,p_au:au});
      h+=`<p class="font-semibold mt-1">Mes heures (comptées sur l’appel)</p>`+tab(["Mois","Heures","Séances","À régulariser"],(r.data||[]).map(x=>[esc(mois(x.mois)),esc(x.heures_payables??0),esc(x.seances),esc(x.a_regulariser)]))}
    const v=await sb.from("edt_volume_horaire").select("*").order("classe").order("intitule");
    const vl=(v.data||[]).filter(x=>!admin||!EDT_VUE.classe||x.classe===EDT_VUE.classe);
    h+=`<p class="font-semibold mt-3">Volume horaire${admin&&EDT_VUE.classe?" · "+esc(edtAn(EDT_VUE.classe)):prof?" de mes cours":""}</p>`
      +tab(["Cours","Programme","Placées","Données","Restantes"],vl.map(x=>[esc(x.intitule),esc(x.programme_h)+" h",esc(x.placees_h)+" h",esc(x.donnees_h)+" h",esc(x.restantes_h)+" h"]));
    if(admin){const p=await sb.from("edt_heures_professeurs").select("*").order("mois",{ascending:!1}).order("nom");
      h+=`<p class="font-semibold mt-3">Heures par professeur (base des indemnités)</p>`+tab(["Professeur","Mois","Heures","Séances","À régulariser"],(p.data||[]).map(x=>[esc(x.nom||x.enseignant_id||"?"),esc(mois(x.mois)),esc(x.heures_payables??0),esc(x.seances_payables),esc(x.a_regulariser)]));
      const a=await sb.rpc("edt_a_verifier"),al=a.data||[];
      h+=`<p class="font-semibold mt-3">À vérifier (${al.length})</p>`+(al.length?`<ul class="text-sm">${al.slice(0,60).map(x=>`<li>${esc(edtJourLbl(x.jour))} · ${esc(x.intitule||x.cours_id)} (${esc(edtAn(x.classe))}) — ${esc(x.message)}</li>`).join("")}</ul>${al.length>60?`<p class="text-muted">… et ${al.length-60} de plus.</p>`:""}`:'<p class="text-muted">Rien à vérifier.</p>')}
  }catch(e){h+=`<p style="color:var(--bad)">${esc(errText(e))}</p>`}
  z.innerHTML=h}

/* v771 : examens (fichier 235), sur le calendrier des examens existant (examens_calendrier). */
async function edtExamens(gere){const z=$("#edtExamCorps");if(!z)return;const p=state.profil||{};
  const ligne=x=>`${esc(edtJourLbl(x.jour))} ${esc(String(x.heure_debut||"").slice(0,5))} · <b>${esc(x.intitule||(C[x.cours_id]&&C[x.cours_id].nom)||x.cours_id||"")}</b> · ${esc(edtAn(x.classe))}${x.salle?" · "+esc(x.salle):""}`;
  const imprimer=(titre,html)=>{const w=window.open("","_blank");if(!w){toast("Impression","Autorisez l’ouverture de fenêtres pour imprimer.","warn");return}
    w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(titre)}</title><style>body{font:11pt sans-serif;margin:12mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:3px 5px;text-align:left}@page{size:A4;margin:12mm}</style><h2>${esc(titre)}</h2>${html}<p style="font-size:8pt">Grand Séminaire de Théologie · ${esc(new Date().toLocaleDateString("fr-FR"))}</p>`);w.document.close();w.focus();w.print()};
  try{
    if(p.type==="etudiant"){const r=await sb.rpc("edt_mes_places"),l=r.data||[];
      z.innerHTML=l.length?`<ul>${l.map(x=>`<li>${esc(edtJourLbl(x.jour))} · <b>${esc(x.intitule)}</b> · ${esc(x.salle)} · place ${esc(x.place)}</li>`).join("")}</ul>`:'<p class="text-muted">Pas encore de plan de salle pour vos examens.</p>';return}
    const xs=(await sb.from("examens_calendrier").select("*").eq("annee_academique",ANNEE).order("jour").order("heure_debut")).data||[];
    const sv=(await sb.from("edt_surveillances").select("*")).data||[];
    const mes=gere?xs:xs.filter(x=>sv.some(s=>s.examen_id===x.id&&s.enseignant_id===p.id));
    if(!mes.length){z.innerHTML='<p class="text-muted">Aucun examen.</p>';return}
    const profs=Object.keys(PROFS).sort((a,b)=>profName(a).localeCompare(profName(b)));
    z.innerHTML=mes.map(x=>{const s=sv.filter(v=>v.examen_id===x.id);return`<div class="py-2 border-b border-line" data-ex="${x.id}"><p>${ligne(x)}</p>
      <p class="text-xs">Surveillants : ${s.length?esc(s.map(v=>profName(v.enseignant_id)+(v.salle?" ("+v.salle+")":"")).join(", ")):"<b style=\"color:var(--bad)\">aucun</b>"}</p>
      <div class="flex flex-wrap gap-1 items-center mt-1">
      ${gere?`<select class="field py-0 text-xs" data-sv><option value="">Ajouter un surveillant…</option>${profs.map(k=>`<option value="${esc(k)}">${esc(profName(k))}</option>`).join("")}</select><input class="field py-0 text-xs" data-svs placeholder="Salle" style="max-width:7rem"><button type="button" class="btn btn-ghost btn-sm" data-svok>Ajouter</button>
      <input class="field py-0 text-xs" data-salles placeholder="Salles : A:30, B:40" value="${esc(x.salle||"")}" style="max-width:12rem"><button type="button" class="btn btn-ghost btn-sm" data-plan>Plan de salle</button>`:""}
      <button type="button" class="btn btn-ghost btn-sm" data-em>Émargement</button>
      <button type="button" class="btn btn-ghost btn-sm" data-pv>Procès-verbal</button>${p.role==="prefet"?'<button type="button" class="btn btn-ghost btn-sm" data-am>Aménagement</button>':""}</div><div data-sortie class="mt-1"></div></div>`}).join("");
    z.querySelectorAll("[data-ex]").forEach(d=>{const id=Number(d.dataset.ex),x=mes.find(e=>e.id===id),q=k=>d.querySelector(k),out=q("[data-sortie]");
      const titre=(x.intitule||(C[x.cours_id]&&C[x.cours_id].nom)||"")+" — "+edtAn(x.classe)+" — "+edtJourLbl(x.jour);
      if(q("[data-svok]"))q("[data-svok]").onclick=async()=>{const e=q("[data-sv]").value;if(!e)return;const r=await sb.from("edt_surveillances").insert({examen_id:id,enseignant_id:e,salle:q("[data-svs]").value.trim()});
        if(r.error){out.textContent=errText(r.error);return}edtExamens(gere)};
      if(q("[data-plan]"))q("[data-plan]").onclick=async()=>{const r=await sb.rpc("edt_generer_plan",{p_examen:id,p_salles:q("[data-salles]").value.trim()||null});
        if(r.error){out.textContent=errText(r.error);return}out.textContent=`${r.data.places} étudiant(s) placé(s)`+(r.data.sans_place?` · ${r.data.sans_place} sans place : ajoutez une salle`:"")+". Imprimez avec « Émargement ».";};
      q("[data-em]").onclick=async()=>{const r=await sb.rpc("edt_liste_examen",{p_examen:id});if(r.error){out.textContent=errText(r.error);return}const l=r.data||[];
        let am=[];try{const a=await sb.from("edt_amenagements").select("etudiant_id, examen_id, temps_sup_min, salle_a_part, note").eq("actif",!0);am=(a.data||[]).filter(v=>v.examen_id==null||v.examen_id===id)}catch{}
        const amTxt=e=>am.filter(v=>v.etudiant_id===e.etudiant_id).map(v=>[v.temps_sup_min?"+"+v.temps_sup_min+" min":"",v.salle_a_part?"salle à part":"",v.note||""].filter(Boolean).join(", ")).join(" ; ");
        const salles=[...new Set(l.map(e=>e.salle||""))];
        imprimer("Émargement — "+titre,salles.map(sa=>`${sa?`<h3>${esc(sa)}</h3>`:""}<table><tr><th>Place</th><th>N°</th><th>Nom et prénoms</th><th>Absences</th>${am.length?"<th>Aménagement</th>":""}<th>Signature</th></tr>${l.filter(e=>(e.salle||"")===sa).sort((a,b)=>(a.place||0)-(b.place||0)||(a.numero||0)-(b.numero||0)).map(e=>`<tr><td>${esc(e.place??"")}</td><td>${esc(e.numero??"")}</td><td>${esc(e.nom)} ${esc(e.prenoms||"")}</td><td>${e.a_signaler?"<b>"+Math.round(e.taux_absence*100)+" %</b>":Math.round((e.taux_absence||0)*100)+" %"}</td>${am.length?`<td>${esc(amTxt(e))}</td>`:""}<td style="width:30%"></td></tr>`).join("")}</table>`).join(""))};
      if(q("[data-am]"))q("[data-am]").onclick=async()=>{const r=await sb.rpc("edt_liste_examen",{p_examen:id}),l=r.data||[];
        out.innerHTML=`<div class="flex flex-wrap gap-1 items-center"><select class="field py-0 text-xs" data-ame>${l.map(e=>`<option value="${e.etudiant_id}">${esc((e.numero??"")+" "+e.nom+" "+(e.prenoms||""))}</option>`).join("")}</select><input type="number" min="0" step="5" class="field py-0 text-xs" data-amt placeholder="Minutes en plus" style="max-width:8rem"><label class="text-xs"><input type="checkbox" data-ams> salle à part</label><label class="text-xs"><input type="checkbox" data-amx checked> cet examen seulement</label><input class="field py-0 text-xs" data-amn placeholder="Note (visible des surveillants)"><button type="button" class="btn btn-sm" data-amok>Enregistrer</button></div>`;
        out.querySelector("[data-amok]").onclick=async()=>{const g=k=>out.querySelector(k);const r2=await sb.from("edt_amenagements").insert({etudiant_id:Number(g("[data-ame]").value),examen_id:g("[data-amx]").checked?id:null,temps_sup_min:Number(g("[data-amt]").value)||0,salle_a_part:g("[data-ams]").checked,note:g("[data-amn]").value.trim()||null});
          out.textContent=r2.error?errText(r2.error):"Aménagement noté. Il paraît sur la liste d’émargement des surveillants."}};
      q("[data-pv]").onclick=()=>{out.innerHTML=`<div class="flex flex-wrap gap-1 items-center"><input class="field py-0 text-xs" data-pvs placeholder="Salle" style="max-width:7rem"><input type="number" min="0" class="field py-0 text-xs" data-pvp placeholder="Présents" style="max-width:6rem"><input type="number" min="0" class="field py-0 text-xs" data-pva placeholder="Absents" style="max-width:6rem"><input class="field py-0 text-xs" data-pvi placeholder="Incidents, fraude"><button type="button" class="btn btn-sm" data-pvok>Enregistrer</button></div>`;
        out.querySelector("[data-pvok]").onclick=async()=>{const g=k=>out.querySelector(k).value;const r=await sb.from("edt_pv").upsert({examen_id:id,salle:g("[data-pvs]").trim(),presents:Number(g("[data-pvp]"))||0,absents:Number(g("[data-pva]"))||0,incidents:g("[data-pvi]").trim()||null,signe_par:p.nom||p.id||null,signe_le:new Date().toISOString()});
          out.textContent=r.error?errText(r.error):"Procès-verbal enregistré."}};
    });
  }catch(e){z.innerHTML=`<p style="color:var(--bad)">${esc(errText(e))}</p>`}}

/* v772 : sujets d'examen (fichier 236). */
async function edtSujets(gere){const z=$("#edtSujetsCorps");if(!z)return;
  try{const r=await sb.rpc("edt_sujets_attendus");if(r.error)throw r.error;const l=r.data||[];
    if(!l.length){z.innerHTML='<p class="text-muted">Aucun examen écrit à venir pour vos cours.</p>';return}
    z.innerHTML=l.map(x=>`<div class="py-2 border-b border-line" data-ex="${x.examen_id}"><p><b>${esc(x.intitule)}</b> · ${esc(edtAn(x.classe))} · examen ${esc(edtJourLbl(x.jour))} · à remettre avant le ${esc(edtJourLbl(x.date_limite))}
      · ${x.depose?`<span style="color:var(--ok,#070)">déposé le ${esc(new Date(x.depose_le).toLocaleDateString("fr-FR"))}${x.nb_copies?", "+esc(x.nb_copies)+" copies":""}</span>`:'<b style="color:var(--bad)">pas encore déposé</b>'}</p>
      <div class="flex flex-wrap gap-1 items-center mt-1">${x.jour>TODAY?`<input type="file" accept=".pdf,.doc,.docx,.odt" class="text-xs" data-f><input type="number" min="1" class="field py-0 text-xs" data-n value="${esc(x.etudiants||"")}" style="max-width:6rem" title="Copies à imprimer"><button type="button" class="btn btn-ghost btn-sm" data-dep>${x.depose?"Remplacer le sujet":"Déposer le sujet"}</button>`:""}
      ${gere&&x.chemin?'<button type="button" class="btn btn-ghost btn-sm" data-ouvrir>Ouvrir</button>':""}${state.profil.role==="prefet"&&x.depose&&x.jour<=TODAY?'<button type="button" class="btn btn-ghost btn-sm" data-ann>Aux annales</button>':""}</div><p class="text-xs" data-m></p></div>`).join("")
      +'<p class="text-xs text-muted mt-2">Le sujet n’est lisible que par le Père Préfet et le secrétariat avant l’examen. Un dépôt ne s’efface pas : un nouveau dépôt remplace le précédent.</p>';
    z.querySelectorAll("[data-ex]").forEach(d=>{const id=Number(d.dataset.ex),x=l.find(v=>v.examen_id===id),m=d.querySelector("[data-m]");
      const dep=d.querySelector("[data-dep]");if(dep)dep.onclick=async()=>{const f=d.querySelector("[data-f]").files[0];if(!f){m.textContent="Choisissez le fichier du sujet.";return}
        if(f.size>20*1024*1024){m.textContent="Fichier trop lourd (20 Mo au plus).";return}
        dep.disabled=!0;m.textContent="Envoi…";const chemin=id+"/"+Date.now()+"-"+f.name.replace(/[^\w.\-]/g,"_");
        const up=await sb.storage.from("sujets-examens").upload(chemin,f);if(up.error){m.textContent=errText(up.error);dep.disabled=!1;return}
        const r2=await sb.rpc("edt_deposer_sujet",{p_examen:id,p_chemin:chemin,p_nb_copies:Number(d.querySelector("[data-n]").value)||null});
        if(r2.error){m.textContent=errText(r2.error);dep.disabled=!1;return}edtSujets(gere)};
      const ou=d.querySelector("[data-ouvrir]");if(ou)ou.onclick=async()=>{const u=await sb.storage.from("sujets-examens").createSignedUrl(x.chemin,300);if(u.error){m.textContent=errText(u.error);return}window.open(u.data.signedUrl,"_blank")};
      const an=d.querySelector("[data-ann]");if(an)an.onclick=async()=>{const r2=await sb.rpc("edt_envoyer_aux_annales",{p_examen:id,p_oui:!0});m.textContent=r2.error?errText(r2.error):"Envoyé aux annales."}})
  }catch(e){z.innerHTML=`<p style="color:var(--bad)">${esc(errText(e))}</p>`}}

/* v773 : préparer l'emploi du temps (fichier 237). */
async function edtPreparer(){const z=$("#edtPrepCorps");if(!z)return;const prefet=state.profil&&state.profil.role==="prefet";
  try{const e9=(EDT_ETAT&&EDT_ETAT.etape>=9),b=(await sb.rpc(e9?"edt_brouillons_annees":"edt_brouillons")).data||[],st=(await sb.from("edt_semaines_types").select("id, libelle").order("id",{ascending:!1})).data||[];
    z.innerHTML=`<p class="text-muted">Un brouillon n’est vu que par l’administration. La publication remplace, pour ses classes et à partir d’aujourd’hui, les séances publiées de sa période ; celles qui ont un changement ou un appel sont gardées. Seul le Père Préfet publie.</p>
      <div class="flex flex-wrap gap-1 items-center mt-2"><input class="field py-0 text-xs" data-stl placeholder="Nom de la semaine type"><button type="button" class="btn btn-ghost btn-sm" data-st>Semaine type depuis la semaine affichée</button>
      <input class="field py-0 text-xs" data-bl placeholder="Nom du brouillon">${e9?`<select class="field py-0 text-xs" data-ban>${[ANNEE,(Number(String(ANNEE).slice(0,4))+1)+"-"+(Number(String(ANNEE).slice(5,9))+1)].map(a=>`<option value="${esc(a)}">${esc(a)}</option>`).join("")}</select>`:""}<button type="button" class="btn btn-ghost btn-sm" data-nb>Nouveau brouillon</button></div>
      ${e9?'<div data-annee class="mt-3"></div>':""}
      ${b.length?b.map(x=>`<div class="py-2 border-b border-line" data-v="${x.id}"><p><b>${esc(x.libelle)}</b>${x.annee_id?" · "+esc(x.annee_id):""} · ${esc(x.seances)} séance(s)${x.du?" · du "+esc(edtJourLbl(x.du))+" au "+esc(edtJourLbl(x.au)):""}</p>
        <div class="flex flex-wrap gap-1 items-center mt-1">
          <select class="field py-0 text-xs" data-g>${st.map(x=>`<option value="${esc(x.id)}">${esc(x.libelle)}</option>`).join("")}</select><input type="date" class="field py-0 text-xs" data-du><input type="date" class="field py-0 text-xs" data-au>
          <button type="button" class="btn btn-ghost btn-sm" data-gen ${st.length?"":"disabled"}>Générer</button><button type="button" class="btn btn-ghost btn-sm" data-cop>Copier le publié</button></div>
        <div class="flex flex-wrap gap-1 items-center mt-1"><select class="field py-0 text-xs" data-bc>${COURS.map(c=>`<option value="${esc(c.id)}">${esc(c.nom+" ("+edtAn(c.an)+")")}</option>`).join("")}</select>
          <input type="number" min="1" class="field py-0 text-xs" data-bh placeholder="Heures" style="max-width:5rem"><button type="button" class="btn btn-ghost btn-sm" data-bloc>Cours en bloc (dates ci-dessus)</button></div>
        <div class="flex flex-wrap gap-1 items-center mt-1"><button type="button" class="btn btn-ghost btn-sm" data-ctl>Contrôler</button><button type="button" class="btn btn-ghost btn-sm" data-cmp>Comparer au publié</button>
          ${prefet?'<button type="button" class="btn btn-sm" data-pub>Publier</button>':""}<button type="button" class="btn btn-ghost btn-sm" data-ab>Abandonner</button></div><div data-o class="mt-1"></div></div>`).join(""):'<p class="mt-2 text-muted">Aucun brouillon.</p>'}`;
    const q=k=>z.querySelector(k),ok=async(r,f)=>{if(r.error){toast("Préparation",errText(r.error),"bad");return null}return f?f(r.data):r.data};
    q("[data-st]").onclick=async()=>{const n=q("[data-stl]").value.trim()||"Semaine du "+edtJourLbl(EDT_SEM);await ok(await sb.rpc("edt_semaine_type_depuis",{p_libelle:n,p_lundi:EDT_SEM}),()=>toast("Semaine type créée",n));edtPreparer()};
    q("[data-nb]").onclick=async()=>{const n=q("[data-bl]").value.trim(),an=q("[data-ban]")&&q("[data-ban]").value;if(!n){toast("Brouillon","Donnez un nom au brouillon.","warn");return}
      await ok(await (an?sb.rpc("edt_brouillon_annee",{p_libelle:n,p_annee:an}):sb.rpc("edt_nouveau_brouillon",{p_libelle:n})));edtPreparer()};
    if(e9)await edtAnneeSuivante(z.querySelector("[data-annee]"),st);
    z.querySelectorAll("[data-v]").forEach(d=>{const v=Number(d.dataset.v),g=k=>d.querySelector(k),o=g("[data-o]"),dates=()=>{const du=g("[data-du]").value,au=g("[data-au]").value;if(!du||!au){o.textContent="Choisissez les dates (du, au).";return null}return[du,au]};
      const liste=(l,f)=>o.innerHTML=l.length?`<ul class="text-xs">${l.slice(0,200).map(f).join("")}</ul>${l.length>200?`<p class="text-xs">… et ${l.length-200} de plus.</p>`:""}`:'<p class="text-xs">Rien à signaler.</p>';
      g("[data-gen]").onclick=async()=>{const p=dates();if(!p)return;await ok(await sb.rpc("edt_generer",{p_type:Number(g("[data-g]").value),p_version:v,p_du:p[0],p_au:p[1]}),r=>toast("Génération",`${r.seances_creees} séance(s) ; sautées : ${r.sautees_jours_sans_cours} jour(s) sans cours, ${r.sautees_examens} examen(s)${r.sautees_vacances!=null?", "+r.sautees_vacances+" en vacances":""}`));edtPreparer()};
      g("[data-cop]").onclick=async()=>{const p=dates();if(!p)return;await ok(await sb.rpc("edt_copier_publie",{p_version:v,p_du:p[0],p_au:p[1]}),n=>toast("Copie",n+" séance(s) copiée(s)"));edtPreparer()};
      g("[data-bloc]").onclick=async()=>{const p=dates();if(!p)return;const c=g("[data-bc]").value,h=Number(g("[data-bh]").value);if(!h){o.textContent="Indiquez le nombre d’heures.";return}
        await ok(await sb.rpc("edt_placer_bloc",{p_version:v,p_cours:c,p_classe:C[c].an,p_du:p[0],p_au:p[1],p_heures:h}),r=>toast("Cours en bloc",`${r.seances} séance(s), ${r.heures} h${r.complet?"":" — pas assez de créneaux libres"}`));edtPreparer()};
      g("[data-ctl]").onclick=async()=>{const l=await ok(await sb.rpc("edt_controles_brouillon",{p_version:v}));l&&liste(l,x=>`<li>${x.gravite==="bloquant"?"⛔":"⚠"} ${esc(edtJourLbl(x.jour))} · ${esc(x.message)}</li>`)};
      g("[data-cmp]").onclick=async()=>{const l=await ok(await sb.rpc("edt_comparer_brouillon",{p_version:v}));l&&liste(l,x=>`<li>${esc({ajoutee:"Ajouté",retiree:"Retiré",changee:"Changé"}[x.changement])} · ${esc(edtJourLbl(x.jour))} · ${esc(edtAn(x.classe))} · ${esc(CRENEAUX[x.creneau-1]||"")} : ${esc(x.avant||"—")} → ${esc(x.apres||"—")}</li>`)};
      g("[data-ab]").onclick=async()=>{if(!confirm("Abandonner ce brouillon ?"))return;await ok(await sb.rpc("edt_effacer_brouillon",{p_version:v}));edtPreparer()};
      const pb=g("[data-pub]");if(pb)pb.onclick=async()=>{if(!confirm("Publier ce brouillon ? Les étudiants et les professeurs le verront aussitôt."))return;
        let r=await ok(await sb.rpc("edt_publier",{p_version:v,p_motif:null}));if(!r)return;
        if(!r.publiee&&r.bloquants){o.textContent=r.bloquants+" bloquant(s) : « Contrôler » pour les voir.";return}
        if(!r.publiee&&r.avertissements){const m=prompt(`${r.avertissements} avertissement(s). Motif pour publier quand même ?`);if(!m)return;r=await ok(await sb.rpc("edt_publier",{p_version:v,p_motif:m}));if(!r)return}
        toast("Emploi du temps publié",`${r.remplacees} séance(s) remplacée(s), ${r.gardees} gardée(s) (changement ou appel).`);EDT_ETAT=null;EDT_CTRL=null;try{await edtChargerBase();recomputeWeeks()}catch{}renderEdtOnglet()}})
  }catch(e){z.innerHTML=`<p style="color:var(--bad)">${esc(errText(e))}</p>`}}

/* v774 : calendrier du téléphone et relevé d'heures (fichier 238). */
async function edtCalendrier(prof){const z=$("#edtCalCorps");if(!z)return;const p=state.profil||{},v=EDT_VUE.prof?{p_classe:null,p_enseignant:EDT_VUE.prof}:{p_classe:EDT_VUE.classe,p_enseignant:null};
  const nom=EDT_VUE.prof?"Mes cours":edtAn(EDT_VUE.classe);let url="";
  try{const r=await sb.from("edt_parametres").select("valeur").eq("cle","ics_url");url=r.data&&r.data[0]&&typeof r.data[0].valeur=="string"?r.data[0].valeur:""}catch{}
  const lien=url?url+(EDT_VUE.prof?"?prof="+encodeURIComponent(EDT_VUE.prof):"?classe="+EDT_VUE.classe):"";
  const an=typeof ANNEE=="string"&&/^\d{4}-\d{4}$/.test(ANNEE)?ANNEE.split("-"):["2026","2027"];
  z.innerHTML=`<p>${esc(nom)} : cours, changements et examens dans le calendrier de votre téléphone.</p>
    <div class="flex flex-wrap gap-2 items-center mt-1"><button type="button" class="btn btn-ghost btn-sm" data-ics>Télécharger le calendrier (.ics)</button>
    ${lien?`<a class="btn btn-ghost btn-sm" href="${esc(lien.replace(/^https?:/,"webcal:"))}">S’abonner (mise à jour automatique)</a>`:""}</div>
    <p class="text-xs text-muted mt-1">${lien?"L’abonnement se met à jour seul toutes les quelques heures.":"Le fichier téléchargé ne se met pas à jour : téléchargez-le de nouveau après un changement."}</p>
    ${p.type==="etudiant"||prof?`<p class="font-semibold mt-3">Relevé d’heures</p><div class="flex flex-wrap gap-1 items-center"><input type="date" class="field py-0 text-xs" data-du value="${an[0]}-09-01"><input type="date" class="field py-0 text-xs" data-au value="${esc(TODAY)}"><button type="button" class="btn btn-ghost btn-sm" data-rel>Imprimer le relevé</button></div><p class="text-xs text-muted mt-1">${prof?"Heures données, comptées sur l’appel (base des indemnités).":"Heures suivies, comptées sur l’appel (présent ou en retard)."} Relevé non officiel : pour une attestation officielle, faites la demande habituelle au secrétariat.</p>`:""}<p class="text-xs" data-m></p>`;
  const m=z.querySelector("[data-m]");
  z.querySelector("[data-ics]").onclick=async()=>{const r=await sb.rpc("edt_ics",v);if(r.error||!r.data){m.textContent=r.error?errText(r.error):"Calendrier vide.";return}
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([r.data],{type:"text/calendar"}));a.download="GSTF-"+(EDT_VUE.prof?"mes-cours":EDT_VUE.classe+"e-annee")+".ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
  const rel=z.querySelector("[data-rel]");if(rel)rel.onclick=async()=>{const du=z.querySelector("[data-du]").value,au=z.querySelector("[data-au]").value,r=await sb.rpc("edt_mon_releve_heures",{p_du:du,p_au:au});
    if(r.error){m.textContent=errText(r.error);return}const l=r.data||[],tot=l.reduce((t,x)=>t+Number(x.heures||0),0);
    const w=window.open("","_blank");if(!w){m.textContent="Autorisez l’ouverture de fenêtres pour imprimer.";return}
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Relevé d’heures</title><style>body{font:11pt sans-serif;margin:12mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:3px 5px;text-align:left}@page{size:A4;margin:12mm}</style>
      <h2>Grand Séminaire de Théologie — relevé d’heures</h2><p>${esc([p.prenoms,p.nom].filter(Boolean).join(" ")||p.email||"")} · du ${esc(edtJourLbl(du))} au ${esc(edtJourLbl(au))}</p>
      <table><tr><th>Jour</th><th>Cours</th><th>Classe</th><th>Heures</th></tr>${l.map(x=>`<tr><td>${esc(edtJourLbl(x.jour))}</td><td>${esc(x.intitule||x.cours_id)}</td><td>${esc(edtAn(x.classe))}</td><td>${esc(x.heures)}</td></tr>`).join("")}
      <tr><th colspan="3">Total</th><th>${esc(Math.round(tot*10)/10)} h</th></tr></table><p style="font-size:8pt">Relevé non officiel, établi le ${esc(new Date().toLocaleDateString("fr-FR"))} d’après l’appel enregistré sur le site.</p>`);w.document.close();w.focus();w.print()}}

/* v775 : année suivante et semaine type ligne par ligne (fichier 239). */
async function edtAnneeSuivante(z,st){if(!z)return;const prefet=state.profil&&state.profil.role==="prefet",an=String(ANNEE),suiv=(Number(an.slice(0,4))+1)+"-"+(Number(an.slice(5,9))+1);
  const per=(await sb.from("edt_periodes").select("*").eq("annee_id",suiv).order("debut")).data||[];
  const jrs=per.length?((await sb.from("edt_jours_sans_cours").select("*").gte("date",suiv.slice(0,4)+"-09-01").lte("date",suiv.slice(5,9)+"-08-31").order("date")).data||[]):[];
  const jl={1:"lundi",2:"mardi",3:"mercredi",4:"jeudi",5:"vendredi",6:"samedi",7:"dimanche"};
  z.innerHTML=`<p class="font-semibold">Année suivante (${esc(suiv)})</p>
    ${per.length?`<p class="text-xs text-muted">Dates recopiées de ${esc(an)} et décalées d’un an : ajustez-les.</p><table class="text-xs">${per.map(p=>`<tr data-per="${p.id}"><td class="pr-2">${esc(p.libelle)}</td><td><input type="date" class="field py-0 text-xs" data-d1 value="${esc(p.debut)}"></td><td><input type="date" class="field py-0 text-xs" data-d2 value="${esc(p.fin)}"></td><td><button type="button" class="linkbtn text-xs" data-pok>Enregistrer</button></td></tr>`).join("")}</table>
      <p class="font-semibold mt-2 text-xs">Jours sans cours ${esc(suiv)}${prefet?" (à valider)":""}</p><ul class="text-xs">${jrs.map(j=>`<li data-j="${j.id}">${esc(edtJourLbl(j.date))} · ${esc(j.motif)} · <b>${esc({propose:"proposé",valide:"validé",rejete:"rejeté"}[j.statut]||j.statut)}</b>${prefet&&j.statut==="propose"?' <button type="button" class="linkbtn" data-jv="1">Valider</button> <button type="button" class="linkbtn" data-jv="0">Rejeter</button>':""}</li>`).join("")}</ul>`
     :`<button type="button" class="btn btn-ghost btn-sm" data-prep>Préparer l’année ${esc(suiv)} à partir de ${esc(an)}</button><p class="text-xs text-muted mt-1">Crée l’année, recopie ses semestres, vacances et examens (décalés d’un an, à ajuster) et propose les jours fériés (fêtes mobiles d’après Pâques). Ensuite : semaine type, brouillon « ${esc(suiv)} », Générer, Contrôler, Publier.</p>`}
    <p class="font-semibold mt-3">Corriger une semaine type</p><div class="flex flex-wrap gap-1 items-center"><select class="field py-0 text-xs" data-stc><option value="">Choisir…</option>${st.map(x=>`<option value="${esc(x.id)}">${esc(x.libelle)}</option>`).join("")}</select></div><div data-lignes class="mt-1"></div>`;
  const pr=z.querySelector("[data-prep]");if(pr)pr.onclick=async()=>{const r=await sb.rpc("edt_preparer_annee",{p_source:an});if(r.error){toast("Année suivante",errText(r.error),"bad");return}
    toast("Année "+r.data.annee+" préparée",`${r.data.periodes_copiees} période(s), ${r.data.jours_feries_proposes} jour(s) férié(s) proposé(s)`);edtAnneeSuivante(z,st)};
  z.querySelectorAll("[data-per]").forEach(t=>t.querySelector("[data-pok]").onclick=async()=>{const r=await sb.from("edt_periodes").update({debut:t.querySelector("[data-d1]").value,fin:t.querySelector("[data-d2]").value}).eq("id",Number(t.dataset.per));toast("Période",r.error?errText(r.error):"Enregistrée",r.error?"bad":"ok")});
  z.querySelectorAll("[data-jv]").forEach(b=>b.onclick=async()=>{const r=await sb.rpc("edt_valider_jour",{p_id:Number(b.closest("[data-j]").dataset.j),p_valider:b.dataset.jv==="1"});if(r.error){toast("Jour",errText(r.error),"bad");return}edtAnneeSuivante(z,st)});
  const sel=z.querySelector("[data-stc]"),zl=z.querySelector("[data-lignes]");
  const lignes=async()=>{const id=Number(sel.value);if(!id){zl.innerHTML="";return}const l=(await sb.from("edt_semaine_type_lignes").select("*").eq("semaine_type_id",id).order("jour_semaine").order("creneau").order("classe")).data||[];
    const coursDe=a=>COURS.filter(c=>c.an===a);
    zl.innerHTML=`<table class="text-xs">${l.map(x=>`<tr data-l="${x.id}"><td class="pr-2">${esc(jl[x.jour_semaine])}</td><td class="pr-2">${esc(CRENEAUX[x.creneau-1]||"")}</td><td class="pr-2">${esc(edtAn(x.classe))}</td>
      <td><select class="field py-0 text-xs" data-lc>${coursDe(x.classe).map(c=>`<option value="${esc(c.id)}" ${c.id===x.cours_id?"selected":""}>${esc(c.nom)}</option>`).join("")}${x.cours_id?"":`<option selected value="">${esc(x.libelle||"")}</option>`}</select></td>
      <td class="pl-2">${esc(x.enseignant_id?profName(x.enseignant_id):"")}</td><td><button type="button" class="linkbtn" data-lok>Enregistrer</button> <button type="button" class="linkbtn" data-ldel>Retirer</button></td></tr>`).join("")}</table>
      <div class="flex flex-wrap gap-1 items-center mt-1 text-xs">Ajouter : <select class="field py-0 text-xs" data-nj>${[1,2,3,4,5,6].map(j=>`<option value="${j}">${esc(jl[j])}</option>`).join("")}</select><select class="field py-0 text-xs" data-nk>${CRENEAUX.map((c,i)=>`<option value="${i+1}">${esc(c)}</option>`).join("")}</select>
      <select class="field py-0 text-xs" data-nc>${COURS.map(c=>`<option value="${esc(c.id)}">${esc(c.nom+" ("+edtAn(c.an)+")")}</option>`).join("")}</select><button type="button" class="btn btn-ghost btn-sm" data-nok>Ajouter</button></div>
      <p class="text-xs text-muted">Le professeur suit le cours (fiche du cours). Une case déjà prise pour la classe est remplacée en changeant son cours.</p>`;
    zl.querySelectorAll("[data-l]").forEach(t=>{const lid=Number(t.dataset.l);
      t.querySelector("[data-lok]").onclick=async()=>{const c=t.querySelector("[data-lc]").value;if(!c)return;const r=await sb.from("edt_semaine_type_lignes").update({cours_id:c,libelle:null,enseignant_id:(C[c]&&C[c].prof)||null}).eq("id",lid);if(r.error){toast("Semaine type",errText(r.error),"bad");return}lignes()};
      t.querySelector("[data-ldel]").onclick=async()=>{const r=await sb.from("edt_semaine_type_lignes").delete().eq("id",lid);if(r.error){toast("Semaine type",errText(r.error),"bad");return}lignes()}});
    zl.querySelector("[data-nok]").onclick=async()=>{const c=zl.querySelector("[data-nc]").value,r=await sb.from("edt_semaine_type_lignes").insert({semaine_type_id:id,jour_semaine:Number(zl.querySelector("[data-nj]").value),creneau:Number(zl.querySelector("[data-nk]").value),classe:C[c].an,cours_id:c,enseignant_id:C[c].prof||null});
      if(r.error){toast("Semaine type",errText(r.error),"bad");return}lignes()}};
  sel.onchange=lignes}
(function(){try{const s=document.createElement("style");s.textContent="@media print{body.edt-impression *{visibility:hidden}body.edt-impression #edtFeuille,body.edt-impression #edtFeuille *{visibility:visible}body.edt-impression #edtFeuille{position:absolute;left:0;top:0;width:100%}body.edt-impression .edt-actions{display:none!important}@page{size:A4;margin:12mm}}";document.head.appendChild(s)}catch{}})();
window.__M_edt=1;
