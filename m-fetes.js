/* GSTF : morceau « fetes » (v738 ; v739 : carte « Sainte Thérèse » pliée une fois, décor de Noël et de Nouvel An ; modèle marial), chargé à la demande.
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
    noel_modele: "therese",
    noel_decor: "roses_houx",
    noel_bleu: "#1B4C82",
    noel_or: "#A9853F",
    noel_fond: "#FBF7EE",
    noel_titre_page: "Joyeux Noël et sainte année 2027 !",
    noel_voeux: "Les Pères et les Frères du Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus de Faliarivo-Ambanidia vous souhaitent un joyeux et saint Noël.\n\nQue l’Emmanuel, Dieu avec nous, apporte sa paix à vos familles et à vos communautés. Merci à tous ceux qui soutiennent la formation des futurs prêtres par leur prière et leur générosité.",
    noel_voeux_mg: "Arahaba tratry ny Krismasy sy ny Taona Vaovao 2027 !",
    noel_signature: "Les Pères et les Frères du Grand Séminaire",
    noel_nouvel_an: "2027",
    noel_bonne_annee: "Bonne et sainte année",
    noel_dos: "www.gstf-faliarivo.ovh",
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
      ["noel_modele", "Modèle de la carte", "select:therese=Sainte Thérèse (médaillon, pluie de roses),sakafo=Marial, comme le Sakafom-pitiavana (photo du Séminaire, lys),roses=Roses et houx"],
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
      ["noel_decor", "Décor des coins (modèle Roses et houx)", "select:roses_houx=Roses et houx,roses=Roses seules,aucun=Sans décor"],
      ["noel_bleu", "Couleur du texte (modèle marial)", "color"],
      ["noel_or", "Couleur de l’or", "color"],
      ["noel_fond", "Couleur du fond (modèle Roses et houx)", "color"]
    ]],
    ["Noël · le texte à côté de la carte", [
      ["noel_titre_page", "Titre", "long"],
      ["noel_voeux", "Texte des vœux (une ligne vide = un nouveau paragraphe)", "area"],
      ["noel_voeux_mg", "Dernière ligne, en gras", "long"]
    ]],
    ["Noël · carte pliée (modèle Sainte Thérèse) : intérieur et dos", [
      ["noel_signature", "Signature, à l’intérieur", "long"],
      ["noel_nouvel_an", "Nouvel An : l’année en chiffres dorés (vide = pas de décor de Nouvel An)", "text"],
      ["noel_bonne_annee", "Nouvel An : le souhait sous l’année", "text"],
      ["noel_dos", "Dos de la carte : adresse ou site", "long"]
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
.fnc *{box-sizing:border-box}.fnc p{margin:0;text-align:center!important;hyphens:none!important;-webkit-hyphens:none!important;text-indent:0}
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
    if (R.noel_modele === "sakafo") return carteSakafo(R);
    if (R.noel_modele !== "roses") return carteTherese(R);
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



  /* ---------- modèle « Sainte Thérèse » : carte pliée une fois (4 faces A5), médaillon, roses, Noël et Nouvel An ---------- */
  const CSS_T = `<style>
.fnt{width:148mm;height:210mm;position:relative;overflow:hidden;background:#FBF6F0;font-family:'Cormorant Garamond',Georgia,serif;color:#5A3825;-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box;flex:none}
.fnt *{box-sizing:border-box}.fnt p{margin:0;text-align:center!important;hyphens:none!important;-webkit-hyphens:none!important;text-indent:0}
.fnt .fnt-l{position:absolute;left:0;top:0;width:148mm;height:210mm}
.fnt .fnt-c{position:absolute;left:0;right:0;text-align:center}
.fnt .fnt-cap{font-family:Cinzel,serif;font-weight:600;letter-spacing:.45mm;text-transform:uppercase}
.fnt .fnt-ti{font-family:'Great Vibes',cursive;line-height:1;color:#9E3A54}
.fnt .fnt-or{background:linear-gradient(180deg,#E6C873 0%,#B8912F 45%,#8E6A1E 60%,#D9B860 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
</style>`;
  function defsT(u, or) {
    return `<defs>
<radialGradient id="tFond${u}" cx=".5" cy=".2" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#FBF3EC"/><stop offset="1" stop-color="#F3E3D8"/></radialGradient>
<linearGradient id="tOr${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3C36A"/><stop offset=".35" stop-color="${esc(or)}"/><stop offset=".55" stop-color="#E9CF83"/><stop offset=".8" stop-color="#9C7524"/><stop offset="1" stop-color="#D4AF5A"/></linearGradient>
<radialGradient id="tHalo${u}"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".95"/><stop offset=".6" stop-color="#FCE9C8" stop-opacity=".55"/><stop offset="1" stop-color="#FCE9C8" stop-opacity="0"/></radialGradient>
<g id="tRz${u}"><circle r="5" fill="#F4CCD3" stroke="#C9788A" stroke-width=".35"/><path d="M-4.6 1.5 q1 -5 5.5 -5 q-1.5 2.5 -5.5 5z" fill="#EAA9B6"/><path d="M4.6 -1 q-.5 5 -5 5.5 q1.5 -3 5 -5.5z" fill="#EAA9B6"/><path d="M-2.4 0 a2.4 2.4 0 1 1 2.4 2.4 a1.5 1.5 0 1 1 -.8 -2.7" fill="none" stroke="#B85C70" stroke-width=".45"/></g>
<path id="tLv${u}" d="M0 0 q3.5 -2.6 8 0 q-4.5 2.6 -8 0z" fill="#8DB58A" stroke="#5F8A5C" stroke-width=".25"/>
<ellipse id="tPt${u}" rx="1.6" ry=".9" fill="#EAA9B6" stroke="#C9788A" stroke-width=".15" opacity=".85"/>
<g id="tHx${u}"><path d="M0,0 L2.3,-2.6 L4,-.9 L6.3,-3.7 L8,-1.4 L10.6,-4 L12,-1.1 L16,0 L12,1.1 L10.6,4 L8,1.4 L6.3,3.7 L4,.9 L2.3,2.6 Z" fill="#2F5A3A" stroke="#1F4029" stroke-width=".25" stroke-linejoin="round"/><path d="M.8,0 L14.8,0" stroke="#1F4029" stroke-width=".22"/></g>
<g id="tBa${u}"><circle r="1.4" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><circle cx="2.2" cy="-1.4" r="1.25" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><circle cx="2" cy="1.4" r="1.15" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><circle cx="-.4" cy="-.4" r=".35" fill="#E36A70"/></g>
<g id="tSp${u}"><path d="M0,0 C6,-3 12,-8.5 15,-16.5" fill="none" stroke="#2E4D35" stroke-width=".7"/><path d="M0.95,-1.65 l-1.66,-2.51 M0.95,-1.65 l2.72,-0.91 M2.17,-3.30 l-1.57,-2.36 M2.17,-3.30 l2.56,-0.85 M3.54,-4.95 l-1.47,-2.22 M3.54,-4.95 l2.40,-0.80 M5.00,-6.60 l-1.37,-2.07 M5.00,-6.60 l2.25,-0.75 M6.53,-8.25 l-1.28,-1.93 M6.53,-8.25 l2.09,-0.70 M8.13,-9.90 l-1.18,-1.78 M8.13,-9.90 l1.93,-0.64 M9.78,-11.55 l-1.08,-1.63 M9.78,-11.55 l1.77,-0.59 M11.48,-13.20 l-0.99,-1.49 M11.48,-13.20 l1.61,-0.54 M13.22,-14.85 l-0.89,-1.34 M13.22,-14.85 l1.45,-0.48" stroke="#3F6B4A" stroke-width=".55" stroke-linecap="round"/></g>
<g id="tBo${u}"><line x1="0" y1="-7" x2="0" y2="-2.4" stroke="#B8912F" stroke-width=".25"/><rect x="-.8" y="-2.8" width="1.6" height="1" rx=".2" fill="url(#tOr${u})"/><circle r="2.3" cy="0" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><path d="M-1.2 -.9 q.6 -.7 1.4 -.6" stroke="#F3A5A9" stroke-width=".4" fill="none" stroke-linecap="round"/></g>
<path id="tEt${u}" d="M0 -3 L.7 -.7 L3 0 L.7 .7 L0 3 L-.7 .7 L-3 0 L-.7 -.7Z" fill="url(#tOr${u})"/>
<g id="tCl${u}"><path d="M-4.2 4 C-4.2 -1 -3 -5.2 0 -5.2 C3 -5.2 4.2 -1 4.2 4 L5.4 5.4 L-5.4 5.4 Z" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".25"/><circle cy="6.4" r="1.1" fill="#9C7524"/><path d="M-3 -1 Q0 -2 3 -1" fill="none" stroke="#FFF3C9" stroke-width=".35" opacity=".8"/></g>
<g id="tNo${u}"><path d="M0 0 q-3 -3 -5.5 -1.2 q1.6 2.4 5.5 1.2z M0 0 q3 -3 5.5 -1.2 q-1.6 2.4 -5.5 1.2z" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><path d="M0 0 l-2.4 4.5 M0 0 l2.4 4.5" stroke="#B3202A" stroke-width=".9" stroke-linecap="round"/><circle r=".9" fill="#7E1820"/></g>
</defs>`;
  }
  /* bouquet de Noël : sapin, houx, baies et roses de sainte Thérèse */
  function bouquetT(u, x, y, sx, k) {
    const U = (id, t) => `<use href="#${id}${u}" transform="${t}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${sx * (k || 1)} ${k || 1})">${U("tSp", "translate(-2 3) rotate(-80) scale(1.25)")}${U("tSp", "translate(2 3) rotate(-8) scale(1.2)")}${U("tSp", "translate(0 2) rotate(-45) scale(1.05)")}${U("tHx", "translate(-6 1) rotate(195) scale(1.2)")}${U("tHx", "translate(5 -5) rotate(-55) scale(1.15)")}${U("tHx", "translate(4 3) rotate(15) scale(1.05)")}${U("tLv", "translate(9 2) rotate(-20) scale(1.1)")}${U("tRz", "translate(0 0) scale(1.45)")}${U("tRz", "translate(-8 -4) rotate(30) scale(1.05)")}${U("tRz", "translate(8.5 -4.5) rotate(-20) scale(.95)")}${U("tBa", "translate(-11 4)")}${U("tBa", "translate(13 2) scale(.9)")}</g>`;
  }
  function cadreT(u, extra, or) {
    const W = 148, H = 210;
    return `<svg class="fnt-l" viewBox="0 0 ${W} ${H}" aria-hidden="true">${defsT(u, or || "#A9853F")}
<rect width="${W}" height="${H}" fill="url(#tFond${u})"/>
<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="4" fill="none" stroke="url(#tOr${u})" stroke-width=".7"/>
<rect x="7" y="7" width="${W - 14}" height="${H - 14}" rx="3" fill="none" stroke="#C9788A" stroke-width=".25" stroke-dasharray=".6 .9" stroke-linecap="round"/>
<rect x="8.6" y="8.6" width="${W - 17.2}" height="${H - 17.2}" rx="2.4" fill="none" stroke="url(#tOr${u})" stroke-width=".25"/>
${extra}</svg>`;
  }
  /* pétales et petites étoiles, placés à la main pour rester légers et loin du texte */
  const semis = (u, L) => L.map(([g, x, y, a, k]) => `<use href="#${g === "p" ? "tPt" : "tEt"}${u}" transform="translate(${x} ${y}) rotate(${a}) scale(${k})"/>`).join("");

  /* crèche au trait doré (étable, étoile, Marie, Joseph, l’Enfant) ; dessin 100 × 80, placé à (x, y) */
  const crecheT = (u, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="url(#tOr${u})" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">
<path d="M8 38 L50 14 L92 38"/><path d="M15 34 V78 M85 34 V78 M2 78 H98"/><path d="M50 14 L42 64 M50 14 L58 64" stroke-opacity=".35"/>
<path d="M41 68 H59 L56 74 H44 Z"/><path d="M44 74 L41 78 M56 74 L59 78"/><ellipse cx="50.5" cy="66.5" rx="6" ry="2.4"/><circle cx="46" cy="65.5" r="3.6" stroke-opacity=".6"/>
<circle cx="31" cy="50" r="2.6"/><circle cx="31" cy="50" r="4.6" stroke-opacity=".5"/><path d="M28.5 53 C26.5 62 25.5 70 25 77 H37 C36.5 70 35.5 62 33.5 53"/>
<circle cx="69" cy="46" r="2.6"/><circle cx="69" cy="46" r="4.6" stroke-opacity=".5"/><path d="M66.5 49 C65 60 64.5 70 64 77 H74 C73.5 70 73 60 71.5 49"/><path d="M77 42 V77"/></g>`;
  function facesTherese(R) {
    const or = couleur(R.noel_or, DEFAUT.noel_or), t = (x) => esc(x);
    const face = (u, deco, corps) => `${CSS_T}<div class="fnt">${cadreT(u, deco, or)}${corps}</div>`;
    const medaillon = (u, l, tp, w) => `<div style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;height:${(w * 1.32).toFixed(1)}mm"><svg viewBox="0 0 50 66" style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.8" ry="31.8" fill="#FFFDF6"/></svg><img src="sk-therese-marial.webp" alt="" style="position:absolute;left:8%;top:6%;width:84%;height:88%;object-fit:cover;object-position:50% 20%;border-radius:50%"><svg viewBox="0 0 50 66" style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.8" ry="31.8" fill="none" stroke="url(#tOr${u})" stroke-width="1.6"/><ellipse cx="25" cy="33" rx="21.2" ry="29.2" fill="none" stroke="#C9788A" stroke-width=".45"/></svg></div>`;
    const entete = [R.noel_entete_1, R.noel_entete_2].filter(plein).map(t).join(" · ");
    const filet = `<svg viewBox="0 0 60 6" style="width:46mm;height:4.6mm;display:block;margin:2mm auto 1mm" aria-hidden="true"><line x1="2" y1="3" x2="24" y2="3" stroke="${esc(or)}" stroke-width=".4"/><line x1="36" y1="3" x2="58" y2="3" stroke="${esc(or)}" stroke-width=".4"/><path d="M30 .2 L30.9 2.1 L32.8 3 L30.9 3.9 L30 5.8 L29.1 3.9 L27.2 3 L29.1 2.1Z" fill="${esc(or)}"/></svg>`;
    const etoileB = (cx, cy, k) => `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="9" fill="url(#tHalo-X)"/><g stroke="#C9A656" stroke-width=".25" opacity=".7">${[...Array(16)].map((_, i) => { const a = i * Math.PI / 8, r1 = 4.5, r2 = i % 2 ? 9 : 13; return `<line x1="${(Math.cos(a) * r1).toFixed(2)}" y1="${(Math.sin(a) * r1).toFixed(2)}" x2="${(Math.cos(a) * r2).toFixed(2)}" y2="${(Math.sin(a) * r2).toFixed(2)}"/>`; }).join("")}</g><path d="M0 -7.5 L1.3 -1.3 L7.5 0 L1.3 1.3 L0 9.5 L-1.3 1.3 L-7.5 0 L-1.3 -1.3Z" fill="url(#tOr-X)" stroke="#8E6A1E" stroke-width=".2"/><path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#B8912F" stroke-width=".5"/></g>`;
    const eB = (u, cx, cy, k) => etoileB(cx, cy, k).replace(/-X\)/g, u + ")");

    /* 1. couverture */
    const u1 = "-t" + (++numero);
    const couv = face(u1,
      semis(u1, [["p",20,48,20,1.4],["e",28,30,0,1],["p",16,70,60,1.2],["e",126,34,0,1.1],["p",128,52,-25,1.3],["e",132,74,0,.8],["p",14,96,10,1],["e",18,120,0,.8],["p",134,104,-15,1],["e",130,128,0,.7],["p",40,22,75,.9],["p",108,22,-70,.9]]) +
      eB(u1, 74, 30, 1) +
      `<ellipse cx="74" cy="62" rx="28" ry="26" fill="url(#tHalo${u1})"/><use href="#tBo${u1}" transform="translate(28 36) scale(1.2)"/><use href="#tBo${u1}" transform="translate(120 36) scale(1.2)"/><use href="#tBo${u1}" transform="translate(38 30) scale(.9)"/><use href="#tBo${u1}" transform="translate(110 30) scale(.9)"/>` +
      bouquetT(u1, 50, 83, 1, 1.1) + bouquetT(u1, 98, 83, -1, 1.1) + crecheT(u1, 52, 136, .44) + bouquetT(u1, 29, 193, 1, .92) + bouquetT(u1, 119, 193, -1, .92),
      `${entete ? `<div class="fnt-c" style="top:13mm;padding:0 14mm"><p class="fnt-cap" style="font-size:8.5pt;color:#7A4E2D">${entete}</p></div>` : ""}
${medaillon(u1, 57, 40, 34)}
<div class="fnt-c" style="top:87.5mm"><p style="display:inline-block;padding:.6mm 5mm;border-radius:3mm;background:#9E3A54;color:#FFF8F0;font-size:9pt;font-style:italic;font-weight:600">Sainte Thérèse de l’Enfant-Jésus</p></div>
<div class="fnt-c" style="top:96mm;padding:0 14mm">
${plein(R.noel_titre) ? `<p class="fnt-ti" style="font-size:52pt">${t(R.noel_titre)}</p>` : ""}
${plein(R.noel_sous_titre) ? `<p class="fnt-cap" style="margin-top:2mm;font-size:9pt;color:${esc(or)}">${t(R.noel_sous_titre)}</p>` : ""}
${plein(R.noel_malgache) ? `<p style="margin-top:1.5mm;font-size:12pt;font-style:italic;font-weight:600">${t(R.noel_malgache)}</p>` : ""}
</div>
${plein(R.noel_annee) ? `<div class="fnt-c" style="bottom:14mm"><p class="fnt-cap" style="font-size:9pt;color:#7A4E2D">${t(R.noel_annee)}</p></div>` : ""}`);

    /* 2. intérieur gauche : la Parole */
    const u2 = "-t" + (++numero);
    const intg = face(u2,
      semis(u2, [["e",24,50,0,.9],["p",14,96,30,1.1],["e",126,52,0,.9],["p",134,100,-30,1.1],["e",18,150,0,.7],["p",130,152,40,1]]) +
      bouquetT(u2, 29, 24, 1, .85) + bouquetT(u2, 119, 24, -1, .85) + eB(u2, 74, 46, .8) + bouquetT(u2, 74, 190, 1, .95) + `<use href="#tBo${u2}" transform="translate(52 188) scale(1.1)"/><use href="#tBo${u2}" transform="translate(96 188) scale(1.1)"/>`,
      `<div class="fnt-c" style="top:62mm;padding:0 17mm">
${plein(R.noel_verset) ? `<p style="font-size:14pt;font-style:italic;font-weight:600;line-height:1.35">« ${t(R.noel_verset)} »</p>${plein(R.noel_verset_ref) ? `<p style="font-size:10.5pt;margin-top:1mm">${t(R.noel_verset_ref)}</p>` : ""}` : ""}
${filet}
${plein(R.noel_verset_mg) ? `<p style="margin-top:1mm;font-size:12pt;font-style:italic;line-height:1.35;color:#6E4A35">« ${t(R.noel_verset_mg)} »</p>${plein(R.noel_verset_mg_ref) ? `<p style="font-size:10.5pt;margin-top:1mm">${t(R.noel_verset_mg_ref)}</p>` : ""}` : ""}
${plein(R.noel_devise) ? `<p class="fnt-ti" style="margin-top:7mm;font-size:20pt">${t(R.noel_devise)}</p>${plein(R.noel_devise_ref) ? `<p style="font-size:10.5pt;margin-top:.5mm">${t(R.noel_devise_ref)}</p>` : ""}` : ""}
</div>`);

    /* 3. intérieur droit : les vœux, puis la nouvelle année */
    const u3 = "-t" + (++numero);
    const an = String(R.noel_nouvel_an || "").trim();
    const intd = face(u3,
      semis(u3, [["e",16,16,0,.7],["e",132,16,0,.7],["p",13,40,20,1],["p",135,44,-30,1]]) +
      (an ? `<g transform="translate(74 158)"><g fill="#C9A656">${[[-44,-14,.9],[-48,6,.6],[44,-14,.9],[48,6,.6],[-22,-22,.6],[22,-22,.6],[0,-27,.7],[-40,18,.5],[40,18,.5]].map(([x, y, k]) => `<use href="#tEt${u3}" transform="translate(${x} ${y}) scale(${k})"/>`).join("")}</g><use href="#tCl${u3}" transform="translate(-33 -4) rotate(-16) scale(1.25)"/><use href="#tCl${u3}" transform="translate(33 -4) rotate(16) scale(1.25)"/><use href="#tNo${u3}" transform="translate(0 -14) scale(1.1)"/></g>` : "") +
      bouquetT(u3, 29, 193, 1, .88) + bouquetT(u3, 119, 193, -1, .88),
      `<div class="fnt-c" style="top:18mm;padding:0 16mm">
${plein(R.noel_titre_page) ? `<p class="fnt-ti" style="font-size:24pt">${t(R.noel_titre_page)}</p>` : ""}
<div style="margin-top:3mm">${String(R.noel_voeux || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p style="font-size:12pt;line-height:1.4;margin-top:2mm">${t(x)}</p>`).join("")}</div>
${plein(R.noel_voeux_mg) ? `<p style="margin-top:3mm;font-size:12pt;font-weight:700">${t(R.noel_voeux_mg)}</p>` : ""}
${plein(R.noel_signature) ? `<p style="margin-top:4mm;font-size:11pt;font-style:italic">${t(R.noel_signature)}</p>` : ""}
</div>
${an ? `<div class="fnt-c" style="top:150mm"><p class="fnt-cap" style="font-size:30pt;letter-spacing:1.5mm;line-height:1"><span class="fnt-or">${t(an)}</span></p>${plein(R.noel_bonne_annee) ? `<p class="fnt-ti" style="margin-top:1.5mm;font-size:22pt">${t(R.noel_bonne_annee)}</p>` : ""}</div>` : ""}`);

    /* 4. dos */
    const u4 = "-t" + (++numero);
    const dos = face(u4,
      semis(u4, [["e",40,60,0,.8],["p",108,62,-20,1],["e",110,150,0,.7],["p",38,148,30,1]]) + bouquetT(u4, 74, 132, 1, .85),
      `<img src="logo-144.webp" alt="" style="position:absolute;left:62mm;top:70mm;width:24mm;height:24mm;object-fit:contain;mix-blend-mode:multiply">
