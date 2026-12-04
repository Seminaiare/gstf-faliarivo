/* GSTF : morceau « fetes » (v738), chargé à la demande.
   L'onglet « Fêtes » et Administration › Fêtes : tout est modifiable, comme le Sakafom-pitiavana.
   - Les réglages sont gardés dans reglages (clé « fetes ») ; sans réglage enregistré, les textes d'origine servent.
   - La carte de Noël est dessinée par le site à partir des réglages (A5, imprimable), sans image figée.
   - Un champ laissé vide n'apparaît pas sur le site : rien « à confirmer » n'est montré au public.
   - Citations bibliques en français : Bible de Jérusalem (règle du 4 décembre 2026). */
(() => {
  const DEFAUT = {
    noel_afficher: "oui",
    noel_annee: "Noël 2026",
    noel_entete_1: "Grand Séminaire de Théologie",
    noel_entete_2: "Faliarivo-Ambanidia",
    noel_intro: "Les Pères et les Frères du Grand Séminaire de Faliarivo-Ambanidia vous souhaitent un",
    noel_titre: "Joyeux Noël",
    noel_sous_titre: "et une sainte année 2027",
    noel_malgache: "Arahaba tratry ny Krismasy sy ny Taona Vaovao 2027",
    noel_verset: "Gloire à Dieu au plus haut des cieux et sur la terre paix aux hommes objets de sa complaisance !",
    noel_verset_ref: "Lc 2, 14",
    noel_verset_mg: "Voninahitra ho an’Andriamanitra any amin’ny avo indrindra, ary fiadanana ho etỳ an-tany amin’ny olona ankasitrahany.",
    noel_verset_mg_ref: "Lk 2, 14",
    noel_devise: "Emmanuel, ce qui se traduit : “Dieu avec nous”",
    noel_devise_ref: "Mt 1, 23",
    noel_pied: "Noël 2026 · Krismasy 2026",
    noel_decor: "roses_houx",
    noel_or: "#A9853F",
    noel_fond: "#FBF7EE",
    noel_titre_page: "Joyeux Noël et sainte année 2027 !",
    noel_voeux: "Les Pères et les Frères du Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus de Faliarivo-Ambanidia vous souhaitent un joyeux et saint Noël.\n\nQue l’Emmanuel, Dieu avec nous, apporte sa paix à vos familles et à vos communautés. Merci à tous ceux qui soutiennent la formation des futurs prêtres par leur prière et leur générosité.",
    noel_voeux_mg: "Arahaba tratry ny Krismasy sy ny Taona Vaovao 2027 !",
    fp_afficher: "oui",
    fp_titre: "Fête patronale 2027",
    fp_saint: "Sainte Thérèse de l’Enfant-Jésus",
    fp_date: "2027-10-31",
    fp_heure: "9 h 30",
    fp_lieu: "Grand Séminaire de Théologie, Faliarivo-Ambanidia",
    fp_programme: "9 h 30 : messe",
    fp_participation: "",
    fp_verset: "",
    fp_verset_ref: "",
    fp_reservations: "",
    fp_note: "Le programme complet et l’invitation seront publiés ici."
  };

  /* [clé, libellé, genre] : genre = text, long (toute la largeur), area, color, date, ou select:valeur=Libellé,… */
  const CHAMPS = [
    ["Noël · la carte", [
      ["noel_afficher", "Montrer Noël dans l’onglet Fêtes", "select:oui=Oui,non=Non"],
      ["noel_annee", "Petit titre au-dessus (ex. Noël 2026)", "text"],
      ["noel_entete_1", "En-tête, 1re ligne", "text"],
      ["noel_entete_2", "En-tête, 2e ligne", "text"],
      ["noel_intro", "Phrase d’introduction", "area"],
      ["noel_titre", "Grand titre (écriture manuscrite)", "text"],
      ["noel_sous_titre", "Sous le titre", "text"],
      ["noel_malgache", "Ligne en malgache", "long"],
      ["noel_verset", "Verset (sans les guillemets ; Bible de Jérusalem)", "area"],
      ["noel_verset_ref", "Référence du verset", "text"],
      ["noel_verset_mg", "Verset en malgache (sans les guillemets)", "area"],
      ["noel_verset_mg_ref", "Référence du verset en malgache", "text"],
      ["noel_devise", "Phrase finale (écriture manuscrite)", "long"],
      ["noel_devise_ref", "Référence de la phrase finale", "text"],
      ["noel_pied", "Bas de la carte", "long"],
      ["noel_decor", "Décor des coins", "select:roses_houx=Roses et houx,roses=Roses seules,aucun=Sans décor"],
      ["noel_or", "Couleur de l’or", "color"],
      ["noel_fond", "Couleur du fond", "color"]
    ]],
    ["Noël · le texte à côté de la carte", [
      ["noel_titre_page", "Titre", "long"],
      ["noel_voeux", "Texte des vœux (une ligne vide = un nouveau paragraphe)", "area"],
      ["noel_voeux_mg", "Dernière ligne, en gras", "long"]
    ]],
    ["Fête patronale", [
      ["fp_afficher", "Montrer la fête patronale dans l’onglet Fêtes", "select:oui=Oui,non=Non"],
      ["fp_titre", "Petit titre (ex. Fête patronale 2027)", "text"],
      ["fp_saint", "Saint patron", "text"],
      ["fp_date", "Date de la célébration", "date"],
      ["fp_heure", "Heure", "text"],
      ["fp_lieu", "Lieu", "long"],
      ["fp_programme", "Programme (une ligne par moment)", "area"],
      ["fp_participation", "Participation (vide = pas affichée)", "text"],
      ["fp_verset", "Verset (sans les guillemets ; vide = pas affiché)", "area"],
      ["fp_verset_ref", "Référence du verset", "text"],
      ["fp_reservations", "Réservations, téléphone (vide = pas affiché)", "long"],
      ["fp_note", "Note en bas (vide = pas affichée)", "long"]
    ]]
  ];

  let F = { ...DEFAUT };
  let charge = false;
  let numero = 0;
  const couleur = (c, d) => (/^#[0-9a-f]{6}$/i.test(String(c || "")) ? String(c) : d);
  const plein = (x) => String(x == null ? "" : x).trim() !== "";
  const majuscule = (t) => String(t || "").replace(/^./, (c) => c.toUpperCase());
  const dateFr = (d) => { try { return d ? majuscule(skDateFr(d)) : ""; } catch (e) { return ""; } };

  async function lire() {
    try {
      const { data } = await sb.from("reglages").select("valeur").eq("cle", "fetes").maybeSingle();
      F = { ...DEFAUT, ...((data && data.valeur) || {}) };
    } catch (e) { F = { ...DEFAUT }; }
    charge = true;
  }

  /* ---------- la carte (560 × 794 px = A5 à 96 ppp) ---------- */
  const CSS = `<style>
.fnc{width:560px;height:794px;position:relative;overflow:hidden;font-family:'Cormorant Garamond',Georgia,serif;color:#3B3226;-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
.fnc *{box-sizing:border-box}.fnc p{margin:0}
.fnc .fnc-c1{position:absolute;inset:22px;border:1.5px solid var(--fnc-or)}.fnc .fnc-c2{position:absolute;inset:30px;border:.75px solid var(--fnc-or)}
.fnc .fnc-dec{position:absolute;left:0;top:0}
.fnc .fnc-t{position:absolute;left:70px;right:70px;top:92px;bottom:70px;display:flex;flex-direction:column;align-items:center;text-align:center}
.fnc .fnc-cap{font-family:Cinzel,serif;font-size:11.5px;letter-spacing:.2em;color:#6B5A3E;text-transform:uppercase}
.fnc .fnc-intro{margin-top:14px;font-size:16px;font-style:italic;line-height:1.35;max-width:360px}
.fnc .fnc-titre{margin-top:8px;font-family:'Great Vibes',cursive;font-size:64px;line-height:1;color:var(--fnc-or)}
.fnc .fnc-st{margin-top:8px;font-family:Cinzel,serif;font-size:13px;letter-spacing:.24em;text-transform:uppercase}
.fnc .fnc-mg{margin-top:4px;font-size:16px;font-style:italic;color:#6B5A3E}
.fnc .fnc-filet{margin-top:18px;display:flex;align-items:center;gap:10px}.fnc .fnc-filet span{width:80px;height:1px;background:var(--fnc-or)}.fnc .fnc-filet i{width:7px;height:7px;background:var(--fnc-or);transform:rotate(45deg)}
.fnc .fnc-v{margin-top:18px;font-size:18px;font-style:italic;line-height:1.35;max-width:370px}
.fnc .fnc-vmg{margin-top:16px;font-size:15px;font-style:italic;line-height:1.35;max-width:380px;color:#4A3F30}
.fnc .fnc-ref{margin-top:4px;font-size:13px;color:#6B5A3E}
.fnc .fnc-dev{margin-top:16px;font-family:'Great Vibes',cursive;font-size:24px;line-height:1.2;color:var(--fnc-or)}
.fnc .fnc-pied{margin-top:auto;font-family:Cinzel,serif;font-size:10.5px;letter-spacing:.16em;color:#6B5A3E;text-transform:uppercase}
</style>`;

  function decor(genre, u) {
    if (genre === "aucun") return "";
    const houx = genre !== "roses";
    const brin = `<g id="fncBrin${u}"><path d="M0,0 C20,-10 40,-30 52,-58" fill="none" stroke="#B8954A" stroke-width="1.2"/><ellipse cx="16" cy="-9" rx="7" ry="3" transform="rotate(-30 16 -9)" fill="#C9A55A"/><ellipse cx="30" cy="-22" rx="7" ry="3" transform="rotate(-50 30 -22)" fill="#C9A55A"/><ellipse cx="42" cy="-38" rx="6.5" ry="2.8" transform="rotate(-62 42 -38)" fill="#C9A55A"/></g>`;
    const vert = houx
      ? `<use href="#fncHoux${u}" transform="translate(70 40) rotate(20)"/><use href="#fncHoux${u}" transform="translate(40 80) rotate(70)"/><use href="#fncHoux${u}" transform="translate(120 30) rotate(-10) scale(0.8)"/><use href="#fncSapin${u}" transform="translate(95 70) rotate(40) scale(1.1)"/><use href="#fncSapin${u}" transform="translate(60 110) rotate(95)"/><use href="#fncBrin${u}" transform="translate(130 50) rotate(10) scale(0.9)"/><use href="#fncBaies${u}" transform="translate(150 42)"/><use href="#fncBaies${u}" transform="translate(30 140) scale(0.9)"/><use href="#fncBaies${u}" transform="translate(96 92) scale(0.8)"/>`
      : `<use href="#fncFeuille${u}" transform="translate(70 40) rotate(20)"/><use href="#fncFeuille${u}" transform="translate(40 80) rotate(70)"/><use href="#fncFeuille${u}" transform="translate(120 30) rotate(-10) scale(0.8)"/><use href="#fncBrin${u}" transform="translate(95 70) rotate(40) scale(1.1)"/><use href="#fncBrin${u}" transform="translate(60 110) rotate(95)"/>`;
    return `<svg class="fnc-dec" aria-hidden="true" width="560" height="794" viewBox="0 0 560 794"><defs>
<path id="fncPetale${u}" d="M0,-44 C24,-44 38,-20 30,2 C22,20 -22,20 -30,2 C-38,-20 -24,-44 0,-44Z"/>
<g id="fncRose${u}"><g fill="#F1E8D6" stroke="#D8C7A3" stroke-width="0.9"><use href="#fncPetale${u}"/><use href="#fncPetale${u}" transform="rotate(72)"/><use href="#fncPetale${u}" transform="rotate(144)"/><use href="#fncPetale${u}" transform="rotate(216)"/><use href="#fncPetale${u}" transform="rotate(288)"/></g><g fill="#F8F2E6" stroke="#DCCBA8" stroke-width="0.8"><use href="#fncPetale${u}" transform="rotate(36) scale(0.68)"/><use href="#fncPetale${u}" transform="rotate(108) scale(0.68)"/><use href="#fncPetale${u}" transform="rotate(180) scale(0.68)"/><use href="#fncPetale${u}" transform="rotate(252) scale(0.68)"/><use href="#fncPetale${u}" transform="rotate(324) scale(0.68)"/></g><circle r="15" fill="#EFE3CA" stroke="#D2BD93" stroke-width="0.8"/><path d="M3,-7 C11,-6 11,6 1,8 C-9,9 -12,-3 -5,-10 C3,-16 15,-9 15,2 C15,12 6,18 -3,17" fill="none" stroke="#BFA36E" stroke-width="1.1" stroke-linecap="round"/></g>
<g id="fncHoux${u}"><path d="M0,0 L8,-9 L14,-3 L22,-13 L28,-5 L37,-14 L42,-4 L56,0 L42,4 L37,14 L28,5 L22,13 L14,3 L8,9 Z" fill="#2F5A3A" stroke="#1F4029" stroke-width="0.9" stroke-linejoin="round"/><path d="M3,0 L52,0" stroke="#1F4029" stroke-width="0.8"/></g>
<g id="fncFeuille${u}"><path d="M0,0 C14,-13 40,-13 56,0 C40,13 14,13 0,0Z" fill="#7C9467" stroke="#5E7A4C" stroke-width="0.8"/><path d="M2,0 L52,0" stroke="#5E7A4C" stroke-width="0.8"/></g>
<g id="fncBaies${u}"><circle r="5" fill="#B3202A" stroke="#7E1820" stroke-width="0.7"/><circle cx="8" cy="-5" r="4.4" fill="#B3202A" stroke="#7E1820" stroke-width="0.7"/><circle cx="7" cy="5" r="4" fill="#B3202A" stroke="#7E1820" stroke-width="0.7"/><circle cx="-1.5" cy="-1.5" r="1.3" fill="#E36A70"/></g>
<g id="fncSapin${u}"><path d="M0,0 C20,-10 40,-30 52,-58" fill="none" stroke="#3E5F45" stroke-width="1.4"/><path d="M10,-5 l-6,-9 M10,-5 l9,-4 M22,-13 l-5,-10 M22,-13 l10,-3 M33,-24 l-3,-11 M33,-24 l11,-1 M43,-38 l-1,-11 M43,-38 l10,1" stroke="#4E7356" stroke-width="1.3" stroke-linecap="round"/></g>
${brin}
<g id="fncBouquet${u}">${vert}<use href="#fncRose${u}" transform="translate(52 46) scale(1.05)"/><use href="#fncRose${u}" transform="translate(112 52) scale(0.62)"/><use href="#fncRose${u}" transform="translate(40 104) scale(0.6)"/></g>
</defs><use href="#fncBouquet${u}" transform="translate(-6 -6)"/><use href="#fncBouquet${u}" transform="translate(566 800) rotate(180)"/></svg>`;
  }

  function carte(R) {
    const or = couleur(R.noel_or, DEFAUT.noel_or), fond = couleur(R.noel_fond, DEFAUT.noel_fond);
    const ligne = (cls, t) => (plein(t) ? `<p class="${cls}">${esc(t)}</p>` : "");
    const cite = (cls, t) => (plein(t) ? `<p class="${cls}">« ${esc(t)} »</p>` : "");
    return `${CSS}<div class="fnc" style="--fnc-or:${esc(or)};background:${esc(fond)}">
<div class="fnc-c1"></div><div class="fnc-c2"></div>${decor(R.noel_decor, "-" + (++numero))}
<div class="fnc-t">
${ligne("fnc-cap", R.noel_entete_1)}${plein(R.noel_entete_2) ? `<p class="fnc-cap" style="margin-top:4px">${esc(R.noel_entete_2)}</p>` : ""}
<svg aria-hidden="true" width="26" height="26" viewBox="0 0 60 60" style="margin-top:16px"><path d="M30 2 L35 25 L58 30 L35 35 L30 58 L25 35 L2 30 L25 25 Z" fill="${esc(or)}"/><path d="M18 18 L42 42 M42 18 L18 42" stroke="${esc(or)}" stroke-width="2"/></svg>
${ligne("fnc-intro", R.noel_intro)}${ligne("fnc-titre", R.noel_titre)}${ligne("fnc-st", R.noel_sous_titre)}${ligne("fnc-mg", R.noel_malgache)}
<div class="fnc-filet" aria-hidden="true"><span></span><i></i><span></span></div>
${cite("fnc-v", R.noel_verset)}${plein(R.noel_verset) ? ligne("fnc-ref", R.noel_verset_ref) : ""}
${cite("fnc-vmg", R.noel_verset_mg)}${plein(R.noel_verset_mg) ? ligne("fnc-ref", R.noel_verset_mg_ref) : ""}
${cite("fnc-dev", R.noel_devise)}${plein(R.noel_devise) && plein(R.noel_devise_ref) ? `<p class="fnc-ref" style="margin-top:0">${esc(R.noel_devise_ref)}</p>` : ""}
${ligne("fnc-pied", R.noel_pied)}
</div></div>`;
  }

  /* La carte garde sa vraie taille (560 × 794) et se réduit à la largeur disponible. */
  function placerCarte(boite, R) {
    try { skPolices(); } catch (e) {}
    boite.innerHTML = `<div class="fnc-zoom" style="width:560px;transform-origin:0 0">${carte(R)}</div>`;
    const z = boite.firstElementChild;
    const ajuster = () => { const k = Math.min(1, (boite.clientWidth || 560) / 560); z.style.transform = `scale(${k})`; boite.style.height = Math.round(794 * k) + "px"; };
    ajuster();
    try { if (boite._ro) boite._ro.disconnect(); boite._ro = new ResizeObserver(ajuster); boite._ro.observe(boite); } catch (e) {}
  }

  function imprimer(R) {
    try { skPolices(); } catch (e) {}
    printPages(`<style>@page{size:148mm 210mm;margin:0}</style>${carte(R)}`);
  }

  const paragraphes = (t) => String(t || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p class="mb-3">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");

  /* ---------- l'onglet public ---------- */
  async function publicRender() {
    const app = $("#fetesApp");
    if (!app) return;
    if (!charge) { app.innerHTML = '<p class="text-muted">Chargement…</p>'; await lire(); }
    const R = F, morceaux = [];
    if (R.noel_afficher !== "non") {
      morceaux.push(`<div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start max-w-4xl">
  <div><div class="fn-boite" style="width:100%;max-width:420px;overflow:hidden;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.12)" role="img" aria-label="${esc("Carte de vœux : " + [R.noel_titre, R.noel_sous_titre].filter(plein).join(" "))}"></div>
  <button type="button" class="btn btn-ghost btn-sm mt-3" data-fn-print>🖨 Imprimer la carte (A5)</button></div>
  <div>${plein(R.noel_annee) ? `<p class="eyebrow mb-1">${esc(R.noel_annee)}</p>` : ""}
  ${plein(R.noel_titre_page) ? `<h3 class="font-display text-2xl font-semibold mb-2">${esc(R.noel_titre_page)}</h3>` : ""}
  ${paragraphes(R.noel_voeux)}
  ${plein(R.noel_verset) ? `<p class="font-display text-xl" style="margin:1rem 0">« ${esc(R.noel_verset)} »${plein(R.noel_verset_ref) ? `<span class="text-sm text-muted" style="display:block;margin-top:.25rem">${esc(R.noel_verset_ref)}</span>` : ""}</p>` : ""}
  ${plein(R.noel_voeux_mg) ? `<p class="font-semibold mt-3">${esc(R.noel_voeux_mg)}</p>` : ""}</div>
</div>`);
    }
    if (R.fp_afficher !== "non") {
      const quand = [dateFr(R.fp_date), R.fp_heure].filter(plein).join(" · ");
      const prog = String(R.fp_programme || "").split("\n").map((l) => l.trim()).filter(Boolean);
      morceaux.push(`<div class="cadre-info mt-6 max-w-4xl">
  ${plein(R.fp_titre) ? `<p class="eyebrow mb-1">${esc(R.fp_titre)}</p>` : ""}
  ${plein(R.fp_saint) ? `<h3 class="font-display text-2xl font-semibold mb-2">${esc(R.fp_saint)}</h3>` : ""}
  ${quand ? `<p><b>${esc(quand)}</b>${plein(R.fp_lieu) ? " · " + esc(R.fp_lieu) : ""}</p>` : plein(R.fp_lieu) ? `<p>${esc(R.fp_lieu)}</p>` : ""}
  ${prog.length ? `<ul class="mt-2" style="padding-left:1.2rem;list-style:disc">${prog.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
  ${plein(R.fp_participation) ? `<p class="mt-2">Participation : <b>${esc(R.fp_participation)}</b></p>` : ""}
  ${plein(R.fp_verset) ? `<p class="font-display text-xl mt-3">« ${esc(R.fp_verset)} »${plein(R.fp_verset_ref) ? `<span class="text-sm text-muted" style="display:block;margin-top:.25rem">${esc(R.fp_verset_ref)}</span>` : ""}</p>` : ""}
  ${plein(R.fp_reservations) ? `<p class="mt-2">Réservations : <b>${esc(R.fp_reservations)}</b></p>` : ""}
  ${plein(R.fp_note) ? `<p class="text-sm text-muted mt-2">${esc(R.fp_note)}</p>` : ""}
</div>`);
    }
    app.innerHTML = morceaux.join("") || '<p class="text-muted">Aucune fête n’est annoncée pour le moment.</p>';
    const boite = app.querySelector(".fn-boite");
    if (boite) placerCarte(boite, R);
    const b = app.querySelector("[data-fn-print]");
    if (b) b.onclick = () => imprimer(R);
  }

  /* ---------- Administration › Fêtes ---------- */
  function champ([k, libelle, genre], R) {
    const v = R[k] == null ? "" : R[k];
    if (genre === "color") return `<label class="text-sm"><span class="block font-semibold mb-1">${esc(libelle)}</span><input type="color" data-fn="${esc(k)}" value="${esc(couleur(v, DEFAUT[k]))}" style="width:4rem;height:2.5rem;padding:2px;border:1px solid var(--line, #ccc);border-radius:6px;background:transparent;cursor:pointer"></label>`;
    if (genre === "long") return `<label class="text-sm sm:col-span-2"><span class="block font-semibold mb-1">${esc(libelle)}</span><input class="field" type="text" data-fn="${esc(k)}" value="${esc(v)}"></label>`;
    if (genre === "area") return `<label class="text-sm sm:col-span-2"><span class="block font-semibold mb-1">${esc(libelle)}</span><textarea class="field" rows="3" data-fn="${esc(k)}">${esc(v)}</textarea></label>`;
    if (genre.startsWith("select:")) return `<label class="text-sm"><span class="block font-semibold mb-1">${esc(libelle)}</span><select class="field" data-fn="${esc(k)}">${genre.slice(7).split(",").map((o) => { const [val, lib] = o.split("="); return `<option value="${esc(val)}" ${String(v) === val ? "selected" : ""}>${esc(lib)}</option>`; }).join("")}</select></label>`;
    return `<label class="text-sm"><span class="block font-semibold mb-1">${esc(libelle)}</span><input class="field" type="${esc(genre)}" data-fn="${esc(k)}" value="${esc(v)}"></label>`;
  }

  async function adminRender() {
    const e = $("#adm-fetes");
    if (!e) return;
    e.innerHTML = '<p class="text-muted">Chargement…</p>';
    await lire();
    e.innerHTML = `<div class="flex flex-col gap-5 max-w-5xl">
  <div><h2 class="h2">✨ Fêtes</h2><p class="text-sm text-muted">L’onglet « Fêtes » du site : la carte de vœux de Noël et la fête patronale. Un champ laissé vide n’apparaît pas sur le site. Citations bibliques en français : Bible de Jérusalem.</p></div>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
    <details class="bg-surface border border-line rounded-lg p-4" open><summary class="font-semibold cursor-pointer">⚙️ Réglages (tout est modifiable)</summary>
      ${CHAMPS.map(([titre, liste]) => `<p class="eyebrow mt-4 mb-2">${esc(titre)}</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${liste.map((c) => champ(c, F)).join("")}</div>`).join("")}
      <div class="flex flex-wrap gap-2 mt-4"><button type="button" class="btn btn-sm" id="fnSauver">Enregistrer les réglages</button><button type="button" class="btn btn-ghost btn-sm" id="fnOrigine">↺ Reprendre les textes d’origine</button></div>
      <p class="text-sm mt-2" id="fnMsg" role="status"></p>
    </details>
    <div><p class="eyebrow mb-2">Aperçu de la carte (mis à jour pendant la saisie)</p><div class="fn-boite" style="width:100%;max-width:420px;overflow:hidden;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.12)"></div>
      <div class="flex flex-wrap gap-2 mt-3"><button type="button" class="btn btn-ghost btn-sm" id="fnPrint">🖨 Imprimer la carte (A5)</button><button type="button" class="btn btn-ghost btn-sm" id="fnVoir">Voir l’onglet Fêtes →</button></div></div>
  </div>
</div>`;
    const lireForm = () => { const R = { ...F }; e.querySelectorAll("[data-fn]").forEach((x) => { R[x.dataset.fn] = x.value; }); return R; };
    const boite = e.querySelector(".fn-boite");
    let t = null;
    const apercu = () => placerCarte(boite, lireForm());
    apercu();
    e.querySelectorAll("[data-fn]").forEach((x) => x.addEventListener("input", () => { clearTimeout(t); t = setTimeout(apercu, 250); $("#fnMsg").textContent = "Modifications non enregistrées."; }));
    $("#fnOrigine").onclick = () => {
      e.querySelectorAll("[data-fn]").forEach((x) => { x.value = DEFAUT[x.dataset.fn] == null ? "" : DEFAUT[x.dataset.fn]; });
      apercu();
      $("#fnMsg").textContent = "Textes d’origine remis : cliquez sur « Enregistrer les réglages » pour les garder.";
    };
    $("#fnPrint").onclick = () => imprimer(lireForm());
    $("#fnVoir").onclick = () => showTab("fetes");
    $("#fnSauver").onclick = async () => {
      const R = lireForm();
      ["noel_or", "noel_fond"].forEach((k) => { R[k] = couleur(R[k], DEFAUT[k]); });
      const b = $("#fnSauver");
      b.disabled = true;
      const { error } = await sb.from("reglages").upsert({ cle: "fetes", valeur: R, modifie_le: new Date().toISOString() });
      b.disabled = false;
      if (error) { $("#fnMsg").textContent = ""; toast("Non enregistré", errText(error), "bad"); return; }
      F = { ...DEFAUT, ...R };
      $("#fnMsg").textContent = "Enregistré : l’onglet Fêtes est à jour.";
      toast("Enregistré", "Réglages des fêtes");
    };
  }

  window.FETES = { public: publicRender, admin: adminRender, DEFAUT };
  window.__M_fetes = 1;
})();
