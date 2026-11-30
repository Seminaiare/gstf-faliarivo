/* GSTF : morceau « marial », chargé à la demande (v651).
   Thème « Marial 2027 (comme le billet) » : en-tête composé par les angles (logo étoilé en haut à gauche,
   sainte Thérèse en haut à droite, lys en bas, ornements dorés aux quatre coins), maison du Séminaire en aquarelle,
   temps liturgique et couleur du jour, Angélus (Regina Caeli au temps pascal), grandes fêtes, fête patronale de chacun,
   tuiles choisies dans Administration › Apparence. Le cadre « Bonjour » garde tout son contenu : seul son habillage change. */
(function () {
  const MAR_DEF = { lys: true, etoiles: true, coins: true, aquarelle: true, angelus: true, saisons: true, fete: true, carrousel: false, voile: 0,
    tuiles: ["prieres", "rosaire", "homelie", "agenda", "articles", "bibliotheque"], photo: "" };
  const MAR_BLEU = "#1B4C82", MAR_OR = "#B8912F";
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
  const COUL = {
    violette: { nom: "Violet", c: "#6B3FA0", doux: "#EFE7F8", encre: "#4E2D7A" },
    verte: { nom: "Vert", c: "#2E7D32", doux: "#E5F1E2", encre: "#1F5A23" },
    blanche: { nom: "Blanc", c: "#B8912F", doux: "#F8F0DA", encre: "#6E5212" },
    rouge: { nom: "Rouge", c: "#C21F32", doux: "#FBE9EA", encre: "#8E1626" },
    rose: { nom: "Rose", c: "#D46A93", doux: "#FBE8F0", encre: "#9A3A62" },
    noire: { nom: "Noir", c: "#424242", doux: "#ECECEC", encre: "#2A2A2A" }
  };
  const lit = () => { try { return liturgieDuJour(auj()); } catch (e) { return null; } };
  const estMariale = l => !!l && /\b(Marie|Vierge|Immacul|Notre-Dame|Mère de Dieu|Assomption|Annonciation|Visitation|Rosaire)\b/i.test(l.fete || "");
  const estImmaculee = l => /-12-08$/.test(auj()) || (!!l && /Immacul/i.test(l.fete || ""));
  const estPatronne = () => /-10-01$/.test(auj());

  /* Ciel de l’en-tête selon le temps (réglage « Couleurs du temps liturgique ») */
  function ciel(l, conf) {
    if (!conf.saisons || !l) return ["#DCE8F5", "#EAF1F9"];
    if (estImmaculee(l) || estMariale(l)) return ["#C9DCF2", "#E4EEF9"];
    const t = l.temps || "";
    if (/Avent/.test(t)) return ["#E3E1F0", "#EEEDF7"];
    if (/Carême|Semaine sainte|Triduum/.test(t)) return ["#E6E0EC", "#F1EDF3"];
    if (/Noël|pascal/i.test(t)) return ["#F4EBCF", "#FAF4E3"];
    return ["#DCE8F5", "#EAF1F9"];
  }
  const teinteOrnements = (l, conf) => {
    if (!conf.saisons || !l) return MAR_OR;
    const t = l.temps || "";
    if (/Avent|Carême/.test(t)) return "#8D6BB8";
    return MAR_OR;
  };

  /* Symbole du temps : couronne de l’Avent (bougies allumées selon la semaine), étoile de Noël, croix du Carême,
     cierge pascal, épi du temps ordinaire. */
  function semaineAvent(l) {
    const m = String(l && l.libelle || "").match(/(\d+)(?:re|e|er)?\s+(?:semaine|dimanche)/i);
    return Math.max(1, Math.min(4, m ? +m[1] : 1));
  }
  function symbole(l) {
    const t = l ? l.temps : "";
    if (/Avent/.test(t)) {
      const n = semaineAvent(l), cou = ["#9B79C9", "#9B79C9", "#E7A9C2", "#9B79C9"], x = [9, 19.5, 29, 38.5], y = [20, 16, 16, 20], hh = [14, 16, 16, 14];
      let b = "";
      for (let i = 0; i < 4; i++) {
        b += `<rect x="${x[i]}" y="${y[i]}" width="5" height="${hh[i]}" rx=".8" fill="${cou[i]}" stroke="#6B3FA0" stroke-width=".7"/>`;
        if (i < n) b += `<path d="M${x[i] + 2.5} ${y[i] - 9}c-2.4 3.2-2.4 5.6 0 6.6 2.4-1 2.4-3.4 0-6.6z" fill="#F2C14E" stroke="#D9932B" stroke-width=".5"/>`;
      }
      return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><ellipse cx="26" cy="36" rx="22" ry="7" fill="#E4EDD9" stroke="#7E9C5E" stroke-width="1.2"/>${b}<circle cx="26" cy="40" r="1.2" fill="#B23A48"/><circle cx="12" cy="37" r="1.1" fill="#B23A48"/><circle cx="40" cy="37" r="1.1" fill="#B23A48"/></svg>`;
    }
    if (/Noël/.test(t)) return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 3l3.2 9.6 10.1.1-8.1 6 3 9.7-8.2-5.9-8.2 5.9 3-9.7-8.1-6 10.1-.1z" fill="#F2C14E" stroke="#B8912F"/><path d="M26 28v14M20 42h12" stroke="#B8912F" stroke-width="1.4"/></svg>`;
    if (/Carême|Semaine sainte|Triduum/.test(t)) return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 4v38M15 15h22" stroke="#6B3FA0" stroke-width="3" stroke-linecap="round"/><path d="M8 42c6-3 30-3 36 0" stroke="#8E7A5A" stroke-width="1.2" fill="none"/></svg>`;
    if (/pascal/i.test(t)) return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><rect x="21" y="13" width="10" height="27" rx="1.2" fill="#FFFDF4" stroke="#B8912F"/><path d="M26 17v10M22.5 21h7" stroke="#C21F32" stroke-width="1.2"/><path d="M26 2c-3 4-3 7 0 8 3-1 3-4 0-8z" fill="#F2C14E" stroke="#D9932B" stroke-width=".6"/><path d="M15 42h22" stroke="#B8912F" stroke-width="1.4"/></svg>`;
    return `<svg class="mar-sym" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 44V8" stroke="#7E9C5E" stroke-width="1.4"/>${[10, 16, 22, 28].map(y => `<ellipse cx="22.5" cy="${y}" rx="3" ry="4.6" transform="rotate(-28 22.5 ${y})" fill="#D9B860"/><ellipse cx="29.5" cy="${y}" rx="3" ry="4.6" transform="rotate(28 29.5 ${y})" fill="#D9B860"/>`).join("")}<ellipse cx="26" cy="5.5" rx="2.6" ry="4" fill="#D9B860"/></svg>`;
  }

  /* ---------- Dessins : lys, coins, étoiles, ruban ---------- */
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="marOr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3C36A"/><stop offset=".35" stop-color="#B8912F"/><stop offset=".55" stop-color="#E9CF83"/><stop offset=".8" stop-color="#9C7524"/><stop offset="1" stop-color="#D4AF5A"/></linearGradient>
<g id="marLys"><path d="M23 150 C24 115 21 80 23 34" stroke="#7E9C5E" stroke-width="1.6" fill="none"/><path d="M23 120 C11 112 6 102 3 92 C13 99 20 107 23 116Z" fill="#A9C38A"/><path d="M23 96 C35 90 40 80 43 71 C33 77 26 85 23 92Z" fill="#A9C38A"/><path d="M23 70 C14 66 10 58 9 50 C16 56 21 61 23 67Z" fill="#B7CE9A"/><g fill="#FFFFFF" stroke="#CDBB8C" stroke-width=".7"><path d="M23 36 C13 31 5 21 2 8 C12 15 19 23 23 33Z"/><path d="M23 36 C33 31 41 21 44 8 C34 15 27 23 23 33Z"/><path d="M23 36 C19 24 20 11 23 1 C26 11 27 24 23 36Z"/></g><g stroke="#B08A2E" stroke-width=".6"><line x1="23" y1="31" x2="19" y2="16"/><line x1="23" y1="31" x2="27" y2="16"/></g><circle cx="19" cy="16" r="1.4" fill="#C9902A"/><circle cx="27" cy="16" r="1.4" fill="#C9902A"/><path d="M9 50 C5 44 4 38 5 33 C8 38 9 44 9 50Z" fill="#fff" stroke="#CDBB8C" stroke-width=".6"/></g>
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
    return `<div class="mar-logo"><svg viewBox="0 0 120 120" aria-hidden="true">${conf.etoiles ? couronne12() : ""}<circle cx="60" cy="66" r="30" fill="#fff" stroke="url(#marOr)" stroke-width="2"/><circle cx="60" cy="66" r="26.5" fill="none" stroke="#D2B25E" stroke-width=".6"/></svg><img src="${e_(src)}" alt="Logo du Grand Séminaire"></div>`;
  }
  const ruban = txt => `<svg class="mar-ruban" viewBox="0 0 30 6" aria-hidden="true"><path d="M0 1.3 L3 1.3 L2 3 L3 4.7 L0 4.7 Z" fill="#9C7524"/><path d="M30 1.3 L27 1.3 L28 3 L27 4.7 L30 4.7 Z" fill="#9C7524"/><path d="M2.4 .6 Q15 -.2 27.6 .6 L27.6 4.6 Q15 3.8 2.4 4.6 Z" fill="url(#marOr)" stroke="#8E6A1E" stroke-width=".15"/><text x="15" y="3.3" text-anchor="middle" font-family="'Noto Serif',Georgia,serif" font-weight="700" font-style="italic" font-size="${txt.length > 12 ? 2.1 : 2.7}" fill="#FFFDF6">${e_(txt)}</text></svg>`;
  const therese = (txt) => `<div class="mar-therese"><div class="mar-med"><svg viewBox="0 0 50 66" aria-hidden="true"><ellipse cx="25" cy="33" rx="24" ry="32" fill="#FFFDF6"/></svg><img src="sk-therese-marial.webp" alt="Sainte Thérèse de l’Enfant-Jésus"><svg viewBox="0 0 50 66" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.6" ry="31.6" fill="none" stroke="url(#marOr)" stroke-width="1.6"/><ellipse cx="25" cy="33" rx="21.2" ry="29.2" fill="none" stroke="#B8912F" stroke-width=".5"/></svg></div>${ruban(txt || "Ste Thérèse")}</div>`;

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
  const TUILES = {
    prieres: () => ({ l: "Office divin", n: "Prières", d: "Liturgie des Heures", go: "prieres" }),
    rosaire: () => ({ l: "Rosaire", n: "Mystères", d: MYST[new Date().getDay()], go: "prieres" }),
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
body.th-marial:not(.mar-carrousel) #accBandeau{display:none!important}
body.th-marial #accHeroBar>.min-w-0{display:none}
body.th-marial #accHeroBar{justify-content:center}
.mar-tete{position:relative;border-radius:16px;overflow:hidden;min-height:330px;isolation:isolate}
.mar-tete .mar-ciel{position:absolute;inset:0;z-index:-2}
.mar-tete .mar-ray{position:absolute;inset:0;z-index:-1;opacity:.55;background:repeating-conic-gradient(from 0deg at 50% -30%,rgba(184,145,47,.10) 0deg 4deg,transparent 4deg 11deg,rgba(27,76,130,.05) 11deg 14deg,transparent 14deg 22deg);-webkit-mask-image:linear-gradient(180deg,#000,transparent 60%);mask-image:linear-gradient(180deg,#000,transparent 60%)}
.mar-tete .mar-maison{position:absolute;left:0;right:0;bottom:0;height:62%;z-index:-1;background-repeat:no-repeat;background-position:center 85%;background-size:cover;-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.55) 22%,#000 45%);mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.55) 22%,#000 45%)}
.mar-tete .mar-cadre{position:absolute;inset:0;border:1.5px solid #CFAE5C;border-radius:16px;outline:1px solid #E4D2A0;outline-offset:-7px;pointer-events:none}
.mar-coin{position:absolute;width:34px;height:34px}
.mar-coin.hg{left:6px;top:6px}.mar-coin.hd{right:6px;top:6px;transform:scaleX(-1)}.mar-coin.bg{left:6px;bottom:6px;transform:scaleY(-1)}.mar-coin.bd{right:6px;bottom:6px;transform:scale(-1,-1)}
.mar-hg{position:absolute;left:12px;top:14px}.mar-hd{position:absolute;right:18px;top:18px}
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
.mar-titre .s{font-family:var(--mar-titre);font-size:clamp(.72rem,3vw,1.05rem);color:#8A6A1E;margin-top:6px;letter-spacing:.02em}
.mar-titre .f{display:inline-block;white-space:nowrap;margin-top:8px;font-size:clamp(.62rem,2.6vw,.8rem);font-weight:700;letter-spacing:.08em;color:#fff;background:var(--mar-bleu);border-radius:999px;padding:3px 12px;box-shadow:0 0 0 2px #FFFDF9,0 0 0 3px var(--mar-or)}
.mar-tete.sans-maison{min-height:200px}
.mar-tete.patronne .mar-med{filter:drop-shadow(0 0 10px rgba(226,192,106,.9))}
.mar-temps{display:flex;align-items:center;gap:12px;margin-top:12px;padding:10px 16px;border:1px solid #E6D6AA;border-radius:14px;background:var(--surface)}
.mar-sym{width:50px;height:44px;flex:none}
.mar-temps .a{font-family:var(--mar-titre);font-size:.9rem;letter-spacing:.06em;color:var(--mar-bleu)}
.mar-temps .b{font-family:var(--mar-titre);font-size:1.45rem;line-height:1.1;color:var(--mar-bleu)}
.mar-temps .lit{display:block;width:90px;height:3px;border-radius:2px;margin-top:5px}
.mar-temps .j{margin-left:auto;text-align:right;font-family:var(--mar-titre);line-height:1.15;color:var(--mar-bleu)}
.mar-temps .j b{font-weight:400;font-size:.85rem;letter-spacing:.06em;display:block}.mar-temps .j span{font-size:1.15rem;display:block;white-space:nowrap}
.mar-coul{display:inline-flex;align-items:center;gap:5px;font-size:.68rem;font-weight:700;letter-spacing:.06em;border-radius:999px;padding:2px 8px 2px 5px;vertical-align:2px;margin-left:6px;text-transform:uppercase}
.mar-coul i{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px currentColor}
.mar-angelus{margin-top:12px;border:1px solid #CFDCEC;border-radius:14px;background:linear-gradient(180deg,#F1F6FC,#FFFFFF);overflow:hidden}
.mar-angelus summary{display:flex;align-items:center;gap:12px;padding:12px 16px;cursor:pointer;list-style:none;color:var(--mar-bleu)}
.mar-angelus summary::-webkit-details-marker{display:none}
.mar-angelus summary b{font-family:var(--mar-titre);font-weight:400;font-size:1.15rem;display:block}
.mar-angelus summary small{display:block;color:#5A564E;font-size:.8rem}
.mar-cloche{font-size:1.4rem}.mar-ouvrir{margin-left:auto;white-space:nowrap;flex:none;font-weight:700;font-size:.85rem;border:1px solid #D9BE74;border-radius:999px;padding:5px 12px;background:#fff}
.mar-priere{padding:4px 18px 16px;font-size:.95rem;line-height:1.6;color:var(--ink)}
.mar-priere p{margin-top:.6rem}.mar-av{font-style:italic;color:#4A463F}
.mar-sec{display:flex;align-items:center;gap:10px;margin:4px 4px 12px;font-family:var(--mar-titre);font-size:1rem;color:#8A6A1E;letter-spacing:.08em;text-transform:uppercase}
.mar-sec::before,.mar-sec::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,#D2B25E)}
.mar-sec::after{background:linear-gradient(90deg,#D2B25E,transparent)}
.mar-grille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.mar-tu{display:flex;flex-direction:column;align-items:flex-start;text-align:left;background:var(--surface);border:1px solid #F0E5C9;border-radius:16px;padding:12px 11px;min-height:126px;box-shadow:0 2px 6px rgba(150,120,50,.08);color:var(--mar-bleu);cursor:pointer}
.mar-tu:hover{border-color:#D9BE74}
.mar-tu .pa{width:36px;height:36px;border-radius:50%;background:#FBF4E2;box-shadow:0 0 0 1px #EBDDB4;display:flex;align-items:center;justify-content:center;margin-bottom:7px;color:var(--mar-or)}
.mar-tu .pa svg{width:20px;height:20px}
.mar-tu .l{font-size:.66rem;font-weight:700;letter-spacing:.03em;color:#7A5A12;text-transform:uppercase}
.mar-tu .n{font-family:var(--mar-titre);font-size:1.1rem;margin:3px 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mar-tu .d{font-size:.75rem;letter-spacing:.05em;color:#4A463F;text-transform:uppercase}
.mar-fete{margin-top:.3rem;font-family:var(--mar-titre);font-size:1.05rem;color:#8A6A1E}
/* Cadre « Bonjour » : même contenu, habillage marial */
body.th-marial .acc-perso{background:var(--surface)!important;color:var(--ink)!important;border:1px solid #EBDDB4;box-shadow:0 2px 8px rgba(150,120,50,.10)}
body.th-marial .acc-perso .salut{font-family:var(--mar-titre);font-weight:400!important;color:var(--mar-bleu)}
body.th-marial .acc-perso .eyebrow{color:#7A5A12!important}
body.th-marial .perso-bloc{background:#FFFDF8!important;border:1px solid #F0E5C9}
body.th-marial #persoLit{background:#F9F0DA!important;border-color:#E4D3A6}
body.th-marial .acc-perso .btn-voile{background:#fff!important;color:var(--mar-bleu)!important;border:1px solid #D9BE74}
body.th-marial .acc-perso .btn-clair{background:var(--mar-bleu)!important;color:#fff!important;box-shadow:0 0 0 2px var(--surface),0 0 0 3px var(--mar-or)}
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
 .mar-bas{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
 .mar-bas .mar-angelus,.mar-bas .mar-temps{margin-top:12px}
 .mar-tu{min-height:150px;padding:16px}.mar-tu .n{font-size:1.35rem}
}
html.mar-sombre .mar-tete .mar-ciel{filter:brightness(.42) saturate(.8)}
html.mar-sombre .mar-tete .mar-maison{filter:brightness(.62) saturate(.8)}
html.mar-sombre .mar-titre .t{color:#E6ECF5}html.mar-sombre .mar-titre .s{color:#E2C06A}
html.mar-sombre .mar-tu,html.mar-sombre .mar-temps,html.mar-sombre body.th-marial .acc-perso{border-color:#3a3426}
html.mar-sombre .mar-tu .pa{background:#2a2414;box-shadow:0 0 0 1px #4a3f22}
html.mar-sombre .mar-tu .l{color:#E2C06A}html.mar-sombre .mar-tu .d{color:#C9C3B4}
html.mar-sombre .mar-tu,html.mar-sombre .mar-tu .n,html.mar-sombre .mar-temps .a,html.mar-sombre .mar-temps .b,html.mar-sombre .mar-temps .j{color:#DCE6F4}
html.mar-sombre .mar-angelus{background:#17202e;border-color:#2a3446}html.mar-sombre .mar-ouvrir{background:#1B4C82;color:#fff;border-color:#B8912F}html.mar-sombre .mar-priere{color:#DCE6F4}html.mar-sombre .mar-av{color:#C9C3B4}html.mar-sombre .mar-angelus summary{color:#DCE6F4}html.mar-sombre .mar-angelus summary small{color:#AEB7C6}
html.mar-sombre body.th-marial .acc-perso .salut{color:#DCE6F4}
html.mar-sombre body.th-marial .perso-bloc{background:#1c1a14!important;border-color:#3a3426}
html.mar-sombre body.th-marial #persoLit{background:#2a2414!important}
html.mar-sombre body.th-marial .acc-perso .btn-voile{background:#1f1d24!important;color:#DCE6F4!important}
@media print{.mar-tete,.mar-angelus,#accMarialTuiles{display:none!important}}
`;
    document.head.appendChild(s);
  }

  /* ---------- Rendu ---------- */
  function puceCouleur(l) {
    if (!l) return "";
    const c = COUL[l.couleur] || COUL.verte;
    const rang = l.fete ? (l.rang || "Fête") : "Férie";
    return `<span class="mar-coul" style="color:${c.encre};background:${c.doux};border:1px solid ${c.c}55"><i style="background:${c.c};color:${c.c}"></i>${e_(rang)} · ${c.nom}</span>`;
  }
  function enTete(conf, l) {
    const [c1, c2] = ciel(l, conf), orn = teinteOrnements(l, conf), petit = matchMedia("(max-width: 799px)").matches;
    let photo = (petit || (typeof LEGER !== "undefined" && LEGER)) ? "marial-maison-m.webp" : "marial-maison.webp";
    try { if (conf.photo && typeof photoUrl === "function") photo = photoUrl(conf.photo); } catch (e) {}
    const imm = estImmaculee(l), pat = estPatronne();
    let fete = "";
    if (imm) fete = "Immaculée Conception";
    else if (pat) fete = "Solennité";
    else if (l && l.fete && /Solennité/i.test(l.rang || "")) fete = l.fete;
    const titre = (() => { try { const h = APPARENCE.hero && APPARENCE.hero.titre; return (h && (h[LANGUE] || h.fr)) || ""; } catch (e) { return ""; } })() || "Grand Séminaire de Théologie";
    const sous = (() => { try { const h = APPARENCE.hero && APPARENCE.hero.sous; return (h && (h[LANGUE] || h.fr)) || ""; } catch (e) { return ""; } })() || "Sainte Thérèse de l’Enfant-Jésus · Faliarivo";
    const devise = String(APPARENCE.devise || "").trim().replace(/^«\s*|\s*»$/g, "").replace(/[.\s]+$/, "");
    const ref = [String(APPARENCE.devise_ref || "").trim().replace(/^[(\s]+|[)\s.]+$/g, ""), String(APPARENCE.devise_titre || "").trim()].filter(Boolean).join(" · ");
    const voile = Math.max(0, Math.min(80, Number(conf.voile) || 0)) / 100;
    return `<div class="mar-tete${pat ? " patronne" : ""}${conf.aquarelle ? "" : " sans-maison"}" role="img" aria-label="${e_(titre)} : la maison du Séminaire, sainte Thérèse et les lys">
      <div class="mar-ciel" style="background:linear-gradient(180deg,${c1} 0%,${c2} 34%,#FFFDF9 78%)"></div>
      <div class="mar-ray"></div>
      ${conf.aquarelle ? `<div class="mar-maison" style="background-image:${voile ? `linear-gradient(rgba(255,253,249,${voile}),rgba(255,253,249,${voile})),` : ""}url('${e_(photo)}')${conf.photo ? ";filter:sepia(.25) saturate(.7) brightness(1.12) contrast(.9)" : ""}"></div>` : ""}
      ${conf.coins ? `<div class="mar-cadre">${coin("hg", orn)}${coin("hd", orn)}${coin("bg", orn)}${coin("bd", orn)}</div>` : ""}
      <div class="mar-hg">${logoHtml(conf)}</div>
      <div class="mar-hd">${therese(pat ? "1er octobre" : "Ste Thérèse")}</div>
      ${conf.lys ? `<svg class="mar-lys g" viewBox="0 0 46 150" aria-hidden="true"><use href="#marLys"/></svg><svg class="mar-lys d" viewBox="0 0 46 150" aria-hidden="true"><use href="#marLys"/></svg>` : ""}
      <div class="mar-titre">${pat ? `<div class="t mar-dv">Sainte Thérèse de l’Enfant-Jésus</div><div class="s">Patronne du Séminaire · 1<sup>er</sup> octobre</div>` : devise ? `<div class="t mar-dv">« ${e_(devise)} »</div><div class="s">${e_(ref)}</div>` : `<div class="t">${e_(titre)}</div><div class="s">${e_(sous)}</div>`}${fete ? `<div class="f">${e_(fete)}</div>` : ""}</div>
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
  function bandeTemps(conf, l) {
    if (!l) return "";
    const d = new Date(auj() + "T12:00:00"), [a, b, c] = nomTemps(l);
    const jour = d.toLocaleDateString("fr-FR", { weekday: "long" }), date = d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
    return `<div class="mar-temps">${conf.saisons ? symbole(l) : ""}<div><div class="a">${e_(a)}</div><div class="b">${e_(b)}</div><span class="lit" style="background:${c.c}"></span></div>
      <div class="j"><b>${e_(jour.toUpperCase())}</b><span>${e_(date)}</span></div></div>`;
  }
  function tuilesHtml(conf) {
    const ids = conf.tuiles.filter(k => TUILES[k]).slice(0, 9);
    return `<div class="mar-sec">◆ Prier et vivre aujourd’hui ◆</div><div class="mar-grille">${ids.map(k => {
      const t = TUILES[k]();
      return `<button type="button" class="mar-tu" data-mar-go="${e_(t.go)}"><span class="pa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.prieres}</svg></span><span class="l">${e_(t.l)}</span><span class="n">${e_(t.n)}</span><span class="d">${e_(t.d)}</span></button>`;
    }).join("")}</div>`;
  }

  /* Couleur liturgique à côté du saint du jour, dans le cadre « Bonjour » et dans « Aujourd’hui » ; « Bonne fête ». */
  function decorer() {
    if (!document.body.classList.contains("th-marial")) return;
    const l = lit(), conf = marConf();
    const pl = document.querySelector("#persoLit .font-semibold");
    if (pl && !pl.querySelector(".mar-coul")) pl.insertAdjacentHTML("beforeend", puceCouleur(l));
    const sal = document.querySelector("#accPerso .salut");
    if (conf.fete && sal && !document.querySelector("#accPerso .mar-fete")) { const f = maFete(); f && sal.insertAdjacentHTML("afterend", `<p class="mar-fete">🎉 Bonne fête, ${e_(f)} !</p>`); }
  }
  let OBS = null;
  function observer() {
    if (OBS) return;
    OBS = new MutationObserver(() => { clearTimeout(observer.t); observer.t = setTimeout(decorer, 30); });
    ["#accPerso"].forEach(s => { const x = document.querySelector(s); x && OBS.observe(x, { childList: true }); });
  }

  window.marialRendre = function () {
    const p = document.getElementById("panel-accueil");
    if (!p || !document.body.classList.contains("th-marial")) return;
    style();
    const conf = marConf(), l = lit();
    document.body.classList.toggle("mar-carrousel", !!conf.carrousel);
    try { document.documentElement.classList.toggle("mar-sombre", typeof estSombre === "function" && estSombre()); } catch (e) {}
    if (!document.getElementById("marDefs")) { const d = document.createElement("div"); d.id = "marDefs"; d.innerHTML = DEFS; document.body.appendChild(d); }
    const cle = JSON.stringify([conf, auj(), l && l.libelle, l && l.couleur, heureAngelus(), matchMedia("(max-width: 799px)").matches, APPARENCE.logo || "", APPARENCE.hero || "", typeof LANGUE !== "undefined" ? LANGUE : ""]);
    let a = document.getElementById("accMarial");
    if (!a) { a = document.createElement("div"); a.id = "accMarial"; p.insertBefore(a, p.firstElementChild); }
    let tu = document.getElementById("accMarialTuiles");
    if (!tu) { tu = document.createElement("div"); tu.id = "accMarialTuiles"; const ref = document.getElementById("accAujourdhui") || document.getElementById("accPerso"); ref ? ref.after(tu) : p.appendChild(tu); }
    if (a.dataset.cle !== cle) {
      a.dataset.cle = cle;
      a.innerHTML = enTete(conf, l) + `<div class="mar-bas">${bandeTemps(conf, l)}${conf.angelus && heureAngelus() ? angelusHtml(l) : ""}</div>`;
      tu.innerHTML = tuilesHtml(conf);
      tu.querySelectorAll("[data-mar-go]").forEach(b => b.addEventListener("click", () => allerTuile(b.dataset.marGo)));
    }
    observer(); decorer();
  };
  window.marialRetirer = function () {
    ["accMarial", "accMarialTuiles"].forEach(i => { const x = document.getElementById(i); x && x.remove(); });
    document.querySelectorAll(".mar-coul,.mar-fete").forEach(x => x.remove());
    document.body.classList.remove("mar-carrousel");
    document.documentElement.classList.remove("mar-sombre");
  };
  /* L’Angélus apparaît et disparaît à l’heure, sans recharger la page. */
  setInterval(() => { try { if (document.body.classList.contains("th-marial") && typeof currentTab !== "undefined" && currentTab === "accueil") window.marialRendre(); } catch (e) {} }, 60000);
  window.__M_marial = 1;
})();
