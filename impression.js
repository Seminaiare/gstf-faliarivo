/* GSTF · impression.js (v814) : le code des fenêtres d’impression (actes, invitation, dépliant, couverture).
   Avant, ce code était écrit dans chaque fenêtre ; il est maintenant dans ce fichier du site, pour que la règle de sécurité
   du navigateur puisse refuser tout code écrit dans une page (« unsafe-inline »). Données de la fenêtre : <script type="application/json" id="gstf-imp-donnees">. */
(function () {
  var D = {}; try { var j = document.getElementById("gstf-imp-donnees"); if (j) D = JSON.parse(j.textContent || "{}"); } catch (e) {}
  var barre = document.querySelector("[data-imp]"), genre = barre ? barre.getAttribute("data-imp") : "";
  document.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest("[data-imp-act]") : null; if (!b) return;
    var a = b.getAttribute("data-imp-act");
    if (a === "imprimer") window.print();
    else if (a === "word" && typeof window.gstfWord === "function") window.gstfWord();
    else if (a === "nb") { document.body.classList.toggle("nb"); b.textContent = document.body.classList.contains("nb") ? "🎨 Revenir à la couleur" : "⚫ Noir et blanc (photocopie)"; }
    else if (a === "vp") { var v = document.getElementById("vp"); if (v) v.hidden = !v.hidden; }
  });
  document.addEventListener("change", function (ev) { var t = ev.target; if (t && t.getAttribute && t.getAttribute("data-imp-format") && typeof window.FORMAT === "function") window.FORMAT(t.value); });
  if (genre === "acte") {
/* v588 : le même document, enregistré pour Word (.doc), modifiable */window.gstfWord=function(){var b=document.body.cloneNode(true);b.querySelectorAll(".barre,script").forEach(function(x){x.remove()});var st=Array.prototype.map.call(document.querySelectorAll("style"),function(x){return x.outerHTML.replace(/@media screen[^}]*}\s*}/,"")}).join("");var h='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>'+document.title+'</title>'+st+'</head><body>'+b.innerHTML+'</body></html>';var u=URL.createObjectURL(new Blob(['\ufeff',h],{type:'application/msword'})),a=document.createElement('a');a.href=u;a.download=(document.title||'document').replace(/[/:*?"<>|]+/g,' ').trim()+'.doc';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500)}
  }
  if (genre === "invitation") {

window.FORMAT = function (v) {   // même dépliant, autre façon d'imprimer : les deux faces l'une sous l'autre sur une feuille en hauteur
  const b = document.body, i = document.getElementById('info');
  b.classList.toggle('aff', v !== 'dep'); b.classList.toggle('a4', v === 'a4');
  document.getElementById('pg').textContent = '@page { size: ' + (v === 'a3' ? '297mm 420mm' : v === 'a4' ? '210mm 297mm' : '297mm 210mm') + '; margin: 0; }';
  i.textContent = v === 'a3' ? 'Affiche A3 en hauteur, recto seulement, taille réelle : les deux faces du dépliant l’une sous l’autre. Imprimez à 100 %.' : v === 'a4' ? 'Affiche A4 en hauteur, recto seulement : les deux faces réduites à 71 %. Pour être lue de loin, préférez l’A3.' : 'A4 en largeur, recto verso (« retourner sur le bord court »), puis pliez en trois : la couverture est le volet de droite.';
}
const ATTENDRE = Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
ATTENDRE.then(function () {   // trois volets blancs derrière les trois colonnes ; le programme doit tenir sur la face : on réduit la taille si besoin
  const z = document.getElementById('int'), f = z.closest('.face');
  for (const [g, l] of [[7, 89], [104, 92], [204, 86]]) { const b = document.createElement('div'); b.style.cssText = 'position:absolute;top:6mm;bottom:6mm;background:#fff;left:' + g + 'mm;width:' + l + 'mm'; f.insertBefore(b, f.firstChild); }
  // repères de pliage (imprimés dans la marge) : face extérieure à 97 et 197 mm, face intérieure à 100 et 200 mm
  document.querySelectorAll('.face').forEach((fa, k) => (k ? [100, 200] : [97, 197]).forEach(x => ['top:1.5mm', 'bottom:1.5mm'].forEach(y => { const m = document.createElement('div'); m.className = 'pli'; m.style.cssText = 'left:' + x + 'mm;' + y; fa.appendChild(m); })));
  z.parentNode.style.position = 'relative'; z.style.position = 'relative'; z.querySelectorAll('*').forEach(e => { e.style.background = 'transparent'; });
  let t = 10.5; const deborde0 = () => { const r = z.getBoundingClientRect(); return [...z.children].some(e => { const q = e.getBoundingClientRect(); return q.right > r.right + 2 || q.bottom > r.bottom + 2; }); };
  const deborde = () => deborde0() || z.scrollHeight > z.clientHeight + 2 || z.scrollWidth > z.clientWidth + 2;
  while (!deborde() && t < 13) { t += .25; z.style.fontSize = t + 'pt'; }   // un programme court remplit la page
  while (deborde() && t > 7) { t -= .25; z.style.fontSize = t + 'pt'; }
  if (deborde()) document.getElementById('info').textContent = '⚠️ Le programme est trop long pour une face : raccourcissez les « Questions posées » des interventions.';
  [...document.querySelector('.face').children].filter(v => v.classList.contains('v')).forEach((v, k) => { if (v.scrollHeight > v.clientHeight + 2) document.getElementById('info').textContent = '⚠️ Le volet ' + ['de gauche', 'du milieu', 'de droite'][k] + ' est trop plein (la fin est cachée) : dans le formulaire, « où placer chaque bloc ? », mettez un bloc dans le programme.'; });
  window.TROP_LONG = deborde();
});
ATTENDRE.then(function () {   // vérificateur avant impression : il signale, il n'empêche jamais d'imprimer
  const A = (D.alr || []).slice(), P = (x, y) => A.push([x, y]), mm = px => px * 25.4 / 96;
  if (window.TROP_LONG) P('⚠️', 'Le programme est trop long pour une face : raccourcissez les « Questions posées ».');
  const f1 = document.querySelector('.face'), vs = [...f1.children].filter(v => v.classList.contains('v'));
  vs.forEach((v, k) => { if (v.scrollHeight > v.clientHeight + 2) P('⚠️', 'Le volet ' + ['de gauche', 'du milieu', 'de droite'][k] + ' est trop plein (la fin est cachée) : « Où placer chaque bloc ? », mettez un bloc dans le programme.'); });
  const lw = vs.map(v => mm(v.getBoundingClientRect().width));
  if (lw.length === 3 && Math.min(lw[1], lw[2]) - lw[0] < 1.5) P('⚠️', 'Le volet rabattu (à gauche sur la face extérieure) n’est pas plus étroit que les autres (' + lw.map(x => x.toFixed(0)).join(' / ') + ' mm) : il faut 2 à 3 mm de moins pour que le dépliant se ferme à plat.');
  document.querySelectorAll('.img img, .ill img').forEach((im, k) => { const w = im.getBoundingClientRect().width * 25.4 / 96; if (!im.naturalWidth || !w) return; const dpi = im.naturalWidth / (w / 25.4); if (dpi < 150) P('⚠️', (im.closest('.img') ? 'La photo de couverture' : 'Une photo d’illustration') + ' est trop petite (' + im.naturalWidth + ' pixels de large pour ' + (w / 10).toFixed(1).replace('.', ',') + ' cm) : elle sera floue sur papier. Il faut au moins ' + Math.ceil(w / 25.4 * 200 / 100) * 100 + ' pixels.'); });
  const nom = e => e.closest('.priere') ? 'la prière' : e.closest('.mot') ? 'le mot d’invitation' : e.closest('.infos') ? 'les informations pratiques' : e.closest('.q') ? 'les questions du programme' : e.closest('.cols') ? 'le programme' : e.closest('.inter') ? 'la liste des intervenants' : e.closest('.adr') ? 'l’adresse' : 'un autre texte', pt = {};
  document.querySelectorAll('.face *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const x = parseFloat(getComputedStyle(e).fontSize) * .75, k = nom(e); if (x < 8.95 && (!(k in pt) || x < pt[k])) pt[k] = x; });
  Object.entries(pt).forEach(([k, x]) => P('⚠️', 'Texte trop petit dans ' + k + ' : ' + x.toFixed(1).replace('.', ',') + ' pt (9 pt au minimum pour être lu facilement).'));
  const o = { '⚠️': 0, 'ℹ️': 1, '✅': 2 }, n = A.filter(a => a[0] === '⚠️').length;
  A.sort((a, b) => o[a[0]] - o[b[0]]);
  document.getElementById('vp').innerHTML = '<h3>🔎 Vérification avant impression</h3><ul>' + A.map(a => '<li>' + a[0] + ' ' + a[1] + '</li>').join('') + '</ul><p class="pied">Ces remarques ne bloquent pas l’impression : lisez-les et décidez. Une relecture humaine reste indispensable (noms, sens, orthographe).</p><p style="text-align:right;margin:6px 0 0"><button id="vpf">Fermer</button></p>'; document.getElementById('vpf').onclick = () => { document.getElementById('vp').hidden = true; };
  document.getElementById('vb').textContent = n ? '🔎 Vérifier : ' + n + ' à revoir' : '🔎 Vérifier : tout est bon ✅';
  if (n) document.getElementById('vp').hidden = false;
});

  }
  if (genre === "depliant") {

(function ajuster() {   // le texte intérieur doit tenir sur une face : on réduit la taille si besoin
  const z = document.getElementById('int'); let t = 9.5;
  const deborde = () => { const r = z.getBoundingClientRect(); return [...z.querySelectorAll('h2,h3,p')].some(e => e.getBoundingClientRect().right > r.right + 2); };
  while (deborde() && t > 6.6) { t -= .3; z.style.fontSize = t + 'pt'; }
  if (deborde()) document.getElementById('info').textContent = '⚠️ Le texte est trop long pour le dépliant : raccourcissez les résumés des interventions (champ « Résumé ») ou choisissez 3 colonnes.';
})();

  }
  if (genre === "couverture") {
/* v600 : signale un texte coupé (la face cache ce qui dépasse) ou caché par le rond du numéro */const marge=()=>{const x=document.querySelector(".barre");if(x)document.body.style.paddingTop=(x.offsetHeight+14)+"px"};addEventListener("resize",marge);addEventListener("load",()=>{const p=[...document.querySelectorAll(".face")].filter(x=>x.scrollHeight>x.clientHeight+1).map(x=>x.classList.contains("dos")?"le dos ne sera pas imprimé en entier":x.classList.contains("trois")?"la table des matières ne tient pas en 3e de couverture (décochez « table des matières en 3e de couverture » : elle restera à la fin du livret)":x.classList.contains("deux")?"la 2e de couverture est trop longue (raccourcissez la liste « Collection »)":"la fin de la liste des intervenants ne sera pas imprimée");const n=document.querySelector(".num");if(n){const c=n.getBoundingClientRect(),r=document.createRange();if((()=>{const w=document.createTreeWalker(document.querySelector(".devant"),NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode()){if(!t.nodeValue.trim()||n.contains(t))continue;r.selectNodeContents(t);if([...r.getClientRects()].some(q=>q.width>0&&q.right>c.left&&q.left<c.right&&q.bottom>c.top&&q.top<c.bottom))return!0}return!1})())p.push("le rond du numéro cache une partie de la liste")}if(D.tdmMsg)p.push(D.tdmMsg);const b=document.getElementById("depasse"),dv=p.some(x=>/intervenants|rond/.test(x));if(p.length){b.textContent="⚠️ À corriger avant d’imprimer : "+p.join(" ; ")+"."+(dv?" Que faire : raccourcissez le titre d’une ou deux interventions (bloc « Contributions ») ou le thème"+(document.querySelector(".devant .img")?", ou retirez l’image du devant (« Image du thème »)":"")+", puis refabriquez la couverture.":"");b.hidden=!1}marge()})
  }
})();
