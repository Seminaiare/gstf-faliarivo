/* GSTF : ouvrier de lecture des images de l’onglet « Transcription » (v949 ; v951 : corrections mesurées sur 349 lignes
   de 8 vraies photos de l’utilisateur, voir plus bas : interligne par colonne, petits chiffres lus à l’horizontale avec
   de la marge et sans les traits du tableau, mots coupés recollés, bords de la photo écartés, rangées qui suivent la pente,
   nom sur deux lignes recollé, tableaux à deux colonnes, colonnes annoncées par la ligne d’en-tête).
   Il remplace Tesseract pour les photos et les PDF scannés : PaddleOCR (PP-OCRv3 pour trouver les lignes,
   PP-OCRv5 « latin » pour les lire : français, italien, anglais, latin, et les lettres du malgache),
   par onnxruntime-web. Les deux modèles pèsent 10 Mo, téléchargés une fois puis gardés (Cache Storage).
   Essayé le 10 décembre 2026 sur deux vraies photos de l’utilisateur (feuille de TP couchée, page de livret floue) :
   bien meilleur que Tesseract, qui ne rendait presque rien d’utilisable.
   - Page couchée : si la plupart des lignes sont verticales, l’image est tournée d’un quart de tour, dans le sens
     où la lecture est la plus sûre.
   - Flou : une boîte de ligne gonflée par le flou (plus haute que 1,7 interligne) est ramenée à sa bande centrale.
   - Tableau : si les lignes commencent sur 3 colonnes ou plus, les cellules sont rangées par rangée et par colonne.
   - Chaque mot porte sa confiance (0 à 1) : la page marque les mots douteux.
   Messages reçus  : {type:"lire", id, image: ImageBitmap}
   Messages envoyés : {type:"chargement", charge, total} · {type:"avance", id, p} ·
                      {type:"lu", id, lignes:[{texte, mots:[{t,c}], c}], tableau:[[cellule…]…]|null, rotation} ·
                      {type:"erreur", id, message} */
