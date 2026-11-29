// Fausse base Supabase : n'envoie rien, note chaque appel dans window.__appels
(()=>{window.__appels=[];
const rep={data:null,error:null};
function chaine(trace){const f=function(){};return new Proxy(f,{
  get(t,k){ if(k==='then') return (ok,ko)=>Promise.resolve(rep).then(ok,ko);
    if(k==='auth') return authObj; if(typeof k==='symbol') return undefined;
    return (...a)=>{ if(k==='rpc'||k==='from'||k==='insert'||k==='update'||k==='upsert'||k==='delete') window.__appels.push({k,a:JSON.parse(JSON.stringify(a))}); return chaine(trace)} },
  apply(){return chaine(trace)}})}
const authObj=new Proxy({}, {get(t,k){
  if(k==='onAuthStateChange') return ()=>({data:{subscription:{unsubscribe(){}}}});
  if(k==='getSession') return async()=>({data:{session:null},error:null});
  if(k==='getUser') return async()=>({data:{user:null},error:null});
  return async()=>({data:{},error:null})}});
const client=chaine();
const lib={createClient:()=>client};
Object.defineProperty(window,'supabase',{get:()=>lib,set:()=>{},configurable:false});
})();
