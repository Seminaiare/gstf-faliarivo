/* GSTF : morceau « emploi du temps » (v766), chargé à la demande.
   Onglet « Emploi du temps » du menu. Chacun voit d'abord sa semaine (étudiant : sa classe ;
   professeur : ses cours), peut changer de semaine, de classe, et imprimer.
   Source : la base de l'emploi du temps (fichier SQL 229) dès qu'elle est installée et remplie ;
   sinon, ou si elle ne répond pas, l'emploi du temps actuel du site (DATA.EDT et les changements
   d'Administration › Emploi du temps) : « lecture avec secours ».
   Pour l'administration : état de la base, import de l'emploi du temps actuel, et comparaison
   base / site de chaque semaine affichée (deux semaines sans écart avant de retirer DATA.EDT). */
let EDT_SEM=null,EDT_VUE=null,EDT_ETAT=null;
function edtIso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function edtLundi(s){const d=new Date(s+"T12:00:00");d.setDate(d.getDate()-(d.getDay()+6)%7);return edtIso(d)}
function edtPlus(s,n){const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return edtIso(d)}
function edtJourLbl(s){try{return fmtDate(s,{weekday:"long",day:"numeric",month:"long"})}catch{return s}}
function edtAn(a){return typeof anLabel=="function"?anLabel(a):a+"e année"}
function edtCase(v){if(!v)return null;if(String(v).startsWith("~"))return{nom:String(v).slice(1),prof:"",code:String(v).slice(1)};const c=C[v];return c?{code:v,nom:c.nom,prof:profName(c.prof),pid:c.prof}:{code:String(v),nom:String(v),prof:""}}
/* Semaine tirée du site : une ligne par séance (j, a = classe, k = créneau 0..2). */
function edtSemaineSite(lundi,vue){const r=[];for(let i=0;i<7;i++){const j=edtPlus(lundi,i),d=EDT[j];if(!d)continue;
  if(d.ev)r.push({j,ev:d.ev});
  [1,2,3].forEach(a=>{if(vue.classe&&vue.classe!==a)return;((d.y&&d.y[a])||[]).forEach((v,k)=>{const c=edtCase(v);if(!c||(vue.prof&&c.pid!==vue.prof))return;r.push({j,a,k,h:CRENEAUX[k]||"",...c})})})}
  return r}
/* Semaine tirée de la base (fichier 229). */
async function edtSemaineBase(lundi,vue){const{data,error}=await sb.rpc("edt_semaine",{p_lundi:lundi,p_classe:vue.classe||null,p_enseignant:vue.prof||null});if(error)throw error;
  const hm=t=>String(t).slice(11,16);
  return(data||[]).map(s=>({j:s.jour,a:s.classe,k:(s.creneau||1)-1,h:hm(s.debut)+"–"+hm(s.fin),code:s.cours_id||s.intitule,nom:s.intitule,prof:s.enseignant_nom||"",statut:s.statut,motif:s.motif}))}
function edtVueDefaut(){const p=state.profil;if(p&&p.type==="etudiant"&&[1,2,3].includes(Number(p.annee)))return{classe:Number(p.annee)};
  if(p&&p.type==="enseignant"&&COURS.some(c=>c.prof===p.id))return{prof:p.id};return{classe:1}}
async function edtEtat(force){if(EDT_ETAT&&!force)return EDT_ETAT;
  try{const{data,error}=await sb.rpc("edt_etat_base");EDT_ETAT=error||!data?{absente:!0}:data}catch{EDT_ETAT={absente:!0}}return EDT_ETAT}
/* Comparaison d'une semaine, par jour et par classe (codes de cours triés). */
function edtComparer(site,base){const cle=l=>l.j+"|"+l.a,g={};
  site.filter(l=>!l.ev).forEach(l=>{(g[cle(l)]=g[cle(l)]||{jour:l.j,classe:l.a,s:[],b:[]}).s.push(l.k+":"+l.code)});
  base.forEach(l=>{(g[cle(l)]=g[cle(l)]||{jour:l.j,classe:l.a,s:[],b:[]}).b.push(l.k+":"+l.code)});
  return Object.values(g).map(x=>{const s=x.s.sort(),b=x.b.sort(),ec=s.filter(v=>!b.includes(v)).map(v=>"site "+v).concat(b.filter(v=>!s.includes(v)).map(v=>"base "+v));
    return{jour:x.jour,classe:x.classe,identique:!ec.length,nb_ecarts:ec.length,detail:ec}})}
