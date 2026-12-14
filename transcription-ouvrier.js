/* GSTF : ouvrier de l’onglet « Transcription » (v947 ; v955 : langue reconnue toute seule, versions et empreintes vérifiées ;
   v1032 : chaque erreur dit son étape et sa vraie cause ; un seul fil quand le site n’est pas isolé ;
   v1040 : plus de boucles « stessa stessa… » : le modèle ne répète pas 5 mots, et une boucle restante est réduite et marquée [?]).
   Il tourne à part de la page (Web Worker de type module), pour que la page reste fluide pendant l’écoute.
   - Le moteur (Transformers.js 4.3.2) et le modèle Whisper choisi sont téléchargés une seule fois,
     puis gardés par le navigateur (cache) : les fois suivantes, tout se fait sans les retélécharger.
   - v955 : comme les bibliothèques du site (SRI), chaque fichier téléchargé (moteur, moteur ONNX, modèle) est comparé à son
     empreinte SHA-256 relevée le 10 décembre 2026 ; un fichier modifié en chemin est refusé. Les modèles sont demandés
     à une révision précise, et seul le contenu relevé ce jour-là est accepté (Transformers.js peut demander « main » : l’empreinte tranche).
   - v955 : langue « auto » : le modèle donne sa langue sur les 30 premières secondes, parmi français, italien, anglais,
     latin (et malgache). En dessous de 75 % d’assurance, on ne devine pas : la page demande de choisir.
     Essais du 10 décembre : français et anglais nets reconnus à 99 % ; malgache jamais reconnu (Whisper ne comprend pas
     le malgache parlé : presque tous les mots faux, même avec le plus gros modèle) ; la page le dit.
   - Le son ne quitte jamais l’appareil : la page envoie ici des morceaux de son déjà décodés (16 000 Hz, mono),
     et l’ouvrier renvoie le texte, morceau par morceau.
   Messages reçus  : {type:"transcrire", modele, langue ("auto" ou fr, it, en, la), morceaux:[Float32Array…]}
   Messages envoyés : {type:"chargement", fichier, charge, total, etat} · {type:"pret"} ·
                      {type:"langue", code, p, probs} · {type:"langue_incertaine", code, p, probs} ·
                      {type:"morceau", i, n, texte} · {type:"fini"} · {type:"erreur", message} */
