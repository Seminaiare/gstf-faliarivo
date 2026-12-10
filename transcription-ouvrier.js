/* GSTF : ouvrier de l’onglet « Transcription » (v947).
   Il tourne à part de la page (Web Worker de type module), pour que la page reste fluide pendant l’écoute.
   - Le moteur (Transformers.js 4.3.2) et le modèle Whisper choisi sont téléchargés une seule fois,
     puis gardés par le navigateur (cache) : les fois suivantes, tout se fait sans les retélécharger.
   - Le son ne quitte jamais l’appareil : la page envoie ici des morceaux de son déjà décodés (16 000 Hz, mono),
     et l’ouvrier renvoie le texte, morceau par morceau.
   Messages reçus  : {type:"transcrire", modele, langue, morceaux:[Float32Array…]}
   Messages envoyés : {type:"chargement", fichier, charge, total, etat} · {type:"pret"} ·
                      {type:"morceau", i, n, texte} · {type:"fini"} · {type:"erreur", message} */
const MOTEUR = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";
const MODELES = { rapide: "onnx-community/whisper-tiny", equilibre: "onnx-community/whisper-base", precis: "onnx-community/whisper-small" };
const LANGUES = { fr: "french", mg: "malagasy", it: "italian", en: "english", la: "latin" };
let T = null, ecoute = null, modeleCharge = "";

async function preparer(cle) {
  if (!T) {
    T = await import(MOTEUR);
    T.env.allowLocalModels = false;
    T.env.useBrowserCache = true;
  }
  const nom = MODELES[cle] || MODELES.equilibre;
  if (ecoute && modeleCharge === nom) return;
  if (ecoute && ecoute.dispose) { try { await ecoute.dispose(); } catch (e) { /* rien */ } }
  ecoute = null;
  ecoute = await T.pipeline("automatic-speech-recognition", nom, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      if (p && (p.status === "progress" || p.status === "download" || p.status === "done")) {
        self.postMessage({ type: "chargement", fichier: String(p.file || ""), charge: Number(p.loaded) || 0, total: Number(p.total) || 0, etat: p.status });
      }
    },
  });
  modeleCharge = nom;
}

self.onmessage = async (ev) => {
  const m = ev.data || {};
  if (m.type !== "transcrire") return;
  try {
    await preparer(m.modele);
    self.postMessage({ type: "pret" });
    const morceaux = Array.isArray(m.morceaux) ? m.morceaux : [];
    const options = { task: "transcribe" }; // morceaux de 28 s au plus, déjà coupés par la page sur un silence
    if (LANGUES[m.langue]) options.language = LANGUES[m.langue];
    for (let i = 0; i < morceaux.length; i++) {
      const r = await ecoute(morceaux[i], options);
      const texte = String((r && r.text) || "").replace(/\s+/g, " ").trim();
      self.postMessage({ type: "morceau", i, n: morceaux.length, texte });
    }
    self.postMessage({ type: "fini" });
  } catch (e) {
    self.postMessage({ type: "erreur", message: String((e && e.message) || e || "erreur") });
  }
};
