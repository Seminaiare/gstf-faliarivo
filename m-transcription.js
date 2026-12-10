/* GSTF : morceau « transcription » (v947), chargé à la demande par l’onglet « Transcription ».
   Pour tout le monde (visiteurs compris) : mettre en texte un enregistrement (audio ou vidéo, ou le micro),
   une lettre en photo ou scannée, un PDF ou un document Word, puis copier, télécharger en Word ou en PDF,
   partager (WhatsApp, email) et enregistrer le texte.
   - Tout se lit sur l’appareil : le fichier n’est envoyé à personne.
       · photo et PDF scanné : PaddleOCR dans lecture-ouvrier.js (v949 ; avant : Tesseract, trop faible sur les vraies photos) ;
       · PDF avec texte : pdf.js ; Word (.docx) : mammoth ;
       · audio et vidéo : Whisper (Transformers.js) dans l’ouvrier transcription-ouvrier.js. Le modèle se télécharge
         une seule fois (40, 80 ou 250 Mo selon la qualité choisie), puis il est gardé par le navigateur.
   - Enregistrer : avec un compte, dans la table « transcriptions » (SQL 297 : chacun ne voit que les siennes) ;
     sans compte, ou si la table n’existe pas encore, sur cet appareil seulement (localStorage « gstf-transcriptions »).
   - Rien n’est enregistré sans le bouton « Enregistrer ». */