// v955 : comme les bibliothèques du site (SRI), le moteur ONNX et les modèles sont comparés à leur empreinte SHA-256
// (relevée le 10 décembre 2026) avant de servir, même quand ils viennent du cache ; un fichier modifié est refusé.
const ORT = { url: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.bundle.min.mjs", sha: "e53392ea5f0e654acf1866c16564b340661ed5d238f692c3c2bd40b940f924a2" };
const ORT_MJS = { url: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort-wasm-simd-threaded.mjs", sha: "30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8" };
const ORT_WASM = { url: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort-wasm-simd-threaded.wasm", sha: "71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4" };
const DEPOT = "https://huggingface.co/monkt/paddleocr-onnx/resolve/7b02d0a30a07ba2b92ad1ff5a8941ae2c633de65/";
const FICHIERS = {
  det: { url: DEPOT + "detection/v3/det.onnx", sha: "ee40e80071ba3a320d4efda75f3e22047a7d049e9bf7bcaaf9daea23fc21b935" },
  rec: { url: DEPOT + "languages/latin/rec.onnx", sha: "614ffc2d6d3902d360fad7f1b0dd455ee45e877069d14c4e51a99dc4ef144409" },
  cles: { url: DEPOT + "languages/latin/dict.txt", sha: "3c0a8a79b612653c25f765271714f71281e4e955962c153e272b7b8c1d2b13ff" },
};
const COTE_DET = 1600, H_REC = 48;
let ort = null, det = null, rec = null, CLES = null, pret = null;

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const conforme = async (b, sha) => hex(await crypto.subtle.digest("SHA-256", b)) === sha;

async function telecharger(f, suivi) {
  let cache = null;
  try {
    cache = await caches.open("gstf-lecture-v1"); const r = await cache.match(f.url);
    if (r) { const b = new Uint8Array(await r.arrayBuffer()); if (await conforme(b, f.sha)) return b; await cache.delete(f.url); }
  } catch (e) { cache = null; }
  const r = await fetch(f.url);
  if (!r.ok) throw new Error("téléchargement impossible (" + r.status + ")");
  const total = Number(r.headers.get("content-length")) || 0, parts = [];
  let n = 0;
  if (r.body && r.body.getReader) {
    const lec = r.body.getReader();
    for (;;) { const { done, value } = await lec.read(); if (done) break; parts.push(value); n += value.length; suivi(n, total); }
  } else { const b = new Uint8Array(await r.arrayBuffer()); parts.push(b); n = b.length; }
  const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; });
  if (!(await conforme(out, f.sha))) throw new Error("fichier modifié en chemin (empreinte fausse) : refusé par sécurité");
  if (cache) { try { await cache.put(f.url, new Response(out.slice())); } catch (e) { /* cache plein : tant pis */ } }
  return out;
}

function preparer() {
  if (pret) return pret;
  pret = (async () => {
    const charge = {};
    const suivi = (k) => (c, t) => { charge[k] = [c, t || c]; const s = Object.values(charge).reduce((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0]); self.postMessage({ type: "chargement", charge: s[0], total: Math.max(s[1], 21.5e6) }); };
    const mjs = await telecharger(ORT, suivi("o"));
    const u = URL.createObjectURL(new Blob([mjs], { type: "text/javascript" }));
    try { ort = await import(u); } finally { URL.revokeObjectURL(u); }
    const [fab, bin] = await Promise.all([telecharger(ORT_MJS, suivi("m")), telecharger(ORT_WASM, suivi("w"))]);
    ort.env.wasm.wasmPaths = { mjs: URL.createObjectURL(new Blob([fab], { type: "text/javascript" })), wasm: URL.createObjectURL(new Blob([bin], { type: "application/wasm" })) };
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    const [d, r, k] = await Promise.all([telecharger(FICHIERS.det, suivi("d")), telecharger(FICHIERS.rec, suivi("r")), telecharger(FICHIERS.cles, suivi("k"))]);
    det = await ort.InferenceSession.create(d, { executionProviders: ["wasm"] });
    rec = await ort.InferenceSession.create(r, { executionProviders: ["wasm"] });
    CLES = ["", ...new TextDecoder().decode(k).split(/\r?\n/).filter((x, i, a) => !(i === a.length - 1 && x === "")), " "];
  })();
  pret.catch(() => { pret = null; });
  return pret;
}

/* ---------- Image ---------- */
function toile(w, h) { const c = new OffscreenCanvas(Math.max(1, w), Math.max(1, h)); return [c, c.getContext("2d", { willReadFrequently: true })]; }

function tourner(src, sens) { // sens : 1 = quart de tour à droite, -1 = à gauche
  const [c, x] = toile(src.height, src.width);
  x.translate(c.width / 2, c.height / 2); x.rotate(sens * Math.PI / 2); x.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

/* ---------- Détection des lignes (DB) ---------- */
async function detecter(src) {
  const W = src.width, H = src.height, k = COTE_DET / Math.max(W, H);
  const nw = Math.max(32, Math.round(W * k / 32) * 32), nh = Math.max(32, Math.round(H * k / 32) * 32);
  const [c, x] = toile(nw, nh); x.drawImage(src, 0, 0, nw, nh);
  const px = x.getImageData(0, 0, nw, nh).data, N = nw * nh, t = new Float32Array(3 * N);
  const m = [0.485, 0.456, 0.406], s = [0.229, 0.224, 0.225];
  for (let i = 0; i < N; i++) for (let ch = 0; ch < 3; ch++) t[ch * N + i] = (px[i * 4 + 2 - ch] / 255 - m[ch]) / s[ch]; // BGR, comme PaddleOCR
  const sortie = await det.run({ [det.inputNames[0]]: new ort.Tensor("float32", t, [1, 3, nh, nw]) });
  const p = sortie[det.outputNames[0]].data;
  const vu = new Uint8Array(N), boites = [], pile = new Int32Array(N);
  for (let i0 = 0; i0 < N; i0++) {
    if (vu[i0] || p[i0] <= 0.3) continue;
    let sp = 0, n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sc = 0;
    const pts = [];
    pile[sp++] = i0; vu[i0] = 1;
    while (sp) {
      const i = pile[--sp], yy = (i / nw) | 0, xx = i - yy * nw;
      n++; sx += xx; sy += yy; sxx += xx * xx; syy += yy * yy; sxy += xx * yy; sc += p[i]; pts.push(xx, yy);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const a = xx + dx, b = yy + dy;
        if (a < 0 || b < 0 || a >= nw || b >= nh) continue;
        const j = b * nw + a;
        if (!vu[j] && p[j] > 0.3) { vu[j] = 1; pile[sp++] = j; }
      }
    }
    if (n < 12 || sc / n < 0.5) continue;
    const mx = sx / n, my = sy / n, cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
    const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy), ux = Math.cos(ang), uy = Math.sin(ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let q = 0; q < pts.length; q += 2) {
      const dx = pts[q] - mx, dy = pts[q + 1] - my, u = dx * ux + dy * uy, v = -dx * uy + dy * ux;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    let lw = u1 - u0 + 1, lh = v1 - v0 + 1;
    if (Math.min(lw, lh) < 3) continue;
    const dl = lw * lh * 1.6 / (2 * (lw + lh));
    lw += 2 * dl; lh += 2 * dl;
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    const cx = mx + cu * ux - cv * uy, cy = my + cu * uy + cv * ux;
    // vers l’image d’origine (échelles x et y séparées)
    const fx = W / nw, fy = H / nh;
    boites.push({ cx: cx * fx, cy: cy * fy, ang: Math.atan2(uy * fy, ux * fx), w: lw * Math.hypot(ux * fx, uy * fy), h: lh * Math.hypot(uy * fx, ux * fy) });
  }
  boites.forEach((b) => {
    if (b.w < b.h) { const w = b.w; b.w = b.h; b.h = w; b.ang += Math.PI / 2; }
    // un petit bloc plus haut que large (un chiffre « 8 », « 6 »…) n’est pas du texte vertical : on le lit à l’horizontale
    if (Math.abs(Math.sin(b.ang)) > 0.7 && b.w < 2.5 * b.h) { const w = b.w; b.w = b.h; b.h = w; b.ang -= Math.sign(Math.sin(b.ang)) * Math.PI / 2; }
    b.vert = Math.abs(Math.sin(b.ang)) > 0.7;
  });
  return recoller(boites);
}

/* Les traits verticaux d’un tableau (bord de case) pris dans la découpe : on les blanchit, sinon « |1 » est lu « – ». */
function effacerTraits(x, w, h) {
  const im = x.getImageData(0, 0, w, h), d = im.data, g = new Float32Array(w * h);
  let somme = 0;
  for (let i = 0; i < w * h; i++) { g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; somme += g[i]; }
  const seuil = somme / (w * h) - 45;
  const sombre = new Float32Array(w);
  for (let c = 0; c < w; c++) { let n = 0; for (let r = 0; r < h; r++) if (g[r * w + c] < seuil) n++; sombre[c] = n / h; }
  let touche = false;
  for (let c = 0; c < w; c++) {
    if (sombre[c] < 0.97) continue; // un trait de tableau traverse toute la hauteur ; un « 1 » non
    let e = c; while (e + 1 < w && sombre[e + 1] >= 0.97) e++;
    if (e - c <= 4) { // un trait fin, pas une lettre
      for (let cc = Math.max(0, c - 1); cc <= Math.min(w - 1, e + 1); cc++) for (let r = 0; r < h; r++) { const k = (r * w + cc) * 4; d[k] = d[k + 1] = d[k + 2] = 255; }
      touche = true;
    }
    c = e;
  }
  if (touche) x.putImageData(im, 0, 0);
}

/* Un long mot coupé en deux boîtes (« RANDRIA » + « ANARIMALALA ») : deux boîtes de la même ligne qui se touchent
   (écart de moins d’une demi-hauteur) sont recollées en une seule avant la lecture. */
function recoller(boites) {
  let fait = true;
  while (fait) {
    fait = false;
    for (let i = 0; i < boites.length && !fait; i++) for (let j = 0; j < boites.length && !fait; j++) {
      const a = boites[i], b = boites[j];
      if (i === j || a.vert || b.vert || a.cx > b.cx) continue;
      const h = Math.max(a.h, b.h);
      if (Math.abs(a.cy - b.cy) > 0.25 * h || Math.min(a.h, b.h) < 0.8 * h || Math.abs(Math.sin(a.ang - b.ang)) > 0.05) continue;
      const ecart = (b.cx - b.w / 2) - (a.cx + a.w / 2);
      if (ecart > (Math.min(a.w, b.w) > 3 * h ? 1.0 : 0.3) * h || ecart < -0.8 * Math.min(a.w, b.w)) continue; // un grand écart seulement entre deux morceaux de mots longs
      const x0 = Math.min(a.cx - a.w / 2, b.cx - b.w / 2), x1 = Math.max(a.cx + a.w / 2, b.cx + b.w / 2);
      boites[i] = { cx: (x0 + x1) / 2, cy: (a.cy * a.w + b.cy * b.w) / (a.w + b.w), w: x1 - x0, h, ang: (a.ang * a.w + b.ang * b.w) / (a.w + b.w), vert: false };
      boites.splice(j, 1); fait = true;
    }
  }
  return boites;
}

/* ---------- Lecture d’une ligne (CTC) ---------- */
async function lireBoite(src, b) {
  if (b.w < 2 * b.h) b = { ...b, w: 2 * b.h }; // un petit numéro : de la marge autour, sinon il est mal lu
  const W = Math.max(8, Math.round(H_REC * b.w / b.h));
  const largeur = Math.min(W, 3200);
  const [c, x] = toile(largeur, H_REC);
  // image → toile : agrandir (k), redresser (rotation de -ang), centrer la boîte
  const k = H_REC / b.h, kx = k * largeur / W, co = Math.cos(b.ang), si = Math.sin(b.ang);
  const a0 = kx * co, c0 = kx * si, b0 = -k * si, d0 = k * co;
  x.fillStyle = "#fff"; x.fillRect(0, 0, largeur, H_REC);
  x.setTransform(a0, b0, c0, d0, largeur / 2 - (a0 * b.cx + c0 * b.cy), H_REC / 2 - (b0 * b.cx + d0 * b.cy));
  x.drawImage(src, 0, 0);
  effacerTraits(x, largeur, H_REC);
  const px = x.getImageData(0, 0, largeur, H_REC).data, N = largeur * H_REC, t = new Float32Array(3 * N);
  for (let i = 0; i < N; i++) for (let ch = 0; ch < 3; ch++) t[ch * N + i] = (px[i * 4 + 2 - ch] / 255 - 0.5) / 0.5;
  const s = await rec.run({ [rec.inputNames[0]]: new ort.Tensor("float32", t, [1, 3, H_REC, largeur]) });
  const o = s[rec.outputNames[0]], [, T, C] = o.dims, d = o.data;
  const car = [];
  let prec = -1;
  for (let i = 0; i < T; i++) {
    let m = -Infinity, a = 0;
    for (let j = 0; j < C; j++) { const v = d[i * C + j]; if (v > m) { m = v; a = j; } }
    if (a !== prec && a !== 0 && a < CLES.length) car.push([CLES[a], m]);
    prec = a;
  }
  const mots = [];
  let cour = null;
  car.forEach(([ch, pr]) => {
    if (ch === " ") { cour = null; return; }
    if (!cour) { cour = { t: "", c: 1 }; mots.push(cour); }
    cour.t += ch; cour.c = Math.min(cour.c, pr);
  });
  const conf = car.length ? car.reduce((a, [, pr]) => a + pr, 0) / car.length : 0;
  return { texte: mots.map((m) => m.t).join(" "), mots: mots.map((m) => ({ t: m.t, c: Math.round(m.c * 100) / 100 })), c: Math.round(conf * 100) / 100 };
}

const mediane = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

/* La feuille : la plus grande zone claire de la photo. Ce qui est lu en dehors (calendrier, magazine, table) est écarté.
   Si la zone claire couvre presque toute la photo, ou trop peu, on ne trie rien. */
function feuille(src) {
  const k = 300 / Math.max(src.width, src.height), w = Math.max(8, Math.round(src.width * k)), h = Math.max(8, Math.round(src.height * k));
  const [c, x] = toile(w, h); x.drawImage(src, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), hist = new Float64Array(256);
  for (let i = 0; i < w * h; i++) { const v = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]); g[i] = v; hist[v]++; }
  // seuil d’Otsu
  let tot = 0, sB = 0, wB = 0, best = 0, seuil = 128; for (let i = 0; i < 256; i++) tot += i * hist[i];
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (tot - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; seuil = t; } }
  const vu = new Uint8Array(w * h), pile = new Int32Array(w * h);
  let meilleur = null;
  for (let i0 = 0; i0 < w * h; i0++) {
    if (vu[i0] || g[i0] <= seuil) continue;
    let sp = 0, n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; pile[sp++] = i0; vu[i0] = 1;
    while (sp) {
      const i = pile[--sp], yy = (i / w) | 0, xx = i - yy * w; n++;
      if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
      for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= w * h || vu[j] || g[j] <= seuil) continue; if ((j === i - 1 || j === i + 1) && ((j / w) | 0) !== yy) continue; vu[j] = 1; pile[sp++] = j; }
    }
    if (!meilleur || n > meilleur.n) meilleur = { n, x0, y0, x1, y1 };
  }
  if (!meilleur) return null;
  const part = meilleur.n / (w * h), boite = (meilleur.x1 - meilleur.x0 + 1) * (meilleur.y1 - meilleur.y0 + 1) / (w * h);
  if (part < 0.2 || boite > 0.97) return null;
  const m = 2;
  return { x0: (meilleur.x0 - m) / k, y0: (meilleur.y0 - m) / k, x1: (meilleur.x1 + 1 + m) / k, y1: (meilleur.y1 + 1 + m) / k };
}