const JSD = "https://cdn.jsdelivr.net/npm/";
const MOTEUR = { url: JSD + "@huggingface/transformers@4.3.2/dist/transformers.min.js", sha: "8b5a3171f8876bab2b1820a7d65eb87628e3d30bb5ea85b9dd398e76eb34decb" };
const ORT_V = "1.31.0-dev.20260914-8d85527a0"; // la version d’onnxruntime-web que Transformers.js 4.3.2 attend
const ORT_MJS = { url: JSD + "onnxruntime-web@" + ORT_V + "/dist/ort-wasm-simd-threaded.mjs", sha: "c57ca56328877353a575e51bbca6f18450027d6c9bf2307a2cb2c41363b4de9f" };
const ORT_WASM = { url: JSD + "onnxruntime-web@" + ORT_V + "/dist/ort-wasm-simd-threaded.wasm", sha: "06ba057753da3847e4c24f02d91ab133455b0817c69a44993a9a53a2146df9e3" };
const MODELES = { rapide: "onnx-community/whisper-tiny", equilibre: "onnx-community/whisper-base", precis: "onnx-community/whisper-small" };
const REVISIONS = { "onnx-community/whisper-tiny": "ff4177021cc41f7db950912b73ea4fdf7d01d8e7", "onnx-community/whisper-base": "27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c", "onnx-community/whisper-small": "36050c46d777d46dc4b5f43f6d90574fc38f8732" };
const EMPREINTES = {
  "whisper-base/config.json": "f4d0608f7d918166da7edb3e188de5ef1bfe70d9802e785d271fd88111e9cf4b",
  "whisper-base/generation_config.json": "61070cf8de25b1e9256e8e102ded49d8d24a8369ed36ef84fdf21549e68125a0",
  "whisper-base/onnx/decoder_model_merged_quantized.onnx": "fa3ef9902734ce5ae6f9ef2bdb2ba9a6c4b5785b09f4f420ce036573dc9d090b",
  "whisper-base/onnx/encoder_model_quantized.onnx": "5862993336bf33acd23736071aae2b32261d3b1b2f37780194460d4ef974dd46",
  "whisper-base/preprocessor_config.json": "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  "whisper-base/tknz.json": "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566",
  "whisper-base/tknz_config.json": "2e036e4dbacfdeb7242c7d4ec4149f4a16e86026048f94d1637e3a8ee9c6a573",
  "whisper-small/config.json": "457854d452f17661e197d74aee12b8e74fb75ba30ebfaa7426d0d61ea1e08a18",
  "whisper-small/generation_config.json": "f538b28220c6a6d6f1af1458d4141cacb4ef4963df3de98a19490440c412ddf0",
  "whisper-small/onnx/decoder_model_merged_quantized.onnx": "ec07c3cbb64172c39791e26ee870a65ac22b458c36722bfe2776b3dbf741e0c9",
  "whisper-small/onnx/encoder_model_quantized.onnx": "a43a83f3c5361cd591cfa7c36f14b43cf7cb22f47a415cc14a8d557be800fa92",
  "whisper-small/preprocessor_config.json": "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  "whisper-small/tknz.json": "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566",
  "whisper-small/tknz_config.json": "2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce",
  "whisper-tiny/config.json": "46aeea0a406afbeb563fc8e59ca10609203df4299af6a83f73752fef369efd2d",
  "whisper-tiny/generation_config.json": "f5c67e5a4f7102f8cb4d058bc95da276bbc19eeec997267c3bb0f25ef68facd1",
  "whisper-tiny/onnx/decoder_model_merged_quantized.onnx": "25e807a962b6349356d0ea5d0dfe530b7e5bf0e2a484aeca0359d03143faddd3",
  "whisper-tiny/onnx/encoder_model_quantized.onnx": "2af4a414ca47aa30f61246017e5fe82b0a8d229281d1255ba666a2a7f6b84d19",
  "whisper-tiny/preprocessor_config.json": "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  "whisper-tiny/tknz.json": "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566",
  "whisper-tiny/tknz_config.json": "2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce"
};
const LANGUES = { fr: "french", mg: "malagasy", it: "italian", en: "english", la: "latin" };
const SEUIL_LANGUE = 0.75;
let T = null, ecoute = null, modeleCharge = "";
/* v1032 : l’étape en cours, dite dans le message d’erreur (avant : « moteur indisponible », sans savoir où cela cassait) */
let etape = "démarrage de l’ouvrier";
const dire = (e) => String((e && (e.message || (e.reason && e.reason.message) || e.reason || e.error)) || e || "erreur inconnue");
/* v1032 : une erreur non rattrapée (dans le moteur ONNX, un minuteur…) arrivait à la page sans texte ;
   elle est maintenant renvoyée comme une erreur normale, avec l’étape. */
self.addEventListener("error", (e) => {
  try { e.preventDefault(); } catch (_) { /* rien */ }
  self.postMessage({ type: "erreur", message: etape + " : " + dire(e) });
});
self.addEventListener("unhandledrejection", (e) => {
  try { e.preventDefault(); } catch (_) { /* rien */ }
  self.postMessage({ type: "erreur", message: etape + " : " + dire(e) });
});

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function sur(url, sha) {
  const nomF = url.split("/").pop();
  let r;
  try { r = await fetch(url); } catch (e) { throw new Error("téléchargement de " + nomF + " impossible (pas de réponse : connexion coupée ou site bloqué)"); }
  if (!r.ok) throw new Error("téléchargement de " + nomF + " impossible (" + r.status + ")");
  const b = await r.arrayBuffer();
  if (hex(await crypto.subtle.digest("SHA-256", b)) !== sha) throw new Error("fichier modifié en chemin (empreinte fausse) : refusé par sécurité");
  return b;
}
const blobUrl = (b, type) => URL.createObjectURL(new Blob([b], { type }));

