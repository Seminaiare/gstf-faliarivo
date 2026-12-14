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
   - Rien n’est enregistré sans le bouton « Enregistrer ».
   v955 :
   - Langue « Détecter toute seule » (par défaut). Audio : l’ouvrier dit la langue entendue ; s’il n’est pas sûr
     (moins de 75 %), il s’arrête et l’on demande de choisir. Texte, PDF, Word, photo : la langue du texte obtenu
     est reconnue ici (mots outils et orthographe), et affichée sous le choix de la langue.
   - Malagasy parlé : la reconnaissance de la voix ne le connaît pas (essais du 10 décembre 2026 : presque tous les mots
     faux, même en « Précise ») ; on le dit et on ne lance pas une écoute inutile.
   - Téléphone prêté (PAS_A_MOI) : rien n’est gardé dans l’appareil, seulement jusqu’à la fermeture de l’onglet.
     Avec un compte, la copie de secours sur l’appareil a sa propre clé, effacée à la déconnexion (oublierAppareil).
   - « ＋ Nouveau texte » demande une confirmation (deux touches) si le texte n’est pas enregistré.
   - Mots mal lus : surlignés en jaune dans le Word et le PDF (le [?] disparaît) ; « Télécharger en Excel » pour les tableaux,
     avec une note sur chaque case à vérifier ; feuille de travaux pratiques reconnue : l’administration l’ouvre
     directement dans la répartition des TP.
   - Petits téléphones (4 Go de mémoire ou moins) : images réduites à 2400 points, qualité « Précise » retirée.
   v1034 :
   - PDF avec texte : lignes, paragraphes et tableaux refaits d’après la position des mots (pageStructuree) ;
     une fiche de notes garde ses colonnes, et ses cases vides. Une marque « --- page 2 --- » sépare les pages :
     le Word et le PDF recommencent une page à cet endroit.
   - « ci- / dessous » coupé en fin de ligne redevient « ci-dessous » (avant : « cidessous »).
   v1037 :
   - « Présentation des fichiers Word et PDF » : simple, ou avec l’en-tête du Séminaire (nom, adresse, trait doré,
     numéro de page) ; le choix est gardé sur l’appareil. Nouveau bouton « Texte (.txt) ».
   v1038 :
   - « Modèle de document » : lettre officielle (lieu et date, objet, signature), compte rendu de réunion (date, lieu,
     présents, rédigé par), homélie (date), attestation (« Fait à …, le … », signature). Le texte ne change pas :
     le modèle ajoute ce qui l’entoure, dans le Word et le PDF, avec l’en-tête du Séminaire.
   v1039 :
   - Lettre et attestation : nom du signataire, fonction et lieu, écrits sur la page. L’administration peut les garder
     par défaut pour tous (réglage « modele_documents ») ; sinon « La signature » et une ligne de points. */
