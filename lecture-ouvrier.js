/* GSTF : ouvrier de lecture des images de l’onglet « Transcription » (v949).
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
const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.bundle.min.mjs";
const ORT_WASM = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const DEPOT = "https://huggingface.co/monkt/paddleocr-onnx/resolve/7b02d0a30a07ba2b92ad1ff5a8941ae2c633de65/";
const FICHIERS = { det: DEPOT + "detection/v3/det.onnx", rec: DEPOT + "languages/latin/rec.onnx", cles: DEPOT + "languages/latin/dict.txt" };
const COTE_DET = 1600, H_REC = 48;
let ort = null, det = null, rec = null, CLES = null, pret = null;

async function telecharger(url, suivi) {
  let cache = null;
  try { cache = await caches.open("gstf-lecture-v1"); const r = await cache.match(url); if (r) return new Uint8Array(await r.arrayBuffer()); } catch (e) { cache = null; }
  const r = await fetch(url);
  if (!r.ok) throw new Error("téléchargement impossible (" + r.status + ")");
  const total = Number(r.headers.get("content-length")) || 0, parts = [];
  let n = 0;
  if (r.body && r.body.getReader) {
    const lec = r.body.getReader();
    for (;;) { const { done, value } = await lec.read(); if (done) break; parts.push(value); n += value.length; suivi(n, total); }
  } else { const b = new Uint8Array(await r.arrayBuffer()); parts.push(b); n = b.length; }
  const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; });
  if (cache) { try { await cache.put(url, new Response(out.slice())); } catch (e) { /* cache plein : tant pis */ } }
  return out;
}

function preparer() {
  if (pret) return pret;
  pret = (async () => {
    ort = await import(ORT);
    ort.env.wasm.wasmPaths = ORT_WASM;
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    const charge = {};
    const suivi = (k) => (c, t) => { charge[k] = [c, t || c]; const s = Object.values(charge).reduce((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0]); self.postMessage({ type: "chargement", charge: s[0], total: Math.max(s[1], 10.3e6) }); };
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
  boites.forEach((b) => { if (b.w < b.h) { const w = b.w; b.w = b.h; b.h = w; b.ang += Math.PI / 2; } b.vert = Math.abs(Math.sin(b.ang)) > 0.7; });
  return boites;
}

/* ---------- Lecture d’une ligne (CTC) ---------- */
async function lireBoite(src, b) {
  const W = Math.max(8, Math.round(H_REC * b.w / b.h));
  const largeur = Math.min(W, 3200);
  const [c, x] = toile(largeur, H_REC);
  // image → toile : agrandir (k), redresser (rotation de -ang), centrer la boîte
  const k = H_REC / b.h, kx = k * largeur / W, co = Math.cos(b.ang), si = Math.sin(b.ang);
  const a0 = kx * co, c0 = kx * si, b0 = -k * si, d0 = k * co;
  x.fillStyle = "#fff"; x.fillRect(0, 0, largeur, H_REC);
  x.setTransform(a0, b0, c0, d0, largeur / 2 - (a0 * b.cx + c0 * b.cy), H_REC / 2 - (b0 * b.cx + d0 * b.cy));
  x.drawImage(src, 0, 0);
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

async function lirePage(src, id, debut, part, boites) {
  boites = boites || await detecter(src);
  if (boites.length >= 5 && boites.filter((b) => b.vert).length > 0.6 * boites.length) return { couchee: true };
  const cy = boites.map((b) => b.cy).sort((a, b) => a - b), gaps = [];
  for (let i = 1; i < cy.length; i++) if (cy[i] - cy[i - 1] > 4) gaps.push(cy[i] - cy[i - 1]);
  const pas = gaps.length ? mediane(gaps) : Infinity;
  const lignes = [];
  for (let i = 0; i < boites.length; i++) {
    const b = { ...boites[i] };
    if (b.h > 1.7 * pas) b.h = Math.max(8, 0.65 * pas); // ligne gonflée par le flou : sa bande centrale
    const r = await lireBoite(src, b);
    if (r.texte.trim()) lignes.push({ ...r, x: b.cx - b.w / 2 * Math.cos(b.ang), x2: b.cx + b.w / 2 * Math.cos(b.ang), y: b.cy, h: b.h });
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
  L.forEach((l) => { const r = rangs[rangs.length - 1]; if (r && Math.abs(l.y - r.y) <= tol) { r.l.push(l); r.y = (r.y * (r.l.length - 1) + l.y) / r.l.length; } else rangs.push({ y: l.y, l: [l] }); });
  rangs.forEach((r) => r.l.sort((a, b) => a.x - b.x));
  // colonnes : abscisses où commencent beaucoup de lignes, sauf les colonnes de numéros (rattachés à leur nom)
  const tri = [...lignes].sort((a, b) => a.x - b.x), groupes = [];
  tri.forEach((l) => { const g = groupes[groupes.length - 1]; if (g && l.x - g[g.length - 1].x < 1.5 * h) g.push(l); else groupes.push([l]); });
  const ancres = groupes.filter((g) => g.length >= Math.max(3, rangs.length * 0.25) && g.filter((l) => NUMERO.test(l.texte)).length < 0.5 * g.length).map((g) => mediane(g.map((l) => l.x)));
  const multi = rangs.filter((r) => r.l.length >= 2).length;
  if (!(ancres.length >= 3 && multi >= 0.5 * rangs.length && rangs.length >= 3)) {
    rangs.forEach((r, i) => { r.saut = i > 0 && r.y - rangs[i - 1].y > 1.6 * Math.min(pas, h * 1.6); }); // nouveau paragraphe
    return { rangs };
  }
  const col = (x) => { let k = 0; ancres.forEach((a, i) => { if (x >= a - h) k = i; }); return k; };
  // dans chaque colonne : les morceaux d’une même rangée (nom + numéro) forment une cellule
  const cols = ancres.map(() => []);
  L.forEach((l) => cols[col(l.x)].push(l));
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
      lignes: rg.rangs ? rg.rangs.map((rang) => rang.l.map(net)) : null, sauts: rg.rangs ? rg.rangs.map((rang) => !!rang.saut) : null });
  } catch (e) {
    self.postMessage({ type: "erreur", id: m.id, message: String((e && e.message) || e || "erreur") });
  }
};