async function lirePage(src, id, debut, part, boites) {
  boites = boites || await detecter(src);
  const fe = feuille(src);
  if (fe) boites = boites.filter((b) => b.cx >= fe.x0 && b.cx <= fe.x1 && b.cy >= fe.y0 && b.cy <= fe.y1);
  // et, feuille trouvée ou non : un petit morceau collé au bord de la photo (4 %) est presque toujours hors de la feuille
  const W = src.width, H = src.height;
  boites = boites.filter((b) => b.w > 0.15 * W || (b.cx > 0.04 * W && b.cx < 0.96 * W && b.cy > 0.025 * H && b.cy < 0.975 * H));
  // v955 : on juge sur les lignes longues seulement ; les petits blocs (« N° 20 », un chiffre) sont toujours mis à l’horizontale
  // et faisaient croire à une page droite (feuille couchée avec une colonne de numéros : essai_lecture.py, cas « couchee »)
  const longues = boites.filter((b) => b.w >= 2.5 * b.h);
  if (boites.length >= 5 && boites.filter((b) => b.vert).length > 0.6 * boites.length) return { couchee: true };
  if (longues.length >= 4 && longues.filter((b) => b.vert).length > 0.6 * longues.length) return { couchee: true };
  // interligne : écart vertical entre une ligne et la suivante DANS LA MÊME COLONNE (elles se chevauchent en largeur)
  const gaps = [];
  boites.forEach((b) => {
    const x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2;
    let g = Infinity;
    boites.forEach((c) => {
      if (c === b || c.cy <= b.cy + 4) return;
      const r = Math.min(x1, c.cx + c.w / 2) - Math.max(x0, c.cx - c.w / 2);
      if (r > 0.3 * Math.min(b.w, c.w)) g = Math.min(g, c.cy - b.cy);
    });
    if (isFinite(g)) gaps.push(g);
  });
  const pas = gaps.length ? mediane(gaps) : Infinity;
  const lignes = [];
  for (let i = 0; i < boites.length; i++) {
    const b = { ...boites[i] };
    if (b.h > 1.7 * pas) b.h = Math.max(8, 0.65 * pas); // ligne gonflée par le flou : sa bande centrale
    const r = await lireBoite(src, b);
    if (r.texte.trim()) lignes.push({ ...r, x: b.cx - b.w / 2 * Math.cos(b.ang), x2: b.cx + b.w / 2 * Math.cos(b.ang), y: b.cy, h: b.h, cx: b.cx, ang: b.ang });
    if (i % 4 === 0) self.postMessage({ type: "avance", id, p: debut + part * (i + 1) / boites.length });
  }
  return { lignes, pas, nVert: boites.filter((b) => b.vert).length, nBoites: boites.length };
}