(() => {
  "use strict";
  const CLE_LOCAL = "gstf-transcriptions";
  const MAX_LOCAL = 30;
  const MAX_AUDIO_MO = 150;
  const BLOC_S = 28; // la fenêtre d’écoute de Whisper est de 30 secondes : des morceaux de 28 s au plus, coupés sur un silence
  const CLE_COMPTE = "gstf-transcriptions-compte"; // copie de secours d’un membre (sans Internet) : effacée à la déconnexion
  const LANGUES = [["auto", "Détecter toute seule"], ["fr", "Français"], ["mg", "Malagasy"], ["it", "Italien"], ["en", "Anglais"], ["la", "Latin"]];
  const QUALITES = [["rapide", "Rapide (40 Mo)"], ["equilibre", "Équilibrée (80 Mo)"], ["precis", "Précise (250 Mo, plus lente)"]];
  const NOMS_LANGUES = { fr: "français", mg: "malgache", it: "italien", en: "anglais", la: "latin" };
  const petitAppareil = () => { try { return Number(navigator.deviceMemory || 8) <= 4; } catch (e) { return false; } };
  const pasAMoi = () => { try { return typeof PAS_A_MOI === "function" && PAS_A_MOI(); } catch (e) { return false; } };
  const admin = () => { try { return typeof isAdmin === "function" && isAdmin(); } catch (e) { return false; } };
  const MG_AUDIO = "La reconnaissance de la voix ne connaît pas encore le malagasy : le texte serait presque entièrement faux (essais du 10 décembre 2026, même en qualité « Précise »). Pour un audio en malagasy, écrivez le texte vous-même dans la zone « Texte ». Les lettres, PDF, Word et photos en malagasy se lisent bien.";
  const LIB_DOCX = "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
  const LIB_PDF = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";

  const S = { fichiers: [], enCours: false, ouvrier: null, arret: false, enreg: null, idBase: null, idLocal: null, source: "", modifie: false, lues: [] };

  /* ---------- Langue d’un texte (v955) : mots outils et orthographe ; essais : 16 textes sur 16 bien reconnus ---------- */
  const MOTS_OUTILS = {
    fr: "le la les de des du un une et est en que qui dans pour pas sur au aux il elle nous vous ils ce cette se sont par plus avec son sa ses mais ou comme tout être a été leur leurs on ne",
    mg: "ny sy dia amin ary izay fa ho no an tsy ireo io ity koa izy mba hoe ka nefa raha efa satria mbola tamin ao eto aho isika ianao azy rehetra tokoa manao misy ihany avy",
    it: "il lo la gli le di del della dei delle un una e è che per non con sono come più anche ma questo questa nel nella al alla ci si da dal dalla",
    en: "the of and to in is that it for was on are with as be this by at from or an have not they which you his her we",
    la: "et in est ad cum non sed ut qui quae quod per sunt esse enim autem nos vos sicut ab ex de super eius eorum atque deus dei domini",
  };
  const ENS_OUTILS = Object.fromEntries(Object.entries(MOTS_OUTILS).map(([k, v]) => [k, new Set(v.split(" "))]));
  function langueDe(texte) {
    const t = String(texte || "").toLowerCase().replace(/\[\?\]/g, " ");
    const mots = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z']+/).flatMap((m) => m.split("'")).filter((m) => m.length > 0);
    if (mots.length < 4) return null;
    const sc = {}; for (const k in ENS_OUTILS) sc[k] = 0;
    mots.forEach((m) => { for (const k in ENS_OUTILS) if (ENS_OUTILS[k].has(m)) sc[k] += 1; });
    // le malgache n’a ni c, q, u, w, x ; « an’ », « ny », finales -ana, -ina, -tra, -dra, -tsy
    const lettres = t.replace(/[^a-z]/g, ""), n = Math.max(1, lettres.length), sans = (lettres.match(/[cquwx]/g) || []).length / n;
    sc.mg += mots.length * (sans < 0.004 ? 0.12 : 0) + (t.match(/\b(an'|amin'|ho an'|ny)\b/g) || []).length * 0.5 + (t.match(/(ana|ina|tra|dra|tsy|ts[aeio])\b/g) || []).length * 0.05;
    sc.fr += (t.match(/[éèêàç]|\bqu|eau|oux|\bl'|\bd'/g) || []).length * 0.2;
    sc.it += (t.match(/\b(della|degli|zione|zioni|gli|chi|che)\b|zion/g) || []).length * 0.4;
    sc.en += (t.match(/\b(the|th\w+|ing)\b|ing\b/g) || []).length * 0.3;
    sc.la += (t.match(/(orum|arum|ibus|ae\b|um\b|tur\b|que\b)/g) || []).length * 0.25;
    const tri = Object.entries(sc).sort((a, b) => b[1] - a[1]);
    if (tri[0][1] < 1) return null;
    return { code: tri[0][0], sur: tri[0][1] >= 2 * Math.max(tri[1][1], 0.5) && tri[0][1] >= 3 };
  }
  /* Les langues d’un texte : la principale, puis celles d’au moins un paragraphe sur cinq. */
  function languesDuTexte(t) {
    const g = langueDe(t);
    if (!g) return null;
    const par = String(t).split(/\n\s*\n/).map(langueDe).filter((x) => x && x.sur), compte = {};
    par.forEach((x) => { compte[x.code] = (compte[x.code] || 0) + 1; });
    const autres = Object.keys(compte).filter((k) => k !== g.code && compte[k] >= Math.max(1, par.length / 5));
    return { code: g.code, sur: g.sur, autres };
  }
  function montrerLangue(txt) {
    const z = $t("#trLangueVue");
    if (!z) return;
    z.textContent = txt || ""; z.hidden = !txt;
  }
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
              <select class="field" id="trQualite">${QUALITES.filter(([v]) => !(v === "precis" && petitAppareil())).map(([v, l]) => `<option value="${v}"${v === (petitAppareil() ? "rapide" : "equilibre") ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>
            </label>
          </div>
          <p class="text-xs mt-2 tr-langue-vue" id="trLangueVue" role="status" hidden></p>
          ${petitAppareil() ? `<p class="text-xs text-muted mt-1">Sur ce téléphone, la qualité « Précise » est retirée : elle demande trop de mémoire.</p>` : ""}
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
          <label class="text-sm block mt-3">Modèle de document
            <select class="field" id="trModeleDoc"><option value="aucun">Aucun (le texte tel quel)</option><option value="lettre">Lettre officielle</option><option value="compte_rendu">Compte rendu de réunion</option><option value="homelie">Homélie</option><option value="attestation">Attestation</option></select>
          </label>
          <div class="tr-options mt-2" id="trSignBox" hidden>
            <label class="text-sm">Nom du signataire <input class="field" id="trSignNom" maxlength="120" placeholder="Par exemple : P. Rodolphe RAZAFINIARIVO"></label>
            <label class="text-sm">Fonction <input class="field" id="trSignFonction" maxlength="120" placeholder="Par exemple : Le Préfet des études"></label>
            <label class="text-sm">Lieu <input class="field" id="trSignLieu" maxlength="60" placeholder="Faliarivo"></label>
            <button type="button" class="btn btn-ghost btn-sm" id="trSignGarder" hidden>⚙️ Garder par défaut pour tous</button>
          </div>
          <label class="text-sm block mt-3">Présentation des fichiers Word et PDF
            <select class="field" id="trPresentation"><option value="simple">Simple</option><option value="seminaire">Avec l’en-tête du Séminaire</option></select>
          </label>
          <div class="tr-boutons mt-3" id="trSorties">
            <button type="button" class="btn btn-sm" id="trCopier">📋 Copier</button>
            <button type="button" class="btn btn-sm" id="trWord">📄 Télécharger en Word</button>
            <button type="button" class="btn btn-sm" id="trPdf">📕 Télécharger en PDF</button>
            <button type="button" class="btn btn-sm" id="trExcel" hidden>📊 Télécharger en Excel</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trTxt">📝 Texte (.txt)</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trWhatsapp">💬 WhatsApp</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trEmail">✉️ Email</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trPartager" hidden>📤 Partager le PDF</button>
            <button type="button" class="btn btn-sm" id="trEnregistrer">💾 Enregistrer</button>
            <button type="button" class="btn btn-ghost btn-sm" id="trNouveau">＋ Nouveau texte</button>
          </div>
          <p class="text-xs text-muted mt-2" id="trOuEnreg"></p>
          <div class="tr-tp mt-3" id="trTp" hidden></div>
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
    tx.addEventListener("input", () => { S.modifie = true; majBoutons(); });
    $t("#trTitre").addEventListener("input", () => { S.modifie = true; majBoutons(); });
    $t("#trCopier").addEventListener("click", copier);
    $t("#trWord").addEventListener("click", () => sortir(versWord));
    $t("#trPdf").addEventListener("click", () => sortir(versPdf));
    $t("#trExcel").addEventListener("click", () => sortir(versExcel));
    $t("#trTxt").addEventListener("click", () => sortir(versTxt));   // v1037
    $t("#trModeleDoc").addEventListener("change", signVisible);   // v1039
    $t("#trSignGarder").addEventListener("click", signGarder);
    signLire();
    { const sel = $t("#trPresentation");   // v1037 : le choix est gardé sur l’appareil (pas sur un téléphone prêté)
      try { const v = localStorage.getItem(CLE_PRES); if (v && [...sel.options].some((o) => o.value === v)) sel.value = v; } catch (e) { /* rien */ }
      sel.addEventListener("change", () => { try { if (!(typeof PAS_A_MOI === "function" && PAS_A_MOI())) localStorage.setItem(CLE_PRES, sel.value); } catch (e) { /* rien */ } }); }
    $t("#trWhatsapp").addEventListener("click", whatsapp);
    $t("#trEmail").addEventListener("click", email);
    $t("#trPartager").addEventListener("click", partager);
    $t("#trEnregistrer").addEventListener("click", enregistrer);
    $t("#trNouveau").addEventListener("click", (e) => {
      const b = e.currentTarget;
      // v955 : un texte pas encore enregistré ne s’efface pas d’une seule touche
      if (S.modifie && texteActuel() && !b.dataset.sur) {
        b.dataset.sur = "1"; b.textContent = "Effacer sans enregistrer ?"; b.classList.add("text-bad");
        setTimeout(() => { if (b.isConnected) { delete b.dataset.sur; b.textContent = "＋ Nouveau texte"; b.classList.remove("text-bad"); } }, 6000);
        return;
      }
      delete b.dataset.sur; b.textContent = "＋ Nouveau texte"; b.classList.remove("text-bad");
      tx.value = ""; $t("#trTitre").value = ""; S.idBase = null; S.idLocal = null; S.source = ""; S.modifie = false; S.lues = [];
      S.fichiers = []; f.value = ""; montrerLangue(""); $t("#trTp").hidden = true; majChoisis(); majBoutons(); tx.focus();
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
    { const g = $t("#trSignGarder"); if (g) g.hidden = !admin(); signVisible(); }   // v1039
    const t = ($t("#trTexte") || {}).value || "";
    const n = (t.match(/\S+/g) || []).length;
    const c = $t("#trCompte");
    if (c) c.textContent = n + (n > 1 ? " mots" : " mot") + (t ? " · " + t.length.toLocaleString("fr-FR") + " caractères" : "");
    document.querySelectorAll("#trSorties button").forEach((b) => { if (b.id !== "trNouveau") b.disabled = !t.trim(); });
    const xl = $t("#trExcel");
    if (xl) xl.hidden = !blocs(t).some((b) => b.tableau);
    const o = $t("#trOuEnreg");
    if (o) o.textContent = membre() ? "« Enregistrer » garde le texte dans votre compte : vous seul le voyez, sur tous vos appareils." : pasAMoi() ? "Téléphone prêté : « Enregistrer » garde le texte seulement jusqu’à la fermeture de cet onglet. Téléchargez-le en Word ou en PDF pour le garder." : "Sans compte, « Enregistrer » garde le texte sur cet appareil seulement.";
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
    if (langue === "mg" && S.fichiers.some((fi) => genre(fi) === "audio")) {
      montrerLangue("⚠️ " + MG_AUDIO);
      avance(0, "⚠️ Audio en malagasy : écoute non lancée.");
      toast("Audio en malagasy", MG_AUDIO, "warn");
      return;
    }
    S.enCours = true; S.arret = false;
    montrerLangue("");
    S.langueAudio = null;
    const lues = [];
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
        if (g === "photo" || g === "pdf") lues.push(fi);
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
      S.modifie = true;
      S.lues = lues;
      // la langue : celle entendue pour un audio, sinon celle du texte obtenu
      const lg = languesDuTexte(texte);
      if (S.langueAudio && genres.size === 1) montrerLangue(`Langue entendue : ${NOMS_LANGUES[S.langueAudio.code] || S.langueAudio.code} (sûr à ${Math.round(S.langueAudio.p * 100)} %).`);
      else if (lg && !lg.sur) montrerLangue(`Langue : pas nette (surtout des noms, ou un texte court) ; peut-être du ${NOMS_LANGUES[lg.code]}.`);
      else if (lg) montrerLangue(`Langue détectée : ${NOMS_LANGUES[lg.code]}${lg.autres.length ? ", avec un peu de " + lg.autres.map((k) => NOMS_LANGUES[k]).join(" et de ") : ""}.`);
      feuilleTp(texte, lues);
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
        if (/(^|[\s'’(])[a-zà-ÿ]{1,4}-$/i.test(s) && /^[a-zà-ÿ]/.test(x)) s += x;   // v1034 : « ci- / dessous » reste « ci-dessous »
        else if (/[a-zà-ÿ]-$/i.test(s) && /^[a-zà-ÿ]/.test(x)) s = s.slice(0, -1) + x;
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
    const COTE = petitAppareil() ? 2400 : 3200; // v955 : moins de mémoire sur les petits téléphones
    if (L > COTE) { const k = COTE / L; bmp = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k), resizeQuality: "high" }); }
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
  /* v1034 : une page de PDF avec texte, remise en lignes, paragraphes et tableaux d’après la position des mots.
     Avant : les mots étaient mis bout à bout, et un tableau devenait une suite de lignes sans colonnes.
     - lignes : les morceaux à la même hauteur, de gauche à droite ;
     - tableau : à partir d’une ligne d’au moins trois morceaux bien séparés, tant que les lignes suivantes
       ne traversent pas les couloirs vides entre colonnes ; les colonnes sont ces couloirs ;
     - rangées : chaque numéro de la première colonne est le centre d’une rangée (un nom écrit sur deux lignes
       reste dans la même case) ; les cases vides restent vides, une tabulation les sépare.
     Rend null si la page est tournée ou si les mots ne sont pas couchés : on garde alors l’ancienne lecture. */
  function pageStructuree(items, rotation) {
    if (rotation) return null;
    const M = [];
    for (const it of items || []) {
      const s = String(it.str || "");
      if (!s.trim()) continue;
      const tr = it.transform || [];
      if (Math.abs(tr[1] || 0) > 0.01 || Math.abs(tr[2] || 0) > 0.01) return null;
      const h = Math.abs(it.height || tr[3] || 10) || 10;
      M.push({ s, x: tr[4], y: tr[5], l: it.width || h * s.length * 0.5, h });
    }
    if (!M.length) return "";
    M.forEach((m) => { m.x2 = m.x + m.l; });
    // les lignes : même hauteur à un tiers de la taille près
    M.sort((a, b) => b.y - a.y || a.x - b.x);
    const L = [];
    M.forEach((m) => {
      const d = L[L.length - 1];
      if (d && Math.abs(d.y - m.y) <= Math.min(d.h, m.h) * 0.35) { d.m.push(m); d.h = Math.max(d.h, m.h); }
      else L.push({ y: m.y, h: m.h, m: [m] });
    });
    L.forEach((d) => { d.m.sort((a, b) => a.x - b.x); d.x = d.m[0].x; d.x2 = Math.max(...d.m.map((m) => m.x2)); });
    const ESP = (h) => Math.max(5, h * 0.6); // un écart plus grand sépare deux cases
    const cases = (d) => { const c = []; d.m.forEach((m) => { const k = c[c.length - 1]; if (k && m.x - k.x2 < ESP(d.h)) { k.x2 = Math.max(k.x2, m.x2); } else c.push({ x: m.x, x2: m.x2 }); }); return c; };
    const joindre = (ms) => {
      let t = "", p = null;
      ms.forEach((m) => {
        if (p) {
          const memeLigne = Math.abs(p.y - m.y) <= Math.min(p.h, m.h) * 0.35;
          if (!memeLigne && /[a-zà-ÿ]-$/i.test(t) && /^[a-zà-ÿ]/.test(m.s)) t = t.slice(0, -1);
          else if (!/\s$/.test(t) && !/^\s/.test(m.s) && (!memeLigne || m.x - p.x2 > m.h * 0.12)) t += memeLigne && m.x - p.x2 > m.h * 2.5 ? "   " : " ";
        }
        t += m.s; p = m;
      });
      return t.replace(/[  ]{4,}/g, "   ").trim();
    };
    // les couloirs vides d’un groupe de lignes : intervalles occupés, puis les trous entre eux
    const couloirs = (ls) => {
      const iv = [].concat(...ls.map((d) => cases(d).map((c) => [c.x, c.x2]))).sort((a, b) => a[0] - b[0]);
      const occ = [];
      iv.forEach(([a, b]) => { const o = occ[occ.length - 1]; if (o && a <= o[1] + 4) o[1] = Math.max(o[1], b); else occ.push([a, b]); });
      return occ;
    };
    const sorties = [];
    let i = 0;
    while (i < L.length) {
      const d = L[i];
      if (cases(d).length >= 3) {
        // le tableau commence ici ; l’en-tête peut avoir des mots juste au-dessus (titres sur plusieurs lignes)
        let deb = i, fin = i;
        while (deb > 0 && L[deb - 1].y - L[deb].y < L[deb].h * 2.2) {
          const essai = couloirs(L.slice(deb - 1, fin + 1));
          if (essai.length < couloirs(L.slice(deb, fin + 1)).length) break;
          if (sorties.length && sorties[sorties.length - 1].i === deb - 1) sorties.pop(); else break;
          deb--;
        }
        while (fin + 1 < L.length && L[fin].y - L[fin + 1].y < Math.max(Math.max(L[fin].h, L[fin + 1].h) * 8, 60)) {
          const avant = couloirs(L.slice(deb, fin + 1)).length, apres = couloirs(L.slice(deb, fin + 2)).length;
          if (apres < 3 || apres < avant) break;
          fin++;
        }
        const T = L.slice(deb, fin + 1), col = couloirs(T);
        if (col.length >= 3 && T.length >= 2) {
          const n = col.length, colDe = (m) => { let k = 0; col.forEach(([a], j) => { if (m.x >= a - 4) k = j; }); return k; };
          const tous = [].concat(...T.map((x) => x.m));
          // les rangées : les morceaux de la première colonne, sinon une rangée par ligne
          const ancres = T.filter((x) => x.m.some((m) => colDe(m) === 0)).map((x) => x.y);
          const centres = ancres.length >= 2 ? ancres : T.map((x) => x.y);
          const R = centres.map(() => Array.from({ length: n }, () => []));
          tous.forEach((m) => {
            let r = 0, best = Infinity;
            centres.forEach((c, k) => { const e = Math.abs(c - m.y); if (e < best) { best = e; r = k; } });
            R[r][colDe(m)].push(m);
          });
          sorties.push({ i: deb, t: R.map((r) => r.map((c) => joindre(c.sort((a, b) => b.y - a.y || a.x - b.x)).replace(/\t/g, " ")).join("\t")).join("\n"), tableau: true });
          i = fin + 1;
          continue;
        }
      }
      sorties.push({ i, t: joindre(d.m), y: d.y, h: d.h });
      i++;
    }
    // un écart vertical plus grand qu’une ligne et demie sépare deux paragraphes ; un tableau est entouré de lignes vides
    let out = "", prec = null;
    sorties.forEach((o) => {
      if (prec) out += o.tableau || prec.tableau || (prec.y - o.y > Math.max(prec.h, o.h) * 1.75) ? "\n\n" : "\n";
      out += o.t; prec = o.tableau ? { tableau: true } : o;
    });
    return out;
  }

  /* v1034 : la marque d’un saut de page (PDF de plusieurs pages) : une ligne seule, gardée dans le texte ;
     le Word et le PDF en refont une nouvelle page. */
  const SAUT_PAGE = /^-{3} page \d+ -{3}$/;
  const marqueSaut = (k) => `--- page ${k} ---`;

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
      if (t.replace(/\s/g, "").length >= 40) {
        let st = null;
        try { st = pageStructuree(tc.items, pg.rotate); } catch (e) { st = null; }   // v1034
        pages.push(st && st.replace(/\s/g, "").length >= t.replace(/\s/g, "").length * 0.9 ? st : t);
        continue;
      }
      const vp = pg.getViewport({ scale: 2.2 });
      const c = document.createElement("canvas");
      c.width = vp.width; c.height = vp.height;
      const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: x, viewport: vp }).promise;
      pages.push(await lireImage(c, prog, `de la page ${i} (scannée)`));
    }
    if (doc.numPages > n) toast("PDF long", `Seules les ${n} premières pages ont été lues.`, "warn");
    return pages.map((t, k) => (k ? "\n\n" + marqueSaut(k + 1) + "\n\n" : "") + t).join("");   // v1034 : une marque entre les pages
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
        } else if (m.type === "langue") {
          S.langueAudio = { code: m.code, p: m.p };
          prog(0, `Langue entendue : ${NOMS_LANGUES[m.code] || m.code} (${Math.round(m.p * 100)} %). Écoute du son de ${min} min…`);
        } else if (m.type === "langue_incertaine") {
          S.rejeter = null;
          const p = m.probs || {}, deux = Object.keys(p).filter((k) => k !== "mg").sort((a, b) => p[b] - p[a]).slice(0, 2);
          const txt = `La langue de « ${nomDe(fi)} » n’est pas reconnue avec assez d’assurance (peut-être ${deux.map((k) => NOMS_LANGUES[k] + " " + Math.round(p[k] * 100) + " %").join(", ")}, ou du malgache). Choisissez la langue dans « Langue du document », puis touchez « Transcrire ».`;
          montrerLangue("⚠️ " + txt + " Si c’est du malagasy : " + MG_AUDIO);
          ko(new Error(txt));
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
        if (SAUT_PAGE.test(l.trim())) { out.push({ saut: true, fini: true }); return; }   // v1034
        const d = out[out.length - 1], tab = /\t/.test(l);
        if (tab) { if (d && d.tableau && !d.fini) d.rangs.push(l.split("\t")); else out.push({ tableau: true, rangs: [l.split("\t")] }); }
        else if (d && !d.tableau && !d.fini) d.lignes.push(l);
        else out.push({ lignes: [l] });
      });
      if (out.length) out[out.length - 1].fini = true;
    });
    return out.map((b) => {
      if (b.saut) return b;
      if (b.tableau && b.rangs.length < 2) return { lignes: [b.rangs[0].join("   ")] };
      if (b.tableau) { const n = Math.max(...b.rangs.map((r) => r.length)); b.rangs = b.rangs.map((r) => r.concat(Array(n - r.length).fill("")).map((x) => x.trim())); b.n = n; }
      return b;
    });
  }

  /* v955 : un texte en morceaux [texte, douteux] : « mot[?] » devient « mot » surligné en jaune */
  const DOUTEUX = /(\S+?)\[\?\]/g;
  function morceauxDe(s) {
    const out = []; let i = 0, m;
    DOUTEUX.lastIndex = 0;
    while ((m = DOUTEUX.exec(s))) { if (m.index > i) out.push([s.slice(i, m.index), false]); out.push([m[1], true]); i = m.index + m[0].length; }
    if (i < s.length) out.push([s.slice(i), false]);
    return out;
  }
  const aDouteux = (t) => /\S\[\?\]/.test(t);
  const LEGENDE = "Les mots surlignés en jaune ont été mal lus : vérifiez-les sur l’original.";

  async function versWord() {
    await chargerScript(LIB_DOCX);
    const D = window.docx, t = texteActuel();
    const run1 = (s, o) => new D.TextRun({ text: s, font: "Calibri", size: 24, ...(o || {}) });
    // une ligne du texte peut donner plusieurs morceaux (mots surlignés) : le saut de ligne va sur le premier
    const run = (s, o) => { const mc = morceauxDe(String(s)); if (mc.length < 2 && !(mc[0] && mc[0][1])) return run1(s, o); return mc.map(([x, d], k) => run1(x, { ...(o || {}), ...(k && o && o.break ? { break: 0 } : {}), ...(d ? { highlight: "yellow" } : {}) })); };
    const runs = (l) => [].concat(...l);
    const C = cadre(), titre = C ? C.titre : titreActuel();   // v1038
    const pl = (o) => new D.Paragraph({ alignment: o.al === "d" ? D.AlignmentType.RIGHT : o.al === "c" ? D.AlignmentType.CENTER : D.AlignmentType.LEFT, spacing: { after: 60 }, children: o.t ? [run1(o.t, { bold: !!o.gras, italics: !!o.ital })] : [] });
    const enfants = titre == null ? [] : [new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, alignment: C && C.centre ? D.AlignmentType.CENTER : D.AlignmentType.LEFT, children: [run1(titre, { bold: true, size: 32 })], spacing: { after: 240 } })];
    if (C) C.avant.forEach((o) => enfants.push(pl(o)));
    const B = blocs(t), large = B.some((b) => b.tableau && b.n >= 7);   // v1034 : portrait jusqu’à 6 colonnes
    B.forEach((b) => {
      if (b.saut) { enfants.push(new D.Paragraph({ children: [new D.PageBreak()] })); return; }   // v1034
      if (!b.tableau) { enfants.push(new D.Paragraph({ spacing: { after: 160 }, children: runs(b.lignes.map((x, i) => run(x, i ? { break: 1 } : {}))) })); return; }
      enfants.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.rangs.map((r) => new D.TableRow({ children: r.map((c) => new D.TableCell({ children: [new D.Paragraph({ children: runs([run(c, { size: 20 })]) })] })) })) }));
      enfants.push(new D.Paragraph({ children: [] }));
    });
    if (aDouteux(t)) enfants.push(new D.Paragraph({ spacing: { before: 240 }, children: [run1(LEGENDE, { size: 18, highlight: "yellow" })] }));
    if (C) C.apres.forEach((o) => enfants.push(pl(o)));
    if (!(C && C.sansMention)) enfants.push(new D.Paragraph({ spacing: { before: 360 }, children: [run1(mention(), { italics: true, size: 18, color: "777777" })] }));
    const proprietes = large ? { page: { size: { orientation: D.PageOrientation.LANDSCAPE } } } : {};
    const section = { properties: proprietes, children: enfants };
    if (presentation() === "seminaire") {   // v1037
      section.headers = { default: new D.Header({ children: [
        new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [run1(ENTETE[0], { bold: true, size: 22, color: "1F3A6E" })] }),
        new D.Paragraph({ alignment: D.AlignmentType.CENTER, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: "B08D3C", space: 4 } }, children: [run1(ENTETE[1], { size: 16, color: "555555" })] }),
      ] }) };
      section.footers = { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ font: "Calibri", size: 16, color: "777777", children: ["Page ", D.PageNumber.CURRENT, " / ", D.PageNumber.TOTAL_PAGES] })] })] }) };
    }
    const doc = new D.Document({ creator: "Grand Séminaire de Faliarivo", title: titreActuel(), sections: [section] });
    return [nomFichier() + ".docx", await D.Packer.toBlob(doc)];
  }

  /* v955 : les tableaux en Excel, une feuille par tableau ; une case mal lue porte une note « à vérifier » */
  async function versExcel() {
    await chargerScript(LIBS_IMPORT.xlsx);
    const B = blocs(texteActuel()).filter((b) => b.tableau);
    if (!B.length) throw new Error("Aucun tableau dans le texte.");
    const wb = XLSX.utils.book_new();
    B.forEach((b, i) => {
      const ws = XLSX.utils.aoa_to_sheet(b.rangs.map((r) => r.map((c) => c.replace(/\[\?\]/g, ""))));
      b.rangs.forEach((r, y) => r.forEach((c, x) => {
        if (!aDouteux(c)) return;
        const cel = ws[XLSX.utils.encode_cell({ r: y, c: x })];
        if (cel) { cel.c = [{ a: "GSTF", t: "Mal lu : à vérifier sur l’original (" + c.match(DOUTEUX).map((m) => m.replace("[?]", "")).join(", ") + ")." }]; cel.c.hidden = true; }
      }));
      ws["!cols"] = Array.from({ length: b.n }, (_, x) => ({ wch: Math.min(45, Math.max(6, ...b.rangs.map((r) => (r[x] || "").length + 2))) }));
      XLSX.utils.book_append_sheet(wb, ws, B.length > 1 ? "Tableau " + (i + 1) : "Tableau");
    });
    const sortie = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    return [nomFichier() + ".xlsx", new Blob([sortie], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })];
  }

  /* v955 : une feuille de travaux pratiques (T.P., numéros) : l’administration l’ouvre dans la répartition des TP. */
  function feuilleTp(texte, lues) {
    const z = $t("#trTp");
    if (!z) return;
    const nums = (texte.match(/(?:^|\s)N?°?\s?\d{1,3}(?=\s|$)/gm) || []).length;
    const tp = /\bT\.?\s?P\.?\b|travaux\s+pratiques/i.test(texte) && nums >= 5 && lues.length > 0;
    z.hidden = !tp;
    if (!tp) return;
    if (admin()) {
      z.innerHTML = `<p class="text-sm">Cette feuille ressemble à une liste de travaux pratiques.</p><button type="button" class="btn btn-sm mt-2" id="trVersTp">📋 Ouvrir dans la répartition des TP</button>`;
      z.querySelector("#trVersTp").addEventListener("click", () => versTp(lues));
    } else {
      z.innerHTML = `<p class="text-sm text-muted">Cette feuille ressemble à une liste de travaux pratiques. L’administration peut la lire directement dans Administration › Année › Travaux pratiques, avec « Lire une feuille ».</p>`;
    }
  }
  async function versTp(lues) {
    try {
      if (typeof chargerEspace === "function") await chargerEspace();
      if (typeof tpRepartDlg !== "function") throw new Error("La répartition des TP n’est pas disponible.");
      await tpRepartDlg();
      let champ = null;
      for (let k = 0; k < 50 && !champ; k++) { champ = document.querySelector('input[data-tpr="lire"]'); if (!champ) await new Promise((r) => setTimeout(r, 100)); }
      if (!champ) return;
      const dt = new DataTransfer();
      lues.forEach((fi) => dt.items.add(fi));
      champ.files = dt.files;
      champ.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {
      toast("Répartition des TP", "Ouvrez Administration › Année › Travaux pratiques, puis « Lire une feuille » avec la même photo.", "warn");
    }
  }

  /* v1037 : la présentation des fichiers. « Avec l’en-tête du Séminaire » : le nom et l’adresse du Séminaire en haut
     de chaque page, un trait, et le numéro de page en bas (Word et PDF). */
  const CLE_PRES = "gstf-tr-presentation";
  const ENTETE = ["Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus", "Faliarivo - Ambanidia · Lot VB 5 bis · 101 Antananarivo · Madagascar"];
  /* v1038 : un modèle choisi met aussi l’en-tête du Séminaire */
  const presentation = () => ((($t("#trPresentation") || {}).value === "seminaire" || modeleDoc() !== "aucun") ? "seminaire" : "simple");

  /* v1038 : les modèles de document. Le texte reste le même ; le modèle ajoute ce qui l’entoure :
     lieu et date, objet, cases à remplir, bloc de signature. Lettre et attestation : sans la mention « transcription
     automatique » (ce sont des documents à signer, relus par celui qui les signe). */
  const MODELES_DOC = ["aucun", "lettre", "compte_rendu", "homelie", "attestation"];
  const modeleDoc = () => { const v = ($t("#trModeleDoc") || {}).value; return MODELES_DOC.includes(v) ? v : "aucun"; };
  /* v1039 : le signataire, sa fonction et le lieu : écrits sur la page (lettre, attestation), proposés d’après
     le réglage « modele_documents » que l’administration garde par défaut pour tous (table reglages). */
  const SIGN_DEFAUT = { nom: "", fonction: "", lieu: "Faliarivo" };
  const SIGN = new Proxy({}, { get: (_, k) => { const ch = { nom: "#trSignNom", fonction: "#trSignFonction", lieu: "#trSignLieu" }[k]; const v = ch && ($t(ch) || {}).value; return String(v || "").trim() || SIGN_DEFAUT[k] || ""; } });
  const signVisible = () => { const b = $t("#trSignBox"); if (b) b.hidden = !["lettre", "attestation"].includes(modeleDoc()); };
  async function signLire() {
    try {
      if (typeof reglageLire !== "function") return;
      const r = await reglageLire("modele_documents"), v = r && !r.error && r.data && r.data.valeur;
      if (!v || typeof v !== "object") return;
      ["nom", "fonction", "lieu"].forEach((k) => { if (typeof v[k] === "string") SIGN_DEFAUT[k] = v[k].slice(0, 120); });
      [["#trSignNom", "nom"], ["#trSignFonction", "fonction"], ["#trSignLieu", "lieu"]].forEach(([ch, k]) => { const e = $t(ch); if (e && !e.value) e.value = SIGN_DEFAUT[k]; });
    } catch (e) { /* un visiteur ne lit peut-être pas ce réglage : on garde les valeurs de départ */ }
  }
  async function signGarder() {
    if (!admin() || typeof sb === "undefined" || !sb) return;
    const valeur = { nom: String(($t("#trSignNom") || {}).value || "").trim(), fonction: String(($t("#trSignFonction") || {}).value || "").trim(), lieu: String(($t("#trSignLieu") || {}).value || "").trim() || "Faliarivo" };
    const { error } = await sb.from("reglages").upsert({ cle: "modele_documents", valeur, modifie_le: new Date().toISOString() });
    if (!error) Object.assign(SIGN_DEFAUT, valeur);
    toast(error ? "Non enregistré" : "Signataire gardé par défaut", error ? (typeof errText === "function" ? errText(error) : String(error.message || error)) : "Il sera proposé à tous pour les lettres et les attestations.", error ? "bad" : "ok");
  }
  const dateLongue = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  function cadre() {
    const m = modeleDoc(), d = dateLongue(), lieu = SIGN.lieu || "Faliarivo", ti = titreActuel();
    const signature = [{ t: "" }, { t: SIGN.fonction || "La signature", al: "d", ital: true }, { t: "" }, { t: "" }, { t: SIGN.nom || "..............................", al: "d", gras: true }];
    if (m === "lettre") return { titre: null, avant: [{ t: `${lieu}, le ${d}`, al: "d" }, { t: "" }, { t: `Objet : ${ti}`, gras: true }, { t: "" }], apres: signature, sansMention: true };
    if (m === "compte_rendu") return { titre: `Compte rendu : ${ti}`, avant: [{ t: `Date : ${d}` }, { t: `Lieu : ${lieu}` }, { t: "Présents : ......................................................................" }, { t: "Excusés : ......................................................................" }, { t: "" }], apres: [{ t: "" }, { t: "Rédigé par : .............................." }, { t: "Approuvé le : .............................." }] };
    if (m === "homelie") return { titre: ti, avant: [{ t: `Homélie du ${d}`, ital: true }, { t: "" }], apres: [] };
    if (m === "attestation") return { titre: "ATTESTATION", centre: true, avant: [{ t: "" }], apres: [{ t: "" }, { t: `Fait à ${lieu}, le ${d}, pour servir et valoir ce que de droit.` }].concat(signature), sansMention: true };
    return null;
  }

  /* v1037 : le texte seul, en .txt (Bloc-notes, LibreOffice, vieux ordinateurs) ; les fins de ligne de Windows */
  async function versTxt() {
    const t = (titreActuel() + "\n\n" + texteActuel().replace(/\[\?\]/g, "") + "\n\n" + mention() + "\n").replace(/\r?\n/g, "\r\n");
    return [nomFichier() + ".txt", new Blob(["\ufeff" + t], { type: "text/plain;charset=utf-8" })];
  }

  const mention = () => `Transcription du ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}, faite sur le site du Grand Séminaire de Faliarivo. À relire avant tout usage.`;

  async function versPdf() {
    await chargerScript(LIB_PDF);
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    doc.setTitle(titreActuel()); doc.setCreator("Grand Séminaire de Faliarivo");
    const f = await doc.embedFont(StandardFonts.TimesRoman), fg = await doc.embedFont(StandardFonts.TimesRomanBold), fi = await doc.embedFont(StandardFonts.TimesRomanItalic);
    const sur = (police, s) => [...String(s)].map((ch) => { try { police.widthOfTextAtSize(ch, 10); return ch; } catch (e) { return ch === "\t" ? " " : "?"; } }).join("");
    const B = blocs(texteActuel()), large = B.some((b) => b.tableau && b.n >= 7);   // v1034 : portrait jusqu’à 6 colonnes (avant : 5)
    const W = large ? 841.89 : 595.28, H = large ? 595.28 : 841.89, M = large ? 40 : 62, L = W - 2 * M;
    let page = doc.addPage([W, H]), y = H - M;
    // v955 : un mot mal lu (« mot[?] ») est écrit sans [?], sur un fond jaune
    const ecrire = (s, x0, y0, taille, police) => {
      let x = x0;
      morceauxDe(s).forEach(([m, d]) => {
        const l = police.widthOfTextAtSize(m, taille);
        if (d) page.drawRectangle({ x: x - 0.5, y: y0 - taille * 0.22, width: l + 1, height: taille * 1.12, color: rgb(1, 0.93, 0.3) });
        page.drawText(m, { x, y: y0, size: taille, font: police, color: rgb(0.1, 0.1, 0.1) });
        x += l;
      });
    };
    const ligne = (s, police, taille, ecart, al) => {
      if (y - taille < M + 20) { page = doc.addPage([W, H]); y = H - M; }
      const lg = al ? police.widthOfTextAtSize(sur(police, String(s).replace(/\[\?\]/g, "")), taille) : 0;   // v1038 : à droite ou au centre
      ecrire(s, al === "d" ? W - M - lg : al === "c" ? (W - lg) / 2 : M, y - taille, taille, police);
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
    const C = cadre(), titre = C ? C.titre : titreActuel();   // v1038
    const lignesCadre = (l) => l.forEach((o) => { if (!o.t) { y -= 10; return; } const po = o.gras ? fg : o.ital ? fi : f; coupe(o.t, po, 11.5).forEach((x) => ligne(x, po, 11.5, 16, o.al)); });
    if (titre != null) coupe(titre, fg, 16).forEach((s) => ligne(s, fg, 16, 21, C && C.centre ? "c" : ""));
    if (C) { y -= 6; lignesCadre(C.avant); }
    y -= 10;
    B.forEach((b) => {
      if (b.saut) { if (y < H - M - 1) { page = doc.addPage([W, H]); y = H - M; } return; }   // v1034
      if (!b.tableau) { b.lignes.forEach((l) => coupe(l, f, 11.5).forEach((s) => ligne(s, f, 11.5, 16))); y -= 8; return; }
      const T = 9.5, E = 12, P = 4;
      /* v1034 : chaque colonne a la largeur de son contenu (le numéro étroit, le nom large), au lieu de colonnes égales */
      const poids = Array.from({ length: b.n }, (_, j) => Math.min(38, Math.max(9, ...b.rangs.map((r) => Math.max(...String(r[j] || "").split(/\s+/).map((m) => m.length * 2.1), String(r[j] || "").length)))));
      const tot = poids.reduce((a, v) => a + v, 0), lcs = poids.map((v) => L * v / tot), xs = lcs.map((_, j) => lcs.slice(0, j).reduce((a, v) => a + v, M));
      b.rangs.forEach((r) => {
        const cel = r.map((c, j) => (c ? coupe(c, f, T, lcs[j] - 2 * P) : [""]));
        const hr = Math.max(...cel.map((x) => x.length)) * E + 2 * P;
        if (y - hr < M + 20) { page = doc.addPage([W, H]); y = H - M; }
        cel.forEach((ls, j) => {
          page.drawRectangle({ x: xs[j], y: y - hr, width: lcs[j], height: hr, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
          ls.forEach((s, k) => { if (s) ecrire(s, xs[j] + P, y - P - (k + 1) * E + 3, T, f); });
        });
        y -= hr;
      });
      y -= 12;
    });
    y -= 10;
    if (aDouteux(texteActuel())) { const yl = y; coupe(LEGENDE, f, 9).forEach((s) => ligne(s, f, 9, 12)); page.drawRectangle({ x: M - 2, y: y + 1, width: 4, height: yl - y - 2, color: rgb(1, 0.85, 0.1) }); y -= 4; }
    if (C) lignesCadre(C.apres);
    if (!(C && C.sansMention)) coupe(mention(), fi, 9).forEach((s) => ligne(s, fi, 9, 12));
    const pages = doc.getPages();
    pages.forEach((p, i) => { if (pages.length > 1) p.drawText(`${i + 1} / ${pages.length}`, { x: W / 2 - 10, y: M / 2, size: 9, font: f, color: rgb(0.45, 0.45, 0.45) }); });
    if (presentation() === "seminaire") pages.forEach((p) => {   // v1037 : l’en-tête du Séminaire, dans la marge du haut
      const t0 = sur(fg, ENTETE[0]), t1 = sur(f, ENTETE[1]), l0 = fg.widthOfTextAtSize(t0, 10.5), l1 = f.widthOfTextAtSize(t1, 8.5);
      p.drawText(t0, { x: (W - l0) / 2, y: H - M * 0.42, size: 10.5, font: fg, color: rgb(0.12, 0.23, 0.43) });
      p.drawText(t1, { x: (W - l1) / 2, y: H - M * 0.42 - 12, size: 8.5, font: f, color: rgb(0.35, 0.35, 0.35) });
      p.drawLine({ start: { x: M, y: H - M * 0.42 - 18 }, end: { x: W - M, y: H - M * 0.42 - 18 }, thickness: 0.8, color: rgb(0.69, 0.55, 0.24) });
    });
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
  // v955 : sur un téléphone prêté, rien ne reste dans l’appareil (sessionStorage : effacé à la fermeture de l’onglet)
  const magasin = () => (pasAMoi() ? sessionStorage : localStorage);
  function lireCle(k) { try { const l = JSON.parse(magasin().getItem(k) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function ecrireCle(k, l) { magasin().setItem(k, JSON.stringify(l.slice(0, MAX_LOCAL))); }
  const cleLocale = () => (membre() ? CLE_COMPTE : CLE_LOCAL);
  function lireLocal() { return (membre() ? [CLE_COMPTE, CLE_LOCAL] : [CLE_LOCAL]).flatMap((k) => lireCle(k).map((x) => ({ ...x, __k: k }))); }

  function enregistrerLocal(pourquoi) {
    const k = cleLocale(), l = lireCle(k), id = S.idLocal || "l" + Date.now();
    const e = { id, titre: titreActuel(), texte: texteActuel(), source: S.source || "texte", le: new Date().toISOString() };
    const i = l.findIndex((x) => x.id === id);
    if (i >= 0) l.splice(i, 1);
    l.unshift(e);
    try { ecrireCle(k, l); } catch (x) {
      toast("Appareil plein", "Ce texte est trop long pour être gardé sur l’appareil : téléchargez-le en Word ou en PDF.", "bad");
      return;
    }
    S.idLocal = id; S.modifie = false;
    toast(pasAMoi() ? "Gardé jusqu’à la fermeture de l’onglet" : "Enregistré sur cet appareil", (pasAMoi() ? "Téléphone prêté : rien ne reste dans l’appareil. Téléchargez le texte en Word ou en PDF pour le garder. " : "") + (pourquoi || "Retrouvez-le plus bas, dans « Mes transcriptions »."));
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
      S.idBase = r.data && r.data.id; S.modifie = false;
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
    S.source = x.source || ""; S.idBase = ou === "b" ? x.id : null; S.idLocal = ou === "l" ? x.id : null; S.modifie = false;
    majBoutons();
    $t("#trTexte").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function supprimerMa(cle) {
    const [ou, id] = [cle.slice(0, 1), cle.slice(2)];
    if (ou === "l") { [CLE_COMPTE, CLE_LOCAL].forEach((k) => { const l = lireCle(k); if (l.some((e) => e.id === id)) ecrireCle(k, l.filter((e) => e.id !== id)); }); if (S.idLocal === id) S.idLocal = null; }
    else {
      const r = await sb.from("transcriptions").delete().eq("id", id);
      if (r.error) { toast("Non supprimé", typeof errText === "function" ? errText(r.error) : String(r.error.message || r.error), "bad"); return; }
      if (String(S.idBase) === id) S.idBase = null;
    }
    toast("Transcription supprimée", "");
    listeMes();
  }

  window.TRANSCRIPTION = { ouvrir: rendre, _decouper: decouper, _paragraphes: paragraphes, _pdf: versPdf, _word: versWord, _excel: versExcel, _genre: genre, _langue: languesDuTexte };
  window.__M_transcription = 1;
})();