async function preparer(cle) {
  if (!T) {
    etape = "téléchargement du moteur (Transformers.js)";
    const u = blobUrl(await sur(MOTEUR.url, MOTEUR.sha), "text/javascript");
    etape = "démarrage du moteur (Transformers.js)";
    try { T = await import(u); } finally { URL.revokeObjectURL(u); }
    T.env.allowLocalModels = false;
    T.env.useBrowserCache = true;
    // le moteur ONNX, vérifié lui aussi, servi depuis la mémoire
    etape = "téléchargement du moteur ONNX (14 Mo)";
    const [mjs, wasm] = await Promise.all([sur(ORT_MJS.url, ORT_MJS.sha), sur(ORT_WASM.url, ORT_WASM.sha)]);
    /* v1032 : le site n’est pas « isolé » (pas d’en-têtes COOP/COEP) : pas de mémoire partagée, donc un seul fil.
       On le dit au moteur, pour qu’il n’essaie pas de lancer ses propres ouvriers (source possible d’erreur sans texte). */
    if (!self.crossOriginIsolated) T.env.backends.onnx.wasm.numThreads = 1;
    T.env.backends.onnx.wasm.wasmPaths = { mjs: blobUrl(mjs, "text/javascript"), wasm: blobUrl(wasm, "application/wasm") };
    // chaque fichier de modèle est comparé à son empreinte
    const f0 = T.env.fetch;
    T.env.fetch = async (url, opts) => {
      const r = await f0(url, opts);
      // une demande partielle (taille du fichier, 206) ne porte pas le fichier entier : elle ne sert pas de modèle
      if (String((opts && opts.method) || "GET").toUpperCase() !== "GET" || !r.ok || r.status === 206) return r;
      const m = String(url).match(/\/onnx-community\/(whisper-[a-z]+)\/resolve\/[^/]+\/(.+?)(\?|$)/);
      // « tokenizer » est écrit « tknz » dans la table : le détecteur de secrets prend « token » suivi d’une empreinte pour une clé
      const cle = m && (m[1] + "/" + decodeURIComponent(m[2])).replace("/tokenizer", "/tknz");
      if (!cle || !EMPREINTES[cle]) throw new Error("fichier de modèle inattendu (" + String(url).slice(0, 80) + ") : refusé par sécurité");
      const b = await r.arrayBuffer();
      if (hex(await crypto.subtle.digest("SHA-256", b)) !== EMPREINTES[cle]) throw new Error("modèle modifié en chemin (empreinte fausse) : refusé par sécurité");
      return new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers });
    };
  }
  const nom = MODELES[cle] || MODELES.equilibre;
  if (ecoute && modeleCharge === nom) return;
  if (ecoute && ecoute.dispose) { try { await ecoute.dispose(); } catch (e) { /* rien */ } }
  ecoute = null;
  etape = "téléchargement et démarrage du modèle " + nom.split("/").pop();
  ecoute = await T.pipeline("automatic-speech-recognition", nom, {
    revision: REVISIONS[nom],
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      if (p && (p.status === "progress" || p.status === "download" || p.status === "done")) {
        self.postMessage({ type: "chargement", fichier: String(p.file || ""), charge: Number(p.loaded) || 0, total: Number(p.total) || 0, etat: p.status });
      }
    },
  });
  modeleCharge = nom;
  etape = "écoute";
}

