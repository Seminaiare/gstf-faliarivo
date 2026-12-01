/* GSTF : morceau « references » (v687), chargé à la demande.
   Un seul moteur pour les références, celui du « ✍️ Correcteur de bibliographie » (app.js :
   analyserRef, refTexte, manquesRef, cleRef) :
   - GSTF_REF.word(...) : un vrai fichier Word (.docx) aux normes du GSTF (Times New Roman,
     petites capitales, italique, tiret et retrait en bibliographie) ;
   - GSTF_REF.rapport(R) : le rapport sur le Word d'un mémoire (notes de bas de page, notes et
     bibliographie, références bibliques, sigles), pour le Master II. */
(() => {
  const LIB_DOCX = "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
  const echap = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- 1. HTML d'une référence → morceaux Word (italique, petites capitales) ---------- */
  function morceaux(html) {
    const out = [];
    const d = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstChild;
    const marche = (n, st) => {
      if (n.nodeType === 3) { if (n.nodeValue) out.push({ t: n.nodeValue, ...st }); return; }
      if (n.nodeType !== 1) return;
      const s2 = { ...st };
      const tag = n.tagName.toLowerCase(), style = (n.getAttribute("style") || "").toLowerCase();
      if (tag === "i" || tag === "em" || /italic/.test(style)) s2.i = true;
      if (tag === "b" || tag === "strong") s2.b = true;
      if (/small-caps/.test(style)) s2.pc = true;
      if (tag === "br") { out.push({ t: "\n", ...st }); return; }
      n.childNodes.forEach((c) => marche(c, s2));
    };
    d && d.childNodes.forEach((c) => marche(c, {}));
    return out;
  }

  /* ---------- 2. Télécharger en Word ---------- */
  /* lignes : [{titre:"1. Bible et Tradition"} | {html:"…"}] ; mode : "notes" | "biblio" */
  async function word(lignes, mode, nomFichier) {
    await chargerScript(LIB_DOCX);
    const D = window.docx;
    if (!D) throw new Error("Le module Word ne s’est pas chargé : vérifiez la connexion.");
    const taille = mode === "notes" ? 20 : 24; // demi-points : 10 pt pour les notes, 12 pt pour la bibliographie
    const run = (m) => new D.TextRun({ text: m.t, italics: !!m.i, bold: !!m.b, smallCaps: !!m.pc, font: "Times New Roman", size: taille });
    let n = 0;
    const paras = [new D.Paragraph({ children: [new D.TextRun({ text: mode === "notes" ? "Notes de bas de page" : "Bibliographie", bold: true, font: "Times New Roman", size: 28 })], spacing: { after: 240 } })];
    lignes.forEach((l) => {
      if (l.titre) { paras.push(new D.Paragraph({ children: [new D.TextRun({ text: l.titre, bold: true, font: "Times New Roman", size: 24 })], spacing: { before: 240, after: 120 } })); return; }
      const ms = morceaux(l.html);
      if (mode === "notes") { n++; ms.unshift({ t: n + ". " }); }
      paras.push(new D.Paragraph({
        children: ms.map(run),
        spacing: { after: mode === "notes" ? 60 : 120, line: 240 },
        alignment: D.AlignmentType.JUSTIFIED,
        indent: mode === "notes" ? undefined : { left: 567, hanging: 567 }, // 1 cm : deuxième ligne en retrait (comme la mise aux normes du mémoire)
      }));
    });
    const doc = new D.Document({
      creator: "Grand Séminaire de Théologie de Faliarivo",
      styles: { default: { document: { run: { font: "Times New Roman", size: taille } } } },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { left: 1984, right: 1417, top: 1417, bottom: 1134 } } }, children: paras }],
    });
    const blob = await D.Packer.toBlob(doc);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nomFichier || (mode === "notes" ? "Notes_GSTF.docx" : "Bibliographie_GSTF.docx");
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  /* depuis le résultat du correcteur (la version modifiée par l'étudiant est celle qui est prise) */
  function wordDepuis(box, mode) {
    if (!box) return Promise.resolve();
    const lignes = [];
    box.querySelectorAll(":scope > p.font-semibold, .ref-txt").forEach((u) => {
      u.classList.contains("ref-txt") ? lignes.push({ html: u.innerHTML }) : lignes.push({ titre: u.textContent.trim() });
    });
    return word(lignes, mode);
  }

  /* ---------- 3. Bible : nombre de chapitres de chaque livre (Bible de Jérusalem) ---------- */
  const BIBLE = { Gn: 50, Ex: 40, Lv: 27, Nb: 36, Dt: 34, Jos: 24, Jg: 21, Rt: 4, "1 S": 31, "2 S": 24, "1 R": 22, "2 R": 25, "1 Ch": 29, "2 Ch": 36, Esd: 10, Ne: 13, Tb: 14, Jdt: 16, Est: 10, "1 M": 16, "2 M": 15, Jb: 42, Ps: 150, Pr: 31, Qo: 12, Ct: 8, Sg: 19, Si: 51, Is: 66, Jr: 52, Lm: 5, Ba: 6, Ez: 48, Dn: 14, Os: 14, Jl: 4, Am: 9, Ab: 1, Jon: 4, Mi: 7, Na: 3, Ha: 3, So: 3, Ag: 2, Za: 14, Ml: 3, Mt: 28, Mc: 16, Lc: 24, Jn: 21, Ac: 28, Rm: 16, "1 Co": 16, "2 Co": 13, Ga: 6, Ep: 6, Ph: 4, Col: 4, "1 Th": 5, "2 Th": 3, "1 Tm": 6, "2 Tm": 4, Tt: 3, Phm: 1, He: 13, Jc: 5, "1 P": 5, "2 P": 3, "1 Jn": 5, "2 Jn": 1, "3 Jn": 1, Jude: 1, Ap: 22 };
  const LIVRES = Object.keys(BIBLE).sort((a, b) => b.length - a.length).map((k) => k.replace(" ", "\\s?"));
  const RX_BIB = new RegExp(`(?:^|[\\s(;])((?:${LIVRES.join("|")}))\\s?(\\d{1,3})\\s?,\\s?(\\d{1,3})`, "g");
  function bibleErreurs(textes) {
    const out = [], vus = new Set();
    textes.forEach((t) => {
      for (const m of t.matchAll(RX_BIB)) {
        const livre = m[1].replace(/^(\d)\s?/, "$1 "), ch = Number(m[2]), max = BIBLE[livre];
        if (!max || max === 1) continue; // livre d'un seul chapitre : « Phm 10 » est un verset
        const ref = `${livre} ${m[2]}, ${m[3]}`;
        if (ch > max && !vus.has(ref)) { vus.add(ref); out.push(`${ref} : le livre ${livre} n’a que ${max} chapitres`); }
      }
    });
    return out;
  }

  /* ---------- 4. Sigles : ceux qui sont employés, pour la « Liste des sigles » ---------- */
  const SIGLES = { AAS: "Acta Apostolicae Sedis", AG: "Ad gentes", AL: "Amoris laetitia", CA: "Centesimus annus", CCEO: "Code des canons des Églises orientales", CEC: "Catéchisme de l’Église catholique", CIC: "Code de droit canonique", ChL: "Christifideles laici", CL: "Christifideles laici", CV: "Christus vivit", DCE: "Deus caritas est", DH: "Dignitatis humanae", DV: "Dei Verbum", DzH: "H. Denzinger, Symboles et définitions de la foi catholique", EG: "Evangelii gaudium", EN: "Evangelii nuntiandi", FR: "Fides et ratio", FT: "Fratelli tutti", GS: "Gaudium et spes", LG: "Lumen gentium", LS: "Laudato si’", NA: "Nostra aetate", OT: "Optatam totius", PDV: "Pastores dabo vobis", PG: "Patrologie grecque (Migne)", PL: "Patrologie latine (Migne)", PO: "Presbyterorum ordinis", RM: "Redemptoris missio", SC: "Sacrosanctum concilium", SCh: "Sources chrétiennes", SRS: "Sollicitudo rei socialis", UR: "Unitatis redintegratio", VD: "Verbum Domini", VS: "Veritatis splendor" };
  function siglesEmployes(textes) {
    const tout = textes.join("\n"), trouves = new Map();
    Object.keys(SIGLES).forEach((s) => { const m = tout.match(new RegExp(`(?:^|[\\s(;])${s}\\s?\\d`, "g")); if (m) trouves.set(s, m.length); });
    return [...trouves.keys()].sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" })).map((s) => [s, SIGLES[s], trouves.get(s)]);
  }

  /* ---------- 5. Rapport sur le Word d'un mémoire ---------- */
  function rapport(R) {
    const texte = (runs) => (runs || []).map((r) => (r.note ? "" : r.x || "")).join("").replace(/\s+/g, " ").trim();
    const notes = [];
    R.blocs.forEach((b) => (b.runs || []).forEach((r) => { if (r.note) notes.push(texte(r.note)); }));
    const paras = R.blocs.filter((b) => b.runs).map((b) => ({ t: texte(b.runs), h: b.t === "h" }));

    /* a. chaque note, avec la logique du correcteur (1re citation complète, Ibid., forme brève) */
    const pbNotes = [], vus = new Map(); let prec = null;
    notes.forEach((t, k) => {
      if (!t || t.length < 6) return;
      const morceauxRef = t.split(/\s*;\s*(?=\p{Lu}|\d|[«“])/u).filter((x) => x.length > 5);
      const estRef = /(^|[\s,])pp?\.\s*\d|\bibid\b|\b(1[5-9]|20)\d\d\b|[«“]|;\s*(SCh|PG|PL)\s*\d/i.test(t);
      if (!estRef) { prec = null; return; } // note de commentaire, sans référence
      morceauxRef.slice(0, 1).forEach((x) => {
        const r = analyserRef(x);
        if (r.ibid) { if (!prec) pbNotes.push([k + 1, "« Ibid. » sans référence juste avant"]); return; }
        if (r.type === "pere" || r.type === "web") { prec = r; vus.set(cleRef(r), r); return; }
        if (!r.titre) return;
        const c = cleRef(r);
        if (prec && cleRef(prec) === c) pbNotes.push([k + 1, `même ouvrage que la note précédente : écrire « Ibid.${r.page ? ", p. " + r.page : ""} »`]);
        else if (!vus.has(c)) {
          const m = manquesRef(r, "notes").filter((x) => x !== "auteur" || !r.aut.length);
          if (m.length) pbNotes.push([k + 1, "1re citation incomplète : " + m.join(", ")]);
          vus.set(c, r);
        } else if (!r.page && !r.pages) pbNotes.push([k + 1, "page citée manquante"]);
        prec = r;
      });
    });

    /* b. notes et bibliographie concordent */
    const iB = paras.findIndex((p) => p.h && /^bibliographie\b/i.test(p.t));
    const iF = iB >= 0 ? paras.findIndex((p, k) => k > iB && p.h && /^(table des mati|index|annexe)/i.test(p.t)) : -1;
    const biblio = iB >= 0 ? paras.slice(iB + 1, iF > 0 ? iF : undefined).filter((p) => !p.h && p.t.length > 15).map((p) => analyserRef(p.t)).filter((r) => r.titre) : [];
    const proche = (a, b) => { const A = new Set(sans(a).split(/[^a-z0-9]+/).filter((x) => x.length > 3)), B = sans(b).split(/[^a-z0-9]+/).filter((x) => x.length > 3); return A.size > 0 && B.filter((x) => A.has(x)).length / A.size >= 0.6; };
    const nomDe = (r) => sans(((r.aut || [])[0] || {}).nom || ((r.aut || [])[0] || {}).coll || "");
    const dans = (r, liste) => liste.some((b) => (nomDe(b) === nomDe(r) || !nomDe(r) || !nomDe(b)) && (proche(r.titre, b.titre) || proche(b.titre, r.titre)));
    const citesNonBiblio = iB >= 0 ? [...vus.values()].filter((r) => r.titre && !dans(r, biblio)) : [];
    const biblioNonCites = iB >= 0 ? biblio.filter((b) => !dans(b, [...vus.values()])) : [];

    /* c. Bible, d. sigles */
    const tous = [...paras.map((p) => p.t), ...notes];
    const bib = bibleErreurs(tous);
    const sig = siglesEmployes(tous);

    const li = (x) => `<li><span style="flex:1 1 0;min-width:0">${x}</span></li>`;
    const sect = (titre, items, vide) => `<p style="font-weight:600;margin:10px 0 4px">${titre}</p>${items.length ? `<ul class="liste">${items.slice(0, 60).map(li).join("")}</ul>${items.length > 60 ? `<p class="tm">… et ${items.length - 60} autre(s).</p>` : ""}` : `<p class="tm">✓ ${vide}</p>`}`;
    const nb = pbNotes.length + citesNonBiblio.length + bib.length;
    const html = `${sect(`¹ Notes de bas de page (${notes.length})`, pbNotes.map(([n, x]) => `<b>note ${n}</b> · ${echap(x)}`), notes.length ? "Les notes suivent les normes (1re citation complète, Ibid., forme brève)." : "Aucune note de bas de page trouvée.")}
      ${iB < 0 ? '<p style="font-weight:600;margin:10px 0 4px">📚 Notes et bibliographie</p><p class="tm">Pas de titre « Bibliographie » trouvé dans le Word (style de titre) : la concordance n’a pas pu être vérifiée.</p>'
        : sect(`📚 Cités en note, absents de la bibliographie (${citesNonBiblio.length})`, citesNonBiblio.map((r) => echap(refTexte(r, "biblio", false))), "Tout ouvrage cité en note est dans la bibliographie.")
          + (biblioNonCites.length ? `<p class="tm" style="margin-top:4px">ℹ️ ${biblioNonCites.length} ouvrage(s) de la bibliographie ne sont cités dans aucune note (cela peut être voulu).</p>` : "")}
      ${sect("✝ Références bibliques", bib.map(echap), "Aucun chapitre inexistant (Mt 29, 3…).")}
      <p style="font-weight:600;margin:10px 0 4px">🔤 Liste des sigles proposée (${sig.length})</p>${sig.length ? `<ul class="liste">${sig.map(([s, l, n]) => li(`<i>${echap(s)}</i> : <i>${echap(l)}</i> <span class="tm">· ${n} fois</span>`)).join("")}</ul><p class="tm">À vérifier et à compléter (ouvrages cités souvent, autres sigles), par ordre alphabétique, avant la table sommaire.</p>` : '<p class="tm">Aucun sigle du Magistère reconnu dans le texte.</p>'}`;
    return { html, nb, notes: notes.length };
  }

  /* ---------- 6. Appliquer la Méthodologie au Word d'un mémoire (PDF et Word aux normes) ----------
     Une note ou une référence n'est réécrite que si le correcteur la comprend entièrement
     (auteur, titre, rien de « non reconnu ») et que la forme proposée est complète (pas de « … »,
     ni « s. l. », « s. éd. », « s. d. », « [titre ?] ») : sinon, le texte de l'étudiant reste tel quel. */
  const VERS_RUNS = (html) => morceaux(html).map((m) => ({ x: m.t, ...(m.i ? { i: 1 } : {}), ...(m.b ? { b: 1 } : {}), ...(m.pc ? { pc: 1 } : {}) }));
  const TXT = (runs) => (runs || []).map((r) => (r.note ? "" : r.x || "")).join("").replace(/\s+/g, " ").trim();
  const PLAT = (html) => morceaux(html).map((m) => m.t).join("").replace(/\s+/g, " ").trim();
  const INCOMPLET = /…|\[titre \?\]|\bs\. (?:l|éd|d)\./;
  const sur = (r) => r && r.titre && (r.aut.length || r.type === "pere") && !(r.reste && r.reste.length);
  const egal = (a, b) => sans(a).replace(/[^a-z0-9]/g, "") === sans(b).replace(/[^a-z0-9]/g, "");
  function appliquer(R) {
    const changes = [], vus = new Map(); let prec = null, num = 0;
    const note = (runs) => {
      num++;
      const t = TXT(runs);
      if (!t || t.length < 6 || /\s;\s*(?=\p{Lu})/u.test(t) && !/;\s*(SCh|PG|PL|CCL|CSEL)\b/.test(t)) { prec = null; return runs; }
      const r = analyserRef(t);
      if (r.ibid) { if (!prec) return runs; const h = `<i>Ibid.</i>${r.page ? ", p. " + echap(r.page) + "." : ""}`; if (!egal(PLAT(h), t)) changes.push({ ou: "note " + num, avant: t, apres: PLAT(h) }); return VERS_RUNS(h); }
      if (!sur(r)) { prec = r.titre ? r : null; return runs; }
      const c = cleRef(r);
      const h = prec && cleRef(prec) === c ? `<i>Ibid.</i>${r.page ? ", p. " + echap(r.page) + "." : ""}` : vus.has(c) ? refTexte(vus.get(c), "court", true, r.page) : refTexte(r, "note", true);
      vus.has(c) || vus.set(c, r); prec = r;
      if (INCOMPLET.test(PLAT(h))) return runs;
      if (!egal(PLAT(h), t)) changes.push({ ou: "note " + num, avant: t, apres: PLAT(h) });
      return VERS_RUNS(h);
    };
    const blocs = R.blocs.map((b) => (b.runs ? { ...b, runs: b.runs.map((x) => (x.note ? { note: note(x.note) } : x)) } : b));
    /* bibliographie : du titre « Bibliographie » au titre suivant de même niveau (table des matières, index, annexes) */
    const iB = blocs.findIndex((b) => b.t === "h" && /^bibliographie\b/i.test(TXT(b.runs)));
    if (iB >= 0) for (let k = iB + 1; k < blocs.length; k++) {
      const b = blocs[k];
      if (b.t === "h") { if (/^(table des mati|index|annexe)/i.test(TXT(b.runs))) break; continue; }
      if (!b.runs) continue;
      const t = TXT(b.runs).replace(/^[-–•]\s*/, "");
      if (t.length < 15) continue;
      const r = analyserRef(t);
      if (!sur(r)) continue;
      const h = "– " + refTexte(r, "biblio", true);
      if (INCOMPLET.test(PLAT(h))) continue;
      if (!egal(PLAT(h), TXT(b.runs))) changes.push({ ou: "bibliographie", avant: TXT(b.runs), apres: PLAT(h) });
      blocs[k] = { ...b, runs: VERS_RUNS(h) };
    }
    return { R: { ...R, blocs }, changes };
  }

  window.GSTF_REF = { word, wordDepuis, rapport, appliquer, morceaux, bibleErreurs, siglesEmployes };
  window.__M_references = 1;
})();
