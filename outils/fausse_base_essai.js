// Fausse base Supabase pour le banc d'essai Master II : renvoie des données d'exemple
(()=>{
const J=(d)=>new Date(Date.now()-d*864e5).toISOString();
const DB={
 m2_memoires:[
  {id:"a1",titre_rel:"Fr.",prenoms:"Jean de Dieu",nom:"RAKOTO",diocese:"Antsirabe",titre:"La miséricorde dans l’évangile de Luc",specialite:"Écriture sainte",directeur:"P. Solo",etape:"depose",user_id:"u1",identifiant:"m2.rakoto",annee:"2026-2027",maj_le:J(2),cree_le:J(60),telephone:"0341234567"},
  {id:"a2",titre_rel:"Abbé",prenoms:"Hery",nom:"RANDRIA",diocese:"Antananarivo",titre:"Le fihavanana et la communion ecclésiale",specialite:"théologie pastorale",directeur:"P. Herizo",etape:"a_corriger",user_id:"u2",annee:"2026-2027",maj_le:J(70),cree_le:J(120)},
  {id:"a3",titre_rel:"Fr.",prenoms:"Paul",nom:"RAZAFY",diocese:"Trinitaires",titre:"",specialite:"liturgie",directeur:"",etape:"inscrit",user_id:null,annee:"2026-2027",maj_le:J(10),cree_le:J(10)},
  {id:"a4",titre_rel:"Sr",prenoms:"Marie",nom:"RASOA",diocese:"Sainte Famille",titre:"La prière chez sainte Thérèse",specialite:"théologie spirituelle",directeur:"P. Gilbert",etape:"pret",user_id:"u4",annee:"2026-2027",maj_le:J(5),cree_le:J(200),soutenance_le:new Date(Date.now()+12*864e5).toISOString(),soutenance_lieu:"Salle des conférences",jury:[{role:"Président",nom:"P. Rafidison",confirme:true},{role:"Directeur",nom:"P. Gilbert",confirme:true},{role:"Lecteur",nom:"P. Imbe"}]},
  {id:"a5",titre_rel:"Fr.",prenoms:"Luc",nom:"ANDRIA",diocese:"Mahajanga",titre:"Le mariage coutumier et le droit canonique",specialite:"droit canonique",directeur:"P. Rajaonesy",etape:"soutenu",user_id:"u5",annee:"2025-2026",maj_le:J(300),cree_le:J(500),note_finale:15.5,mention:"Très bien"}
 ],
 m2_demandes:[],
 m2_depots:[
  {memoire_id:"a1",version:3,nom_fichier:"memoire_v3.docx",taille:812345,depose_le:J(16),chemin:"a1/3.docx"},
  {memoire_id:"a1",version:2,nom_fichier:"memoire_v2.docx",taille:712345,depose_le:J(40),chemin:"a1/2.docx"},
  {memoire_id:"a2",version:1,nom_fichier:"plan.pdf",taille:112345,depose_le:J(70),chemin:"a2/1.pdf"},
  {memoire_id:"a4",version:5,nom_fichier:"final.docx",taille:912345,depose_le:J(20),chemin:"a4/5.docx"}
 ],
 m2_journal:[], m2_commentaires:[{id:"c1",memoire_id:"a2",texte:"Reprendre l’introduction",fait:false,le:J(70)}],
 m2_reglages:[], m2_notes_admin:[], agenda:[]
};
if(window.__BANC_VIDE){DB.m2_memoires=[];DB.m2_depots=[];DB.m2_commentaires=[];}
window.__DB=DB; window.__appels=[];
function q(table){
  const st={table,op:"select",rows:null,single:false,maybe:false,filt:[]};
  const res=()=>{
    let d=(DB[table]||[]).slice();
    st.filt.forEach(([k,v])=>{d=d.filter(r=>r[k]===v)});
    if(st.op!=="select"){window.__appels.push({table,op:st.op,rows:st.rows});
      if(st.op==="insert"){const arr=[].concat(st.rows).map((r,i)=>({id:"n"+Date.now()+i,etape:"inscrit",cree_le:new Date().toISOString(),...r}));(DB[table]=DB[table]||[]).unshift(...arr);d=arr;}
      if(st.op==="update"){d.forEach(r=>Object.assign(r,st.rows));}
      if(st.op==="upsert"){const r=st.rows;const t=DB[table]=DB[table]||[];const i=t.findIndex(x=>x.cle&&x.cle===r.cle);i>=0?t[i]=r:t.push(r);d=[r];}
    }
    if(st.single||st.maybe) d=d[0]||null;
    return {data:d,error:null};
  };
  const b={select(){return b},order(){return b},limit(){return b},in(){return b},lte(){return b},gte(){return b},lt(){return b},gt(){return b},range(){return b},neq(){return b},or(){return b},is(){return b},not(){return b},ilike(){return b},match(){return b},
    eq(k,v){st.filt.push([k,v]);return b},
    insert(r){st.op="insert";st.rows=r;return b},update(r){st.op="update";st.rows=r;return b},upsert(r){st.op="upsert";st.rows=r;return b},delete(){st.op="delete";return b},
    single(){st.single=true;return b},maybeSingle(){st.maybe=true;return b},
    then(ok,ko){return Promise.resolve(res()).then(ok,ko)}};
  return b;
}
const client={from:q,
  rpc:(n,a)=>{window.__appels.push({rpc:n,a});return Promise.resolve({data:n==="est_prefet"?true:null,error:null})},
  functions:{invoke:async(n,{body})=>{window.__appels.push({fn:n,body});return {data:{identifiant:"m2."+(body.memoire_id||"x"),mot_de_passe:"Abc-"+Math.floor(Math.random()*9999),memoire_id:body.memoire_id},error:null}}},
  storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:"about:blank"}})})},
  channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},
  auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),getSession:async()=>({data:{session:null}}),getUser:async()=>({data:{user:null}})}};
Object.defineProperty(window,"supabase",{get:()=>({createClient:()=>client}),set:()=>{},configurable:false});
})();