<div class="fnt-c" style="top:98mm;padding:0 18mm">${[R.noel_entete_1, R.noel_entete_2].filter(plein).map((x) => `<p class="fnt-cap" style="font-size:9pt;color:#7A4E2D;margin-top:1mm">${t(x)}</p>`).join("")}<p style="font-size:10pt;font-style:italic;margin-top:1mm">Sainte Thérèse de l’Enfant-Jésus</p></div>
${plein(R.noel_pied) ? `<div class="fnt-c" style="top:148mm"><p class="fnt-cap" style="font-size:9pt;color:${esc(or)}">${t(R.noel_pied)}</p></div>` : ""}
${plein(R.noel_dos) ? `<div class="fnt-c" style="bottom:16mm;padding:0 18mm"><p style="font-size:11pt">${t(R.noel_dos)}</p></div>` : ""}`);

    return [["Couverture", couv], ["Intérieur, à gauche", intg], ["Intérieur, à droite", intd], ["Dos", dos]];
  }
  function carteTherese(R) { return facesTherese(R)[0][1]; }

  /* ---------- modèle « comme le Sakafom-pitiavana » (A5 portrait, en mm) ---------- */
  const CSS_M = `<style>
.fnm{width:148mm;height:210mm;position:relative;overflow:hidden;background:#FAF5E9;font-family:'Noto Serif',Georgia,serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
.fnm *{box-sizing:border-box}.fnm p{margin:0;text-align:center!important;hyphens:none!important;-webkit-hyphens:none!important;text-indent:0}
.fnm .fnm-l{position:absolute;left:0;top:0;width:148mm;height:210mm}
.fnm .fnm-c{position:absolute;left:0;right:0;text-align:center}
.fnm .fnm-or{background:linear-gradient(180deg,#E6C873 0%,#B8912F 45%,#8E6A1E 60%,#D9B860 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .25mm 0 rgba(110,80,20,.35))}
.fnm .fnm-ti{font-family:Lobster,cursive;line-height:1.1}
.fnm .fnm-k{display:inline-block;background:rgba(255,255,255,.72);border:.25mm solid #C9A656;border-radius:2mm}
.fnm .fnm-w{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(178,210,242,.7),rgba(178,210,242,.42) 55%,rgba(178,210,242,0) 100%)}
</style>`;
  const cadre = (W, H, d, k) => `M${d + k} ${d} H${W - d - k} A${k} ${k} 0 0 0 ${W - d} ${d + k} V${H - d - k} A${k} ${k} 0 0 0 ${W - d - k} ${H - d} H${d + k} A${k} ${k} 0 0 0 ${d} ${H - d - k} V${d + k} A${k} ${k} 0 0 0 ${d + k} ${d} Z`;
  function filetM(w) {
    return `<svg viewBox="0 0 60 4" style="width:${w}mm;height:${(w * 0.06).toFixed(1)}mm;display:block;margin:1.2mm auto" aria-hidden="true"><g fill="#B8912F"><line x1="2" y1="2" x2="25" y2="2" stroke="#B8912F" stroke-width=".35"/><line x1="35" y1="2" x2="58" y2="2" stroke="#B8912F" stroke-width=".35"/><path d="M30 .2 L31.8 2 L30 3.8 L28.2 2Z"/><circle cx="26.3" cy="2" r=".55"/><circle cx="33.7" cy="2" r=".55"/><circle cx="1.3" cy="2" r=".4"/><circle cx="58.7" cy="2" r=".4"/></g></svg>`;
  }
  function carteSakafo(R) {
    const u = "-m" + (++numero), W = 148, H = 210;
    const bleu = couleur(R.noel_bleu, DEFAUT.noel_bleu);
    let gu = "", go = "";
    for (let a = 0; a < 180; a += 6) { gu += `<ellipse rx="30" ry="11" transform="rotate(${a})"/>`; go += `<ellipse rx="19" ry="7" transform="rotate(${a + 3})"/>`; }
    const coin = (t) => `<use href="#mCo${u}" transform="${t}"/>`;
    const svg = `<svg class="fnm-l" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
<linearGradient id="mGf${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3C36A"/><stop offset=".35" stop-color="#B8912F"/><stop offset=".55" stop-color="#E9CF83"/><stop offset=".8" stop-color="#9C7524"/><stop offset="1" stop-color="#D4AF5A"/></linearGradient>
<linearGradient id="mEg${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6C873"/><stop offset=".5" stop-color="#B8912F"/><stop offset="1" stop-color="#8E6A1E"/></linearGradient>
<linearGradient id="mFg${u}" x1="0" y1="0" x2="0" y2="1"><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="mFm${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#mFg${u})"/></mask>
<clipPath id="mFc${u}" clipPathUnits="userSpaceOnUse"><path d="${cadre(W, H, 6.3, 7.2)}"/></clipPath>
<g id="mCo${u}"><g fill="#B8912F"><circle cx="5.6" cy="5.6" r=".75"/><path d="M5.6 3.4 q.55 1.3 0 2.2 q-.55 -.9 0 -2.2z M3.4 5.6 q1.3 .55 2.2 0 q-.9 -.55 -2.2 0z M7.8 5.6 q-1.3 .55 -2.2 0 q.9 -.55 2.2 0z M5.6 7.8 q.55 -1.3 0 -2.2 q-.55 .9 0 2.2z"/></g><g fill="none" stroke="#B8912F" stroke-width=".3" stroke-linecap="round"><path d="M9.2 9.2 C11.5 8.2 14 8.3 16.5 7"/><path d="M16.5 7 c1.2 -.6 1.1 -2 .1 -2 c-.8 0 -.9 1 -.2 1.1"/><path d="M9.2 9.2 C8.2 11.5 8.3 14 7 16.5"/><path d="M7 16.5 c-.6 1.2 -2 1.1 -2 .1 c0 -.8 1 -.9 1.1 -.2"/><path d="M9.2 9.2 c1.6 1.6 1.4 3.4 .2 3.6 c-1 .1 -1.2 -1.1 -.4 -1.3"/></g><g fill="#B8912F" fill-opacity=".25" stroke="#B8912F" stroke-width=".2"><path d="M12.8 8.1 q1 -1.6 2.6 -1.3 q-1 1.5 -2.6 1.3z"/><path d="M8.1 12.8 q-1.6 1 -1.3 2.6 q1.5 -1 1.3 -2.6z"/></g><circle cx="9.2" cy="9.2" r=".55" fill="#B8912F"/></g>
<g id="mLy${u}"><path d="M0 0 C-.6 -2.2 -2.2 -4.2 -4.6 -5.2 C-3 -5.6 -1.6 -5.1 -.7 -4.1 C-.9 -5.8 -.5 -7.3 0 -8.4 C.5 -7.3 .9 -5.8 .7 -4.1 C1.6 -5.1 3 -5.6 4.6 -5.2 C2.2 -4.2 .6 -2.2 0 0Z" fill="#FFFFFF" stroke="#C9A656" stroke-width=".22"/><path d="M0 0 C-.3 -2 -.2 -3.6 0 -5 C.2 -3.6 .3 -2 0 0Z" fill="#EEF4E4"/><g stroke="#B8912F" stroke-width=".14" fill="none"><path d="M0 -2.5 L-1.3 -6.4"/><path d="M0 -2.5 L0 -7"/><path d="M0 -2.5 L1.3 -6.4"/></g><g fill="#B8912F"><ellipse cx="-1.35" cy="-6.6" rx=".22" ry=".42"/><ellipse cx="0" cy="-7.2" rx=".22" ry=".42"/><ellipse cx="1.35" cy="-6.6" rx=".22" ry=".42"/></g><path d="M-.5 .2 q.5 1 1 0 l-.15 .9 h-.7z" fill="#8DB58A"/></g>
<g id="mLb${u}"><path d="M0 0 C-1 -1.5 -.9 -4 0 -5.6 C.9 -4 1 -1.5 0 0Z" fill="#FFFFFF" stroke="#C9A656" stroke-width=".2"/><path d="M0 -.2 v-4.6" stroke="#D9E6CC" stroke-width=".3"/></g>
<path id="mLf${u}" d="M0 0 q2.2 -1 5.5 -.2 q-3.2 1.4 -5.5 .2z" fill="#9CC096" stroke="#6E9A69" stroke-width=".18"/>
<g id="mLs${u}"><path d="M0 15 C.8 7 -.8 -2 0 -10" fill="none" stroke="#6E9A69" stroke-width=".35"/><use href="#mLf${u}" transform="translate(.2 9) rotate(-30)"/><use href="#mLf${u}" transform="translate(.1 6) rotate(200)"/><use href="#mLf${u}" transform="translate(-.2 1) rotate(-20)"/><use href="#mLf${u}" transform="translate(-.1 -3) rotate(210)"/><use href="#mLy${u}" transform="translate(0 -9.5) rotate(-12) scale(.95)"/><use href="#mLy${u}" transform="translate(.3 -2.5) rotate(55) scale(.85)"/><use href="#mLy${u}" transform="translate(-.1 4) rotate(-58) scale(.8)"/><use href="#mLb${u}" transform="translate(.4 11) rotate(40) scale(.8)"/></g>
</defs>
<g clip-path="url(#mFc${u})"><image href="marial-maison6-m.webp" x="-22" y="86" width="192" height="129.5" preserveAspectRatio="xMidYMax slice" opacity=".42" mask="url(#mFm${u})"/></g>
<path d="${cadre(W, H, 4.8, 7.2)}" fill="none" stroke="url(#mGf${u})" stroke-width=".65"/><path d="${cadre(W, H, 5.55, 7.2)}" fill="none" stroke="#C9A656" stroke-width=".25" stroke-dasharray=".25 .5" stroke-linecap="round"/><path d="${cadre(W, H, 6.3, 7.2)}" fill="none" stroke="url(#mGf${u})" stroke-width=".22"/>
<g transform="translate(74 78)"><g fill="none" stroke="#9CC2E8" stroke-width=".1" opacity=".22">${gu}</g><g fill="none" stroke="#D8C08A" stroke-width=".09" opacity=".4">${go}</g></g>
${coin("translate(1 1)")}${coin(`translate(${W} 0) scale(-1 1) translate(1 1)`)}${coin(`translate(0 ${H}) scale(1 -1) translate(1 1)`)}${coin(`translate(${W} ${H}) scale(-1 -1) translate(1 1)`)}
<use href="#mLs${u}" transform="translate(17 150) scale(1.7)"/><use href="#mLs${u}" transform="translate(131 150) scale(-1.7 1.7)"/>
</svg>`;
    const therese = `<div style="position:absolute;right:13mm;top:12mm;width:15mm;height:20mm"><svg viewBox="0 0 50 66" style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.8" ry="31.8" fill="#FFFDF6"/></svg><img src="sk-therese-marial.webp" alt="" style="position:absolute;left:8%;top:6%;width:84%;height:88%;object-fit:cover;object-position:50% 20%;border-radius:50%"><svg viewBox="0 0 50 66" style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.8" ry="31.8" fill="none" stroke="url(#mEg${u})" stroke-width="1.4"/><ellipse cx="25" cy="33" rx="21.2" ry="29.2" fill="none" stroke="#B8912F" stroke-width=".45"/></svg></div>
<div style="position:absolute;right:9.5mm;top:31.5mm"><svg viewBox="0 0 22 6" style="width:22mm;height:6mm;display:block" aria-hidden="true"><path d="M0 1.3 L3 1.3 L2 3 L3 4.7 L0 4.7 Z" fill="#9C7524"/><path d="M22 1.3 L19 1.3 L20 3 L19 4.7 L22 4.7 Z" fill="#9C7524"/><path d="M2.4 .6 Q11 -.2 19.6 .6 L19.6 4.6 Q11 3.8 2.4 4.6 Z" fill="url(#mGf${u})" stroke="#8E6A1E" stroke-width=".15"/><text x="11" y="3.15" text-anchor="middle" font-family="'Noto Serif',Georgia,serif" font-weight="700" font-style="italic" font-size="2.6" fill="#FFFDF6">Ste Thérèse</text></svg></div>`;
    const t = (x) => esc(x);
    const entete = [R.noel_entete_1, R.noel_entete_2].filter(plein).map(t).join("<br>");
    return `${CSS_M}<div class="fnm" style="color:${esc(bleu)}">${svg}
<div class="fnm-w" style="left:-30mm;top:118mm;width:62mm;height:52mm"></div><div class="fnm-w" style="right:-30mm;top:118mm;width:62mm;height:52mm"></div>
<img src="logo-144.webp" alt="" style="position:absolute;left:13mm;top:12.5mm;width:17mm;height:17mm;object-fit:contain;mix-blend-mode:multiply">
${therese}
${entete ? `<div class="fnm-c" style="top:15mm;padding:0 33mm;font-size:7.6pt;font-weight:700;letter-spacing:.35mm;line-height:1.35;text-transform:uppercase">${entete}</div>` : ""}
<div class="fnm-c" style="top:38mm;padding:0 20mm">
<svg viewBox="0 0 60 60" style="width:8mm;height:8mm;display:block;margin:0 auto" aria-hidden="true"><path d="M30 2 L35 25 L58 30 L35 35 L30 58 L25 35 L2 30 L25 25 Z" fill="url(#mEg${u})"/><path d="M18 18 L42 42 M42 18 L18 42" stroke="#B8912F" stroke-width="2"/></svg>
${plein(R.noel_intro) ? `<p style="margin-top:2mm;font-size:9.5pt;font-style:italic;font-weight:700;line-height:1.3;text-wrap:balance">${t(R.noel_intro)}</p>` : ""}
${plein(R.noel_titre) ? `<p class="fnm-ti" style="margin-top:1.5mm;font-size:38pt"><span class="fnm-or">${t(R.noel_titre)}</span></p>` : ""}
${plein(R.noel_sous_titre) ? `<p style="margin-top:1mm;font-size:9.5pt;font-weight:600;letter-spacing:.9mm;color:#B8912F;text-transform:uppercase">${t(R.noel_sous_titre)}</p>` : ""}
${plein(R.noel_malgache) ? `<p style="margin-top:1mm;font-size:10.5pt;font-style:italic;font-weight:700">${t(R.noel_malgache)}</p>` : ""}
${filetM(50)}
${plein(R.noel_verset) ? `<div class="fnm-k" style="margin-top:1.5mm;padding:2mm 5mm;max-width:98mm"><p style="font-size:10.5pt;font-style:italic;font-weight:700;line-height:1.3"><span style="color:#B8912F;font-size:14pt;line-height:0">“</span> ${t(R.noel_verset)} <span style="color:#B8912F;font-size:14pt;line-height:0">”</span></p>${plein(R.noel_verset_ref) ? `<p style="font-size:7.5pt;margin-top:.6mm;letter-spacing:.3mm">${t(R.noel_verset_ref)}</p>` : ""}</div>` : ""}
${plein(R.noel_verset_mg) ? `<p style="margin:2.5mm auto 0;max-width:96mm;font-size:9pt;font-style:italic;line-height:1.3">« ${t(R.noel_verset_mg)} »</p>${plein(R.noel_verset_mg_ref) ? `<p style="font-size:7.5pt;margin-top:.5mm">${t(R.noel_verset_mg_ref)}</p>` : ""}` : ""}
${plein(R.noel_devise) ? `<p class="fnm-ti" style="margin:3mm auto 0;max-width:92mm;font-size:13.5pt"><span class="fnm-or">${t(R.noel_devise)}</span></p>${plein(R.noel_devise_ref) ? `<p style="font-size:7.5pt;margin-top:.3mm">${t(R.noel_devise_ref)}</p>` : ""}` : ""}
</div>
${plein(R.noel_pied) ? `<div class="fnm-c" style="bottom:11mm"><span class="fnm-k" style="padding:.8mm 5mm;font-size:8pt;font-weight:700;letter-spacing:.5mm;text-transform:uppercase">${t(R.noel_pied)}</span></div>` : ""}
</div>`;
  }

  /* La carte garde sa vraie taille (560 × 794) et se réduit à la largeur disponible. */
  const faces = (R) => (R.noel_modele === "therese" || !["sakafo", "roses"].includes(R.noel_modele) ? facesTherese(R) : [["Carte", carte(R)]]);
  function placerCarte(boite, html) {
    try { skPolices(); } catch (e) {}
    boite.innerHTML = `<div class="fnc-zoom" style="width:560px;transform-origin:0 0">${html}</div>`;
    const z = boite.firstElementChild;
    const ajuster = () => { const k = Math.min(1, (boite.clientWidth || 560) / 560); z.style.transform = `scale(${k})`; boite.style.height = Math.round(794 * k) + "px"; };
    ajuster();
    try { if (boite._ro) boite._ro.disconnect(); boite._ro = new ResizeObserver(ajuster); boite._ro.observe(boite); } catch (e) {}
  }

  /* Carte pliée une fois, format fermé A6 (105 × 148 mm) : une feuille A4 donne 2 cartes.
     Recto : dos | couverture (deux fois) ; verso : intérieur gauche | intérieur droit (deux fois).
     Imprimer recto-verso en retournant sur le bord long, couper au milieu de la feuille, plier chaque carte en deux. */
  function imprimer(R) {
    try { skPolices(); } catch (e) {}
    const F4 = faces(R);
    if (F4.length < 4) { printPages(`<style>@page{size:148mm 210mm;margin:0}</style>${F4[0][1]}`); return; }
    const k = 0.7095;
    const a6 = (h) => `<div style="width:105mm;height:148.5mm;overflow:hidden;position:relative;flex:none"><div style="position:absolute;left:0;top:0;width:148mm;height:210mm;transform:scale(${k});transform-origin:0 0">${h}</div></div>`;
    const carteOuverte = (g, d, bas) => `<div style="width:210mm;height:148.5mm;display:flex;position:relative${bas ? "" : ";border-bottom:.2mm dashed #b9b9b9"}">${a6(g)}${a6(d)}<div style="position:absolute;left:104.9mm;top:0;bottom:0;border-left:.15mm dotted #d0d0d0"></div></div>`;
    const feuille = (g, d) => `<div style="width:210mm;height:297mm;overflow:hidden;break-after:page">${carteOuverte(g, d)}${carteOuverte(g, d, true)}</div>`;
    printPages(`<style>@page{size:210mm 297mm;margin:0}</style>${feuille(F4[3][1], F4[0][1])}${feuille(F4[1][1], F4[2][1])}`);
  }
  const BOITE = 'class="fn-boite" style="width:100%;overflow:hidden;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.12);background:#fff"';
  function vitrine(R, nom) {
    const F4 = faces(R);
    if (F4.length < 4) return `<div ${BOITE} data-fn-face="0" style="max-width:420px"></div>`;
    return `<div style="max-width:420px"><div ${BOITE} data-fn-face="0" role="img" aria-label="${esc(nom)}"></div>
<p class="text-xs text-muted mt-2">Carte pliée une fois, 105 × 148 mm fermée : couverture, intérieur (gauche et droite) et dos. Impression : une feuille A4 recto-verso (retourner sur le bord long) donne 2 cartes ; couper au milieu, puis plier.</p>
<div class="grid grid-cols-3 gap-2 mt-2">${[1, 2, 3].map((i) => `<figure style="margin:0"><div ${BOITE} data-fn-face="${i}"></div><figcaption class="text-xs text-muted mt-1" style="text-align:center">${esc(F4[i][0])}</figcaption></figure>`).join("")}</div></div>`;
  }
  function remplir(racine, R) {
    const F4 = faces(R);
    racine.querySelectorAll("[data-fn-face]").forEach((b) => { const f = F4[Number(b.dataset.fnFace)]; if (f) placerCarte(b, f[1]); });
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
  <div>${vitrine(R, "Carte de vœux : " + [R.noel_titre, R.noel_sous_titre].filter(plein).join(" "))}
  <button type="button" class="btn btn-ghost btn-sm mt-3" data-fn-print>🖨 Imprimer (A4, 2 cartes)</button></div>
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
    remplir(app, R);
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
    <div><p class="eyebrow mb-2">Aperçu de la carte (mis à jour pendant la saisie)</p><div id="fnApercu"></div>
      <div class="flex flex-wrap gap-2 mt-3"><button type="button" class="btn btn-ghost btn-sm" id="fnPrint">🖨 Imprimer (A4, 2 cartes)</button><button type="button" class="btn btn-ghost btn-sm" id="fnVoir">Voir l’onglet Fêtes →</button></div></div>
  </div>
</div>`;
    const lireForm = () => { const R = { ...F }; e.querySelectorAll("[data-fn]").forEach((x) => { R[x.dataset.fn] = x.value; }); return R; };
    let t = null;
    const apercu = () => { const R = lireForm(), z = $("#fnApercu"); z.innerHTML = vitrine(R, "Aperçu de la carte"); remplir(z, R); };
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

  window.FETES = { public: publicRender, admin: adminRender, DEFAUT, faces: (R) => faces({ ...DEFAUT, ...(R || {}) }) };
  window.__M_fetes = 1;
})();