/* ---------- Mise en page : ordre de lecture, tableau ---------- */
const NUMERO = /^[^A-Za-zÀ-ÿ]{0,2}[NnMHKkh]?\s*[°ºo0O'"(.]*\s*[0-9OoSsUuAaZz+&/ ]{1,6}\.?$/;
function ranger(lignes, pas) {
  lignes = lignes.filter((l) => !(l.c < 0.5 && l.texte.replace(/\W/g, "").length <= 3)); // miettes illisibles
  const h = mediane(lignes.map((l) => l.h)) || 20;
  if (!isFinite(pas) || !pas) pas = h * 1.4;
  const tol = Math.max(6, 0.55 * Math.min(pas, h * 1.3));
  const L = [...lignes].sort((a, b) => a.y - b.y);
  const rangs = [];
  // une rangée : les morceaux à la même hauteur, en suivant la pente de la ligne (une feuille photographiée penche)
  // la pente vient des longues lignes seulement (celle d’un petit numéro n’est pas fiable)
  const pente = (m) => ((m.x2 - m.x) > 4 * m.h ? Math.tan(m.ang || 0) : 0);
  const ecartRang = (r, l) => Math.min(...r.l.map((m) => Math.abs(l.y - (m.y + (l.cx - m.cx) * (pente(m) || pente(l))))));
  L.forEach((l) => {
    let mieux = null, dmin = Infinity;
    rangs.slice(-3).forEach((r) => { const d = ecartRang(r, l); if (d < dmin) { dmin = d; mieux = r; } });
    if (mieux && dmin <= tol && !mieux.l.some((m) => Math.min(m.x2, l.x2) - Math.max(m.x, l.x) > 0.3 * Math.min(m.x2 - m.x, l.x2 - l.x))) { mieux.l.push(l); }
    else rangs.push({ y: l.y, l: [l] });
  });
  rangs.sort((a, b) => Math.min(...a.l.map((m) => m.y)) - Math.min(...b.l.map((m) => m.y)));
  rangs.forEach((r) => r.l.sort((a, b) => a.x - b.x));
  // colonnes : abscisses où commencent beaucoup de lignes, sauf les colonnes de numéros (rattachés à leur nom)
  const tri = [...lignes].sort((a, b) => a.x - b.x), groupes = [];
  tri.forEach((l) => { const g = groupes[groupes.length - 1]; if (g && l.x - g[g.length - 1].x < 1.5 * h) g.push(l); else groupes.push([l]); });
  let ancres = groupes.filter((g) => g.length >= Math.max(3, rangs.length * 0.25) && g.filter((l) => NUMERO.test(l.texte)).length < 0.5 * g.length).map((g) => mediane(g.map((l) => l.x)));
  // la ligne d’en-tête (« P. DESIRE … P. FREDERIC ») annonce toutes les colonnes, même celles qui ont peu de noms
  const tete = rangs.slice(0, 4).reduce((a, r) => (r.l.length > (a ? a.l.length : 0) ? r : a), null);
  let entetes = null;
  if (tete && tete.l.length >= 3 && tete.l.length > ancres.length && tete.l.every((l) => !NUMERO.test(l.texte))) { entetes = [...tete.l].sort((a, b) => a.x - b.x); ancres = entetes.map((l) => l.x); }
  const multi = rangs.filter((r) => r.l.length >= 2).length;
  if (!(ancres.length >= 3 && multi >= 0.5 * rangs.length && rangs.length >= 3)) {
    // la fin d’un nom écrit sur deux lignes dans sa case (« Joachin ») rejoint la rangée du dessus
    for (let i = rangs.length - 1; i > 0; i--) {
      const r = rangs[i], p = rangs[i - 1];
      if (r.l.length === 1 && p.l.length >= 2 && !/\d/.test(r.l[0].texte) && Math.abs(r.l[0].x - p.l[0].x) < 1.5 * h && r.y - p.y < 1.6 * h && /\d/.test(p.l[p.l.length - 1].texte) && r.l[0].x2 < p.l[1].x) {
        p.l[0] = { ...p.l[0], texte: p.l[0].texte + " " + r.l[0].texte, mots: p.l[0].mots.concat(r.l[0].mots) };
        rangs.splice(i, 1);
      }
    }
    // tableau à deux colonnes (ou plus) : au moins 3 rangées de suite dont les morceaux commencent aux mêmes endroits
    // (on compare le début du premier morceau et celui du dernier : un nom coupé en deux ne casse pas le tableau)
    const aligne = (a, b) => a.l.length >= 2 && b.l.length >= 2 && Math.abs(a.l[0].x - b.l[0].x) < 2 * h && Math.abs(a.l[a.l.length - 1].x - b.l[b.l.length - 1].x) < 2 * h;
    for (let i = 0; i < rangs.length;) {
      let j = i; while (j + 1 < rangs.length && aligne(rangs[j], rangs[j + 1])) j++;
      if (j - i >= 2) {
        const run = rangs.slice(i, j + 1), compte = {};
        run.forEach((r) => { compte[r.l.length] = (compte[r.l.length] || 0) + 1; });
        const n = +Object.keys(compte).sort((x, y) => compte[y] - compte[x])[0];
        const modele = run.find((r) => r.l.length === n);
        run.forEach((r) => {
          r.tab = true;
          // un morceau de trop (« RAND » + « MAMONJISOA Emilien ») rejoint le morceau de sa colonne
          while (r.l.length > n) {
            let k = 1; for (let q = 1; q < r.l.length; q++) if (!modele.l.some((m) => Math.abs(m.x - r.l[q].x) < 2 * h)) { k = q; break; }
            const a = r.l[k - 1], b = r.l[k], colle = b.x - a.x2 < 0.6 * h;
            r.l.splice(k - 1, 2, { ...a, x2: b.x2, texte: a.texte + (colle ? "" : " ") + b.texte, mots: colle && a.mots.length && b.mots.length ? a.mots.slice(0, -1).concat([{ t: a.mots[a.mots.length - 1].t + b.mots[0].t, c: Math.min(a.mots[a.mots.length - 1].c, b.mots[0].c) }], b.mots.slice(1)) : a.mots.concat(b.mots), c: Math.min(a.c, b.c) });
          }
        });
      }
      i = j + 1;
    }
    rangs.forEach((r, i) => { r.saut = i > 0 && r.y - rangs[i - 1].y > 1.6 * Math.min(pas, h * 1.6); }); // nouveau paragraphe
    return { rangs };
  }
  const colX = (x) => { let k = 0; ancres.forEach((a, i) => { if (x >= a - h) k = i; }); return k; };
  // avec une ligne d’en-tête : la colonne dont l’en-tête recouvre le plus le morceau (colonnes centrées ou alignées à gauche)
  const colL = (l) => {
    if (!entetes) return colX(l.x);
    let k = -1, m = 0;
    entetes.forEach((e, i) => { const r = Math.min(e.x2, l.x2) - Math.max(e.x, l.x); if (r > m) { m = r; k = i; } });
    if (k >= 0) return k;
    entetes.forEach((e, i) => { const d = Math.abs((e.x + e.x2) / 2 - (l.x + l.x2) / 2); if (k < 0 || d < m) { m = d; k = i; } });
    return k;
  };
  // dans chaque colonne : les morceaux d’une même rangée (nom + numéro) forment une cellule
  const cols = ancres.map(() => []);
  L.forEach((l) => cols[colL(l)].push(l));
  const cellules = cols.map((c) => {
    const out = [];
    c.forEach((l) => { const d = out[out.length - 1]; if (d && Math.abs(l.y - d.y) <= tol) { d.l.push(l); d.y = (d.y * (d.l.length - 1) + l.y) / d.l.length; } else out.push({ y: l.y, l: [l] }); });
    out.forEach((d) => d.l.sort((a, b) => a.x - b.x));
    return out;
  });
  // rangées : de gauche à droite, chaque cellule rejoint la rangée la plus proche (la page peut pencher ou se courber)
  const R = [];
  const ref = (r, j) => { for (let k = j - 1; k >= 0; k--) if (r.ys[k] != null) return r.ys[k]; for (let k = j + 1; k < ancres.length; k++) if (r.ys[k] != null) return r.ys[k]; return r.y0; };
  cellules.forEach((cs, j) => cs.forEach((c) => {
    let mieux = null, dmin = Infinity;
    R.forEach((r) => { if (r.cel[j]) return; const d = Math.abs(c.y - ref(r, j)); if (d < dmin) { dmin = d; mieux = r; } });
    if (mieux && dmin <= 0.6 * pas) { mieux.cel[j] = c; mieux.ys[j] = c.y; }
    else { const r = { y0: c.y, ys: [], cel: [] }; r.cel[j] = c; r.ys[j] = c.y; R.push(r); }
  }));
  R.sort((a, b) => ref(a, ancres.length) - ref(b, ancres.length));
  return { tableau: R.map((r) => ancres.map((_, j) => (r.cel[j] ? r.cel[j].l : []))) };
}

self.onmessage = async (ev) => {
  const m = ev.data || {};
  if (m.type !== "lire") return;
  try {
    await preparer();
    let src = m.image, rotation = 0;
    let r = await lirePage(src, m.id, 0.1, 0.9);
    if (r.couchee) {
      // page couchée : on essaie les deux quarts de tour sur quelques lignes, on garde le plus sûr
      const essais = [];
      for (const sens of [-1, 1]) {
        const t = tourner(src, sens), bt = await detecter(t), b = bt.filter((x) => !x.vert).sort((x, y) => y.w - x.w).slice(0, 8);
        let s = 0; for (const x of b) s += (await lireBoite(t, x)).c;
        essais.push({ sens, t, bt, s: b.length ? s / b.length : 0 });
      }
      essais.sort((x, y) => y.s - x.s);
      src = essais[0].t; rotation = essais[0].sens * 90;
      r = await lirePage(src, m.id, 0.15, 0.85, essais[0].bt);
      if (r.couchee) r = { lignes: [], pas: 0 };
    }
    const rg = ranger(r.lignes, r.pas);
    const net = (l) => ({ texte: l.texte, mots: l.mots, c: l.c });
    self.postMessage({ type: "lu", id: m.id, rotation,
      tableau: rg.tableau ? rg.tableau.map((rang) => rang.map((cel) => cel.map(net))) : null,
      lignes: rg.rangs ? rg.rangs.map((rang) => rang.l.map(net)) : null, sauts: rg.rangs ? rg.rangs.map((rang) => !!rang.saut) : null, tabs: rg.rangs ? rg.rangs.map((rang) => !!rang.tab) : null });
  } catch (e) {
    self.postMessage({ type: "erreur", id: m.id, message: String((e && e.message) || e || "erreur") });
  }
};