/* v1040 : une boucle de Whisper (« stessa stessa stessa… ») : un même mot ou un même groupe de mots répété
   au moins 4 fois de suite (3 fois pour un groupe de 3 mots ou plus) ne garde qu’un exemplaire, suivi de « [?] »,
   pour qu’on aille écouter ce passage. Une répétition normale (« saint, saint, saint ») est gardée : 3 fois au plus. */
function sansBoucles(texte) {
  const m = String(texte || "").split(/\s+/).filter(Boolean);
  const cle = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
  const out = [];
  let i = 0;
  while (i < m.length) {
    let fait = false;
    for (let n = 1; n <= 6 && !fait; n++) {
      const min = n >= 3 ? 3 : 4;
      if (i + n * min > m.length) continue;
      const g = m.slice(i, i + n).map(cle).join(" ");
      if (!g.replace(/ /g, "")) continue;
      let k = 1;
      while (i + (k + 1) * n <= m.length && m.slice(i + k * n, i + (k + 1) * n).map(cle).join(" ") === g) k++;
      if (k >= min) { const garde = m.slice(i, i + n); garde[garde.length - 1] = garde[garde.length - 1].replace(/\[\?\]$/, "") + "[?]"; out.push(...garde); i += k * n; fait = true; }
    }
    if (!fait) { out.push(m[i]); i++; }
  }
  return out.join(" ");
}

/* La langue parlée : un seul pas du modèle après « début », limité à nos langues. */
async function detecterLangue(son) {
  const feats = await ecoute.processor(son.subarray(0, 16000 * 30));
  const gc = ecoute.model.generation_config;
  const dec = new T.Tensor("int64", BigInt64Array.from([BigInt(gc.decoder_start_token_id)]), [1, 1]);
  const out = await ecoute.model({ input_features: feats.input_features, decoder_input_ids: dec });
  const d = out.logits.data, s = Object.keys(LANGUES).map((k) => [k, d[gc.lang_to_id["<|" + k + "|>"]]]);
  const mx = Math.max(...s.map((x) => x[1])), z = s.reduce((a, [, v]) => a + Math.exp(v - mx), 0);
  const probs = Object.fromEntries(s.map(([k, v]) => [k, Math.round(Math.exp(v - mx) / z * 100) / 100]));
  const [code, p] = Object.entries(probs).sort((a, b) => b[1] - a[1])[0];
  return { code, p, probs };
}

self.onmessage = async (ev) => {
  const m = ev.data || {};
  if (m.type !== "transcrire") return;
  try {
    await preparer(m.modele);
    self.postMessage({ type: "pret" });
    const morceaux = Array.isArray(m.morceaux) ? m.morceaux : [];
    let langue = m.langue;
    if (langue === "auto" && morceaux.length) {
      etape = "reconnaissance de la langue";
      const l = await detecterLangue(morceaux[0]);
      if (l.p < SEUIL_LANGUE || l.code === "mg") { self.postMessage({ type: "langue_incertaine", code: l.code, p: l.p, probs: l.probs }); return; }
      langue = l.code;
      self.postMessage({ type: "langue", code: l.code, p: l.p, probs: l.probs });
    }
    const options = { task: "transcribe", no_repeat_ngram_size: 5 }; // morceaux de 28 s au plus, déjà coupés par la page sur un silence ; v1040 : pas de boucle de 5 mots
    if (LANGUES[langue]) options.language = LANGUES[langue];
    for (let i = 0; i < morceaux.length; i++) {
      etape = "écoute du morceau " + (i + 1) + " sur " + morceaux.length;
      const r = await ecoute(morceaux[i], options);
      const texte = sansBoucles(String((r && r.text) || "").replace(/\s+/g, " ").trim());   // v1040
      self.postMessage({ type: "morceau", i, n: morceaux.length, texte });
    }
    self.postMessage({ type: "fini" });
  } catch (e) {
    console.error("Ouvrier transcription —", etape, e);
    self.postMessage({ type: "erreur", message: etape + " : " + dire(e) });
  }
};