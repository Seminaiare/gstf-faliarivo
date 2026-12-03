// GSTF, v708. Fabrique la liste AIDE_MOTS_JUSTES de aide.js : les racines des mots français justes que le
// correcteur de l’Aide (aideCorrige, qui reçoit des racines) risquerait de changer en un mot voisin.
//   node outils/mots_justes.js            → recalcule et réécrit la liste dans aide.js
//   node outils/mots_justes.js --verif    → vérifie seulement que la liste est à jour (code 1 sinon)
// À relancer quand des réponses de l’Aide ou des textes du site changent (quelques secondes, sans navigateur).
// Vocabulaire pris en compte : les mots affichés par app.js, aide.js, espace.js et index.html (les fiches de la
// base — aide_personnel, aide_admin — décrivent ces mêmes écrans ; elles ne sont pas lues ici).
// Mots justes : toutes les formes du dictionnaire de Grammalecte (grammalecte/graphspell/dictionnaires).
// La règle de proximité copie celle de aideCorrige (même distance, mêmes exceptions).
const fs=require("fs"),vm=require("vm"),path=require("path");
const D=path.resolve(__dirname,".."),VERIF=process.argv.includes("--verif");
const lire=f=>fs.readFileSync(path.join(D,f),"utf8");
const DEB="/*mots-justes:debut*/\"",FIN="\"/*mots-justes:fin*/";
// 1. Les fonctions de l’Aide, prises dans les fichiers eux-mêmes (pas de copie à tenir à jour)
const app=lire("app.js"),aide=lire("aide.js");
const prendre=(src,nom)=>{const i=src.indexOf("function "+nom+"(");if(i<0)throw new Error(nom+" introuvable");let p=0,j=src.indexOf("{",i);for(;j<src.length;j++){if(src[j]==="{")p++;else if(src[j]==="}"&&--p===0)break}return src.slice(i,j+1)};
const morceau=(src,debut,fin)=>{const i=src.indexOf(debut);if(i<0)throw new Error(debut+" introuvable");const j=src.indexOf(fin,i);return src.slice(i,j+fin.length)};
const c={};vm.createContext(c);
vm.runInContext([morceau(app,"const aideNorm=",";"),"var "+morceau(app,"AIDE_FINS=[","]"),"var "+morceau(app,"aideRacine=e=>{","return e}"),prendre(aide,"aideDistance"),"this.aideNorm=aideNorm"].join(";\n"),c);
const norm=c.aideNorm,rac=c.aideRacine,dist=c.aideDistance;
const courantsL=/AIDE_COURANTS_L="([^"]*)"/.exec(aide)[1].split(" "),COUR=new Set(courantsL.flatMap(e=>[e,rac(e)]));
const NEU=new Set(/AIDE_NEUTRES=new Set\("([^"]*)"/.exec(aide)[1].split(" "));
// 2. Vocabulaire du site : textes affichés (chaînes avec au moins deux mots), en racines
const sansListe=s=>{const i=s.indexOf(DEB);return i<0?s:s.slice(0,i)+s.slice(s.indexOf(FIN,i)+FIN.length)};
const txt=[sansListe(aide),app,lire("espace.js"),lire("index.html")].join(" ");
const vis=(txt.match(/"[^"\n]{0,4000}"|`[^`]{0,8000}`|>[^<>]{2,}</g)||[]).filter(x=>/[a-zà-ÿ]{3,} [a-zà-ÿ]{2,}/i.test(x)).join(" ").replace(/<[^>]+>|\$\{[^}]*\}/g," ");
const S=[...new Set(norm(vis).split(/\s+/).filter(t=>/^[a-z]{3,}$/.test(t)).map(rac))].filter(a=>a.length>=4);
// 3. Mots du dictionnaire
const g=path.join(D,"grammalecte/graphspell/"),gc={console};gc.window=gc;gc.self=gc;vm.createContext(gc);
for(const f of ["helpers.js","str_transform.js","char_player.js","ibdawg.js"])vm.runInContext(fs.readFileSync(g+f,"utf8"),gc,{filename:f});
const dico=new (vm.runInContext("IBDAWG",gc))(JSON.parse(fs.readFileSync(g+"dictionnaires/fr-allvars.json","utf8")));
// Le correcteur reçoit des racines (aideMots → aideRacine) : la liste garde donc les racines des mots justes.
const mots=new Set();for(const [f] of dico.select())for(const w of norm(f).split(/\s+/))if(/^[a-z]{5,}$/.test(w)){const x=rac(w);if(x.length>=5)mots.add(x)}
// 4. Mots justes qu’un mot du vocabulaire attirerait (même règle que aideCorrige)
const del=(w,k)=>{let cur=[w];const all=new Set(cur);for(let i=0;i<k;i++){const nx=[];for(const x of cur)for(let j=0;j<x.length;j++){const y=x.slice(0,j)+x.slice(j+1);if(!all.has(y)){all.add(y);nx.push(y)}}cur=nx}return all};
const idx=new Map();for(const a of S)for(const d of del(a,2)){let l=idx.get(d);if(!l)idx.set(d,l=[]);l.push(a)}
const liste=[];
for(const e of [...mots].sort()){if(COUR.has(e)||COUR.has(rac(e))||NEU.has(e))continue;const r=e.length>=8?2:1;
 let pris=false;for(const d of del(e,r)){for(const a of idx.get(d)||[]){if(a===e||Math.abs(a.length-e.length)>r)continue;const n=dist(e,a,r);if(n>r||n===2&&a[0]!==e[0]||n===2&&e.length-a.length===2)continue;pris=true;break}if(pris)break}
 if(pris)liste.push(e)}
// 5. Écriture abrégée : pour chaque mot, un caractère (code 48 + lettres reprises du mot précédent, au plus 35), puis la suite
let code="",prev="";for(const w of liste){let k=0;for(;k<35&&k<prev.length&&k<w.length&&prev[k]===w[k];)k++;code+=String.fromCharCode(48+k)+w.slice(k);prev=w}
const i=aide.indexOf(DEB),j=aide.indexOf(FIN,i);if(i<0||j<0)throw new Error("repères mots-justes introuvables dans aide.js");
const actuel=aide.slice(i+DEB.length,j);
if(VERIF){const ok=actuel===code;console.log(`${S.length} racines du site, ${mots.size} racines de mots justes, ${liste.length} protégés : liste ${ok?"à jour":"À REFAIRE (node outils/mots_justes.js)"}.`);process.exit(ok?0:1)}
fs.writeFileSync(path.join(D,"aide.js"),aide.slice(0,i+DEB.length)+code+aide.slice(j));
console.log(`${S.length} racines du site, ${mots.size} racines de mots justes, ${liste.length} protégés (${code.length} caractères) : liste écrite dans aide.js.`);
