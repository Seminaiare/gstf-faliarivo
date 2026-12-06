/* GSTF · impression.js (v814) : le code des fenêtres d’impression (actes, invitation, dépliant, couverture, mémoire de Master aux normes, livret des actes, livret académique).
   Avant, ce code était écrit dans chaque fenêtre ; il est maintenant dans ce fichier du site, pour que la règle de sécurité
   du navigateur puisse refuser tout code écrit dans une page (« unsafe-inline »). Données de la fenêtre : <script type="application/json" id="gstf-imp-donnees">. */
(function () {
  var cs = document.currentScript, D = {};
  try { var j = document.getElementById("gstf-imp-donnees"); if (j) D = JSON.parse(j.textContent || "{}"); } catch (e) {}
  try { if (cs && cs.getAttribute("data-d")) D = JSON.parse(decodeURIComponent(cs.getAttribute("data-d"))); } catch (e) {}
  var barre = document.querySelector("[data-imp]:not(script)"), genre = (cs && cs.getAttribute("data-imp")) || (barre ? barre.getAttribute("data-imp") : "");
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
  if (genre === "memoire") {
const mots = (t) => String(t || '').replace(/\s+/g, '').length; /* signes, sans les espaces */
window.GSTF_MOTS0 = mots(document.querySelector('main').textContent);
window.apresMiseEnPage = function () {
  const pages = [...document.querySelectorAll('.pagedjs_page')];
  pages.forEach((p, i) => { if (i > 0) { const d = document.createElement('div'); d.className = 'pnum'; d.textContent = i + 1; p.appendChild(d); } });
  document.querySelectorAll('nav a[data-cible]').forEach((a) => {
    const c = document.querySelector('.pagedjs_pages #' + a.dataset.cible); const p = c && c.closest('.pagedjs_page');
    if (p) a.querySelector('.pg').textContent = pages.indexOf(p) + 1;
  });
  const b = document.getElementById('gstf-barre');
  b.innerHTML = '<span>✅ Aux normes du GSTF : ' + pages.length + ' pages A4. Pour le PDF : « Imprimer » puis « Enregistrer au format PDF ».</span>';
  const k = document.createElement('button'); k.textContent = '🖨 Imprimer / Enregistrer en PDF'; k.onclick = () => window.print(); b.appendChild(k);
  /* contrôle : rien de perdu ni de répété pendant la mise en page */
  const m1 = mots([...document.querySelectorAll('.pagedjs_pages main')].map((x) => x.textContent).join(' ')) + mots([...document.querySelectorAll('.pagedjs_footnote_area')].map((x) => x.textContent).join(' '));
  window.GSTF_MOTS1 = m1;
  if (Math.abs(m1 - window.GSTF_MOTS0) > 3) { b.style.background = '#b00020'; b.firstChild.textContent = '⚠️ Contrôle : ' + Math.abs(m1 - window.GSTF_MOTS0) + ' signe(s) ' + (m1 > window.GSTF_MOTS0 ? 'en trop' : 'en moins') + ' après la mise en page. N’imprimez pas ce PDF : prenez le Word aux normes, ou prévenez le Préfet des études.'; }
  window.GSTF_PAGES = pages.length; try { window.opener && window.opener.postMessage({ gstfMemoirePages: pages.length }, '*'); } catch (e) {}
};
setTimeout(() => { if (!window.GSTF_PAGES && !document.querySelector('.pagedjs_page')) { const b = document.getElementById('gstf-barre'); b.style.background = '#b00020'; b.firstChild.textContent = '⚠️ La mise en page n’a pas pu se faire (connexion lente ?). Rechargez la page (F5).'; } }, 120000);

(function () { let fait = false, n = -1, stable = 0; const fin = () => { if (fait) return; fait = true; window.apresMiseEnPage(); };
  try { window.PagedPolyfill && window.PagedPolyfill.on && window.PagedPolyfill.on('rendered', () => setTimeout(fin, 50)); } catch (e) {}
  const t = setInterval(() => { const k = document.querySelectorAll('.pagedjs_page').length; if (k && k === n) { if (++stable >= 3) { clearInterval(t); fin(); } } else { stable = 0; n = k; } }, 700);
})();

  }
  if (genre === "livret-acad") {
window.apresMiseEnPage = () => {
  let pages = [...document.querySelectorAll('.pagedjs_page')]; const barre = document.createElement('div'); barre.className = 'barre'; document.body.prepend(barre); /* v610 : la barre était cachée par Paged.js */ const stE = document.createElement('style'); stE.textContent = '@media screen { body { background: #6b7280 !important; padding-top: 64px !important; } .pagedjs_pages { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; padding: 14px; } .pagedjs_page { background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.35); } .livret { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 14px; } .feuille { background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.35); } html body div.barre { display: flex !important; position: fixed !important; top: 0; left: 0; right: 0; z-index: 9; } } @media print { html body div.barre { display: none !important; } body { background: none !important; padding: 0 !important; } }'; document.head.appendChild(stE);
  document.querySelectorAll('.pagedjs_page .lva-toc a').forEach(a => { const id = a.getAttribute('href').slice(1), t = document.getElementById(id) || document.querySelector('[data-id="' + id + '"]'), pg = t && t.closest('.pagedjs_page');
    const sp = document.createElement('span'); sp.textContent = pg ? (pg.dataset.pageNumber || (pages.indexOf(pg) + 1)) : ''; a.appendChild(sp); });
  if (D.multiple4 && pages.length % 4) { const dos = D.dosIdx ? pages[pages.length - D.dosIdx] : null, modele = pages[pages.length - 1];   // pages blanches avant le dos : total multiple de 4
    while (document.querySelectorAll('.pagedjs_page').length % 4) { const b = modele.cloneNode(true); b.querySelectorAll('.pagedjs_page_content, .pagedjs_margin-content').forEach(x => x.innerHTML = ''); b.classList.add('pagedjs_blank_page');
      if (dos) dos.parentNode.insertBefore(b, dos); else modele.parentNode.appendChild(b); } pages = [...document.querySelectorAll('.pagedjs_page')]; }
  const n = pages.length;
  barre.innerHTML = '<button id="bA5">🖨 Imprimer ou PDF (pages ' + D.fmt + ')</button><button id="bLivret">🖨 Livret plié (feuilles ' + D.papier + ')</button><span>' + n + ' pages ' + D.fmt + (D.publique ? ' · version publique (sans les noms ni les téléphones)' : '') + '. <b>PDF</b> : dans la fenêtre d’impression, « Enregistrer au format PDF ». Pour l’imprimeur ou Adobe Reader : pages ' + D.fmt + ', puis option « Livret ».</span>';
  document.getElementById('bA5').onclick = () => window.print();
  document.getElementById('bLivret').onclick = () => { imposer(); window.print(); };
  function imposer() {
    if (document.querySelector('.livret')) return;
    const L = pages.slice(); while (L.length % 4) L.splice(L.length - 1, 0, null);
    const total = L.length, cont = document.createElement('div'); cont.className = 'livret';
    const moitie = p => { const m = document.createElement('div'); m.className = 'moitie'; if (p) { const c = p.cloneNode(true); c.style.boxShadow = 'none'; const av = pages.slice(0, pages.indexOf(p)), nb = q => av.reduce((t, x) => t + x.querySelectorAll(q).length, 0); c.style.counterReset = 'page ' + ((Number(p.dataset.pageNumber) || (pages.indexOf(p) + 1)) - 1) + ' footnote ' + nb('[data-footnote-call]') + ' footnote-marker ' + nb('[data-footnote-marker]:not([data-split-from])'); /* v610-611 : numéros de page et de notes justes dans le livret plié */ m.appendChild(c); } return m; };
    for (let k = 0; k < total / 4; k++) [[total - 1 - 2 * k, 2 * k], [2 * k + 1, total - 2 - 2 * k]].forEach(([g, d]) => { const f = document.createElement('div'); f.className = 'feuille'; f.append(moitie(L[g]), moitie(L[d])); cont.appendChild(f); });
    for (const sh of document.styleSheets) { try { for (let i = sh.cssRules.length - 1; i >= 0; i--) if (sh.cssRules[i].type === CSSRule.PAGE_RULE) sh.deleteRule(i); } catch (e) {} }
    const st = document.createElement('style'); st.textContent = '@page { size: ' + D.pageW + 'mm ' + D.pageH + 'mm; margin: 0; } .pagedjs_pages { display: none !important; }'; /* v611 : les règles de Paged.js écrites pour .pagedjs_pages (numéro centré, paragraphes coupés…) sont recopiées pour les pages du livret plié */ let cp = ''; for (const sh of document.styleSheets) { let rr; try { rr = sh.cssRules; } catch (e) { continue; } for (const x of rr) { if (x.type === 1 && /\.pagedjs_pages[ >]/.test(x.selectorText || '') && !/counter-reset/.test(x.cssText)) cp += x.cssText.split('.pagedjs_pages > .pagedjs_page').join('.livret .moitie > .pagedjs_page').split('.pagedjs_pages ').join('.livret ') + ' '; } } st.textContent += ' ' + cp; document.head.appendChild(st);
    document.body.appendChild(cont); barre.querySelector('#bA5').remove(); barre.querySelector('span').textContent = 'Livret prêt : ' + (total / 2) + ' faces ' + D.papier + ' (' + (total / 4) + ' feuilles recto verso, « retourner sur le bord court »). Rechargez pour revenir aux pages ' + D.fmt + '.';
  }
  window.LVA_PAGES = n;
};

(function () { let fait = false, n = -1, stable = 0; const fin = () => { if (fait) return; fait = true; window.apresMiseEnPage(); };
  try { window.PagedPolyfill && window.PagedPolyfill.on && window.PagedPolyfill.on('rendered', () => setTimeout(fin, 50)); } catch (e) {}
  const t = setInterval(() => { const k = document.querySelectorAll('.pagedjs_page').length; if (k && k === n) { if (++stable >= 3) { clearInterval(t); fin(); } } else { stable = 0; n = k; } }, 700); })();

  }
  if (genre === "livret") {
if (D.deuxCol) {
document.querySelectorAll('.contrib').forEach(s => { const fns = [...s.querySelectorAll('.fn')]; if (!fns.length) return; const box = document.createElement('div'); box.className = 'notes-fin'; box.innerHTML = '<p><b>Notes</b></p>';
  fns.forEach((f, i) => { const sup = document.createElement('sup'); sup.textContent = i + 1; sup.style.fontSize = '65%'; f.replaceWith(sup); const p = document.createElement('p'); p.innerHTML = (i + 1) + '. ' + f.innerHTML; box.appendChild(p); }); s.appendChild(box); });
}
window.apresMiseEnPage = () => { const att = document.getElementById('gstf-attente'); if (att) att.remove(); /* v606 */
  const pages = [...document.querySelectorAll('.pagedjs_page')], n = pages.length, barre = document.createElement('div'); barre.className = 'barre'; barre.id = 'barre'; document.body.prepend(barre); /* v610 : Paged.js retire les @media et le position:fixed de la feuille de style : la barre des boutons était cachée. On les remet après la mise en page. */ const stE = document.createElement('style'); stE.textContent = '@media screen { body { background: #6b7280 !important; padding-top: 64px !important; } .pagedjs_pages { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; padding: 14px; } .pagedjs_page { background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.35); } .livret { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 14px; } .feuille { background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.35); } #barre { display: flex !important; position: fixed !important; top: 0; left: 0; right: 0; z-index: 9; } } @media print { #barre { display: none !important; } body { background: none !important; padding: 0 !important; } }'; document.head.appendChild(stE); /* v620 : garde-fou : si une partie attendue (conférence, « Comment citer ») manque après la mise en page, alerte rouge à l’écran et sur le papier */ const attendus = [] /*GSTF_ATT*/, manque = attendus.filter(id => !document.querySelector('.pagedjs_pages [id="' + id + '"]')); window.__gstfManque = manque; if (manque.length) { const w = document.createElement('div'); w.id = 'gstf-incomplet'; w.textContent = '⚠️ MISE EN PAGE INCOMPLÈTE : la fin du livret manque (' + manque.length + ' partie(s) absente(s)). N’imprimez pas. Rechargez (F5) ; si cela recommence, signalez-le.'; w.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:10;background:#b00020;color:#fff;font:700 16px system-ui,sans-serif;padding:12px;text-align:center'; document.body.appendChild(w); }
  try {   // v453 : numéros de page des index, de « Comment citer », titres seuls en bas de page, nombre de pages pour le devis
    const pg = el => { const p = el.closest('.pagedjs_page'); return p ? Number(p.dataset.pageNumber || (pages.indexOf(p) + 1)) : 0; };
    const occ = {}; document.querySelectorAll('.pagedjs_page .ix').forEach(x => { const k = x.dataset.ix, p = pg(x); if (p) (occ[k] = occ[k] || new Set()).add(p); });
    document.querySelectorAll('.pagedjs_page .ixp').forEach(x => { const s = occ[x.dataset.ixk]; x.textContent = s ? [...s].sort((a, b) => a - b).join(', ') : ''; });
    document.querySelectorAll('.pagedjs_page .pp').forEach(x => { const id = x.dataset.c, deb = document.getElementById(id), sec = deb && deb.closest('.contrib'); if (!deb) return;
      const p1 = pg(deb); let p2 = p1;
      const suiv = [...document.querySelectorAll('.pagedjs_page h1')].map(h => [h, pg(h)]).filter(([h, p]) => p > p1 && h.id && h.id !== id)[0]; p2 = suiv ? suiv[1] - 1 : p1; x.textContent = p2 > p1 ? 'pp. ' + p1 + '-' + p2 : 'p. ' + p1; /* v607 : « p. 34 » pour une seule page */ });
    document.querySelectorAll('.pagedjs_page .pages-total').forEach(x => x.textContent = String(n));
    const seuls = []; pages.forEach((p, i) => { const c = p.querySelector('.pagedjs_page_content'); if (!c) return; const els = [...c.querySelectorAll('h2,h3,p,blockquote,div.resume')].filter(e => e.offsetParent !== null); const der = els[els.length - 1]; if (der && /^H[23]$/.test(der.tagName)) seuls.push(i + 1); });
    window.__actesVerif = { pages: n, titresSeuls: seuls };
    const tdm = [], vus = new Set(); document.querySelectorAll('.pagedjs_page h1[id], .pagedjs_page h2.ix-h[id]').forEach(h => { if (h.id === 'tdm' || vus.has(h.id)) return; vus.add(h.id); /* v605 : aussi « Comment citer » et les index (h2.ix-h) */ const sec = h.closest('section'), au = sec && sec.querySelector('.auteur'), sc = au && au.querySelector('.sc'), nom = sc ? sc.textContent.trim() : '', tout = au ? au.textContent.replace(/\s+/g, ' ').trim() : ''; const tt = h.textContent.replace(/\s+/g, ' ').trim(); tdm.push({ id: h.id, t: !/^c\d+$/.test(h.id) && tt === tt.toUpperCase() && tt !== tt.toLowerCase() ? tt.charAt(0) + tt.slice(1).toLowerCase() : tt, a: nom && tout.endsWith(nom) ? tout.slice(0, -nom.length).trim() : tout, n: nom && tout.endsWith(nom) ? nom : '', p: pg(h) }); }); /* v603 : pour la 3e de couverture */
 try { (window.opener || window.parent).postMessage({ gstfActesPages: n, titresSeuls: seuls, tdm, fmt: '' + D.fmtCode + '' }, location.origin); /* v613 */ } catch (e) {}
  } catch (e) {}

  document.querySelectorAll('.pagedjs_page .sommaire a').forEach(a => { const id = a.getAttribute('href').slice(1), t = document.getElementById(id) || document.querySelector('[data-id="' + id + '"]'), pg = t && t.closest('.pagedjs_page');
    const sp = document.createElement('span'); sp.textContent = pg ? (pg.dataset.pageNumber || (pages.indexOf(pg) + 1)) : ''; a.classList.add('num-ok'); a.appendChild(sp); });
  barre.innerHTML = (D.a4 ? '<button id="bA5">🖨 Imprimer ou enregistrer en PDF (A4)</button><span>' + n + ' pages A4' + (D.deuxCol ? " en 2 colonnes" : "") + ' · <b>Pour un fichier PDF</b> : dans la fenêtre d’impression, à la ligne « Imprimante » (ou « Destination »), choisissez « Enregistrer au format PDF » (ou « Microsoft Print to PDF »), puis « Enregistrer ».</span>' : '<button id="bLivret">🖨 Imprimer en livret plié (feuilles ' + D.papier + ')</button><button id="bA5">🖨 Imprimer page par page ou PDF (' + D.fmt + ')</button><span>' + n + ' pages · Pour le livret : imprimante en recto verso, « retourner sur le bord court », puis pliez les feuilles au milieu et agrafez. <b>Pour un fichier PDF</b> : dans la fenêtre d’impression, à la ligne « Imprimante » (ou « Destination »), choisissez « Enregistrer au format PDF » (ou « Microsoft Print to PDF »), puis « Enregistrer ».</span>');
  document.getElementById('bA5').onclick = () => { document.body.classList.remove('mode-livret'); window.print(); };
  const bl = document.getElementById('bLivret'); if (bl) bl.onclick = () => { imposer(); window.print(); };
  function imposer() {
    if (document.querySelector('.livret')) return;
    const sansDos = D.sansDos, L = pages.slice(), dos = sansDos ? null : L.pop(); while ((L.length + (sansDos ? 0 : 1)) % 4) L.push(null); if (!sansDos) L.push(dos);
    const total = L.length, cont = document.createElement('div'); cont.className = 'livret';
    const moitie = p => { const m = document.createElement('div'); m.className = 'moitie'; if (p) { const c = p.cloneNode(true); c.style.boxShadow = 'none'; const av = pages.slice(0, pages.indexOf(p)), nb = q => av.reduce((t, x) => t + x.querySelectorAll(q).length, 0); c.style.counterReset = 'page ' + ((Number(p.dataset.pageNumber) || (pages.indexOf(p) + 1)) - 1) + ' footnote ' + nb('[data-footnote-call]') + ' footnote-marker ' + nb('[data-footnote-marker]:not([data-split-from])'); /* v610-611 : numéros de page et de notes justes dans le livret plié */ m.appendChild(c); } return m; };
    for (let k = 0; k < total / 4; k++) {
      [[total - 1 - 2 * k, 2 * k], [2 * k + 1, total - 2 - 2 * k]].forEach(([g, d]) => { const f = document.createElement('div'); f.className = 'feuille'; f.append(moitie(L[g]), moitie(L[d])); cont.appendChild(f); });
    }
    for (const sh of document.styleSheets) { try { for (let i = sh.cssRules.length - 1; i >= 0; i--) if (sh.cssRules[i].type === CSSRule.PAGE_RULE) sh.deleteRule(i); } catch (e) {} }
    const st = document.createElement('style'); st.textContent = '@page { size: ' + D.pageW + 'mm ' + D.pageH + 'mm; margin: 0; } .pagedjs_pages { display: none !important; }'; /* v611 : les règles de Paged.js écrites pour .pagedjs_pages (numéro centré, paragraphes coupés…) sont recopiées pour les pages du livret plié */ let cp = ''; for (const sh of document.styleSheets) { let rr; try { rr = sh.cssRules; } catch (e) { continue; } for (const x of rr) { if (x.type === 1 && /\.pagedjs_pages[ >]/.test(x.selectorText || '') && !/counter-reset/.test(x.cssText)) cp += x.cssText.split('.pagedjs_pages > .pagedjs_page').join('.livret .moitie > .pagedjs_page').split('.pagedjs_pages ').join('.livret ') + ' '; } } st.textContent += ' ' + cp; document.head.appendChild(st);
    document.body.appendChild(cont); barre.querySelector('#bA5').remove(); const blanches = total - pages.length; barre.querySelector('span').textContent = 'Livret prêt : ' + total + ' pages ' + D.fmt + '' + (blanches ? ' (dont ' + blanches + ' page(s) blanche(s) ajoutée(s) pour arriver à un multiple de 4)' : '') + ', soit ' + (total / 4) + ' feuilles ' + D.papier + ' recto verso. ' + (total > 80 ? '⚠️ Au-delà d’environ 60 à 80 pages, l’agrafage tient mal : prévoyez un dos collé chez un imprimeur (à vérifier avec lui). ' : '') + 'Conseil : imprimez d’abord UN exemplaire (l’épreuve) et relisez-le sur papier. Rechargez la page pour revenir aux pages ' + D.fmt + '.';
  }
};

/* v606 : message pendant la mise en page ; avertissement si on imprime trop tôt ; message si elle échoue */
(function () { const w = document.createElement('div'); w.id = 'gstf-attente'; w.setAttribute('style', 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#1F4E79;color:#fff;font:600 15px system-ui,sans-serif;padding:12px 16px'); w.textContent = '⏳ Mise en page du livret en cours… (jusqu’à une minute). Attendez les boutons avant d’imprimer.'; document.documentElement.appendChild(w);
  const pasFini = () => !!document.getElementById('gstf-attente');
  addEventListener('beforeprint', () => { if (pasFini()) { w.dataset.t = w.textContent; w.textContent = '⚠️ MISE EN PAGE NON TERMINÉE : les numéros de page de ce papier sont faux. Revenez à l’écran et attendez les boutons.'; w.style.background = '#fff'; w.style.color = '#b00020'; w.style.border = '3px solid #b00020'; w.style.font = '700 16pt sans-serif'; } });
  addEventListener('afterprint', () => { if (pasFini() && w.dataset.t) { w.textContent = w.dataset.t; w.style.background = '#1F4E79'; w.style.color = '#fff'; w.style.border = '0'; w.style.font = '600 15px system-ui,sans-serif'; } });
  window.__gstfEchec = () => { if (pasFini()) { w.textContent = '⚠️ La mise en page n’a pas pu se faire (connexion lente ou coupée ?). Rechargez cette page (touche F5) et attendez, sans imprimer.'; w.style.background = '#b00020'; } };
  setTimeout(() => { if (pasFini() && !document.querySelectorAll('.pagedjs_page').length) window.__gstfEchec(); }, 120000);
})();

document.addEventListener('error', function (ev) { var t = ev.target; if (t && t.tagName === 'SCRIPT' && /pagedjs/.test(t.src || '') && window.__gstfEchec) window.__gstfEchec(); }, true);
(function () { let fait = false, n = -1, stable = 0;
  const fin = () => { if (fait) return; fait = true; window.apresMiseEnPage(); };
  try { window.PagedPolyfill && window.PagedPolyfill.on && window.PagedPolyfill.on('rendered', () => setTimeout(fin, 50)); } catch (e) {}
  const t = setInterval(() => { const k = document.querySelectorAll('.pagedjs_page').length; if (k && k === n) { if (++stable >= 3) { clearInterval(t); fin(); } } else { stable = 0; n = k; } }, 700);
})();

  }
})();