(() => {
  "use strict";
  const CLE_LOCAL = "gstf-transcriptions";
  const MAX_LOCAL = 30;
  const MAX_AUDIO_MO = 150;
  const BLOC_S = 28; // la fenêtre d’écoute de Whisper est de 30 secondes : des morceaux de 28 s au plus, coupés sur un silence
  const LANGUES = [["fr", "Français"], ["mg", "Malagasy"], ["it", "Italien"], ["en", "Anglais"], ["la", "Latin"]];
  const QUALITES = [["rapide", "Rapide (téléchargement de 40 Mo la première fois)"], ["equilibre", "Équilibrée (80 Mo la première fois)"], ["precis", "Précise, plus lente (250 Mo la première fois)"]];
  const LIB_DOCX = "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
  const LIB_PDF = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";

  const S = { fichiers: [], enCours: false, ouvrier: null, arret: false, enreg: null, idBase: null, idLocal: null, source: "" };
  const $t = (sel) => document.querySelector("#trApp " + sel);
  /* Nom d’un fichier, pour les messages : ils passent par toast() (qui protège avec esc) ou par textContent, jamais dans le HTML. */
  const nomDe = (fi, defaut) => String((fi && fi["name"]) || defaut || "enregistrement");
  const membre = () => { try { return typeof estMembre === "function" && estMembre() && typeof sb !== "undefined" && !!sb; } catch (e) { return false; } };

  /* ---------- Écran ---------- */
  function rendre() {
    const a = document.getElementById("trApp");
    if (!a) return;
    if (a.dataset.pret) { listeMes(); majBoutons(); return; }
    a.dataset.pret = "1";
    a.innerHTML = `
      <div class="tr-grille">
        <div class="tr-carte">
          <h3 class="tr-h">1. Ce que vous voulez transcrire</h3>
          <p class="text-sm text-muted mb-3">Un enregistrement (audio ou vidéo), une lettre en photo ou scannée, un PDF ou un document Word. Vous pouvez en mettre plusieurs : les textes se suivent, dans l’ordre.</p>
          <label class="text-sm block">Fichiers
            <input type="file" id="trFichiers" multiple accept="audio/*,video/*,image/*,.pdf,.docx,.txt,.mp3,.m4a,.ogg,.opus,.wav,.aac,.amr,.mp4,.webm,.3gp">
          </label>
          <div class="tr-boutons mt-3">
            <button type="button" class="btn btn-ghost btn-sm" id="trMicro">🎙 Enregistrer au micro</button>
            <label class="btn btn-ghost btn-sm tr-photo">📷 Prendre une photo<input type="file" id="trPhoto" accept="image/*" capture="environment" hidden></label>
          </div>
          <p class="text-sm mt-2" id="trMicroEtat" hidden></p>
          <ul class="tr-liste text-sm mt-3" id="trChoisis"></ul>
          <div class="tr-options mt-4">
            <label class="text-sm">Langue du document
              <select class="field" id="trLangue">${LANGUES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>
            </label>
            <label class="text-sm">Qualité de l’écoute (audio)
              <select class="field" id="trQualite">${QUALITES.map(([v, l]) => `<option value="${v}"${v === "equilibre" ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>
            </label>
          </div>
          <div class="tr-boutons mt-4">
            <button type="button" class="btn" id="trLancer" disabled>▶ Transcrire</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trArreter" hidden>■ Arrêter</button>
          </div>
          <div class="tr-avance mt-3" id="trAvance" role="status" aria-live="polite" hidden>
            <progress id="trBarre" max="100"></progress>
            <p class="text-sm" id="trEtat"></p>
          </div>
          <p class="text-xs text-muted mt-4">🔒 Tout se lit sur votre appareil : vos fichiers ne sont envoyés à personne. La première écoute d’un audio télécharge le modèle de reconnaissance de la voix ; ensuite, il reste dans le navigateur. Une lettre écrite à la main se lit moins bien qu’un texte imprimé : relisez toujours le texte.</p>
        </div>
        <div class="tr-carte">
          <h3 class="tr-h">2. Le texte</h3>
          <label class="text-sm block">Titre
            <input type="text" class="field" id="trTitre" maxlength="200" placeholder="Par exemple : Lettre du 3 décembre, homélie du dimanche…">
          </label>
          <label class="text-sm block mt-3">Texte (vous pouvez le corriger ici)
            <textarea class="field tr-texte" id="trTexte" rows="16" placeholder="Le texte apparaîtra ici. Vous pouvez aussi l’écrire ou le coller."></textarea>
          </label>
          <p class="text-xs text-muted mt-1" id="trCompte">0 mot</p>
          <div class="tr-boutons mt-3" id="trSorties">
            <button type="button" class="btn btn-sm" id="trCopier">📋 Copier</button>
            <button type="button" class="btn btn-sm" id="trWord">📄 Télécharger en Word</button>
            <button type="button" class="btn btn-sm" id="trPdf">📕 Télécharger en PDF</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trWhatsapp">💬 WhatsApp</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trEmail">✉️ Email</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trPartager" hidden>📤 Partager le PDF</button>
            <button type="button" class="btn btn-sm" id="trEnregistrer">💾 Enregistrer</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trNouveau">＋ Nouveau texte</button>
          </div>
          <p class="text-xs text-muted mt-2" id="trOuEnreg"></p>
        </div>
      </div>
      <div class="tr-carte mt-6">
        <h3 class="tr-h">Mes transcriptions</h3>
        <div id="trMes" class="text-sm"></div>
      </div>`;
    brancher();
    listeMes();
    majBoutons();
  }

  function brancher() {
    const f = $t("#trFichiers");
    f.addEventListener("change", async () => { S.fichiers = []; await ajouter([...f.files]); });
    $t("#trPhoto").addEventListener("change", (e) => {
      const p = [...e.target.files];
      if (!p.length) return;
      e.target.value = "";
      ajouter(p);
    });
    $t("#trMicro").addEventListener("click", micro);
    $t("#trLancer").addEventListener("click", lancer);
    $t("#trArreter").addEventListener("click", arreter);
    const tx = $t("#trTexte");
    tx.addEventListener("input", majBoutons);
    $t("#trTitre").addEventListener("input", majBoutons);
    $t("#trCopier").addEventListener("click", copier);
    $t("#trWord").addEventListener("click", () => sortir(versWord));
    $t("#trPdf").addEventListener("click", () => sortir(versPdf));
    $t("#trWhatsapp").addEventListener("click", whatsapp);
    $t("#trEmail").addEventListener("click", email);
    $t("#trPartager").addEventListener("click", partager);
    $t("#trEnregistrer").addEventListener("click", enregistrer);
    $t("#trNouveau").addEventListener("click", () => {
      tx.value = ""; $t("#trTitre").value = ""; S.idBase = null; S.idLocal = null; S.source = "";
      S.fichiers = []; f.value = ""; majChoisis(); majBoutons(); tx.focus();
    });
    try {
      const fichierTest = new File(["x"], "x.pdf", { type: "application/pdf" });
      $t("#trPartager").hidden = !(navigator.canShare && navigator.canShare({ files: [fichierTest] }));
    } catch (e) { /* partage de fichiers absent */ }
  }

  /* v951 : une photo déjà dans la liste (même fichier envoyé deux fois) n’est pas ajoutée une seconde fois. */
  async function empreinte(fi) {
    try { const b = await fi.slice(0, 262144).arrayBuffer(), h = new Uint8Array(await crypto.subtle.digest("SHA-256", b)); return fi.size + ":" + [...h.slice(0, 12)].join("."); }
    catch (e) { return fi.size + ":" + nomDe(fi); }
  }
  async function ajouter(liste) {
    const vus = new Set();
    for (const fi of S.fichiers) vus.add(fi.__emp || (fi.__emp = await empreinte(fi)));
    let doubles = 0;
    for (const fi of liste) {
      fi.__emp = await empreinte(fi);
      if (vus.has(fi.__emp)) { doubles++; continue; }
      vus.add(fi.__emp); S.fichiers.push(fi);
    }
    if (doubles) toast(doubles > 1 ? `${doubles} fichiers en double écartés` : "Fichier en double écarté", "Ce fichier est déjà dans la liste : il ne sera lu qu’une fois.", "warn");
    majChoisis();
  }

  function genre(fi) {
    const n = (fi.name || "").toLowerCase(), t = fi.type || "";
    if (/^audio\//.test(t) || /^video\//.test(t) || /\.(mp3|m4a|ogg|opus|wav|aac|amr|flac|mp4|webm|3gp|mov|mkv)$/.test(n)) return "audio";
    if (/^image\//.test(t) || /\.(jpe?g|png|webp|gif|bmp|heic|heif|tiff?)$/.test(n)) return "photo";
    if (t === "application/pdf" || /\.pdf$/.test(n)) return "pdf";
    if (/wordprocessingml/.test(t) || /\.docx$/.test(n)) return "word";
    if (/\.doc$/.test(n) || t === "application/msword") return "ancienword";
    if (t === "text/plain" || /\.txt$/.test(n)) return "texte";
    return "";
  }
  const ICONES = { audio: "🎧", photo: "🖼", pdf: "📕", word: "📄", texte: "📝", ancienword: "⚠️", "": "⚠️" };
  const taille = (o) => o > 1048576 ? (o / 1048576).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " Mo" : Math.max(1, Math.round(o / 1024)) + " Ko";

  function majChoisis() {
    const ul = $t("#trChoisis");
    ul.innerHTML = S.fichiers.map((fi, i) => `<li><span>${ICONES[genre(fi)]} ${esc(fi.name || "enregistrement")} · ${esc(taille(fi.size || 0))}</span> <button type="button" class="linkbtn" data-tr-retirer="${i}" aria-label="Retirer ce fichier">retirer</button></li>`).join("");
    ul.querySelectorAll("[data-tr-retirer]").forEach((b) => b.addEventListener("click", () => {
      S.fichiers.splice(Number(b.dataset.trRetirer), 1);
      const f = $t("#trFichiers"); if (f) f.value = "";
      majChoisis();
    }));
    $t("#trLancer").disabled = !S.fichiers.length || S.enCours;
  }

  function majBoutons() {
    const t = ($t("#trTexte") || {}).value || "";
    const n = (t.match(/\S+/g) || []).length;
    const c = $t("#trCompte");
    if (c) c.textContent = n + (n > 1 ? " mots" : " mot") + (t ? " · " + t.length.toLocaleString("fr-FR") + " caractères" : "");
    document.querySelectorAll("#trSorties button").forEach((b) => { if (b.id !== "trNouveau") b.disabled = !t.trim(); });
    const o = $t("#trOuEnreg");
    if (o) o.textContent = membre() ? "« Enregistrer » garde le texte dans votre compte : vous seul le voyez, sur tous vos appareils." : "Sans compte, « Enregistrer » garde le texte sur cet appareil seulement.";
  }

  function avance(p, txt) {
    const z = $t("#trAvance");
    if (!z) return;
    z.hidden = false;
    const b = $t("#trBarre");
    if (p == null) b.removeAttribute("value"); else b.value = Math.max(0, Math.min(100, p));
    $t("#trEtat").textContent = txt || "";
  }

  /* ---------- Micro ---------- */
  async function micro() {
    const b = $t("#trMicro"), et = $t("#trMicroEtat");
    if (S.enreg) { S.enreg.stop(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      toast("Micro indisponible", "Ce navigateur ne permet pas d’enregistrer. Enregistrez avec l’application du téléphone, puis choisissez le fichier.", "warn");
      return;
    }
    let flux;
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) {
      toast("Micro refusé", "Autorisez le micro pour ce site dans les réglages du navigateur, puis réessayez.", "warn");
      return;
    }
    const morceaux = [], debut = Date.now();
    const r = new MediaRecorder(flux);
    S.enreg = r;
    r.ondataavailable = (e) => { if (e.data && e.data.size) morceaux.push(e.data); };
    const minuteur = setInterval(() => {
      const s = Math.round((Date.now() - debut) / 1000);
      et.textContent = `🔴 Enregistrement en cours : ${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s. Touchez « Arrêter l’enregistrement » à la fin.`;
    }, 500);
    r.onstop = () => {
      clearInterval(minuteur);
      flux.getTracks().forEach((t) => t.stop());
      S.enreg = null;
      b.textContent = "🎙 Enregistrer au micro";
      const type = (morceaux[0] && morceaux[0].type) || r.mimeType || "audio/webm";
      const ext = /mp4|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : "webm";
      const d = new Date();
      const fi = new File(morceaux, `enregistrement-${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}.${ext}`, { type });
      et.textContent = "✓ Enregistrement ajouté à la liste. Touchez « Transcrire ».";
      S.fichiers.push(fi);
      majChoisis();
    };
    r.start(1000);
    et.hidden = false;
    b.textContent = "■ Arrêter l’enregistrement";
  }

  /* ---------- Transcrire ---------- */
  async function lancer() {
    if (S.enCours || !S.fichiers.length) return;
    const langue = $t("#trLangue").value, qualite = $t("#trQualite").value;
    S.enCours = true; S.arret = false;
    $t("#trLancer").disabled = true; $t("#trArreter").hidden = false;
    const tx = $t("#trTexte");
    const morceaux = [];
    const genres = new Set();
    S.flou = false;
    try {
      for (let i = 0; i < S.fichiers.length && !S.arret; i++) {
        const fi = S.fichiers[i], g = genre(fi);
        const tete = S.fichiers.length > 1 ? `Fichier ${i + 1} sur ${S.fichiers.length} (${nomDe(fi)}) : ` : "";
        const prog = (p, t) => avance(p, tete + t);
        genres.add(g);
        let t = "";
        if (g === "audio") t = await lireAudio(fi, langue, qualite, prog);
        else if (g === "photo") t = await lirePhoto(fi, prog);
        else if (g === "pdf") t = await lirePdf(fi, prog);
        else if (g === "word") { prog(null, "Lecture du document Word…"); await chargerScript(LIBS_IMPORT.mammoth); t = (await mammoth.extractRawText({ arrayBuffer: await fi.arrayBuffer() })).value; }
        else if (g === "texte") t = await fi.text();
        else if (g === "ancienword") throw new Error(`« ${nomDe(fi)} » est un ancien fichier Word (.doc) : ouvrez-le dans Word et faites « Enregistrer sous » au format .docx, ou faites-en une photo ou un PDF.`);
        else throw new Error(`« ${nomDe(fi)} » : format non reconnu. Choisissez un audio, une vidéo, une photo, un PDF ou un fichier Word (.docx).`);
        t = paragraphes(t);
        if (t) morceaux.push(S.fichiers.length > 1 && g !== "photo" ? `— ${nomDe(fi)} —\n\n${t}` : t);
      }
      if (S.arret) { avance(0, "Arrêté."); return; }
      const texte = morceaux.join("\n\n");
      if (!texte.trim()) {
        avance(100, "Aucun texte trouvé.");
        toast("Aucun texte trouvé", genres.has("photo") ? "La photo est peut-être floue, trop sombre ou de travers : reprenez-la bien à plat, avec de la lumière." : "Le fichier est peut-être vide ou sans parole.", "warn");
        return;
      }
      tx.value = tx.value.trim() ? tx.value.trimEnd() + "\n\n" + texte : texte;
      const douteux = (texte.match(/\[\?\]/g) || []).length;
      S.source = [...genres].filter(Boolean).join("+") || "texte";
      if (!$t("#trTitre").value.trim()) $t("#trTitre").value = titreDepuis(S.fichiers[0]);
      majBoutons();
      avance(100, "✓ Terminé. Relisez le texte et corrigez-le si besoin." + (douteux ? ` ${douteux} mot(s) mal lu(s) sont suivis de [?] : vérifiez-les, puis effacez les [?].` : "") + (S.flou ? " La photo est floue : le texte est approximatif ; reprenez-la nette, ou passez par une appli de scan." : ""));
      toast("Transcription terminée", douteux ? `${douteux} mot(s) à vérifier sont suivis de [?].` : "Relisez le texte, puis copiez, téléchargez, partagez ou enregistrez-le.", douteux || S.flou ? "warn" : "ok");
      tx.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (e) {
      const m = String((e && e.message) || e || "");
      avance(0, "⚠️ " + m);
      toast("Transcription impossible", /fetch|network|internet|import/i.test(m) && !navigator.onLine ? "Il faut Internet la première fois, pour télécharger le moteur de lecture." : m, "bad");
    } finally {
      S.enCours = false;
      $t("#trArreter").hidden = true;
      majChoisis();
    }
  }

  function arreter() {
    S.arret = true;
    if (S.ouvrier) { S.ouvrier.terminate(); S.ouvrier = null; }
    if (S.lecteur) { S.lecteur.terminate(); S.lecteur = null; }
    if (S.rejeter) { S.rejeter(new Error("Transcription arrêtée.")); S.rejeter = null; }
    avance(0, "Arrêté.");
  }

  function titreDepuis(fi) {
    const n = String((fi && fi.name) || "").replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[_-]+/g, " ").trim();
    const d = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    return n && !/^(img|dsc|pxl|photo|image|scan|enregistrement|audio|ptt|whatsapp)\b/i.test(n) ? n.slice(0, 120) : `Transcription du ${d}`;
  }

  /* Remet les lignes coupées en paragraphes : une ligne qui ne finit pas une phrase, suivie d’une ligne en minuscule, continue la même phrase. */
  function paragraphes(t) {
    const blocs = String(t || "").replace(/\r/g, "").replace(/ +\n/g, "\n").split(/\n\s*\n+/);
    return blocs.map((b) => {
      if (/\t/.test(b)) return b.split("\n").filter((x) => x.trim()).join("\n"); // tableau : lignes gardées telles quelles
      const l = b.split("\n").map((x) => x.trim()).filter(Boolean);
      let s = "";
      l.forEach((x, i) => {
        if (!i) { s = x; return; }
        if (/[a-zà-ÿ]-$/i.test(s) && /^[a-zà-ÿ]/.test(x)) s = s.slice(0, -1) + x;
        else if (!/[.!?:;»"”)]$/.test(s) && /^[a-zà-ÿ(«"“,]/.test(x)) s += " " + x;
        else s += "\n" + x;
      });
      return s;
    }).filter((b) => b.trim()).join("\n\n").trim();
  }

  /* ---------- Photos et pages scannées (PaddleOCR, dans l’ouvrier lecture-ouvrier.js) ----------
     v949 : remplace Tesseract, qui lisait très mal les vraies photos (feuille de TP couchée, page de livret floue).
     Les mots lus avec peu d’assurance (moins de 0,6) sont suivis de « [?] » ; un tableau est rendu ligne par ligne,
     cellules séparées par une tabulation (le Word et le PDF en refont un tableau). */
  const DOUTE = 0.6;
  async function imageDe(src) {
    if (src instanceof HTMLCanvasElement) return await createImageBitmap(src);
    try { return await createImageBitmap(src, { imageOrientation: "from-image" }); } catch (e) {
      try { return await createImageBitmap(src); } catch (e2) {
        throw new Error(/hei[cf]/i.test(nomDe(src) + (src.type || "")) ? "Photo au format HEIC : ce navigateur ne sait pas l’ouvrir. Sur iPhone, réglez l’appareil photo sur « Le plus compatible », ou envoyez la photo en JPG." : `« ${nomDe(src, "image")} » ne s’ouvre pas comme une image.`);
      }
    }
  }

  /* Netteté : variance du laplacien sur l’image ramenée à 800 points. Plus utilisée depuis la v951 (fausse alerte sur une
     feuille presque blanche) ; gardée pour mémoire. */
  function nettete(bmp) {
    const k = Math.min(1, 800 / Math.max(bmp.width, bmp.height)), w = Math.max(3, Math.round(bmp.width * k)), h = Math.max(3, Math.round(bmp.height * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    let s = 0, s2 = 0, n = 0;
    for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
      const i = yy * w + xx, l = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * g[i];
      s += l; s2 += l * l; n++;
    }
    return n ? s2 / n - (s / n) ** 2 : 0;
  }

  const numero = (t) => t.replace(/^(?:[NMHKk]|N\()[°º]/, "N°"); // « M°21 », « Nº 4 », « N(°30 » : le N° écrit à la main
  const motsEnTexte = (mots) => mots.map((m) => (m.c < DOUTE ? numero(m.t) + "[?]" : numero(m.t))).join(" ");
  const ligneEnTexte = (l) => motsEnTexte(l.mots || []);

  async function lireImage(src, prog, nom) {
    let bmp = await imageDe(src);
    const L = Math.max(bmp.width, bmp.height);
    if (L > 3200) { const k = 3200 / L; bmp = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k), resizeQuality: "high" }); }
    if (!S.lecteur) {
      try { S.lecteur = new Worker("/lecture-ouvrier.js?v=" + (((window.GSTF_EMP || {})["lecture-ouvrier.js"]) || (window.GSTF_V || "")), { type: "module" }); }
      catch (e) { throw new Error("Ce navigateur ne permet pas la lecture des images sur l’appareil. Essayez avec Chrome, Edge ou Safari à jour."); }
    }
    const w = S.lecteur, id = Date.now() + Math.random();
    prog(null, `Lecture ${nom || "de la photo"}…`);
    const r = await new Promise((ok, ko) => {
      S.rejeter = ko;
      w.onerror = (e) => { S.rejeter = null; if (S.lecteur) { S.lecteur.terminate(); S.lecteur = null; } ko(new Error("La lecture n’a pas pu démarrer (" + ((e && e.message) || "moteur indisponible") + "). Vérifiez la connexion Internet, puis réessayez.")); };
      w.onmessage = (ev) => {
        const m = ev.data || {};
        if (m.type === "chargement") prog(Math.round(m.charge / m.total * 100), `Téléchargement du lecteur d’images (une seule fois, 10 Mo) : ${Math.round(m.charge / 1048576)} Mo…`);
        else if (m.id !== id) return;
        else if (m.type === "avance") prog(Math.round(m.p * 100), `Lecture ${nom || "de la photo"}… ${Math.round(m.p * 100)} %`);
        else if (m.type === "lu") { S.rejeter = null; ok(m); }
        else if (m.type === "erreur") { S.rejeter = null; ko(new Error(/fetch|network|load|téléchargement/i.test(m.message) ? "Le lecteur d’images n’a pas pu être téléchargé. Vérifiez la connexion Internet, puis réessayez." : "Lecture impossible : " + m.message)); }
      };
      w.postMessage({ type: "lire", id, image: bmp }, [bmp]);
    });
    // v951 : la photo est jugée floue d’après la lecture elle-même (plus d’un mot sur cinq peu sûr), et non plus d’après
    // la netteté de toute l’image, qui accusait à tort une feuille presque blanche à petit texte (feuille TAONA FAHAROA)
    const tousMots = [].concat(...(r.tableau || []).map((g) => [].concat(...g.map((c) => [].concat(...c.map((l) => l.mots || []))))), ...(r.lignes || []).map((g) => [].concat(...g.map((l) => l.mots || []))));
    if (tousMots.length >= 20 && tousMots.filter((m) => m.c < DOUTE).length > 0.2 * tousMots.length && !S.flou) {
      S.flou = true;
      toast("Photo floue ou trop petite", "Beaucoup de mots sont mal lus. Pour un bon résultat : reprenez la photo nette, de face, bien éclairée, ou passez par une appli de scan (Google Drive › Scanner, Microsoft Lens…). Une photo reçue par WhatsApp est réduite : prenez l’originale.", "warn");
    }
    if (r.rotation) toast("Page couchée", "La photo a été redressée d’un quart de tour pour la lecture.", "info");
    if (r.tableau) return r.tableau.map((rang) => rang.map((cel) => cel.map(ligneEnTexte).join(" ").replace(/\t/g, " ")).join("\t").replace(/\t+$/, "")).join("\n");
    // v951 : les rangées d’un tableau à deux colonnes ou plus (« Nom | Numéro ») sont séparées par une tabulation : le Word et le PDF en font un tableau
    return (r.lignes || []).map((rang, i) => (i && r.sauts && r.sauts[i] && !(r.tabs && r.tabs[i] && r.tabs[i - 1]) ? "\n" : "") + rang.map(ligneEnTexte).join(r.tabs && r.tabs[i] ? "\t" : "   ")).join("\n");
  }

  const lirePhoto = (fi, prog) => lireImage(fi, prog);

  /* ---------- PDF ---------- */
  async function lirePdf(fi, prog) {
    prog(null, "Lecture du PDF…");
    await chargerScript(LIBS_IMPORT.pdf);
    pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS_IMPORT.pdfWorker;
    const doc = await pdfjsLib.getDocument({ isEvalSupported: false, data: await fi.arrayBuffer() }).promise;
    const n = Math.min(doc.numPages, 150), pages = [];
    for (let i = 1; i <= n && !S.arret; i++) {
      prog(Math.round((i - 1) / n * 100), `PDF, page ${i} sur ${n}…`);
      const pg = await doc.getPage(i);
      const tc = await pg.getTextContent();
      let t = "";
      tc.items.forEach((it) => { t += it.str + (it.hasEOL ? "\n" : ""); });
      if (t.replace(/\s/g, "").length >= 40) { pages.push(t); continue; }
      const vp = pg.getViewport({ scale: 2.2 });
      const c = document.createElement("canvas");
      c.width = vp.width; c.height = vp.height;
      const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: x, viewport: vp }).promise;
      pages.push(await lireImage(c, prog, `de la page ${i} (scannée)`));
    }
    if (doc.numPages > n) toast("PDF long", `Seules les ${n} premières pages ont été lues.`, "warn");
    return pages.join("\n\n");
  }

  /* ---------- Audio et vidéo (Whisper, dans l’ouvrier) ---------- */
  async function decoderAudio(fi) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) throw new Error("Ce navigateur ne sait pas lire le son. Essayez avec Chrome, Edge, Firefox ou Safari à jour.");
    const ctx = new OAC(1, 16000, 16000);
    let buf;
    try {
      const ab = await fi.arrayBuffer();
      buf = await new Promise((ok, ko) => { const p = ctx.decodeAudioData(ab, ok, ko); if (p && p.then) p.then(ok, ko); });
    } catch (e) {
      throw new Error(`« ${nomDe(fi)} » : le son ne se lit pas dans ce navigateur. Convertissez-le en MP3 ou en M4A, ou essayez avec Chrome.`);
    }
    if (buf.numberOfChannels === 1) return buf.getChannelData(0);
    const m = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) m[i] += d[i] / buf.numberOfChannels; }
    return m;
  }

  /* Coupe le son en morceaux de 28 secondes au plus (la fenêtre d’écoute de Whisper), chacun sur le moment le plus calme
     de ses 8 dernières secondes. Les morceaux presque muets sont écartés (sinon Whisper invente des mots) ; après un long
     silence, le texte reprend à la ligne. Rend [{son, ligne}]. */
  function decouper(s, taux, blocS) {
    taux = taux || 16000; blocS = blocS || BLOC_S;
    const bloc = Math.round(blocS * taux), fen = Math.round(taux * 0.3), pas = Math.round(fen / 3);
    const energie = (a, b) => { let e = 0, n = 0; for (let i = a; i < b; i += 2) { e += s[i] * s[i]; n++; } return n ? e / n : 0; };
    let fort = 0;
    for (let a = 0; a + taux <= s.length; a += taux) fort = Math.max(fort, energie(a, a + taux));
    const muet = Math.max(1e-6, fort * 0.004);
    const out = [];
    let d = 0, silence = false;
    while (d < s.length) {
      let f = Math.min(s.length, d + bloc);
      if (f < s.length) {
        let min = Infinity;
        for (let a = Math.max(d + Math.round(taux * 2), f - 8 * taux); a + fen <= f; a += pas) {
          const e = energie(a, a + fen);
          if (e < min) { min = e; f = a + Math.round(fen / 2); }
        }
      }
      const m = s.subarray(d, f);
      let parle = false;
      for (let a = 0; a + fen <= m.length && !parle; a += pas) if (energie(d + a, d + a + fen) > muet * 4) parle = true;
      if (parle && m.length > taux / 3) { out.push({ son: m.slice(), ligne: silence && out.length > 0 }); silence = false; }
      else silence = true;
      d = f;
    }
    return out;
  }

  async function lireAudio(fi, langue, qualite, prog) {
    if (typeof Worker === "undefined" || typeof WebAssembly === "undefined") throw new Error("Ce navigateur est trop ancien pour écouter un enregistrement. Mettez-le à jour, ou essayez avec Chrome.");
    if (fi.size > MAX_AUDIO_MO * 1048576) throw new Error(`« ${nomDe(fi)} » dépasse ${MAX_AUDIO_MO} Mo : coupez-le en plusieurs parties, ou envoyez seulement le son (MP3 ou M4A).`);
    prog(null, "Lecture du son…");
    const son = await decoderAudio(fi);
    const duree = son.length / 16000;
    if (duree < 0.5) return "";
    const parts = decouper(son);
    if (!parts.length) return "";
    const morceaux = parts.map((x) => x.son);
    const min = Math.max(1, Math.round(duree / 60));
    prog(0, `Son de ${min} min. Préparation de l’écoute…`);
    return await new Promise((ok, ko) => {
      if (!S.ouvrier) {
        try {
          S.ouvrier = new Worker("/transcription-ouvrier.js?v=" + (((window.GSTF_EMP || {})["transcription-ouvrier.js"]) || (window.GSTF_V || "")), { type: "module" });
        } catch (e) { ko(new Error("Ce navigateur ne permet pas l’écoute sur l’appareil. Essayez avec Chrome, Edge ou Safari à jour.")); return; }
      }
      const w = S.ouvrier, textes = [], fichiers = {}, debut = Date.now();
      const assembler = () => textes.map((t, i) => (i && parts[i].ligne ? "\n\n" : i ? " " : "") + t).join("").replace(/ +/g, " ").trim();
      let ecoute = 0;
      S.rejeter = ko;
      w.onerror = (e) => { S.rejeter = null; if (S.ouvrier) { S.ouvrier.terminate(); S.ouvrier = null; } ko(new Error("L’écoute n’a pas pu démarrer (" + ((e && e.message) || "moteur indisponible") + "). Vérifiez la connexion Internet, puis réessayez.")); };
      w.onmessage = (ev) => {
        const m = ev.data || {};
        if (m.type === "chargement") {
          if (m.total) fichiers[m.fichier] = [m.charge, m.total];
          const t = Object.values(fichiers).reduce((a, [c, n]) => [a[0] + c, a[1] + n], [0, 0]);
          if (t[1] > 2e6) prog(Math.round(t[0] / t[1] * 100), `Téléchargement du modèle de la voix (une seule fois) : ${Math.round(t[0] / 1048576)} Mo sur ${Math.round(t[1] / 1048576)} Mo…`);
        } else if (m.type === "pret") {
          ecoute = Date.now();
          prog(0, `Écoute du son de ${min} min… (cela prend souvent autant de temps que le son lui-même ; gardez cette page ouverte)`);
        } else if (m.type === "morceau") {
          textes.push(m.texte);
          const fait = (m.i + 1) / m.n, ecoule = (Date.now() - (ecoute || debut)) / 1000, reste = Math.round(ecoule / fait * (1 - fait) / 60);
          prog(Math.round(fait * 100), `Écoute : ${Math.round(fait * 100)} %${m.i + 1 < m.n ? ` · encore environ ${reste < 1 ? "moins d’une minute" : reste + " min"}` : ""}`);
          const tx = $t("#trTexte");
          if (tx && !tx.dataset.tmp) tx.dataset.tmp = tx.value;
          if (tx) { tx.value = ((tx.dataset.tmp || "").trimEnd() + "\n\n" + assembler()).trim(); }
        } else if (m.type === "fini") {
          S.rejeter = null;
          const tx = $t("#trTexte");
          if (tx) { tx.value = tx.dataset.tmp || ""; delete tx.dataset.tmp; }
          ok(assembler());
        } else if (m.type === "erreur") {
          S.rejeter = null;
          const tx = $t("#trTexte");
          if (tx && "tmp" in tx.dataset) { tx.value = tx.dataset.tmp; delete tx.dataset.tmp; }
          ko(new Error(/fetch|network|load/i.test(m.message) ? "Le modèle de la voix n’a pas pu être téléchargé. Vérifiez la connexion Internet, puis réessayez." : "Écoute impossible : " + m.message));
        }
      };
      w.postMessage({ type: "transcrire", modele: qualite, langue, morceaux }, morceaux.map((x) => x.buffer));
    });
  }

  /* ---------- Sorties ---------- */
  const texteActuel = () => (($t("#trTexte") || {}).value || "").trim();
  const titreActuel = () => (($t("#trTitre") || {}).value || "").trim() || "Transcription";
  const nomFichier = () => titreActuel().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 _-]+/g, " ").trim().replace(/\s+/g, "-").slice(0, 60) || "transcription";

  async function copier() {
    try { await navigator.clipboard.writeText(texteActuel()); toast("Texte copié", "Collez-le où vous voulez (message, document…)."); }
    catch (e) { const t = $t("#trTexte"); t.focus(); t.select(); toast("Copie automatique impossible", "Le texte est sélectionné : faites « Copier » vous-même.", "warn"); }
  }

  async function sortir(fabrique) {
    if (!texteActuel()) return;
    try { const [nom, blob] = await fabrique(); telecharger(nom, blob); }
    catch (e) { toast("Fichier non créé", navigator.onLine === false ? "Il faut Internet la première fois, pour préparer ce type de fichier." : String((e && e.message) || e), "bad"); }
  }

  /* Le texte en blocs : les lignes qui contiennent des tabulations (au moins deux à la suite) forment un tableau. */
  function blocs(t) {
    const out = [];
    t.split(/\n\s*\n/).forEach((p) => {
      p.split("\n").forEach((l) => {
        const d = out[out.length - 1], tab = /\t/.test(l);
        if (tab) { if (d && d.tableau && !d.fini) d.rangs.push(l.split("\t")); else out.push({ tableau: true, rangs: [l.split("\t")] }); }
        else if (d && !d.tableau && !d.fini) d.lignes.push(l);
        else out.push({ lignes: [l] });
      });
      if (out.length) out[out.length - 1].fini = true;
    });
    return out.map((b) => {
      if (b.tableau && b.rangs.length < 2) return { lignes: [b.rangs[0].join("   ")] };
      if (b.tableau) { const n = Math.max(...b.rangs.map((r) => r.length)); b.rangs = b.rangs.map((r) => r.concat(Array(n - r.length).fill("")).map((x) => x.trim())); b.n = n; }
      return b;
    });
  }

  async function versWord() {
    await chargerScript(LIB_DOCX);
    const D = window.docx, t = texteActuel();
    const run = (s, o) => new D.TextRun({ text: s, font: "Calibri", size: 24, ...(o || {}) });
    const enfants = [new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [run(titreActuel(), { bold: true, size: 32 })], spacing: { after: 240 } })];
    const B = blocs(t), large = B.some((b) => b.tableau && b.n >= 5);
    B.forEach((b) => {
      if (!b.tableau) { enfants.push(new D.Paragraph({ spacing: { after: 160 }, children: b.lignes.map((x, i) => run(x, i ? { break: 1 } : {})) })); return; }
      enfants.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.rangs.map((r) => new D.TableRow({ children: r.map((c) => new D.TableCell({ children: [new D.Paragraph({ children: [run(c, { size: 20 })] })] })) })) }));
      enfants.push(new D.Paragraph({ children: [] }));
    });
    enfants.push(new D.Paragraph({ spacing: { before: 360 }, children: [run(mention(), { italics: true, size: 18, color: "777777" })] }));
    const proprietes = large ? { page: { size: { orientation: D.PageOrientation.LANDSCAPE } } } : {};
    const doc = new D.Document({ creator: "Grand Séminaire de Faliarivo", title: titreActuel(), sections: [{ properties: proprietes, children: enfants }] });
    return [nomFichier() + ".docx", await D.Packer.toBlob(doc)];
  }

  const mention = () => `Transcription du ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}, faite sur le site du Grand Séminaire de Faliarivo. À relire avant tout usage.`;

  async function versPdf() {
    await chargerScript(LIB_PDF);
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    doc.setTitle(titreActuel()); doc.setCreator("Grand Séminaire de Faliarivo");
    const f = await doc.embedFont(StandardFonts.TimesRoman), fg = await doc.embedFont(StandardFonts.TimesRomanBold), fi = await doc.embedFont(StandardFonts.TimesRomanItalic);
    const sur = (police, s) => [...String(s)].map((ch) => { try { police.widthOfTextAtSize(ch, 10); return ch; } catch (e) { return ch === "\t" ? " " : "?"; } }).join("");
    const B = blocs(texteActuel()), large = B.some((b) => b.tableau && b.n >= 5);
    const W = large ? 841.89 : 595.28, H = large ? 595.28 : 841.89, M = large ? 40 : 62, L = W - 2 * M;
    let page = doc.addPage([W, H]), y = H - M;
    const ligne = (s, police, taille, ecart) => {
      if (y - taille < M + 20) { page = doc.addPage([W, H]); y = H - M; }
      page.drawText(s, { x: M, y: y - taille, size: taille, font: police, color: rgb(0.1, 0.1, 0.1) });
      y -= ecart;
    };
    const coupe = (s, police, taille, larg) => {
      const Lc = larg || L;
      const mots = sur(police, s).split(/ +/), out = [];
      let c = "";
      mots.forEach((m) => {
        const essai = c ? c + " " + m : m;
        if (police.widthOfTextAtSize(essai, taille) <= Lc) { c = essai; return; }
        if (c) out.push(c);
        while (police.widthOfTextAtSize(m, taille) > Lc) { let k = m.length; while (k > 1 && police.widthOfTextAtSize(m.slice(0, k), taille) > Lc) k--; out.push(m.slice(0, k)); m = m.slice(k); }
        c = m;
      });
      out.push(c);
      return out;
    };
    coupe(titreActuel(), fg, 16).forEach((s) => ligne(s, fg, 16, 21));
    y -= 10;
    B.forEach((b) => {
      if (!b.tableau) { b.lignes.forEach((l) => coupe(l, f, 11.5).forEach((s) => ligne(s, f, 11.5, 16))); y -= 8; return; }
      const lc = L / b.n, T = 9.5, E = 12, P = 4;
      b.rangs.forEach((r) => {
        const cel = r.map((c) => (c ? coupe(c, f, T, lc - 2 * P) : [""]));
        const hr = Math.max(...cel.map((x) => x.length)) * E + 2 * P;
        if (y - hr < M + 20) { page = doc.addPage([W, H]); y = H - M; }
        cel.forEach((ls, j) => {
          page.drawRectangle({ x: M + j * lc, y: y - hr, width: lc, height: hr, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
          ls.forEach((s, k) => { if (s) page.drawText(s, { x: M + j * lc + P, y: y - P - (k + 1) * E + 3, size: T, font: f, color: rgb(0.1, 0.1, 0.1) }); });
        });
        y -= hr;
      });
      y -= 12;
    });
    y -= 10;
    coupe(mention(), fi, 9).forEach((s) => ligne(s, fi, 9, 12));
    const pages = doc.getPages();
    pages.forEach((p, i) => { if (pages.length > 1) p.drawText(`${i + 1} / ${pages.length}`, { x: W / 2 - 10, y: M / 2, size: 9, font: f, color: rgb(0.45, 0.45, 0.45) }); });
    return [nomFichier() + ".pdf", new Blob([await doc.save()], { type: "application/pdf" })];
  }

  function court(t, n) { return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, "") + " […]\n\n(Texte coupé : envoyez plutôt le PDF ou le fichier Word pour le texte complet.)"; }

  function whatsapp() {
    if (!texteActuel()) return;
    const t = `*${titreActuel()}*\n\n${court(texteActuel(), 3000)}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
  }

  function email() {
    if (!texteActuel()) return;
    location.href = "mailto:?subject=" + encodeURIComponent(titreActuel()) + "&body=" + encodeURIComponent(court(texteActuel(), 1500));
  }

  async function partager() {
    if (!texteActuel()) return;
    try {
      const [nom, blob] = await versPdf();
      const fi = new File([blob], nom, { type: "application/pdf" });
      await navigator.share({ files: [fi], title: titreActuel(), text: titreActuel() });
    } catch (e) {
      if (e && e.name === "AbortError") return;
      toast("Partage impossible", "Téléchargez le PDF, puis envoyez-le depuis WhatsApp ou votre messagerie.", "warn");
    }
  }

  /* ---------- Enregistrer ---------- */
  function lireLocal() { try { const l = JSON.parse(localStorage.getItem(CLE_LOCAL) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function ecrireLocal(l) { localStorage.setItem(CLE_LOCAL, JSON.stringify(l.slice(0, MAX_LOCAL))); }

  function enregistrerLocal(pourquoi) {
    const l = lireLocal(), id = S.idLocal || "l" + Date.now();
    const e = { id, titre: titreActuel(), texte: texteActuel(), source: S.source || "texte", le: new Date().toISOString() };
    const i = l.findIndex((x) => x.id === id);
    if (i >= 0) l.splice(i, 1);
    l.unshift(e);
    try { ecrireLocal(l); } catch (x) {
      toast("Appareil plein", "Ce texte est trop long pour être gardé sur l’appareil : téléchargez-le en Word ou en PDF.", "bad");
      return;
    }
    S.idLocal = id;
    toast("Enregistré sur cet appareil", pourquoi || "Retrouvez-le plus bas, dans « Mes transcriptions ».");
    listeMes();
  }

  async function enregistrer() {
    if (!texteActuel()) return;
    if (!membre()) { enregistrerLocal(); return; }
    const b = $t("#trEnregistrer");
    b.disabled = true;
    try {
      const ligne = { titre: titreActuel().slice(0, 200), texte: texteActuel(), source: (S.source || "texte").slice(0, 40) };
      const r = S.idBase
        ? await sb.from("transcriptions").update({ ...ligne, modifie_le: new Date().toISOString() }).eq("id", S.idBase).select("id").single()
        : await sb.from("transcriptions").insert(ligne).select("id").single();
      if (r.error) throw r.error;
      S.idBase = r.data && r.data.id;
      toast("Enregistré dans votre compte", "Vous seul le voyez. Retrouvez-le dans « Mes transcriptions », sur tous vos appareils.");
      listeMes();
    } catch (e) {
      const m = String((e && (e.message || e.code)) || e);
      if (/does not exist|schema cache|42P01|PGRST20/i.test(m)) enregistrerLocal("L’enregistrement dans le compte n’est pas encore ouvert (fichier SQL 297) : le texte est gardé sur cet appareil.");
      else if (navigator.onLine === false || /fetch|network/i.test(m)) enregistrerLocal("Sans Internet : le texte est gardé sur cet appareil. Enregistrez-le à nouveau au retour d’Internet.");
      else toast("Non enregistré", typeof errText === "function" ? errText(e) : m, "bad");
    } finally { b.disabled = false; majBoutons(); }
  }

  async function listeMes() {
    const z = $t("#trMes");
    if (!z) return;
    const loc = lireLocal();
    let base = [], soucis = "";
    if (membre()) {
      try {
        const r = await sb.from("transcriptions").select("id,titre,source,cree_le,modifie_le").order("modifie_le", { ascending: false }).limit(50);
        if (r.error) throw r.error;
        base = r.data || [];
      } catch (e) {
        soucis = /does not exist|schema cache|42P01|PGRST20/i.test(String((e && (e.message || e.code)) || e)) ? "" : "La liste de votre compte n’a pas pu être lue.";
      }
    }
    const quand = (d) => { try { return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } };
    const ligne = (x, ou) => `<li class="tr-mes-l"><span><b>${esc(x.titre || "Sans titre")}</b> <span class="text-muted">· ${esc(quand(x.modifie_le || x.cree_le || x.le))}${ou === "l" ? " · sur cet appareil" : ""}</span></span>
      <span class="tr-mes-b"><button type="button" class="linkbtn" data-tr-ouvrir="${esc(ou + ":" + x.id)}">Ouvrir</button> <button type="button" class="linkbtn" data-tr-suppr="${esc(ou + ":" + x.id)}">Supprimer</button></span></li>`;
    const tout = base.map((x) => ligne(x, "b")).concat(loc.map((x) => ligne(x, "l")));
    z.innerHTML = (tout.length ? `<ul class="tr-liste">${tout.join("")}</ul>` : `<p class="text-muted">Aucune transcription enregistrée pour l’instant.</p>`) + (soucis ? `<p class="text-sm text-bad mt-2">${esc(soucis)}</p>` : "");
    z.querySelectorAll("[data-tr-ouvrir]").forEach((b) => b.addEventListener("click", () => ouvrirMa(b.dataset.trOuvrir)));
    z.querySelectorAll("[data-tr-suppr]").forEach((b) => b.addEventListener("click", () => {
      if (!b.dataset.sur) { b.dataset.sur = "1"; b.textContent = "Supprimer définitivement ?"; b.classList.add("text-bad"); setTimeout(() => { if (b.isConnected) { delete b.dataset.sur; b.textContent = "Supprimer"; b.classList.remove("text-bad"); } }, 6000); return; }
      supprimerMa(b.dataset.trSuppr);
    }));
  }

  async function ouvrirMa(cle) {
    const [ou, id] = [cle.slice(0, 1), cle.slice(2)];
    let x = null;
    if (ou === "l") x = lireLocal().find((e) => e.id === id);
    else {
      const r = await sb.from("transcriptions").select("id,titre,texte,source").eq("id", id).single();
      if (r.error) { toast("Ouverture impossible", typeof errText === "function" ? errText(r.error) : String(r.error.message || r.error), "bad"); return; }
      x = r.data;
    }
    if (!x) return;
    $t("#trTitre").value = x.titre || ""; $t("#trTexte").value = x.texte || "";
    S.source = x.source || ""; S.idBase = ou === "b" ? x.id : null; S.idLocal = ou === "l" ? x.id : null;
    majBoutons();
    $t("#trTexte").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function supprimerMa(cle) {
    const [ou, id] = [cle.slice(0, 1), cle.slice(2)];
    if (ou === "l") { ecrireLocal(lireLocal().filter((e) => e.id !== id)); if (S.idLocal === id) S.idLocal = null; }
    else {
      const r = await sb.from("transcriptions").delete().eq("id", id);
      if (r.error) { toast("Non supprimé", typeof errText === "function" ? errText(r.error) : String(r.error.message || r.error), "bad"); return; }
      if (String(S.idBase) === id) S.idBase = null;
    }
    toast("Transcription supprimée", "");
    listeMes();
  }

  window.TRANSCRIPTION = { ouvrir: rendre, _decouper: decouper, _paragraphes: paragraphes, _pdf: versPdf, _word: versWord, _genre: genre };
  window.__M_transcription = 1;
})();
