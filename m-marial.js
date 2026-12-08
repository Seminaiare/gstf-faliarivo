/* GSTF : morceau « marial », chargé à la demande (v651 ; v661 : colombe de l’Esprit Saint dans la gloire ; v652 : Rosaire ; v653 : palette claire bleu et or ; v654 : logo seulement dans la barre du haut ; v655 : chaque mystère avec Parole de Dieu et dizaine).
   Thème « Marial 2027 (comme le billet) » : en-tête composé par les angles (logo étoilé en haut à gauche,
   sainte Thérèse en haut à droite, lys en bas, ornements dorés aux quatre coins), maison du Séminaire en aquarelle,
   temps liturgique et couleur du jour, Angélus (Regina Caeli au temps pascal), grandes fêtes, fête patronale de chacun,
   tuiles choisies dans Administration › Apparence. Le cadre « Bonjour » garde tout son contenu : seul son habillage change. */
(function () {
  const MAR_DEF = { lys: true, etoiles: true, coins: true, aquarelle: true, angelus: true, saisons: true, fete: true, carrousel: false, voile: 0,
    tuiles: ["prieres", "rosaire", "homelie", "agenda", "articles", "bibliotheque"], photo: "" };
  const MAR_BLEU = "#2366E0", MAR_OR = "#F0C64E", MAR_ORT = "#8A6A12", MAR_CIEL = "#8EC5FF";
  const marConf = () => {
    let a = {};
    try { a = (typeof apparenceEffective === "function" ? apparenceEffective(APPARENCE) : APPARENCE) || {}; } catch (e) { a = {}; }
    const m = { ...MAR_DEF, ...(a.marial || {}) };
    if (!Array.isArray(m.tuiles) || !m.tuiles.length) m.tuiles = MAR_DEF.tuiles.slice();
    return m;
  };
  const e_ = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]));
  const auj = () => (typeof TODAY !== "undefined" ? TODAY : new Date().toISOString().slice(0, 10));

  /* ---------- Couleurs liturgiques ---------- */
  /* Palette liturgique (v653) : un bandeau pastel à la fois ; texte toujours dans la teinte foncée (lisible). */
  const LITP = {
    violet: { nom: "Violet", b: "#A98BEA", t: "#6B3FCF", f: "#E7DFF9" },
    or: { nom: "Blanc", b: "#F0C64E", t: "#8A6A12", f: "#FCF2D5" },
    vert: { nom: "Vert", b: "#7FCF97", t: "#1F7A3E", f: "#E2F4E7" },
    rouge: { nom: "Rouge", b: "#F49A9F", t: "#C2232D", f: "#FCE8E9" },
    marial: { nom: "Marial", b: "#8EC5FF", t: "#2366E0", f: "#E6F2FF" }
  };
  const COUL = { violette: LITP.violet, rose: { ...LITP.violet, nom: "Rose" }, noire: { ...LITP.violet, nom: "Noir" }, blanche: LITP.or, verte: LITP.vert, rouge: LITP.rouge };

  const lit = () => { try { return liturgieDuJour(auj()); } catch (e) { return null; } };
  const estMariale = l => !!l && /(Vierge Marie|bienheureuse Vierge|Immacul|Notre-Dame|Mère de Dieu|Assomption|Annonciation|Visitation|Cœur immaculé|Nativité de la Vierge|Présentation de la Vierge)/i.test(l.fete || "");
  const palette = l => !l ? LITP.vert : (estImmaculee(l) || estMariale(l)) ? LITP.marial : (COUL[l.couleur] || LITP.vert);
  const estImmaculee = l => /-12-08$/.test(auj()) || (!!l && /Immacul/i.test(l.fete || ""));
  const estPatronne = () => /-10-01$/.test(auj());

  /* Ciel de l’en-tête selon le temps (réglage « Couleurs du temps liturgique ») */
  /* Ciel clair et lumineux, toujours le même ; la couleur liturgique est portée par le bandeau du temps. */
  const ciel = () => ["#BFD9FF", "#E4F0FF"];
  const teinteOrnements = () => MAR_OR;

  /* Symbole du temps : couronne de l’Avent (bougies allumées selon la semaine), étoile de Noël, croix du Carême,
     cierge pascal, épi du temps ordinaire. */
  function semaineAvent(l) {
    const m = String(l && l.libelle || "").match(/(\d+)(?:re|e|er)?\s+(?:semaine|dimanche)/i);
    return Math.max(1, Math.min(4, m ? +m[1] : 1));
  }
  function symbole(l, p) {
    const t = l ? l.temps : "", fl = (x, y) => `<path d="M${x} ${y}c-2.4 3.2-2.4 5.6 0 6.6 2.4-1 2.4-3.4 0-6.6z" fill="${MAR_OR}"/>`;
    if (/Avent/.test(t)) {
      const n = semaineAvent(l), x = [9, 19.5, 29, 38.5], y = [20, 16, 16, 20], hh = [14, 16, 16, 14];
      let b = "";
      for (let i = 0; i < 4; i++) { b += `<rect x="${x[i]}" y="${y[i]}" width="5" height="${hh[i]}" rx=".8" fill="${i < n ? p.b : "#FFFFFF"}" stroke="${p.t}" stroke-width=".8"/>`; if (i < n) b += fl(x[i] + 2.5, y[i] - 9); }
      return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><ellipse cx="26" cy="36" rx="22" ry="7" fill="#FFFFFF" stroke="${p.t}" stroke-width="1.2"/><ellipse cx="26" cy="36" rx="17" ry="4" fill="none" stroke="${MAR_OR}" stroke-width="2"/>${b}</svg>`;
    }
    if (/Noël/.test(t)) return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 3l3.2 9.6 10.1.1-8.1 6 3 9.7-8.2-5.9-8.2 5.9 3-9.7-8.1-6 10.1-.1z" fill="${MAR_OR}" stroke="${p.t}" stroke-width=".8"/><path d="M26 30v12M20 42h12" stroke="${p.t}" stroke-width="1.4"/></svg>`;
    if (/Carême|Semaine sainte|Triduum/.test(t)) return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 4v38M15 15h22" stroke="${p.t}" stroke-width="3" stroke-linecap="round"/><path d="M8 42c6-3 30-3 36 0" stroke="${MAR_OR}" stroke-width="2" fill="none"/></svg>`;
    if (/pascal/i.test(t)) return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><rect x="21" y="13" width="10" height="27" rx="1.2" fill="#FFFFFF" stroke="${p.t}"/><path d="M26 17v10M22.5 21h7" stroke="${p.t}" stroke-width="1.2"/>${fl(26, 3)}<path d="M15 42h22" stroke="${MAR_OR}" stroke-width="2"/></svg>`;
    return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 44V8" stroke="${p.t}" stroke-width="1.4"/>${[10, 16, 22, 28].map(y => `<ellipse cx="22.5" cy="${y}" rx="3" ry="4.6" transform="rotate(-28 22.5 ${y})" fill="${p.b}" stroke="${p.t}" stroke-width=".5"/><ellipse cx="29.5" cy="${y}" rx="3" ry="4.6" transform="rotate(28 29.5 ${y})" fill="${p.b}" stroke="${p.t}" stroke-width=".5"/>`).join("")}<ellipse cx="26" cy="5.5" rx="2.6" ry="4" fill="${p.b}" stroke="${p.t}" stroke-width=".5"/></svg>`;
  }

  /* ---------- Dessins : lys, coins, étoiles, ruban ---------- */
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="marOr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7DB84"/><stop offset=".45" stop-color="#F0C64E"/><stop offset=".7" stop-color="#F6D671"/><stop offset="1" stop-color="#EBBE45"/></linearGradient>
<linearGradient id="marTige" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9C27A"/><stop offset=".5" stop-color="#F3E3A8"/><stop offset="1" stop-color="#C9AE5E"/></linearGradient>
<radialGradient id="marPetale" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#FFFDF5"/><stop offset=".55" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DDE5F0"/></radialGradient>
<linearGradient id="marFeuille" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1DE9C"/><stop offset="1" stop-color="#C9AE5E"/></linearGradient>
<g id="marLys"><path d="M23 150 C24 115 21 80 23 34" stroke="url(#marTige)" stroke-width="2.2" fill="none" stroke-linecap="round"/><g fill="url(#marFeuille)" opacity=".85"><path d="M23 120 C11 112 6 102 3 92 C13 99 20 107 23 116Z"/><path d="M23 96 C35 90 40 80 43 71 C33 77 26 85 23 92Z"/><path d="M23 70 C14 66 10 58 9 50 C16 56 21 61 23 67Z"/></g><g fill="url(#marPetale)" stroke="rgba(150,165,190,.55)" stroke-width=".5"><path d="M23 36 C13 31 5 21 2 8 C8 12 15 18 23 30Z"/><path d="M23 36 C33 31 41 21 44 8 C38 12 31 18 23 30Z"/><path d="M23 36 C18 24 19 11 23 1 C27 11 28 24 23 36Z"/><path d="M23 36 C16 30 12 22 11 14 C16 20 20 26 23 32Z" opacity=".9"/><path d="M23 36 C30 30 34 22 35 14 C30 20 26 26 23 32Z" opacity=".9"/></g><g stroke="#B8923A" stroke-width=".6" stroke-linecap="round"><line x1="23" y1="31" x2="18" y2="15"/><line x1="23" y1="31" x2="28" y2="15"/><line x1="23" y1="31" x2="23" y2="12"/></g><g fill="#B07A2A"><ellipse cx="18" cy="15" rx="1.3" ry="2"/><ellipse cx="28" cy="15" rx="1.3" ry="2"/><ellipse cx="23" cy="12" rx="1.3" ry="2"/></g></g>
</defs></svg>`;
  const coin = (c, coul) => `<svg class="mar-coin ${c}" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="${coul}" stroke-width="1.3"><path d="M3 30 Q3 3 30 3"/><path d="M8 30 Q8 8 30 8"/></g><path d="M5 5 l1.6 3.6 3.6 1.6 -3.6 1.6 -1.6 3.6 -1.6 -3.6 -3.6 -1.6 3.6 -1.6z" fill="${coul}"/></svg>`;
  function couronne12() {
    let p = "";
    for (let i = 0; i < 12; i++) {
      const a = (165 - i * (150 / 11)) * Math.PI / 180, x = 60 + 48 * Math.cos(a), y = 60 - 48 * Math.sin(a), k = i % 2 ? .9 : 1.1;
      p += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})" d="M0 -4 L1.1 -1.1 4 0 1.1 1.1 0 4 -1.1 1.1 -4 0 -1.1 -1.1Z"/>`;
    }
    return `<g fill="url(#marOr)">${p}</g>`;
  }
  function logoHtml(conf) {
    let src = "logo-144.webp";
    try { if (APPARENCE.logo && typeof photoUrl === "function") src = photoUrl(APPARENCE.logo_m || APPARENCE.logo); } catch (e) {}
    return `<div class="mar-logo"><svg viewBox="0 0 120 120" aria-hidden="true">${conf.etoiles ? couronne12() : ""}<circle cx="60" cy="66" r="30" fill="#fff" stroke="url(#marOr)" stroke-width="2"/><circle cx="60" cy="66" r="26.5" fill="none" stroke="#F0C64E" stroke-width=".6"/></svg><img src="${e_(src)}" alt="Logo du Grand Séminaire"></div>`;
  }
  const ruban = txt => `<svg class="mar-ruban" viewBox="0 0 30 6" aria-hidden="true"><path d="M0 1.3 L3 1.3 L2 3 L3 4.7 L0 4.7 Z" fill="#1D56C2"/><path d="M30 1.3 L27 1.3 L28 3 L27 4.7 L30 4.7 Z" fill="#1D56C2"/><path d="M2.4 .6 Q15 -.2 27.6 .6 L27.6 4.6 Q15 3.8 2.4 4.6 Z" fill="${MAR_BLEU}" stroke="${MAR_OR}" stroke-width=".3"/><text x="15" y="3.3" text-anchor="middle" font-family="'Noto Serif',Georgia,serif" font-weight="700" font-style="italic" font-size="${txt.length > 12 ? 2.1 : 2.7}" fill="#FFFFFF">${e_(txt)}</text></svg>`;
  const therese = (txt) => `<div class="mar-therese"><div class="mar-med"><svg viewBox="0 0 50 66" aria-hidden="true"><ellipse cx="25" cy="33" rx="24" ry="32" fill="#FFFFFF"/></svg><img src="sk-therese-marial.webp" alt="Sainte Thérèse de l’Enfant-Jésus"><svg viewBox="0 0 50 66" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.6" ry="31.6" fill="none" stroke="url(#marOr)" stroke-width="1.6"/><ellipse cx="25" cy="33" rx="21.2" ry="29.2" fill="none" stroke="#F0C64E" stroke-width=".5"/></svg></div>${ruban(txt || "Ste Thérèse")}</div>`;

  /* ---------- Fête patronale de chacun ---------- */
  const FETES = {
    "albert": "11-15", "alphonse": "08-01", "ambroise": "12-07", "andre": "11-30", "andré": "11-30", "anne": "07-26", "antoine": "06-13", "augustin": "08-28",
    "barthelemy": "08-24", "barthélemy": "08-24", "benoit": "07-11", "benoît": "07-11", "bernard": "08-20", "bonaventure": "07-15", "bruno": "10-06",
    "camille": "07-14", "catherine": "04-29", "cecile": "11-22", "cécile": "11-22", "charles": "11-04", "christian": "11-12", "claire": "08-11", "clement": "11-23", "clément": "11-23",
    "cyrille": "02-14", "denis": "10-09", "dominique": "08-08", "edmond": "11-20", "elie": "07-20", "élie": "07-20", "elisabeth": "11-17", "élisabeth": "11-17", "emmanuel": "12-25",
    "etienne": "12-26", "étienne": "12-26", "eugene": "07-13", "eugène": "07-13", "fabien": "01-20", "felix": "02-12", "félix": "02-12", "francois": "10-04", "françois": "10-04",
    "gabriel": "09-29", "georges": "04-23", "germain": "05-28", "gilbert": "06-07", "gregoire": "09-03", "grégoire": "09-03", "henri": "07-13", "hilaire": "01-13", "hubert": "11-03",
    "ignace": "07-31", "jacques": "07-25", "jean": "12-27", "jean-baptiste": "06-24", "jean-marie": "08-04", "jerome": "09-30", "jérôme": "09-30", "joachim": "07-26",
    "joseph": "03-19", "jules": "04-12", "julien": "08-02", "justin": "06-01", "laurent": "08-10", "leon": "11-10", "léon": "11-10", "louis": "08-25", "luc": "10-18", "lucie": "12-13",
    "marc": "04-25", "marcel": "01-16", "marie": "08-15", "martin": "11-11", "matthieu": "09-21", "mathieu": "09-21", "maurice": "09-22", "michel": "09-29", "monique": "08-27",
    "nicolas": "12-06", "noel": "12-25", "noël": "12-25", "norbert": "06-06", "pascal": "05-17", "patrick": "03-17", "paul": "06-29", "philippe": "05-03", "pierre": "06-29",
    "raphael": "09-29", "raphaël": "09-29", "remi": "01-15", "rémi": "01-15", "rene": "10-19", "rené": "10-19", "robert": "09-17", "rodolphe": "06-21", "romain": "02-28",
    "sebastien": "01-20", "sébastien": "01-20", "serge": "10-07", "simon": "10-28", "stanislas": "04-11", "sylvestre": "12-31", "therese": "10-01", "thérèse": "10-01",
    "thomas": "07-03", "timothee": "01-26", "timothée": "01-26", "valentin": "02-14", "victor": "07-21", "victoire": "08-21", "vincent": "09-27", "xavier": "12-03", "yves": "05-19", "zacharie": "11-05"
  };
  const TITRES = /^(p|fr|fra|sr|mgr|dom|don|abbé|abbe|père|pere|frère|frere|sœur|soeur|r\.?p|rév|rev|mme|m)\.?$/i;
  function maFete() {
    try {
      const t = state && state.profil;
      if (!t || t.type === "inconnu") return null;
      const mots = String(t.type === "etudiant" ? (t.prenoms || t.nom || "") : (t.nom || "")).trim().split(/\s+/).filter(m => !TITRES.test(m));
      const md = auj().slice(5);
      for (const m of mots) {
        const k = m.toLowerCase();
        if (FETES[k] === md) return m[0].toUpperCase() + m.slice(1).toLowerCase();
        const k2 = k.split("-")[0];
        if (k.includes("-") && FETES[k2] === md) return m;
      }
    } catch (e) {}
    return null;
  }

  /* ---------- Angélus / Regina Caeli ---------- */
  function heureAngelus() {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    return (m >= 330 && m < 510) || (m >= 690 && m < 810) || (m >= 1050 && m < 1170);
  }
  function angelusHtml(l) {
    const pascal = !!l && /pascal/i.test(l.temps || "");
    const av = "Je vous salue, Marie, pleine de grâce ; le Seigneur est avec vous. Vous êtes bénie entre toutes les femmes, et Jésus, le fruit de vos entrailles, est béni. Sainte Marie, Mère de Dieu, priez pour nous, pauvres pécheurs, maintenant et à l’heure de notre mort. Amen.";
    const corps = pascal
      ? `<p><b>Reine du ciel, réjouis-toi, alléluia,</b><br>car celui que tu as mérité de porter, alléluia,<br>est ressuscité comme il l’a dit, alléluia.<br>Prie Dieu pour nous, alléluia.</p>
         <p>℣. Sois heureuse et réjouis-toi, Vierge Marie, alléluia.<br>℟. Car le Seigneur est vraiment ressuscité, alléluia.</p>`
      : `<p>℣. L’ange du Seigneur apporta l’annonce à Marie.<br>℟. Et elle conçut du Saint-Esprit.</p><p class="mar-av">${av}</p>
         <p>℣. Voici la servante du Seigneur.<br>℟. Qu’il me soit fait selon votre parole.</p><p class="mar-av">Je vous salue, Marie…</p>
         <p>℣. Et le Verbe s’est fait chair.<br>℟. Et il a habité parmi nous.</p><p class="mar-av">Je vous salue, Marie…</p>
         <p>℣. Priez pour nous, sainte Mère de Dieu.<br>℟. Afin que nous soyons rendus dignes des promesses du Christ.</p>
         <p><i>Prions.</i> Que ta grâce, Seigneur notre Père, se répande en nos cœurs : par le message de l’ange, tu nous as fait connaître l’incarnation de ton Fils bien-aimé ; conduis-nous, par sa passion et par sa croix, jusqu’à la gloire de la résurrection. Par Jésus, le Christ, notre Seigneur. Amen.</p>`;
    const h = new Date().getHours(), quand = h < 10 ? "du matin" : h < 15 ? "de midi" : "du soir";
    return `<details class="mar-angelus"><summary><span class="mar-cloche" aria-hidden="true">🔔</span><span><b>${pascal ? "Regina Caeli" : "L’Angélus"} ${quand}</b><small>${pascal ? "Au temps pascal, l’Angélus fait place au Regina Caeli." : "Prier avec Marie, à 6 h, à midi et à 18 h."}</small></span><span class="mar-ouvrir">Prier ›</span></summary><div class="mar-priere">${corps}</div></details>`;
  }

  /* ---------- Tuiles ---------- */
  const IC = {
    prieres: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M12 7v5M9.5 9.5h5"/>',
    rosaire: '<g fill="currentColor" stroke="none"><circle cx="12" cy="3" r="1.1"/><circle cx="16.2" cy="4.2" r="1.1"/><circle cx="19" cy="7.5" r="1.1"/><circle cx="19.2" cy="11.5" r="1.1"/><circle cx="7.8" cy="4.2" r="1.1"/><circle cx="5" cy="7.5" r="1.1"/><circle cx="4.8" cy="11.5" r="1.1"/><circle cx="7" cy="14.6" r="1.1"/><circle cx="17" cy="14.6" r="1.1"/></g><path d="M12 15.5v7M9.5 18h5"/>',
    homelie: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M10 9l5 2.5-5 2.5z"/><path d="M8 21h8"/>',
    agenda: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    articles: '<path d="M4 6h13v13H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
    bibliotheque: '<path d="M5 4h3v16H5zM10 4h3v16h-3z"/><path d="M15 5l3-1 3 15-3 1z"/>',
    etudes: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
    espace: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    intention: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
    contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    soutenir: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/><path d="M12 9v6M9 12h6"/>'
  };
  const MYST = ["glorieux", "joyeux", "douloureux", "glorieux", "lumineux", "douloureux", "joyeux"];
  /* Rosaire : mystères du jour (lundi et samedi joyeux, mardi et vendredi douloureux, mercredi glorieux, jeudi lumineux ;
     dimanche glorieux, mais joyeux pendant l’Avent et le temps de Noël, douloureux pendant le Carême). */
  const ROSAIRE = {
    joyeux: { nom: "Mystères joyeux", jours: "lundi et samedi", m: [
      ["L’Annonciation", "Lc 1, 26-38", "l’humilité"], ["La Visitation", "Lc 1, 39-56", "la charité envers le prochain"],
      ["La Nativité de Jésus", "Lc 2, 1-20", "l’esprit de pauvreté"], ["La Présentation de Jésus au Temple", "Lc 2, 22-38", "l’obéissance"],
      ["Jésus retrouvé au Temple", "Lc 2, 41-52", "la recherche de Dieu en toute chose"]] },
    lumineux: { nom: "Mystères lumineux", jours: "jeudi", m: [
      ["Le Baptême de Jésus au Jourdain", "Mt 3, 13-17", "la fidélité à notre baptême"], ["Les Noces de Cana", "Jn 2, 1-12", "la confiance en Marie"],
      ["L’Annonce du Royaume et l’appel à la conversion", "Mc 1, 14-15", "la conversion du cœur"], ["La Transfiguration", "Lc 9, 28-36", "le désir de la sainteté"],
      ["L’Institution de l’Eucharistie", "Lc 22, 14-20", "l’amour de l’Eucharistie"]] },
    douloureux: { nom: "Mystères douloureux", jours: "mardi et vendredi", m: [
      ["L’Agonie de Jésus au jardin des Oliviers", "Lc 22, 39-46", "la contrition de nos fautes"], ["La Flagellation", "Jn 19, 1", "la pureté du corps et du cœur"],
      ["Le Couronnement d’épines", "Mt 27, 27-31", "le courage moral"], ["Le Portement de la Croix", "Jn 19, 16-17", "la patience dans les épreuves"],
      ["La Crucifixion et la mort de Jésus", "Lc 23, 33-46", "le pardon et la persévérance"]] },
    glorieux: { nom: "Mystères glorieux", jours: "mercredi et dimanche", m: [
      ["La Résurrection de Jésus", "Mc 16, 1-7", "la foi"], ["L’Ascension", "Ac 1, 6-11", "l’espérance et le désir du Ciel"],
      ["La Pentecôte", "Ac 2, 1-4", "l’ouverture à l’Esprit Saint"], ["L’Assomption de Marie", "Lc 1, 48-49", "la grâce d’une bonne mort"],
      ["Le Couronnement de Marie au Ciel", "Ap 12, 1", "la confiance en Marie"]] }
  };
  /* Parole de Dieu de chaque mystère : Bible néo-Crampon Libre © 2022 Fraternité de Tibériade, CC BY-SA 4.0 (ebible.org) ; extraits choisis. */
  const PAROLE = {"joyeux": [["Lc 1, 30-33.38", "L’ange lui dit : « Ne crains pas, Marie, car tu as trouvé grâce devant Dieu. Voici que tu concevras en ton sein, et tu enfanteras un fils, et tu lui donneras le nom de Jésus. Il sera grand, on l’appellera le Fils du Très-Haut ; le Seigneur Dieu lui donnera le trône de David son père ; il régnera éternellement sur la maison de Jacob, et son règne n’aura pas de fin. » […] Marie dit alors : « Voici la servante du Seigneur, qu’il me soit fait selon ta parole. » Et l’ange la quitta."], ["Lc 1, 41-44", "Or, dès qu’Élisabeth eut entendu la salutation de Marie, l’enfant tressaillit dans son sein, et elle fut remplie du Saint-Esprit. Et élevant la voix, elle s’écria : « Tu es bénie entre les femmes, et le fruit de tes entrailles est béni. Et d’où m’est-il donné que la mère de mon Seigneur vienne à moi ? Car ta voix, lorsque tu m’as saluée, n’a pas plus tôt frappé mes oreilles, que mon enfant a tressailli de joie dans mon sein."], ["Lc 2, 6-7.10-11", "Or, pendant qu’ils étaient en ce lieu, le temps où elle devait enfanter s’accomplit. Et elle mit au monde son fils premier-né, l’enveloppa de langes et le coucha dans une crèche, parce qu’il n’y avait pas de place pour eux dans l’hôtellerie. […] Mais l’ange leur dit : « Ne craignez pas, car je vous annonce une nouvelle qui sera pour tout le peuple une grande joie. Il vous est né aujourd’hui, dans la ville de David, un Sauveur, qui est le Christ Seigneur."], ["Lc 2, 22.28-32", "Puis, lorsque les jours de leur purification furent accomplis, selon la loi de Moïse, Marie et Joseph portèrent l’Enfant à Jérusalem pour le présenter au Seigneur, […] lui aussi, il le reçut entre ses bras, et bénit Dieu en disant : « Maintenant, ô Maître, tu laisses partir ton serviteur En paix, selon ta parole ; Puisque mes yeux ont vu ton salut, Que tu as préparé à la face de tous les peuples : Lumière qui doit dissiper les ténèbres des Nations Et gloire d’Israël, ton peuple. »"], ["Lc 2, 46.48-49.51", "Au bout de trois jours, ils le trouvèrent dans le temple, assis au milieu des docteurs, les écoutant et les interrogeant. […] En le voyant, ils furent étonnés ; et sa mère lui dit : « Mon enfant, pourquoi as-tu agi ainsi avec nous ? Ton père et moi, nous te cherchions tout affligés. » Et il leur répondit : « Pourquoi me cherchiez-vous ? Ne saviez-vous pas qu’il faut que je sois aux choses de mon Père ? » […] Alors il descendit avec eux, et vint à Nazareth, et il leur était soumis. Et sa mère conservait toutes ces choses dans son cœur."]], "lumineux": [["Mt 3, 16-17", "Jésus ayant été baptisé sortit aussitôt de l’eau, et voilà que les cieux lui furent ouverts, et il vit l’Esprit de Dieu descendre comme une colombe et venir sur lui. Et du ciel une voix disait : « Celui-ci est mon Fils bien-aimé, en qui j’ai mis mes complaisances. »"], ["Jn 2, 3-5.11", "Le vin étant venu à manquer, la mère de Jésus lui dit : « Ils n’ont pas de vin. » Jésus lui répondit : « Femme, qu’est-ce que cela pour moi et toi ? Mon heure n’est pas encore venue. » Sa mère dit aux serviteurs : « Faites tout ce qu’il vous dira. » […] Tel fut, à Cana de Galilée, le premier des signes que fit Jésus, et il manifesta sa gloire, et ses disciples crurent en lui."], ["Mc 1, 14-15", "Après que Jean eut été mis en prison, Jésus vint en Galilée, prêchant l’Évangile du royaume de Dieu. Et il disait : « Le temps est accompli, et le royaume de Dieu est proche ; repentez-vous et croyez à l’Évangile. »"], ["Lc 9, 28-29.35", "Environ huit jours après qu’il eut dit ces paroles, Jésus prit avec lui Pierre, Jacques et Jean, et monta sur la montagne pour prier. Pendant qu’il priait, l’aspect de son visage changea, et ses vêtements devinrent éblouissants de blancheur. […] Et de la nuée sortit une voix qui disait : « Celui-ci est mon Fils bien-aimé, écoutez-le. »"], ["Lc 22, 19-20", "Puis il prit du pain, et ayant rendu grâces, il le rompit et le leur donna, en disant : « Ceci est mon corps, qui est donné pour vous : faites ceci en mémoire de moi. » Il fit de même pour la coupe, après le souper, disant : « Cette coupe est la nouvelle alliance en mon sang, lequel est versé pour vous."]], "douloureux": [["Lc 22, 41-44", "Puis il s’éloigna d’eux à la distance d’un jet de pierre ; et s’étant mis à genoux, il priait, disant : « Père, si tu veux, éloigne de moi ce calice ! Cependant que ce ne soit pas ma volonté, mais la tienne qui se fasse. » Alors lui apparut du ciel un ange qui le fortifiait. Et se trouvant en agonie, il priait plus instamment, et sa sueur devint comme des gouttes de sang découlant jusqu’à terre."], ["Jn 19, 1", "Alors Pilate prit Jésus et le fit flageller."], ["Mt 27, 28-29", "L’ayant dépouillé de ses vêtements, ils jetèrent sur lui un manteau d’écarlate. Ils tressèrent une couronne d’épines, qu’ils posèrent sur sa tête, et lui mirent un roseau dans la main droite ; puis, fléchissant le genou devant lui, ils lui disaient par dérision : « Salut, roi des Juifs. »"], ["Jn 19, 16-17", "Alors il le leur livra pour être crucifié. Et ils prirent Jésus et l’emmenèrent. Jésus, portant sa croix, arriva hors de la ville au lieu nommé Calvaire, en Hébreu Golgotha ;"], ["Lc 23, 33-34.46", "Lorsqu’ils furent arrivés au lieu appelé Calvaire, ils l’y crucifièrent, ainsi que les malfaiteurs, l’un à droite, l’autre à gauche. Mais Jésus disait : « Père, pardonnez-leur, car ils ne savent ce qu’ils font. » Se partageant ensuite ses vêtements, ils les tirèrent au sort. […] Et Jésus s’écria d’une voix forte : « Père, je remets mon esprit entre vos mains. » En disant ces mots, il expira."]], "glorieux": [["Mc 16, 5-7", "Entrant alors dans le sépulcre, elles virent un jeune homme assis à droite, vêtu d’une robe blanche, et elles furent saisies de frayeur. Mais il leur dit : « Ne vous effrayez pas ; vous cherchez Jésus de Nazareth, le crucifié : il est ressuscité, il n’est pas ici ; voici le lieu où on l’avait mis. Mais allez dire à ses disciples et à Pierre qu’il vous précède en Galilée ; c’est là que vous le verrez, comme il vous l’a dit. »"], ["Ac 1, 8-9", "Mais lorsque le Saint-Esprit descendra sur vous, vous serez revêtus de force et vous me rendrez témoignage à Jérusalem, dans toute la Judée, dans la Samarie, et jusqu’aux extrémités de la terre. » Après qu’il eut ainsi parlé, il fut élevé en leur présence, et une nuée le déroba à leurs yeux."], ["Ac 2, 1-4", "Le jour de la Pentecôte étant arrivé, ils étaient tous ensemble en un même lieu. Tout à coup il vint du ciel un bruit comme celui d’un vent qui souffle avec force et il remplit toute la maison où ils étaient assis. Et ils virent paraître comme des langues de feu qui se partagèrent et se posèrent sur chacun d’eux. Ils furent tous remplis du Saint-Esprit, et ils se mirent à parler d’autres langues, selon que l’Esprit-Saint leur donnait de s’exprimer."], ["Lc 1, 46-50", "Et Marie dit : « Mon âme glorifie le Seigneur. Et mon esprit tressaille de joie en Dieu, mon Sauveur, Parce qu’il a jeté les yeux sur la bassesse de sa servante. Voici, en effet, que désormais toutes les générations m’appelleront bienheureuse, Parce qu’il a fait en moi de grandes choses, Celui qui est puissant, Et dont le nom est saint, Et dont la miséricorde s’étend d’âge en âge, Sur ceux qui le craignent."], ["Ap 12, 1", "Puis il parut dans le ciel un grand signe : une femme revêtue du soleil, la lune sous ses pieds, et une couronne de douze étoiles sur sa tête."]]};
  const PR = n => (PRIERES_CHAPELET.find(p => p[0].startsWith(n)) || ["", ""])[1];
  function dizaineHtml(cle, i) {
    const m = ROSAIRE[cle].m[i], w = (PAROLE[cle] || [])[i] || ["", ""], id = cle + i;
    return `<div class="mar-diz">
      <p class="mar-diz-annonce">${i + 1}<sup>${i ? "e" : "er"}</sup> mystère : nous contemplons <b>${e_(m[0].replace(/^L[ae’'] ?/, s => s.toLowerCase()))}</b>.</p>
      <div class="mar-diz-parole"><p class="mar-diz-k">📖 Parole de Dieu · ${e_(w[0])}</p><p>${e_(w[1])}</p></div>
      <p class="mar-diz-fruit">🌹 Demandons la grâce de <b>${e_(m[2])}</b>.</p>
      <details class="mar-diz-pr" open><summary>Notre Père</summary><p>${e_(PR("Notre Père"))}</p></details>
      <div class="mar-diz-ave"><p class="mar-diz-k">Je vous salue, Marie (× 10) <span class="mar-cpt" data-cpt="${id}">0 / 10</span></p>
        <div class="mar-grains" role="group" aria-label="Compter les Je vous salue Marie">${Array.from({ length: 10 }, (_, k) => `<button type="button" class="mar-grain" data-grain="${id}" data-k="${k}" aria-label="Je vous salue Marie ${k + 1}" aria-pressed="false"></button>`).join("")}<button type="button" class="mar-grain-raz" data-raz="${id}" aria-label="Recommencer la dizaine">↺</button></div>
        <p class="mar-av">${e_(PR("Je vous salue"))}</p></div>
      <details class="mar-diz-pr" open><summary>Gloire au Père</summary><p>${e_(PR("Gloire"))}</p></details>
      <details class="mar-diz-pr" open><summary>Ô mon Jésus</summary><p>${e_(PR("Ô mon Jésus"))}</p></details>
    </div>`;
  }
  function mysteresDuJour() {
    const j = new Date(auj() + "T12:00:00").getDay();
    if (j === 0) { const t = (lit() || {}).temps || ""; if (/Avent|Noël/.test(t)) return "joyeux"; if (/Carême|Semaine sainte/.test(t)) return "douloureux"; return "glorieux"; }
    return MYST[j];
  }
  const PRIERES_CHAPELET = [
    ["Le Credo (Symbole des Apôtres)", "Je crois en Dieu, le Père tout-puissant, créateur du ciel et de la terre. Et en Jésus-Christ, son Fils unique, notre Seigneur, qui a été conçu du Saint-Esprit, est né de la Vierge Marie, a souffert sous Ponce Pilate, a été crucifié, est mort et a été enseveli, est descendu aux enfers, le troisième jour est ressuscité des morts, est monté aux cieux, est assis à la droite de Dieu le Père tout-puissant, d’où il viendra juger les vivants et les morts. Je crois en l’Esprit Saint, à la sainte Église catholique, à la communion des saints, à la rémission des péchés, à la résurrection de la chair, à la vie éternelle. Amen."],
    ["Notre Père", "Notre Père, qui es aux cieux, que ton nom soit sanctifié, que ton règne vienne, que ta volonté soit faite sur la terre comme au ciel. Donne-nous aujourd’hui notre pain de ce jour. Pardonne-nous nos offenses, comme nous pardonnons aussi à ceux qui nous ont offensés. Et ne nous laisse pas entrer en tentation, mais délivre-nous du Mal. Amen."],
    ["Je vous salue, Marie", "Je vous salue, Marie, pleine de grâce ; le Seigneur est avec vous. Vous êtes bénie entre toutes les femmes, et Jésus, le fruit de vos entrailles, est béni. Sainte Marie, Mère de Dieu, priez pour nous, pauvres pécheurs, maintenant et à l’heure de notre mort. Amen."],
    ["Gloire au Père", "Gloire au Père, et au Fils, et au Saint-Esprit, comme il était au commencement, maintenant et toujours, et pour les siècles des siècles. Amen."],
    ["Ô mon Jésus (prière de Fatima)", "Ô mon Jésus, pardonnez-nous nos péchés, préservez-nous du feu de l’enfer, conduisez au Ciel toutes les âmes, surtout celles qui ont le plus besoin de votre miséricorde."],
    ["Salve Regina", "Salut, ô Reine, Mère de miséricorde, notre vie, notre douceur, notre espérance, salut ! Enfants d’Ève, exilés, nous crions vers vous ; vers vous nous soupirons, gémissant et pleurant dans cette vallée de larmes. Ô vous, notre avocate, tournez vers nous vos regards miséricordieux. Et, après cet exil, montrez-nous Jésus, le fruit béni de vos entrailles. Ô clémente, ô miséricordieuse, ô douce Vierge Marie !"]
  ];
  function rosaireHtml(cle) {
    const r = ROSAIRE[cle], duJour = cle === mysteresDuJour();
    return `<div class="mar-ros-tete"><div><p class="mar-ros-k">${duJour ? "Aujourd’hui" : "Le Rosaire"} · ${e_(r.jours)}</p><h3 class="mar-ros-t">${e_(r.nom)}</h3></div><button type="button" class="mar-ros-x" data-ros-fermer aria-label="Fermer le Rosaire">✕</button></div>
      <div class="mar-ros-choix" role="group" aria-label="Choisir les mystères">${Object.keys(ROSAIRE).map(k => `<button type="button" data-ros="${k}" class="${k === cle ? "on" : ""}" aria-pressed="${k === cle}">${e_(ROSAIRE[k].nom.replace("Mystères ", ""))}</button>`).join("")}</div>
      <p class="mar-ros-aide">Touchez un mystère pour l’ouvrir : Parole de Dieu, Notre Père, dix Je vous salue Marie (avec un compteur), Gloire au Père.</p>
      <ol class="mar-ros-liste">${r.m.map((m, i) => `<li><details class="mar-myst"${i === 0 ? " open" : ""}><summary><span class="mar-ros-n">${i + 1}</span><span class="mar-myst-t"><b>${e_(m[0])}</b><small>${e_((PAROLE[cle] || [])[i] ? PAROLE[cle][i][0] : m[1])} · Fruit du mystère : ${e_(m[2])}</small></span><span class="mar-myst-ch" aria-hidden="true">▾</span></summary>${dizaineHtml(cle, i)}</details></li>`).join("")}</ol>
      <details class="mar-ros-com"><summary>Comment prier le chapelet</summary>
        <ol class="mar-ros-etapes"><li>Faire le signe de la croix et dire le <b>Credo</b>.</li><li>Un <b>Notre Père</b>, trois <b>Je vous salue, Marie</b> (pour la foi, l’espérance et la charité), un <b>Gloire au Père</b>.</li>
        <li>Pour chacun des cinq mystères : l’annoncer et le méditer, puis un <b>Notre Père</b>, dix <b>Je vous salue, Marie</b>, un <b>Gloire au Père</b> et, si l’on veut, <b>Ô mon Jésus</b>.</li><li>Terminer par le <b>Salve Regina</b>.</li></ol>
        ${PRIERES_CHAPELET.map(p => `<details class="mar-ros-pr"><summary>${e_(p[0])}</summary><p>${e_(p[1])}</p></details>`).join("")}
      </details>
      <p class="mar-ros-src">Textes bibliques : Sainte Bible néo-Crampon Libre © 2022 Fraternité de Tibériade, licence CC BY-SA 4.0 (eBible.org) ; extraits choisis pour le Rosaire.</p>`;
  }
  function ouvrirRosaire(cle) {
    const z = document.getElementById("marRosaire"); if (!z) return;
    z.innerHTML = rosaireHtml(cle || mysteresDuJour()); z.hidden = false;
    z.querySelectorAll("[data-ros]").forEach(b => b.addEventListener("click", () => ouvrirRosaire(b.dataset.ros)));
    const maj = id => { const n = z.querySelectorAll(`[data-grain="${id}"][aria-pressed="true"]`).length, c = z.querySelector(`[data-cpt="${id}"]`); c && (c.textContent = n + " / 10", c.classList.toggle("fini", n === 10)); };
    z.querySelectorAll("[data-grain]").forEach(g => g.addEventListener("click", () => {
      const id = g.dataset.grain, k = +g.dataset.k;
      z.querySelectorAll(`[data-grain="${id}"]`).forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.k <= k && !(+x.dataset.k === k && g.getAttribute("aria-pressed") === "true" && !z.querySelector(`[data-grain="${id}"][data-k="${k + 1}"][aria-pressed="true"]`)))));
      maj(id);
    }));
    z.querySelectorAll("[data-raz]").forEach(b => b.addEventListener("click", () => { z.querySelectorAll(`[data-grain="${b.dataset.raz}"]`).forEach(x => x.setAttribute("aria-pressed", "false")); maj(b.dataset.raz); }));
    const f = z.querySelector("[data-ros-fermer]"); f && f.addEventListener("click", () => { z.hidden = true; z.innerHTML = ""; });
    if (!cle) z.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const TUILES = {
    prieres: () => ({ l: "Office divin", n: "Prières", d: "Liturgie des Heures", go: "prieres" }),
    rosaire: () => ({ l: "Rosaire", n: "Mystères", d: mysteresDuJour(), go: "rosaire" }),
    homelie: () => ({ l: "Dimanche", n: "Homélie", d: "En vidéo", go: "#homelieAcc" }),
    agenda: () => ({ l: "Calendrier", n: "Agenda", d: "Prochaines dates", go: "agenda" }),
    articles: () => ({ l: "Séminaire", n: "Articles", d: "Actualités", go: "articles" }),
    bibliotheque: () => { let d = "Catalogue"; try { if (CHIFFRES && CHIFFRES.livres) d = CHIFFRES.livres.toLocaleString("fr-FR") + " livres"; } catch (e) {} return { l: "Études", n: "Bibliothèque", d, go: "bibliotheque" }; },
    etudes: () => ({ l: "Formation", n: "Études", d: "Cours et programme", go: "documents" }),
    espace: () => ({ l: "Personnel", n: "Mon espace", d: "Cours, notes", go: "moi" }),
    intention: () => ({ l: "Prière", n: "Intention", d: "Confier", go: "intention" }),
    contact: () => ({ l: "Écrire", n: "Contact", d: "Accès, horaires", go: "contact" }),
    soutenir: () => ({ l: "Aider", n: "Soutenir", d: "Le Séminaire", go: "soutenir" })
  };
  window.MAR_TUILES_NOMS = { prieres: "Prières", rosaire: "Rosaire", homelie: "Homélie", agenda: "Agenda", articles: "Articles", bibliotheque: "Bibliothèque", etudes: "Études", espace: "Mon espace", intention: "Intention de prière", contact: "Contact", soutenir: "Soutenir" };
  function allerTuile(go) {
    try {
      if (go === "rosaire") { ouvrirRosaire(); return; }
      if (go === "moi") { showTab((typeof monPortail === "function" && monPortail()) || "portails"); window.scrollTo(0, 0); return; }
      if (go === "intention") { allerRaccourci("intention"); return; }
      if (go[0] === "#") { const x = document.querySelector(go); if (x && !x.hidden) { x.scrollIntoView({ behavior: "smooth" }); return; } showTab("articles"); return; }
      showTab(go); window.scrollTo(0, 0);
    } catch (e) {}
  }

  /* ---------- Feuille de style (une seule fois) ---------- */
  function style() {
    if (document.getElementById("marStyle")) return;
    if (!document.getElementById("marPolice") && !(typeof LEGER !== "undefined" && LEGER)) {
      const f = document.createElement("link"); f.id = "marPolice"; f.rel = "stylesheet";
      f.href = "https://fonts.googleapis.com/css2?family=Marcellus&display=swap"; document.head.appendChild(f);
    }
    const s = document.createElement("style"); s.id = "marStyle";
    s.textContent = `
body.th-marial{--mar-bleu:${MAR_BLEU};--mar-or:${MAR_OR};--mar-titre:Marcellus,'Cormorant Garamond',Georgia,serif}
body.th-marial #heroBanner{display:none!important}
body.th-marial.mar-devise-tete #panel-accueil #deviseBloc{display:none!important}
/* Lueur douce : rayons qui bougent très lentement, étoiles qui scintillent (jamais en version légère ni si l’on a demandé moins d’animations) */
.mar-scint svg{position:absolute;width:12px;height:12px;opacity:.35;filter:blur(1.6px)}
@media (min-width:800px){.mar-scint svg{width:16px;height:16px}}
@media (prefers-reduced-motion:no-preference){
 body.th-marial:not(.mar-leger) .mar-tete .mar-ray{animation:marRay 16s ease-in-out infinite alternate;transform-origin:var(--sx) var(--sy)}
 body.th-marial:not(.mar-leger) .mar-scint svg{animation:marScint 5.5s ease-in-out infinite}
}
@keyframes marRay{from{transform:rotate(-2deg) scale(1.2)}to{transform:rotate(2deg) scale(1.2)}}
@keyframes marScint{0%,100%{opacity:.2;transform:scale(.75)}50%{opacity:1;transform:scale(1.15)}}
/* Titres de section : un seul modèle partout (losange d’or, titre bleu en Marcellus, filet d’or de 2 px) */
body.th-marial .h2{border-left:0!important;padding-left:0!important;font-family:var(--mar-titre);font-weight:400;color:#2366E0;display:flex;align-items:center;gap:.55rem;letter-spacing:.01em}
body.th-marial .h2::before{content:"◆";color:#F0C64E;font-size:.55em;flex:none}
body.th-marial .h2::after{content:"";flex:1;min-width:2rem;height:2px;border-radius:2px;background:linear-gradient(90deg,#F0C64E,rgba(240,198,78,0))}
body.th-marial [data-titre-page]{font-family:var(--mar-titre)!important;font-style:normal!important;font-weight:400!important;color:#2366E0}
body.th-marial .eyebrow{color:#8A6A12}
/* Or doux pour le décor (filets, bordures) ; l’or foncé reste pour le texte */
body.th-marial .lit-or{border:1px solid color-mix(in srgb,#F0C64E 55%,transparent)}
body.th-marial .abo-carte{border-left:3px solid #F0C64E}
body.th-marial .abo-invit{border-left:3px solid #F0C64E}
body.th-marial .acc-parole{border-left:4px solid #F0C64E}
body.th-marial .acc-int{border-left:2px solid #F0C64E}
body.th-marial .ag-souv-c:hover,body.th-marial .ag-souv-c:focus-visible{border-color:#F0C64E}
body.th-marial .art-ecrire,body.th-marial .art-rythme{border:1px dashed #F0C64E}
body.th-marial .art-corps blockquote{border-left:3px solid #F0C64E}
body.th-marial .ag-sem-auj{border-color:#F0C64E;box-shadow:0 0 0 1px #F0C64E inset}
body.th-marial .ag-gc.ag-auj{box-shadow:inset 0 0 0 2px #F0C64E}
body.th-marial .dv-D{border-left:4px solid #F0C64E}
body.th-marial .cadre-info{border-left:4px solid #F0C64E}
body.th-marial .art-achat{border:1px dashed color-mix(in srgb,#F0C64E 55%,var(--line))}
body.th-marial .note-importee{border-color:#F0C64E!important}
body.th-marial .priere-carte{border-left:3px solid #F0C64E}
body.th-marial .pilier{border-top:3px solid #F0C64E}
body.th-marial .rct{border-left:4px solid #F0C64E}
body.th-marial .rct-texte .rct-cit{border-left:3px solid #F0C64E}
body.th-marial .rct-sig img{border:2px solid #F0C64E}
body.th-marial .prog-bref{border-left:4px solid #F0C64E}
body.th-marial .pilier-cit{border-left:3px solid #F0C64E}
body.th-marial .border-gold{border-color:#F0C64E}
body.th-marial #accAppel{border-top-color:#F0C64E!important}
body.th-marial [data-tab],body.th-marial [data-ft]{--tc:var(--accent)!important}
body.th-marial [data-adm][aria-pressed=true],body.th-marial .seg button[aria-pressed=true]{box-shadow:0 2px 6px rgba(35,102,224,.25)}
body.th-marial .login-saint strong,body.th-marial .dv-C .dv-L{color:var(--accent)}
body.th-marial:not(.mar-carrousel) #accBandeau{display:none!important}
body.th-marial #accHeroBar>.min-w-0{display:none}
body.th-marial #accHeroBar{justify-content:center}
.mar-tete{position:relative;border-radius:16px;overflow:hidden;min-height:330px;isolation:isolate}
.mar-tete .mar-ciel{position:absolute;inset:0;z-index:-2}
.mar-tete .mar-ray{position:absolute;inset:0;z-index:-1;opacity:.55;background:repeating-conic-gradient(from 0deg at 50% -30%,rgba(240,198,78,.16) 0deg 4deg,transparent 4deg 11deg,rgba(142,197,255,.14) 11deg 14deg,transparent 14deg 22deg);-webkit-mask-image:linear-gradient(180deg,#000,transparent 60%);mask-image:linear-gradient(180deg,#000,transparent 60%)}
.mar-tete .mar-maison{position:absolute;left:0;right:0;bottom:0;height:62%;z-index:-1;background-repeat:no-repeat;background-position:center 85%;background-size:cover;-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.55) 22%,#000 45%);mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.55) 22%,#000 45%)}
.mar-tete .mar-cadre{position:absolute;inset:0;border:2px solid #F0C64E;border-radius:16px;outline:2px solid rgba(240,198,78,.55);outline-offset:-8px;pointer-events:none}
.mar-coin{position:absolute;width:34px;height:34px}
.mar-coin.hg{left:6px;top:6px}.mar-coin.hd{right:6px;top:6px;transform:scaleX(-1)}.mar-coin.bg{left:6px;bottom:6px;transform:scaleY(-1)}.mar-coin.bd{right:6px;bottom:6px;transform:scale(-1,-1)}
.mar-hg{position:absolute;left:12px;top:14px}.mar-hd{position:absolute;right:7px;top:14px}
.mar-logo{position:relative;width:84px;height:84px}.mar-logo svg{position:absolute;inset:0;width:100%;height:100%}
.mar-logo img{position:absolute;left:50%;top:55%;width:40px;height:40px;transform:translate(-50%,-50%);border-radius:50%;object-fit:contain}
.mar-therese{width:74px}.mar-med{position:relative;width:64px;height:84px;margin:0 auto}
.mar-med svg{position:absolute;inset:0;width:100%;height:100%}
.mar-med img{position:absolute;left:8%;top:6%;width:84%;height:88%;object-fit:cover;object-position:50% 20%;border-radius:50%}
.mar-ruban{display:block;width:84px;height:17px;margin:-10px 0 0 -5px;position:relative}
.mar-lys{position:absolute;bottom:14px;width:40px;height:130px}.mar-lys.g{left:14px}.mar-lys.d{right:14px;transform:scaleX(-1)}
.mar-titre{position:absolute;left:100px;right:100px;top:34px;text-align:center}
.mar-titre .t{font-family:var(--mar-titre);font-size:clamp(1.25rem,5.6vw,2.4rem);line-height:1.12;color:var(--mar-bleu)}
.mar-titre .mar-dv{font-size:clamp(1.2rem,5.4vw,2.6rem)}
.mar-titre .s{font-family:var(--mar-titre);font-size:clamp(.72rem,3vw,1.05rem);color:#8A6A12;margin-top:6px;letter-spacing:.02em}
.mar-titre .f{display:inline-block;white-space:nowrap;margin-top:8px;font-size:clamp(.62rem,2.6vw,.8rem);font-weight:700;letter-spacing:.08em;color:#fff;background:var(--mar-bleu);border-radius:999px;padding:3px 12px;box-shadow:0 0 0 2px #F6FAFF,0 0 0 3px var(--mar-or)}
.mar-tete.sans-maison{min-height:200px}
.mar-tete.patronne .mar-med{filter:drop-shadow(0 0 10px rgba(226,192,106,.9))}
.mar-temps{position:relative;display:flex;align-items:center;gap:12px;margin-top:12px;padding:12px 16px;border:2px solid;border-left-width:7px;border-radius:14px}
.mar-sym{width:50px;height:44px;flex:none}
.mar-lit{margin-top:12px;border-radius:16px;background:#FFFFFF;border:2px solid #F0C64E;overflow:hidden;box-shadow:0 4px 16px rgba(35,102,224,.08)}
.mar-lit .mar-temps{margin-top:0;border-radius:0;border-width:0 0 2px 7px}
.mar-temps .mar-coul{margin:6px 0 0}
.mar-lit-bas{padding:12px 16px 16px}
@media (max-width:799px){
 .mar-lit .mar-temps{flex-wrap:wrap;align-items:flex-start;padding:12px 14px 14px}
 .mar-lit .mar-temps .j{order:-1;flex:1 1 100%;margin:0 0 6px;text-align:left;display:flex;gap:6px;align-items:baseline}
 .mar-lit .mar-temps .j b{font-size:.78rem;display:inline}.mar-lit .mar-temps .j span{font-size:.95rem;display:inline}
 .mar-lit .mar-bt-g{flex:1 1 calc(100% - 64px);min-width:0}
 .mar-lit .mar-temps .a{font-size:.74rem}
 .mar-lit .mar-temps .b{font-size:1.45rem}
}
.mar-lit-k{font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A6A12}
.mar-lit-rep{font-size:.88rem;color:#5B6475;margin-top:2px}
.mar-lit-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.mar-lb{display:inline-flex;align-items:center;gap:6px;border:2px solid #F0C64E;border-radius:999px;padding:6px 14px;background:#fff;color:#2366E0;font-weight:700;font-size:.88rem;text-decoration:none}
.mar-lb:hover{border-color:#8EC5FF;box-shadow:0 2px 10px rgba(142,197,255,.4)}
.mar-lb svg{flex:none}
body.th-marial #persoLit{display:none!important}
.mar-emo{display:inline-block!important;width:1.05em;height:1.05em;flex:none;vertical-align:-.15em;margin-right:.35em;color:#2366E0}
body.th-marial #litJour{display:none!important}
/* v665 : décor plus naturel */
.mar-tete .mar-coin{display:none}
.mar-tete .mar-tete .mar-cadre{overflow:hidden}.mar-tete .mar-cadre::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:repeating-conic-gradient(from 150deg at var(--sx) var(--sy),rgba(255,240,190,0) 0deg,rgba(255,240,190,.38) 3deg,rgba(255,240,190,0) 7deg 14deg,rgba(255,255,255,.3) 16deg,rgba(255,255,255,0) 19deg 26deg);filter:blur(6px);mix-blend-mode:screen;-webkit-mask-image:radial-gradient(ellipse 70% 90% at var(--sx) var(--sy),#000 5%,rgba(0,0,0,.45) 45%,transparent 78%);mask-image:radial-gradient(ellipse 70% 90% at var(--sx) var(--sy),#000 5%,rgba(0,0,0,.45) 45%,transparent 78%)}@media (max-width:799px){.mar-tete .mar-cadre::before{mix-blend-mode:normal;filter:blur(4px);background:repeating-conic-gradient(from 165deg at var(--sx) var(--sy),rgba(255,214,110,0) 0deg,rgba(255,214,110,.32) 2.5deg,rgba(255,214,110,0) 5deg 11deg,rgba(255,250,225,.55) 13deg,rgba(255,250,225,0) 16deg 23deg);-webkit-mask-image:radial-gradient(ellipse 100% 110% at var(--sx) var(--sy),#000 6%,rgba(0,0,0,.6) 55%,transparent 95%);mask-image:radial-gradient(ellipse 100% 110% at var(--sx) var(--sy),#000 6%,rgba(0,0,0,.6) 55%,transparent 95%)}}@media (prefers-color-scheme:dark){.mar-tete .mar-cadre::before{opacity:.5}}body .mar-tete .mar-maison{-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.8) 8%,#000 16%)!important;mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.8) 8%,#000 16%)!important;filter:saturate(1.08) contrast(1.04)}.mar-tete .mar-maison::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,236,180,.28) 0%,rgba(255,236,180,.12) 30%,rgba(255,236,180,0) 50%);mix-blend-mode:overlay}.mar-tete .mar-ciel::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 22% 7% at 14% 16%,rgba(255,255,255,.85),rgba(255,255,255,0) 70%),radial-gradient(ellipse 16% 5% at 24% 13%,rgba(255,255,255,.7),rgba(255,255,255,0) 70%),radial-gradient(ellipse 20% 6% at 52% 9%,rgba(255,250,235,.65),rgba(255,255,255,0) 70%),radial-gradient(ellipse 26% 6% at 62% 24%,rgba(255,244,214,.6),rgba(255,255,255,0) 70%),radial-gradient(ellipse 14% 4% at 92% 30%,rgba(255,240,200,.55),rgba(255,255,255,0) 70%);filter:blur(3px)}body .mar-tete .mar-maison::after{background:linear-gradient(105deg,rgba(40,60,110,.10) 0%,rgba(40,60,110,0) 35%,rgba(255,214,120,0) 55%,rgba(255,214,120,.22) 100%),radial-gradient(ellipse 60% 70% at var(--sx) 0%,rgba(255,221,120,.38),rgba(255,221,120,0) 70%)!important;mix-blend-mode:soft-light!important}@media (min-width:800px){.mar-tete .mar-cadre::before{mix-blend-mode:normal;filter:blur(5px);background:repeating-conic-gradient(from 160deg at var(--sx) var(--sy),rgba(255,214,110,0) 0deg,rgba(255,214,110,.28) 2.5deg,rgba(255,214,110,0) 5deg 11deg,rgba(255,250,225,.5) 13deg,rgba(255,250,225,0) 16deg 23deg);-webkit-mask-image:radial-gradient(ellipse 60% 110% at var(--sx) var(--sy),#000 6%,rgba(0,0,0,.55) 50%,transparent 90%);mask-image:radial-gradient(ellipse 60% 110% at var(--sx) var(--sy),#000 6%,rgba(0,0,0,.55) 50%,transparent 90%)}}.mar-gloire::after{content:"";position:absolute;left:0;top:0;width:420px;height:420px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,246,210,.55),rgba(255,236,180,.18) 35%,rgba(255,236,180,0) 65%);pointer-events:none;z-index:-1}.mar-gloire .mar-colombe{z-index:2}html.mar-sombre .mar-tete .mar-ciel::after{opacity:.25}.mar-tete .mar-titre .f{display:none!important}.mar-tete .mar-titre .t{white-space:nowrap}.mar-tete .mar-titre .s{font-style:normal}.mar-tete .mar-titre .s i{font-style:italic}@media (max-width:799px){.mar-tete .mar-titre{left:12px!important;right:12px!important;top:108px!important}.mar-tete .mar-titre .t{font-size:clamp(1rem,5.6vw,1.6rem)!important}}.mar-cadre{outline:none!important;border:1.5px solid rgba(240,198,78,.9)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}
.mar-lys{filter:drop-shadow(0 3px 4px rgba(40,60,100,.28));opacity:.96}
.mar-colombe{filter:drop-shadow(0 0 6px rgba(255,255,255,.9)) drop-shadow(0 3px 6px rgba(40,60,100,.18))!important}
/* v660 : plus d’éclat */
/* v663 : soleil levant, lointain, à moitié caché derrière la maison ; la colombe de l’Esprit Saint dans sa partie visible ; rayons qui montent dans le ciel */
.mar-tete{--sy:6%;--sx:74%;--hz:40%}
.mar-tete .mar-ciel{z-index:-4!important}
.mar-gloire{position:absolute;left:var(--sx);top:var(--sy);width:0;height:0;z-index:-3}
.mar-gloire .mar-soleil{position:absolute;left:0;top:0;width:150px;height:150px;transform:translate(-50%,-50%);background:radial-gradient(circle,#FFFFFF 0%,#FFFBEA 12%,rgba(255,236,170,.85) 20%,rgba(255,224,140,.45) 32%,rgba(255,224,140,.15) 50%,rgba(255,224,140,0) 70%)}
.mar-colombe{position:absolute;left:0;top:0;width:40px;height:31px;transform:translate(-50%,-50%);filter:drop-shadow(0 0 4px rgba(255,255,255,.95))}
.mar-tete .mar-ray{z-index:-3!important;pointer-events:none;mix-blend-mode:normal;opacity:1!important;background:repeating-conic-gradient(from 0deg at var(--sx) var(--sy),rgba(255,226,150,.28) 0deg 4deg,rgba(255,255,255,0) 4deg 13deg,rgba(255,255,255,.32) 13deg 16deg,rgba(255,255,255,0) 16deg 27deg)!important;filter:blur(5px);-webkit-mask-image:radial-gradient(ellipse 80% 95% at var(--sx) var(--sy),#000 8%,rgba(0,0,0,.6) 40%,transparent 80%)!important;mask-image:radial-gradient(ellipse 80% 95% at var(--sx) var(--sy),#000 8%,rgba(0,0,0,.6) 40%,transparent 80%)!important}
@media (min-width:800px){.mar-tete{--sy:7%;--sx:80%;--hz:28%}.mar-tete .mar-titre{top:30px!important}.mar-gloire .mar-soleil{width:190px;height:190px}.mar-colombe{width:48px;height:37px}}
@media (prefers-reduced-motion:no-preference){body.th-marial:not(.mar-leger) .mar-gloire .mar-soleil{animation:marGloire 7s ease-in-out infinite}}
@keyframes marGloire{0%,100%{opacity:.9;transform:translate(-50%,-50%) scale(.97)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.04)}}
/* lumière dorée posée sur le toit et la façade */
.mar-tete .mar-maison::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 75% 85% at 80% 0%,rgba(255,221,120,.35),rgba(255,221,120,.1) 45%,rgba(255,221,120,0) 75%);mix-blend-mode:soft-light}
.mar-titre,.mar-hd,.mar-lys{z-index:2}
.mar-tete .mar-maison{-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.25) 22%,rgba(0,0,0,.7) 36%,#000 46%)!important;mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.25) 22%,rgba(0,0,0,.7) 36%,#000 46%)!important}
.mar-titre .t{text-shadow:0 1px 0 #fff,0 0 18px rgba(255,255,255,.9)}
.mar-titre .s{text-shadow:0 0 10px rgba(255,255,255,.95)}
/* barre du haut en bleu lumineux, filet d’or */
body.th-marial header{background:linear-gradient(180deg,#2366E0,#1F5BD0)!important;color:#fff;border-bottom:3px solid #F0C64E!important}
body.th-marial header h1,body.th-marial header .font-display,body.th-marial header .italic{color:#fff!important}
body.th-marial header .text-muted,body.th-marial header .entete-adresse{color:rgba(255,255,255,.88)!important}
body.th-marial header [data-tab]{--tc:#FFFFFF!important;color:#fff!important}
body.th-marial header [data-tab][aria-selected=true]{box-shadow:inset 0 -3px 0 #F0C64E;background:rgba(255,255,255,.12)}
body.th-marial header .rech-btn,body.th-marial header .btn,body.th-marial header button:not([data-tab]):not([data-langue]){color:#fff;border-color:rgba(255,255,255,.55)!important;background:rgba(255,255,255,.12)}
body.th-marial header [data-tab]{background:transparent!important;border-color:transparent!important}
body.th-marial header #langues{background:rgba(255,255,255,.12)!important;border-color:rgba(255,255,255,.6)!important}
body.th-marial header #langues button{color:#fff!important;background:transparent!important}
body.th-marial header #langues button[aria-pressed=true]{background:#fff!important;color:#2366E0!important}
body.th-marial header [aria-pressed=true],body.th-marial header .seg button[aria-pressed=true]{background:#fff!important;color:#2366E0!important}
body.th-marial header #siteLogo{background:#fff;border-radius:50%;padding:3px;box-shadow:0 0 0 2px #F0C64E}
body.th-marial header .cross:before,body.th-marial header .cross:after{background:#F0C64E}
/* pastilles d’icônes en bleu plein */
.mar-tu .pa{background:#2366E0!important;box-shadow:0 0 0 2px #fff,0 0 0 4px #F0C64E!important;color:#fff!important}
/* cadre Bonjour en sable doré */
body.th-marial .acc-perso{background:linear-gradient(180deg,#FFF6DC,#FFFBEF)!important}
body.th-marial .perso-bloc{background:rgba(255,255,255,.85)!important}
#accMarial #accPerso{margin-top:14px}
@media (max-width:799px){body.th-marial #accHeroBar{padding:22px 44px}.mar-appel-t{font-size:1.4rem}.mar-appel-lys{width:24px;height:80px}.mar-appel-lys.g{left:10px}.mar-appel-lys.d{right:10px}}
body.th-marial.mar-duo #persoCartes{grid-template-columns:minmax(0,1fr)!important}
body.th-marial .acc-perso button,body.th-marial .acc-perso a,body.th-marial #accHeroBar button{display:inline-flex;align-items:center}
body.th-marial #accHeroBar .btn .mar-emo{color:currentColor}
/* 1. page centrée sur ordinateur (même marge à gauche qu’à droite) */
@media (min-width:1024px){body.th-marial main.gutter{padding-left:76px}}
/* 4. appel */
body.th-marial #accHeroBar{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding:26px 70px 24px;border:2px solid #F0C64E;border-radius:16px;background:linear-gradient(180deg,#EAF3FF,#F6FAFF 70%);overflow:hidden}
.mar-appel{position:static;width:100%;text-align:center}.mar-appel p{text-align:center!important}
.mar-appel-lys{position:absolute;bottom:6px;width:30px;height:98px;opacity:.95}.mar-appel-lys.g{left:16px}.mar-appel-lys.d{right:16px;transform:scaleX(-1)}
.mar-appel-t{font-family:var(--mar-titre);font-size:1.6rem;color:#2366E0;line-height:1.2}
.mar-appel-r{font-size:.78rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#8A6A12;margin-top:4px}
body.th-marial #accHeroBar .btn{border-radius:999px}
body.th-marial #accHeroBar .btn-ghost{background:#fff;border:2px solid #F0C64E;color:#2366E0}
/* 6. lisibilité */
.mar-lit-rep{font-size:.95rem!important}
body.th-marial .acc-perso .text-sm,body.th-marial .acc-perso .perso-bloc{font-size:.95rem}
@media (min-width:1px){body.th-marial #accMarial+#accPerso{margin-top:-1.5rem}}
html.mar-sombre .mar-lit{background:#16213A}html.mar-sombre .mar-lb{background:#16213A;color:#DCE6F4}html.mar-sombre .mar-lit-rep{color:#A9B8CF}
.mar-bt-et{position:absolute;right:12px;top:-11px;width:78px;height:21px}
.mar-temps .a{font-family:var(--mar-titre);font-size:.85rem;letter-spacing:.08em;text-transform:uppercase}
.mar-temps .b{font-family:var(--mar-titre);font-size:1.5rem;line-height:1.15;margin-top:2px}
.mar-temps .fe{font-size:.86rem;font-weight:700;margin-top:3px}
.mar-temps .j{margin-left:auto;text-align:right;font-family:var(--mar-titre);line-height:1.15}
.mar-temps .j b{font-weight:400;font-size:.85rem;letter-spacing:.06em;display:block}.mar-temps .j span{font-size:1.15rem;display:block;white-space:nowrap}
.mar-temps .j i{display:block;font-style:normal;font-family:inherit;font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-top:3px}
.mar-coul{display:inline-flex;align-items:center;gap:5px;font-size:.7rem;font-weight:700;letter-spacing:.06em;border-radius:999px;padding:2px 8px 2px 5px;vertical-align:2px;margin-left:6px;text-transform:uppercase}
.mar-coul i{width:10px;height:10px;border-radius:50%}
.mar-angelus{margin-top:12px;border:2px solid #8EC5FF;border-radius:14px;background:#FFFFFF;overflow:hidden}
.mar-angelus summary{display:flex;align-items:center;gap:12px;padding:12px 16px;cursor:pointer;list-style:none;color:var(--mar-bleu)}
.mar-angelus summary::-webkit-details-marker{display:none}
.mar-angelus summary b{font-family:var(--mar-titre);font-weight:400;font-size:1.15rem;display:block}
.mar-angelus summary small{display:block;color:#5B6475;font-size:.8rem}
.mar-cloche{font-size:1.4rem}.mar-ouvrir{margin-left:auto;white-space:nowrap;flex:none;font-weight:700;font-size:.85rem;border:2px solid #F0C64E;border-radius:999px;padding:5px 12px;background:#fff}
.mar-priere{padding:4px 18px 16px;font-size:.95rem;line-height:1.6;color:var(--ink)}
.mar-priere p{margin-top:.6rem}.mar-av{font-style:italic;color:#5B6475}
.mar-sec{display:flex;align-items:center;gap:.55rem;margin:4px 0 14px;font-family:var(--mar-titre);font-size:1.65rem;color:#2366E0;line-height:1.15}
.mar-sec::before{content:"◆"!important;flex:none!important;height:auto!important;background:none!important;color:#F0C64E;font-size:.55em}
.mar-sec::before,.mar-sec::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,transparent,#F0C64E)}
.mar-sec::after{content:"";flex:1;min-width:2rem;height:2px;border-radius:2px;background:linear-gradient(90deg,#F0C64E,rgba(240,198,78,0))}
.mar-grille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.mar-tu{display:flex;flex-direction:column;align-items:flex-start;text-align:left;background:var(--surface);border:1px solid #DCE8F7;border-radius:16px;padding:12px 11px;min-height:126px;box-shadow:0 2px 6px rgba(35,102,224,.07);color:var(--mar-bleu);cursor:pointer}
.mar-tu{transition:transform .2s,box-shadow .2s,border-color .2s}
.mar-tu:hover{border-color:#8EC5FF;box-shadow:0 8px 20px rgba(142,197,255,.4);transform:translateY(-3px)}
@media (prefers-reduced-motion:reduce){.mar-tu:hover{transform:none}}
/* 5. six tuiles sur une rangée sur grand écran */
@media (min-width:1100px){.mar-grille{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:12px}.mar-tu{min-height:132px!important;padding:14px!important}.mar-tu .n{font-size:1.15rem!important}}
.mar-tu .pa{width:38px;height:38px;border-radius:50%;background:#EAF4FF;box-shadow:0 0 0 2px #8EC5FF;display:flex;align-items:center;justify-content:center;margin-bottom:8px;color:var(--mar-bleu)}
.mar-tu .pa svg{width:20px;height:20px}
.mar-tu .l{font-size:.66rem;font-weight:700;letter-spacing:.03em;color:#8A6A12;text-transform:uppercase}
.mar-tu .n{font-family:var(--mar-titre);font-size:clamp(.88rem,3.9vw,1.1rem);margin:3px 0 2px;white-space:nowrap;max-width:100%;letter-spacing:-.01em}
.mar-tu .d{font-size:.75rem;letter-spacing:.05em;color:#5B6475;text-transform:uppercase}
.mar-rosaire{margin-top:14px;border:2px solid #F0C64E;border-radius:16px;background:var(--surface);padding:16px;color:var(--ink)}
.mar-ros-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.mar-ros-k{font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A6A12}
.mar-ros-t{font-family:var(--mar-titre);font-weight:400;font-size:1.45rem;color:var(--mar-bleu);margin-top:2px}
.mar-ros-x{border:2px solid #F0C64E;border-radius:999px;width:34px;height:34px;background:#fff;color:var(--mar-bleu);flex:none}
.mar-ros-choix{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
.mar-ros-choix button{border:2px solid #F0C64E;border-radius:999px;padding:5px 12px;font-size:.85rem;background:#fff;color:var(--mar-bleu)}
.mar-ros-choix button.on{background:var(--mar-bleu);color:#fff;border-color:var(--mar-bleu)}
.mar-ros-liste{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px}
.mar-ros-liste li{display:flex;gap:12px;align-items:flex-start;background:#FFFFFF;border:1px solid #DCE8F7;border-radius:12px;padding:10px 12px}
.mar-ros-n{flex:none;width:28px;height:28px;border-radius:50%;background:#EAF4FF;box-shadow:0 0 0 1px #F0C64E;display:flex;align-items:center;justify-content:center;font-family:var(--mar-titre);color:var(--mar-bleu)}
.mar-myst-t b{font-family:var(--mar-titre);font-weight:400;font-size:1.08rem;color:var(--mar-bleu);display:block}
.mar-diz b{font-weight:700;color:var(--mar-bleu)}
.mar-myst-t small{display:block;color:#5B6475;font-size:.82rem;margin-top:2px}
.mar-ros-aide{font-size:.85rem;color:#5B6475;margin:0 0 10px}
.mar-ros-liste li{display:block!important;padding:0!important}
.mar-myst>summary{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;cursor:pointer;list-style:none}
.mar-myst>summary::-webkit-details-marker{display:none}
.mar-myst-t{flex:1;min-width:0}.mar-myst-ch{color:#2366E0;transition:transform .2s}.mar-myst[open] .mar-myst-ch{transform:rotate(180deg)}
.mar-diz{padding:0 14px 14px 52px;font-size:.95rem;line-height:1.6}
.mar-diz-annonce{margin:2px 0 10px}
.mar-diz-parole{background:#F6FAFF;border-left:3px solid #F0C64E;border-radius:8px;padding:10px 12px;margin-bottom:10px}
.mar-diz-k{font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#8A6A12;margin-bottom:4px}
.mar-diz-fruit{margin:0 0 10px}
.mar-diz-pr{border-top:1px solid #DCE8F7;padding:8px 0}.mar-diz-pr summary{cursor:pointer;font-family:var(--mar-titre);color:#2366E0;font-size:1.02rem}.mar-diz-pr p{margin-top:6px}
.mar-diz-ave{border-top:1px solid #DCE8F7;padding:10px 0}
.mar-cpt{margin-left:6px;color:#2366E0;font-weight:700;letter-spacing:0;text-transform:none}.mar-cpt.fini::after{content:" ✓"}
.mar-grains{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:6px 0 8px}
.mar-grain{width:22px;height:22px;flex:none;border-radius:50%;border:2px solid #8EC5FF;background:#fff;padding:0}
.mar-grain[aria-pressed=true]{background:#2366E0;border-color:#F0C64E}
.mar-grain-raz{border:2px solid #F0C64E;border-radius:999px;background:#fff;color:#2366E0;padding:1px 10px;font-weight:700}
.mar-ros-src{margin-top:12px;font-size:.72rem;color:#5B6475}
html.mar-sombre .mar-diz-parole{background:#0F1724}html.mar-sombre .mar-grain{background:#16213A}
@media (max-width:520px){.mar-diz{padding:0 10px 12px 12px}}
.mar-ros-com{margin-top:12px}.mar-ros-com>summary{cursor:pointer;font-weight:700;color:var(--mar-bleu)}
.mar-ros-etapes{margin:8px 0 8px 1.2rem;font-size:.92rem;line-height:1.55}.mar-ros-etapes li{margin:.25rem 0}
.mar-ros-pr{border-top:1px solid #DCE8F7;padding:8px 2px}.mar-ros-pr summary{cursor:pointer;font-family:var(--mar-titre);color:var(--mar-bleu);font-size:1.02rem}
.mar-ros-pr p{margin-top:6px;font-size:.93rem;line-height:1.6}
html.mar-sombre .mar-rosaire,html.mar-sombre .mar-ros-liste li{background:#16213A;border-color:#2a3446}
html.mar-sombre .mar-ros-t,html.mar-sombre .mar-myst-t b,html.mar-sombre .mar-ros-com>summary,html.mar-sombre .mar-ros-pr summary{color:#DCE6F4}
html.mar-sombre .mar-myst-t small{color:#AEB7C6}html.mar-sombre .mar-ros-choix button,html.mar-sombre .mar-ros-x{background:#16213A;color:#DCE6F4}
html.mar-sombre .mar-ros-choix button.on{background:#2366E0;color:#fff}
.mar-fete{margin-top:.3rem;font-family:var(--mar-titre);font-size:1.05rem;color:#8A6A12}
/* Cadre « Bonjour » : même contenu, habillage marial */
body.th-marial .acc-perso{background:var(--surface)!important;color:var(--ink)!important;border:2px solid #F0C64E;box-shadow:0 2px 8px rgba(35,102,224,.08)}
body.th-marial .acc-perso .salut{font-family:var(--mar-titre);font-weight:400!important;color:var(--mar-bleu)}
body.th-marial .acc-perso .eyebrow{color:#8A6A12!important}
body.th-marial .perso-bloc{background:#FFFFFF!important;border:1px solid #DCE8F7}
body.th-marial .acc-perso a{color:var(--mar-bleu)}
body.th-marial #persoLit{background:#F6FAFF!important;border-color:#8EC5FF}
body.th-marial .acc-perso .btn-voile{background:#fff!important;color:var(--mar-bleu)!important;border:2px solid #F0C64E}
body.th-marial .acc-perso .btn-clair{background:var(--mar-bleu)!important;color:#fff!important;box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--mar-or)}
body.th-marial .h2,body.th-marial h2.h2{font-family:var(--mar-titre);font-weight:400;color:var(--mar-bleu)}
@media (min-width:800px){
 .mar-tete{min-height:470px}
 .mar-hg{left:30px;top:24px}.mar-hd{right:40px;top:28px}
 .mar-logo{width:130px;height:130px}.mar-logo img{width:60px;height:60px}
 .mar-therese{width:118px}.mar-med{width:104px;height:134px}.mar-ruban{width:130px;height:26px;margin:-14px 0 0 -6px}
 .mar-lys{width:56px;height:180px;bottom:20px}.mar-lys.g{left:30px}.mar-lys.d{right:30px}
 .mar-coin{width:46px;height:46px}
 .mar-tete.sans-maison{min-height:250px}
 .mar-titre{left:180px;right:180px;top:58px}
 .mar-tete .mar-maison{height:78%}
 .mar-bas{display:grid;grid-template-columns:minmax(0,1fr);gap:0}
 .mar-bas .mar-angelus,.mar-bas .mar-temps{margin-top:12px}
 .mar-bas>:only-child{grid-column:1/-1}
 .mar-tu{min-height:150px;padding:16px}.mar-tu .n{font-size:1.35rem}
 /* 2. liturgie (60 %) et Bonjour (40 %) côte à côte */
 body.th-marial.mar-duo .mar-bas{grid-template-columns:minmax(0,3fr) minmax(0,2fr);column-gap:16px;align-items:start}
 body.th-marial.mar-duo .mar-bas>.mar-angelus{grid-column:1}
 body.th-marial.mar-duo #accPerso{grid-column:2;grid-row:1 / span 2;margin-top:12px!important}
 body.th-marial.mar-duo #accPerso .perso-large{grid-column:1/-1}
 /* 7. couronne plus grande */
 .mar-lit .mar-sym{width:62px;height:54px}
}
html.mar-sombre .mar-tete .mar-ciel{filter:brightness(.42) saturate(.8)}
html.mar-sombre .mar-tete .mar-maison{filter:brightness(.62) saturate(.8)}
html.mar-sombre .mar-titre .t{color:#E6ECF5}html.mar-sombre .mar-titre .s{color:#F0C64E}
html.mar-sombre .mar-tu{border-color:#26375A}
html.mar-sombre .mar-tu .pa{background:#1B2D4D;box-shadow:0 0 0 1px #26375A}
html.mar-sombre .mar-tu .l{color:#F0C64E}html.mar-sombre .mar-tu .d{color:#A9B8CF}
html.mar-sombre .mar-tu,html.mar-sombre .mar-tu .n{color:#DCE6F4}
html.mar-sombre .mar-angelus{background:#16213A;border-color:#2a3446}html.mar-sombre .mar-ouvrir{background:#2366E0;color:#fff;border-color:#F0C64E}html.mar-sombre .mar-priere{color:#DCE6F4}html.mar-sombre .mar-av{color:#A9B8CF}html.mar-sombre .mar-angelus summary{color:#DCE6F4}html.mar-sombre .mar-angelus summary small{color:#AEB7C6}
html.mar-sombre body.th-marial .acc-perso .salut{color:#DCE6F4}
html.mar-sombre body.th-marial .perso-bloc{background:#16213A!important;border-color:#26375A}
html.mar-sombre body.th-marial #persoLit{background:#1B2D4D!important}
html.mar-sombre body.th-marial .acc-perso .btn-voile{background:#16213A!important;color:#DCE6F4!important}
@media (min-width:800px){body .mar-tete{min-height:620px!important}body .mar-tete .mar-maison{height:73%!important;background-position:center 62%!important}body .mar-tete .mar-titre .s{font-size:1.15rem!important}body .mar-tete .mar-titre{top:96px!important;left:120px!important;right:120px!important}body .mar-tete .mar-titre .t{font-size:clamp(2rem,3.4vw,2.9rem)!important}.mar-tete{--sy:7%;--sx:78%;--hz:36%}body .mar-gloire .mar-colombe{width:64px!important;height:49px!important}body .mar-gloire .mar-soleil{width:230px!important;height:230px!important}body .mar-tete .mar-ciel::after{background:radial-gradient(ellipse 14% 5% at 12% 12%,rgba(255,255,255,.95),rgba(255,255,255,0) 70%),radial-gradient(ellipse 10% 3.5% at 20% 9%,rgba(255,255,255,.8),rgba(255,255,255,0) 70%),radial-gradient(ellipse 12% 4% at 46% 6%,rgba(255,250,235,.75),rgba(255,255,255,0) 70%),radial-gradient(ellipse 16% 4% at 60% 20%,rgba(255,244,214,.7),rgba(255,255,255,0) 70%)!important}} /* barre du haut EL4c : aube, du bleu ciel à l’or, soleil dans le coin droit */html body.th-marial header{background:radial-gradient(ellipse 22% 120% at 97% 0%,#FFFFFF 0,rgba(255,246,214,.85) 25%,rgba(255,236,170,0) 75%),repeating-conic-gradient(from 214deg at 97% 0%,rgba(255,255,255,.55) 0deg 1.4deg,rgba(255,255,255,0) 1.4deg 5.5deg),linear-gradient(90deg,#DCEAFF 0%,#EAF2FC 22%,#F7F3E8 52%,#FDE9B8 100%)!important;color:#1F2A3C;border-bottom:2px solid #F0C64E!important;box-shadow:0 2px 12px rgba(35,102,224,.08)}html body.th-marial header h1,html body.th-marial header .font-display{color:#2366E0!important}html body.th-marial header .italic{color:#8A6A12!important}html body.th-marial header .text-muted,html body.th-marial header .entete-adresse{color:#5B6475!important}html body.th-marial header [data-tab]{--tc:#2366E0!important;color:#2366E0!important}html body.th-marial header [data-tab][aria-selected=true]{box-shadow:inset 0 -3px 0 #F0C64E;background:rgba(35,102,224,.07)!important}html body.th-marial header .rech-btn,html body.th-marial header .btn,html body.th-marial header button:not([data-tab]):not([data-langue]){color:#2366E0!important;border-color:#F0C64E!important;background:#fff!important}html body.th-marial header #langues{background:#fff!important;border-color:#F0C64E!important}html body.th-marial header #langues button{color:#2366E0!important}html body.th-marial header #langues button[aria-pressed=true]{background:#2366E0!important;color:#fff!important}html body.th-marial header *{--hl:#E3DAC0}html body.th-marial header nav,html body.th-marial header .onglets{border-top:1px solid #E3DAC0}html body.th-marial header{border-bottom:0!important;position:relative}html body.th-marial header::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:2px;background:linear-gradient(90deg,rgba(240,198,78,0),#F0C64E 20%,#F0C64E 80%,rgba(240,198,78,0))}html body.th-marial header::before{content:"◆";position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);color:#D9AE3A;font-size:12px;line-height:16px;background:#F6FAFF;padding:0 8px;z-index:3}html body.th-marial header [data-tab][aria-selected=true]{background:#fff!important;border-radius:10px 10px 0 0;box-shadow:inset 0 -3px 0 #F0C64E,0 -1px 6px rgba(201,161,58,.15)}html body.th-marial header h1{text-shadow:0 1px 0 rgba(255,255,255,.8)}body .mar-gloire .mar-colombe{transform:translate(-50%,-50%) rotate(28deg)!important} .mar-tete .mar-ruban{display:none!important} @media print{.mar-tete,.mar-angelus,#accMarialTuiles{display:none!important}}
`;
    document.head.appendChild(s);
  }

  /* ---------- Rendu ---------- */
  function puceCouleur(l) {
    if (!l) return "";
    const p = palette(l), rang = l.fete ? (l.rang || "Fête") : "Férie";
    return `<span class="mar-coul" style="color:${p.t};background:${p.f};border:2px solid ${p.b}"><i style="background:${p.b}"></i>${e_(rang)} · ${e_(p.nom)}</span>`;
  }
  function enTete(conf, l) {
    const [c1, c2] = ciel(l, conf), orn = teinteOrnements(l, conf), petit = matchMedia("(max-width: 799px)").matches;
    let photo = (petit || (typeof LEGER !== "undefined" && LEGER)) ? "marial-maison6-t.webp" : "marial-maison6.webp";   /* v840 : -t, 57 Ko pour le téléphone et la 3G (-m reste pour les cartes de Noël) */
    try { if (conf.photo && typeof photoUrl === "function") photo = photoUrl(conf.photo); } catch (e) {}
    const imm = estImmaculee(l), pat = estPatronne();
    let fete = "";
    if (imm) fete = "Immaculée Conception";
    else if (pat) fete = "Solennité";
    else if (l && l.fete && /Solennité/i.test(l.rang || "")) fete = l.fete;
    const titre = (() => { try { const h = APPARENCE.hero && APPARENCE.hero.titre; return (h && (h[LANGUE] || h.fr)) || ""; } catch (e) { return ""; } })() || "Grand Séminaire de Théologie";
    const sous = (() => { try { const h = APPARENCE.hero && APPARENCE.hero.sous; return (h && (h[LANGUE] || h.fr)) || ""; } catch (e) { return ""; } })() || "Sainte Thérèse de l’Enfant-Jésus · Faliarivo";
    const devise = String(APPARENCE.devise || "").trim().replace(/^«\s*|\s*»$/g, "").replace(/[.\s]+$/, "");
    const ref = String(APPARENCE.devise_ref || "").trim().replace(/^[(\s]+|[)\s.]+$/g, "");
    const voile = Math.max(0, Math.min(80, Number(conf.voile) || 0)) / 100;
    return `<div class="mar-tete${pat ? " patronne" : ""}${conf.aquarelle ? "" : " sans-maison"}" role="img" aria-label="${e_(titre)} : la maison du Séminaire, sainte Thérèse et les lys">
      <div class="mar-ciel" style="background:linear-gradient(180deg,${c1} 0%,${c2} calc(var(--hz) - 28%),#FFF6E6 calc(var(--hz) - 6%),#FDEFC9 var(--hz),#F8F4EA calc(var(--hz) + 12%),#F6FAFF 100%)"></div>
      <div class="mar-ray"></div><div class="mar-gloire" aria-hidden="true"><div class="mar-soleil"></div><svg class="mar-colombe" viewBox="0 0 160 124" aria-hidden="true"><defs><linearGradient id="marCol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F4F7FB"/><stop offset="1" stop-color="#DCE4EF"/></linearGradient><linearGradient id="marAile" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E4EAF3"/><stop offset=".6" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFFDF2"/></linearGradient></defs><g fill="url(#marAile)"><path d="M74 60 C62 42 42 24 6 12 C16 22 20 26 25 30 C14 31 10 33 6 37 C19 38 27 40 33 43 C23 47 19 51 17 56 C33 53 50 55 70 66 Z"/><path d="M86 60 C98 42 118 24 154 12 C144 22 140 26 135 30 C146 31 150 33 154 37 C141 38 133 40 127 43 C137 47 141 51 143 56 C127 53 110 55 90 66 Z"/></g><g stroke="rgba(160,178,205,.45)" stroke-width=".8" fill="none" stroke-linecap="round"><path d="M25 30 C40 38 55 48 70 60"/><path d="M33 43 C46 48 58 54 70 63"/><path d="M135 30 C120 38 105 48 90 60"/><path d="M127 43 C114 48 102 54 90 63"/></g><path d="M72 46 C70 32 74 22 80 15 C86 22 90 32 88 46 Z" fill="url(#marAile)"/><ellipse cx="80" cy="66" rx="12.5" ry="23" fill="url(#marCol)"/><circle cx="80" cy="95" r="9.5" fill="url(#marCol)"/><path d="M77.5 103 L80 110 L82.5 103 Z" fill="#E9C46A"/></svg></div>
      <div class="mar-scint" aria-hidden="true">${[[14, 22, 0], [27, 9, 1.6], [70, 12, 3.1], [83, 28, .8], [44, 6, 2.3], [60, 30, 4], [33, 32, 3.6]].map(([x, y, d]) => `<svg style="left:${x}%;top:${y}%;animation-delay:${d}s" viewBox="-5 -5 10 10"><circle r="3.2" fill="#FFF6D8"/></svg>`).join("")}</div>
      ${conf.aquarelle ? `<div class="mar-maison" style="background-image:${voile ? `linear-gradient(rgba(246,250,255,${voile}),rgba(246,250,255,${voile})),` : ""}url('${e_(photo)}')${conf.photo ? ";filter:sepia(.25) saturate(.7) brightness(1.12) contrast(.9)" : ""}"></div>` : ""}
      ${conf.coins ? `<div class="mar-cadre">${coin("hg", orn)}${coin("hd", orn)}${coin("bg", orn)}${coin("bd", orn)}</div>` : ""}
      <div class="mar-hd">${therese(pat ? "1er octobre" : "Ste Thérèse")}</div>
      ${conf.lys ? `<svg class="mar-lys g" viewBox="0 0 46 150" aria-hidden="true"><use href="#marLys"/></svg><svg class="mar-lys d" viewBox="0 0 46 150" aria-hidden="true"><use href="#marLys"/></svg>` : ""}
      <div class="mar-titre">${pat ? `<div class="t mar-dv">Sainte Thérèse de l’Enfant-Jésus</div><div class="s">Patronne du Séminaire · 1<sup>er</sup> octobre</div>` : devise ? "" /* v864 : la devise n’est plus écrite en grand ici ; elle est dans le ruban sous le menu, sur toutes les pages (décision du 8 décembre) */ : `<div class="t">${e_(titre)}</div><div class="s">${e_(sous)}</div>`}${fete ? `<div class="f">${e_(fete)}</div>` : ""}</div>
    </div>`;
  }
  function nomTemps(l) {
    const t = l.temps || "";
    if (/Avent/.test(t)) return ["TEMPS DE", "L’Avent " + ["I", "II", "III", "IV"][semaineAvent(l) - 1], COUL.violette];
    if (/Carême/.test(t)) return ["TEMPS DU", "Carême", COUL.violette];
    if (/Semaine sainte/.test(t)) return ["LA", "Semaine sainte", COUL.rouge];
    if (/Triduum/.test(t)) return ["LE", "Triduum pascal", COUL[l.couleur] || COUL.violette];
    if (/Noël/.test(t)) return ["TEMPS DE", "Noël", COUL.blanche];
    if (/pascal/i.test(t)) return ["TEMPS", "Pascal", COUL.blanche];
    return ["TEMPS", "Ordinaire", COUL.verte];
  }
  /* v658 : une seule carte « Liturgie du jour » : bandeau pastel du temps (symbole, temps, saint, couleur, date),
     repères (Psautier, mystères, année) et boutons. Le bloc « Liturgie du jour » du cadre Bonjour se masque. */
  const ICL = {
    saint: '<path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5L12 14.5 7.5 16.8l.9-5L4.8 8.3l5-.7z"/>',
    lect: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
    office: '<path d="M12 3v3M5.6 5.6l2.1 2.1M18.4 5.6l-2.1 2.1"/><circle cx="12" cy="13" r="4"/><path d="M4 21h16"/>',
    rosaire: IC.rosaire
  };
  const ic = k => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICL[k]}</svg>`;
  function bandeTemps(conf, l) {
    if (!l) return "";
    const d = new Date(auj() + "T12:00:00"), [a, b] = nomTemps(l), p = palette(l), mar = p === LITP.marial, dim = d.getDay() === 0;
    const jour = d.toLocaleDateString("fr-FR", { weekday: "long" }), date = d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
    const titre = (l.fete || l.libelle || "").replace(/ de la (bienheureuse )?Vierge Marie$/i, "");
    const vraie = (COUL[l.couleur] || LITP.vert).nom, rang = l.fete ? (l.rang || "Fête") : dim ? (/Pâques|Pentecôte/.test(l.libelle || "") ? "Solennité" : "Dimanche") : "Férie";
    let rep = ""; try { rep = (typeof litReperes === "function" ? litReperes(auj(), l) : "").split(" · ").filter(x => !/^(\d|Temps|Avent|Carême|Noël)/.test(x)).join(" · "); } catch (e) {}
    let lec = "", off = "";
    try { lec = typeof lecturesUrl === "function" ? lecturesUrl(auj()) : ""; } catch (e) {}
    try { off = typeof officeUrl === "function" ? officeUrl(auj(), typeof officeMaintenant === "function" ? officeMaintenant() : "laudes") : ""; } catch (e) {}
    const etoiles = mar && conf.etoiles ? `<svg class="mar-bt-et" viewBox="0 0 60 16" aria-hidden="true">${[6, 20, 34, 48].map((x, i) => `<path transform="translate(${x} ${i % 2 ? 9 : 6}) scale(${i % 2 ? .8 : 1.1})" d="M0 -4 L1.1 -1.1 4 0 1.1 1.1 0 4 -1.1 1.1 -4 0 -1.1 -1.1Z" fill="${MAR_OR}"/>`).join("")}</svg>` : "";
    return `<section class="mar-lit" aria-label="Liturgie du jour">
      <div class="mar-temps" style="background:${p.f};border-color:${p.b};color:${p.t}">${etoiles}${conf.saisons ? symbole(l, p) : ""}
        <div class="mar-bt-g"><div class="a">${e_(a)} ${e_(b)}</div><div class="b">${e_(titre)}</div>
          <span class="mar-coul" style="color:${p.t};background:#FFFFFF;border:2px solid ${p.b}"><i style="background:${p.b}"></i>${e_(rang)} · ${e_(vraie)}</span></div>
        <div class="j"><b>${e_(jour.toUpperCase())}</b><span>${e_(date)}</span></div></div>
      <div class="mar-lit-bas"><p class="mar-lit-k">Liturgie du jour</p>${rep ? `<p class="mar-lit-rep">${e_(rep)}</p>` : ""}
        <div class="mar-lit-btns">
          <button type="button" class="mar-lb" data-mar-lit="saint">${ic("saint")}Saint du jour</button>
          ${lec ? `<a class="mar-lb" href="${e_(lec)}" target="_blank" rel="noopener">${ic("lect")}Lectures</a>` : ""}
          ${off ? `<a class="mar-lb" href="${e_(off)}" target="_blank" rel="noopener">${ic("office")}Prière du temps présent</a>` : ""}
          <button type="button" class="mar-lb" data-mar-lit="rosaire">${ic("rosaire")}Rosaire · ${e_(mysteresDuJour())}</button>
        </div></div>
    </section>`;
  }
  function tuilesHtml(conf) {
    const ids = conf.tuiles.filter(k => TUILES[k]).slice(0, 9);
    return `<h2 class="mar-sec">Prier et vivre aujourd’hui</h2><div class="mar-grille">${ids.map(k => {
      const t = TUILES[k]();
      return `<button type="button" class="mar-tu" data-mar-go="${e_(t.go)}"><span class="pa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.prieres}</svg></span><span class="l">${e_(t.l)}</span><span class="n">${e_(t.n)}</span><span class="d">${e_(t.d)}</span></button>`;
    }).join("")}</div><section id="marRosaire" class="mar-rosaire" hidden aria-label="Le Rosaire"></section>`;
  }

  /* Couleur liturgique à côté du saint du jour, dans le cadre « Bonjour » et dans « Aujourd’hui » ; « Bonne fête ». */
  function decorer() {
    if (!document.body.classList.contains("th-marial")) return;
    const l = lit(), conf = marConf();
    const pl = document.querySelector("#persoLit .font-semibold");
    if (pl && !pl.querySelector(".mar-coul")) pl.insertAdjacentHTML("beforeend", puceCouleur(l));
    sansEmojis(document.getElementById("accPerso")); sansEmojis(document.getElementById("accHeroBar")); sansEmojis(document.getElementById("accAujourdhui"));
    const ey = document.querySelector("#accPerso .eyebrow");
    if (ey && /(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d/i.test(ey.textContent || "") && document.querySelector(".mar-lit")) ey.style.display = "none";
    const sal = document.querySelector("#accPerso .salut");
    if (conf.fete && sal && !document.querySelector("#accPerso .mar-fete")) { const f = maFete(); f && sal.insertAdjacentHTML("afterend", `<p class="mar-fete">🎉 Bonne fête, ${e_(f)} !</p>`); }
  }
  document.addEventListener("click", ev => {
    if (!document.body.classList.contains("th-marial")) return;
    const b = ev.target.closest && ev.target.closest('[data-lit="prieres"]');
    if (b && /Rosaire|Rosario|Mystères|Misteri/.test(b.textContent || "") && document.getElementById("marRosaire")) { ev.preventDefault(); ev.stopPropagation(); ouvrirRosaire(); }
  }, true);
  const EMO = {
    "📅": '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    "🗓": '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    "✏": '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    "🔔": '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    "🎓": '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
    "❤": '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
    "📖": '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
    "✨": '<path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5L12 14.5 7.5 16.8l.9-5L4.8 8.3l5-.7z"/>',
    "🙏": '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
    "📚": '<path d="M5 4h3v16H5zM10 4h3v16h-3z"/><path d="M15 5l3-1 3 15-3 1z"/>',
    "📰": '<path d="M4 6h13v13H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
    "📢": '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
    "⏰": '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2"/>',
    "📍": '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'
  };
  const EMO_RE = /^\s*(\p{Extended_Pictographic})\uFE0F?\s*/u;
  function sansEmojis(racine) {
    if (!racine) return;
    racine.querySelectorAll("button,a,.eyebrow,p,span,h2,h3").forEach(el => {
      if (el.dataset.marEmo) return;
      const t = [...el.childNodes].find(n => !(n.nodeType === 3 && !n.textContent.trim()));
      if (!t || t.nodeType !== 3) return;
      const m = t.textContent.match(EMO_RE);
      if (m) {
        el.dataset.marEmo = "1";
        t.textContent = t.textContent.replace(EMO_RE, "");
        const d = EMO[m[1]];
        if (d) el.insertAdjacentHTML("afterbegin", `<svg class="mar-emo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`);
      }
    });
    racine.querySelectorAll(".salut").forEach(el => { const t = el.lastChild; if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/\s*(\p{Extended_Pictographic})\uFE0F?\s*$/u, ""); });
  }
  let OBS = null;
  function observer() {
    if (OBS) return;
    OBS = new MutationObserver(() => { clearTimeout(observer.t); observer.t = setTimeout(() => { const p = document.getElementById("accPerso"); document.body.classList.toggle("mar-duo", !!(p && !p.hidden)); decorer(); }, 30); });
    ["#accPerso"].forEach(s => { const x = document.querySelector(s); x && OBS.observe(x, { childList: true, attributes: true, attributeFilter: ["hidden"] }); });
  }

  function appel() {
    const h = document.getElementById("accHeroBar");
    if (!h || h.querySelector(".mar-appel")) return;
    h.insertAdjacentHTML("afterbegin", `<div class="mar-appel"><svg class="mar-appel-lys g" viewBox="0 0 46 150" aria-hidden="true"><use href="#marLys"/></svg><svg class="mar-appel-lys d" viewBox="0 0 46 150" aria-hidden="true"><use href="#marLys"/></svg><p class="mar-appel-t">« Me voici, envoyez-moi. »</p><p class="mar-appel-r">Is 6, 8 · Former les prêtres de demain</p></div>`);
  }
  window.marialRendre = function () {
    const p = document.getElementById("panel-accueil");
    if (!p || !document.body.classList.contains("th-marial")) return;
    style();
    const conf = marConf(), l = lit();
    document.body.classList.toggle("mar-carrousel", !!conf.carrousel);
    document.body.classList.toggle("mar-devise-tete", !estPatronne() && !!String(APPARENCE.devise || "").trim());
    document.body.classList.toggle("mar-leger", typeof LEGER !== "undefined" && !!LEGER);
    try { document.documentElement.classList.toggle("mar-sombre", typeof estSombre === "function" && estSombre()); } catch (e) {}
    if (!document.getElementById("marDefs")) { const d = document.createElement("div"); d.id = "marDefs"; d.innerHTML = DEFS; document.body.appendChild(d); }
    const cle = JSON.stringify([conf, auj(), l && l.libelle, l && l.couleur, heureAngelus(), matchMedia("(max-width: 799px)").matches, APPARENCE.logo || "", APPARENCE.hero || "", typeof LANGUE !== "undefined" ? LANGUE : ""]);
    let a = document.getElementById("accMarial");
    if (!a) { a = document.createElement("div"); a.id = "accMarial"; p.insertBefore(a, p.firstElementChild); }
    let tu = document.getElementById("accMarialTuiles");
    if (!tu) { tu = document.createElement("div"); tu.id = "accMarialTuiles"; const ref = document.getElementById("accAujourdhui") || document.getElementById("accPerso"); ref ? ref.after(tu) : p.appendChild(tu); }
    const perso = document.getElementById("accPerso");
    if (a.dataset.cle !== cle) {
      if (perso && a.contains(perso)) a.after(perso);
      a.dataset.cle = cle;
      a.innerHTML = enTete(conf, l) + `<div class="mar-bas">${bandeTemps(conf, l)}${conf.angelus && heureAngelus() ? angelusHtml(l) : ""}</div>`;
      tu.innerHTML = tuilesHtml(conf);
      tu.querySelectorAll("[data-mar-go]").forEach(b => b.addEventListener("click", () => allerTuile(b.dataset.marGo)));
      a.querySelectorAll("[data-mar-lit]").forEach(b => b.addEventListener("click", () => { try { b.dataset.marLit === "saint" ? ouvrirSaintDuJour() : ouvrirRosaire(); } catch (e) {} }));
      const duo = a.querySelector(".mar-bas");
      perso && duo && duo.appendChild(perso);
    }
    if (perso && !a.contains(perso)) { const duo = a.querySelector(".mar-bas"); duo && duo.appendChild(perso); }
    document.body.classList.toggle("mar-duo", !!(perso && !perso.hidden));
    appel(); observer(); decorer();
  };
  window.marialRetirer = function () {
    const perso = document.getElementById("accPerso"), m = document.getElementById("accMarial");
    perso && m && m.contains(perso) && m.after(perso);
    document.querySelectorAll(".mar-appel,.mar-emo").forEach(x => x.remove());
    ["accMarial", "accMarialTuiles"].forEach(i => { const x = document.getElementById(i); x && x.remove(); });
    document.querySelectorAll(".mar-coul,.mar-fete").forEach(x => x.remove());
    document.body.classList.remove("mar-carrousel");
    document.documentElement.classList.remove("mar-sombre");
  };
  /* L’Angélus apparaît et disparaît à l’heure, sans recharger la page. */
  setInterval(() => { try { if (document.body.classList.contains("th-marial") && typeof currentTab !== "undefined" && currentTab === "accueil") window.marialRendre(); } catch (e) {} }, 60000);
  /* Le petit ruban de la devise se place par rapport à la colonne du contenu (sous le menu), et non à toute la largeur :
     quand le menu de gauche « Mes raccourcis » est affiché, le contenu est décalé vers la droite.
     Le Père Préfet et le secrétariat peuvent le déplacer : double-clic (ou appui long sur téléphone) sur le ruban,
     on le fait glisser, puis « Enregistrer ». La position (décalage depuis le centre du contenu) est gardée dans les réglages
     (« devise_position ») et vaut pour tous les visiteurs. */
  let devPos = { dx: 0, dy: 0 }, devMode = null;
  const devGerant = () => { try { const p = state.profil; return !!p && p.type === "enseignant" && ["prefet", "secretariat"].some(r => p.role === r || (typeof aRole === "function" && aRole(r))); } catch (e) { return false; } };
  try { typeof reglageLire === "function" && reglageLire("devise_position").then(r => { const v = r && r.data && r.data.valeur; if (v && typeof v === "object") devPos = { dx: Number(v.dx) || 0, dy: Number(v.dy) || 0 }; }); } catch (e) {}
  const deviseCentrer = () => {
    try {
      const d = document.querySelector("header.sticky .entete-devise:not([hidden])");
      if (!d) return;
      const h = d.offsetParent || d.parentElement;
      const p = [...document.querySelectorAll("main section[role=tabpanel]")].find(x => !x.hidden && x.offsetParent);
      if (!h || !p || !document.body.classList.contains("th-marial")) { d.style.removeProperty("--devise-x"); d.style.removeProperty("--devise-y"); return; }
      const a = p.getBoundingClientRect(), b = h.getBoundingClientRect(), w = d.getBoundingClientRect().width;
      const pos = devMode || devPos, marge = Math.max(0, (b.width - w) / 2 - 8);
      const x = Math.max(-marge, Math.min(marge, Math.round((a.left + a.right) / 2 - (b.left + b.right) / 2 + pos.dx)));
      const y = Math.max(-24, Math.min(90, Math.round(pos.dy)));
      if (d.style.getPropertyValue("--devise-x") !== x + "px") d.style.setProperty("--devise-x", x + "px");
      if (d.style.getPropertyValue("--devise-y") !== y + "px") d.style.setProperty("--devise-y", y + "px");
      const t = devGerant() ? "Double-cliquez (ou appuyez longuement) pour déplacer le ruban" : "";
      if (!devMode && d.title !== t) d.title = t;
      if (!d.__dev) { d.__dev = 1; deviseBrancher(d); }
    } catch (e) {}
  };
  const deviseFin = (garder) => {
    const d = document.getElementById("enteteDevise"), bar = document.getElementById("deviseBarre");
    bar && bar.remove(); d && d.classList.remove("devise-deplace");
    if (garder && devMode) devPos = { dx: devMode.dx, dy: devMode.dy };
    devMode = null; deviseCentrer();
  };
  const deviseModeOuvrir = () => {
    if (devMode || !devGerant()) return;
    devMode = { dx: devPos.dx, dy: devPos.dy };
    const d = document.getElementById("enteteDevise"); d && d.classList.add("devise-deplace");
    document.body.insertAdjacentHTML("beforeend", '<div id="deviseBarre" class="devise-barre" role="toolbar" aria-label="Déplacer le ruban de la devise"><span>Faites glisser le ruban où vous voulez.</span><button type="button" class="btn btn-sm" data-dev="ok">Enregistrer</button><button type="button" class="btn btn-ghost btn-sm" data-dev="centre">Au centre</button><button type="button" class="btn btn-ghost btn-sm" data-dev="non">Annuler</button></div>');
    const bar = document.getElementById("deviseBarre");
    bar.querySelector('[data-dev="centre"]').addEventListener("click", () => { devMode.dx = 0; devMode.dy = 0; deviseCentrer(); });
    bar.querySelector('[data-dev="non"]').addEventListener("click", () => deviseFin(false));
    bar.querySelector('[data-dev="ok"]').addEventListener("click", async () => {
      const v = { dx: Math.round(devMode.dx), dy: Math.round(devMode.dy) };
      const { error: x } = await sb.from("reglages").upsert({ cle: "devise_position", valeur: v, modifie_le: new Date().toISOString() });
      if (x) { toast("Position non enregistrée", errText(x), "bad"); return; }
      deviseFin(true); toast("Ruban déplacé", "La nouvelle place vaut pour tous les visiteurs.");
    });
    deviseCentrer();
  };
  const deviseBrancher = (d) => {
    let dep = null, appui = 0;
    d.addEventListener("dblclick", (e) => { if (devGerant()) { e.preventDefault(); deviseModeOuvrir(); } });
    d.addEventListener("pointerdown", (e) => {
      if (!devMode) { if (e.pointerType !== "mouse" && devGerant()) appui = setTimeout(deviseModeOuvrir, 650); return; }
      e.preventDefault(); d.setPointerCapture && d.setPointerCapture(e.pointerId);
      dep = { x: e.clientX, y: e.clientY, dx: devMode.dx, dy: devMode.dy };
    });
    d.addEventListener("pointermove", (e) => {
      if (appui && !devMode) { clearTimeout(appui); appui = 0; }
      if (!devMode || !dep) return;
      devMode.dx = dep.dx + (e.clientX - dep.x); devMode.dy = dep.dy + (e.clientY - dep.y); deviseCentrer();
    });
    const lacher = () => { clearTimeout(appui); appui = 0; dep = null; };
    d.addEventListener("pointerup", lacher); d.addEventListener("pointercancel", lacher);
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && devMode) deviseFin(false); });
  window.addEventListener("resize", deviseCentrer);
  setInterval(deviseCentrer, 700);
  window.__M_marial = 1;
})();