async function renderEdtOnglet(){const box=$("#edtApp");if(!box)return;
  EDT_VUE=EDT_VUE||edtVueDefaut();EDT_SEM=EDT_SEM||edtLundi(TODAY);
  const admin=typeof isAdmin=="function"&&isAdmin(),etat=await edtEtat();
  let lignes=null,source="site",comp=null;
  if(!etat.absente&&etat.seances>0){try{const b=await edtSemaineBase(EDT_SEM,EDT_VUE);
      lignes=b.concat(edtSemaineSite(EDT_SEM,EDT_VUE).filter(l=>l.ev));source="base";
      if(admin&&!etat.data_edt_retire)comp=edtComparer(edtSemaineSite(EDT_SEM,EDT_VUE),b)}catch{lignes=null}}
  if(!lignes)lignes=edtSemaineSite(EDT_SEM,EDT_VUE);
  const jours=[...new Set(lignes.map(l=>l.j))].sort();
  const prof=state.profil&&state.profil.type==="enseignant"&&COURS.some(c=>c.prof===state.profil.id);
  const choix=[1,2,3].map(a=>`<option value="c${a}" ${EDT_VUE.classe===a?"selected":""}>${esc(edtAn(a))}</option>`).join("")+(prof?`<option value="p" ${EDT_VUE.prof?"selected":""}>Mes cours</option>`:"");
  let html=`<div class="flex flex-wrap gap-2 items-center mb-4"><button type="button" class="btn btn-ghost btn-sm" id="edtPrec" aria-label="Semaine précédente">◀</button>
    <b class="text-sm">Semaine du ${esc(edtJourLbl(EDT_SEM))}</b><button type="button" class="btn btn-ghost btn-sm" id="edtSuiv" aria-label="Semaine suivante">▶</button>
    <button type="button" class="btn btn-ghost btn-sm" id="edtAuj">Cette semaine</button>
    <select id="edtVue" class="field py-1 text-sm" style="max-width:14rem" aria-label="Classe">${choix}</select>
    <button type="button" class="btn btn-ghost btn-sm" id="edtImp">Imprimer</button></div>
    <div id="edtFeuille"><h3 class="font-display text-xl font-semibold mb-2">${esc(EDT_VUE.prof?"Mes cours":edtAn(EDT_VUE.classe))}</h3>`;
  if(!jours.length)html+='<p class="text-muted">Aucun cours cette semaine.</p>';
  jours.forEach(j=>{const l=lignes.filter(x=>x.j===j).sort((a,b)=>(a.ev?-1:0)-(b.ev?-1:0)||a.k-b.k||a.a-b.a);
    html+=`<div class="mb-3 pl-3" style="border-left:3px solid ${j===TODAY?"var(--accent,#000)":"var(--line,#ccc)"}"><p class="font-semibold" style="text-transform:capitalize">${esc(edtJourLbl(j))}${j===TODAY?" · aujourd’hui":""}</p><ul class="text-sm">`
    +l.map(x=>x.ev?`<li><i>${esc(x.ev)}</i></li>`:`<li${x.statut==="annulee"?' style="text-decoration:line-through"':""}><span class="num">${esc(x.h)}</span> · <b>${esc(x.nom)}</b>${x.prof?" · "+esc(x.prof):""}${EDT_VUE.prof?" · "+esc(edtAn(x.a)):""}${x.motif?" — "+esc(x.motif):""}</li>`).join("")+"</ul></div>"});
  html+='<p class="text-xs text-muted mt-2">Emploi du temps du GSTF, à jour le '+esc(new Date().toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}))+".</p></div>";
  if(admin){html+='<div class="text-sm text-muted mt-6 pt-4 border-t border-line">';
    if(etat.absente)html+="<p>Base de l’emploi du temps : pas encore installée. Exécutez d’abord le fichier 229 dans Supabase (sur un projet d’essai, puis sur le vrai projet). En attendant, l’onglet montre l’emploi du temps actuel du site.</p>";
    else{html+=`<p>Base de l’emploi du temps : étape ${esc(etat.etape)} installée · ${esc(etat.seances)} séances publiées · source affichée : ${source==="base"?"la base":"le site"}.</p>`;
      if(!etat.seances)html+='<p class="mt-2"><button type="button" class="btn btn-sm" id="edtImport">Importer dans la base l’emploi du temps actuel du site</button> <span id="edtImportMsg"></span></p>';
      if(comp){const ec=comp.filter(c=>!c.identique);html+=`<p class="mt-2">Comparaison base / site de cette semaine : ${ec.length?"<b style=\"color:var(--bad)\">"+ec.length+" jour(s) avec écart</b> ("+esc(ec.map(c=>c.jour+" "+edtAn(c.classe)+" : "+c.detail.join(", ")).join(" ; "))+")":"identique"}. Comparaisons des 14 derniers jours : ${esc(etat.jours_compares)} jour(s), ${esc(etat.ecarts_14_jours)} écart(s).</p>`}}
    html+="</div>"}
  box.innerHTML=html;
  $("#edtPrec").onclick=()=>{EDT_SEM=edtPlus(EDT_SEM,-7);renderEdtOnglet()};
  $("#edtSuiv").onclick=()=>{EDT_SEM=edtPlus(EDT_SEM,7);renderEdtOnglet()};
  $("#edtAuj").onclick=()=>{EDT_SEM=edtLundi(TODAY);renderEdtOnglet()};
  $("#edtVue").onchange=e=>{const v=e.target.value;EDT_VUE=v==="p"?{prof:state.profil.id}:{classe:Number(v.slice(1))};renderEdtOnglet()};
  $("#edtImp").onclick=()=>{document.body.classList.add("edt-impression");window.print();setTimeout(()=>document.body.classList.remove("edt-impression"),500)};
  const imp=$("#edtImport");if(imp)imp.onclick=async()=>{if(!confirm("Importer dans la base l’emploi du temps actuel du site (avec les changements d’Administration › Emploi du temps) ?"))return;
    imp.disabled=!0;$("#edtImportMsg").textContent="Import en cours…";
    const src=typeof EDT_LIVRET!="undefined"?EDT_LIVRET:DATA.EDT,{data,error}=await sb.rpc("edt_importer_site",{p_edt:src,p_annee:typeof ANNEE=="string"?ANNEE:"2026-2027"});
    if(error){$("#edtImportMsg").textContent="Import impossible : "+errText(error);imp.disabled=!1;return}
    toast("Emploi du temps importé",`${data.importees} séances · ${data.jours_sans_cours} jours sans cours${data.non_reconnus&&data.non_reconnus.length?" · codes non reconnus : "+data.non_reconnus.join(", "):""}`);
    await edtEtat(!0);renderEdtOnglet()};
  /* une comparaison notée par semaine et par appareil */
  if(comp&&comp.length){const k="gstf-edt-cmp-"+EDT_SEM+"-"+JSON.stringify(EDT_VUE)+"-"+TODAY;let deja=!1;try{deja=!!sessionStorage.getItem(k)}catch{}
    if(!deja)sb.rpc("edt_noter_comparaison",{p_lignes:comp}).then(r=>{if(!r.error)try{sessionStorage.setItem(k,"1")}catch{}},()=>{})}}
(function(){try{const s=document.createElement("style");s.textContent="@media print{body.edt-impression *{visibility:hidden}body.edt-impression #edtFeuille,body.edt-impression #edtFeuille *{visibility:visible}body.edt-impression #edtFeuille{position:absolute;left:0;top:0;width:100%}@page{size:A4;margin:12mm}}";document.head.appendChild(s)}catch{}})();
window.__M_edt=1;
