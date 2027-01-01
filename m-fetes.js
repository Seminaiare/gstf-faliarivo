/* GSTF : morceau « fetes » (v738 ; v739 : carte « Sainte Thérèse » pliée une fois, décor de Noël et de Nouvel An ; modèle marial ; v740 : couleurs vives, ciel et soleil ;
   v836 : impression avec marges de sécurité et traits de coupe, sans page du code QR ;
   v837 : références bibliques sans capitales forcées, légende plus lisible, textes d’origine sans répétition ;
   v838 : option « Économie d’encre »), chargé à la demande.
   L'onglet « Fêtes » et Administration › Fêtes : tout est modifiable, comme le Sakafom-pitiavana.
   - Les réglages sont gardés dans reglages (clé « fetes ») ; sans réglage enregistré, les textes d'origine servent.
   - La carte de Noël est dessinée par le site à partir des réglages (A5, imprimable), sans image figée.
   - Un champ laissé vide n'apparaît pas sur le site : rien « à confirmer » n'est montré au public.
   - Citations bibliques en français : Bible de Jérusalem (règle du 4 décembre 2026). */
(() => {
  const DEFAUT = {
    fetes_auto: "oui",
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
    noel_acclamation: "Gloria in excelsis Deo",
    noel_devise: "Emmanuel, ce qui se traduit : “Dieu avec nous”",
    noel_devise_ref: "Mt 1, 23",
    noel_pied: "Noël 2026 · Krismasy 2026",
    noel_modele: "therese",
    noel_couleurs: "vives",
    noel_encre: "complete",
    noel_image: "tableau",
    noel_img_nativite: "",
    noel_legende: "Gerard van Honthorst, L’Adoration des bergers (1622)",
    noel_img_saint: "",
    noel_ruban: "Sainte Thérèse de l’Enfant-Jésus",
    noel_img_maison: "",
    noel_anges: "oui",
    noel_guirlandes: "oui",
    noel_ornements: "oui",
    noel_feux: "oui",
    noel_coins: "baroque",
    noel_decor: "roses_houx",
    noel_bleu: "#1B4C82",
    noel_or: "#A9853F",
    noel_fond: "#FBF7EE",
    noel_titre_page: "Joyeux Noël !",
    noel_voeux: "Les Pères et les Frères du Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus de Faliarivo-Ambanidia vous souhaitent un joyeux et saint Noël.\n\nQue l’Emmanuel, Dieu avec nous, apporte sa paix à vos familles et à vos communautés. Merci à tous ceux qui soutiennent la formation des futurs prêtres par leur prière et leur générosité.",
    noel_voeux_mg: "",
    noel_signature: "Les Pères et les Frères du Grand Séminaire",
    noel_nouvel_an: "2027",
    noel_bonne_annee: "Bonne et sainte année",
    noel_dos: "www.gstf-faliarivo.ovh",
    noel_env_exp: "Grand Séminaire de Théologie\nSainte Thérèse de l’Enfant-Jésus\nFaliarivo - Ambanidia · Lot VB 5 bis\n101 Antananarivo · Madagascar",
    fp_afficher: "oui",
    fp_titre: "Fête patronale 2027",
    fp_saint: "Sainte Thérèse de l’Enfant-Jésus",
    fp_date: "2027-10-31",
    fp_heure: "9 h 30",
    fp_lieu: "Grand Séminaire de Théologie, Faliarivo-Ambanidia",
    fp_programme: "9 h 30 : sainte messe\nRepas fraternel (à confirmer)\nAnimation (à confirmer)",
    fp_participation: "",
    fp_verset: "",
    fp_verset_ref: "",
    fp_reservations: "",
    fp_note: "Le programme complet et l’invitation seront publiés ici.",
    /* l'invitation : même carte que Noël, seul le contenu change */
    fp_carte: "non",
    fp_modele: "therese",
    fp_couleurs: "vives",
    fp_encre: "complete",
    fp_titre_carte: "Fête patronale",
    fp_malgache: "",
    fp_img: "",
    fp_legende: "",
    fp_img_saint: "",
    fp_acclamation: "Ma vocation, c’est l’Amour !",
    fp_verset_carte: "En vérité je vous le dis, si vous ne retournez à l’état des enfants, vous n’entrerez pas dans le Royaume des Cieux.",
    fp_verset_carte_ref: "Mt 18, 3",
    fp_verset_mg: "",
    fp_verset_mg_ref: "",
    fp_devise: "Je ferai tomber une pluie de roses",
    fp_devise_ref: "Sainte Thérèse de l’Enfant-Jésus",
    fp_titre_inv: "Invitation",
    fp_invitation: "Les Pères et les Frères du Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus de Faliarivo-Ambanidia ont la joie de vous inviter à la fête patronale de leur Séminaire.",
    fp_invitation_mg: "",
    fp_signature: "Les Pères et les Frères du Grand Séminaire",
    fp_anges: "oui",
    fp_guirlandes: "oui",
    fp_ornements: "oui",
    fp_coins: "rosace"
  };

  /* [clé, libellé, genre] : genre = text, long (toute la largeur), area, color, date, ou select:valeur=Libellé,… */
  const CHAMPS = [
    ["Mise à jour de la page", [
      ["fetes_auto", "Mise à jour automatique selon le calendrier", "select:oui=Oui (Noël en son temps\u00a0; fête patronale suivante),non=Non (tout à la main)"]
    ]],
    ["Noël · la carte", [
      ["noel_afficher", "Montrer Noël dans l’onglet Fêtes", "select:oui=Oui,non=Non"],
      ["noel_modele", "Modèle de la carte", "select:therese=Sainte Thérèse (médaillon, pluie de roses),sakafo=Marial, comme le Sakafom-pitiavana (photo du Séminaire, lys),roses=Roses et houx,nuit=Nuit de Bethléem (ciel étoilé),vitrail=Vitrail (verres de couleur),icone=Icône dorée (fond d’or),malagasy=Malagasy (lamba et terre rouge),enluminure=Enluminure (manuscrit, vigne et or),mosaique=Mosaïque (tesselles d’or et de bleu),brocart=Brocart (velours rouge et or),banque_v=Carte bancaire debout (105 × 148),banque_h=Carte bancaire couchée (148 × 105, pliée en haut)"],
      ["noel_annee", "Petit titre au-dessus (ex. Noël 2026)", "text"],
      ["noel_entete_1", "En-tête, 1re ligne", "text"],
      ["noel_entete_2", "En-tête, 2e ligne", "text"],
      ["noel_intro", "Phrase d’introduction", "area"],
      ["noel_titre", "Grand titre (écriture manuscrite)", "text"],
      ["noel_sous_titre", "Sous le titre", "text"],
      ["noel_malgache", "Ligne en malgache", "long"],
      ["noel_acclamation", "Acclamation au-dessus du verset, en capitales dorées (vide = pas affichée)", "long"],
      ["noel_verset", "Verset (sans les guillemets ; Bible de Jérusalem)", "area"],
      ["noel_verset_ref", "Référence du verset", "text"],
      ["noel_verset_mg", "Verset en malgache (sans les guillemets)", "area"],
      ["noel_verset_mg_ref", "Référence du verset en malgache", "text"],
      ["noel_devise", "Phrase finale (écriture manuscrite)", "long"],
      ["noel_devise_ref", "Référence de la phrase finale", "text"],
      ["noel_pied", "Bas de la carte", "long"],
      ["noel_couleurs", "Couleurs (modèles Sainte Thérèse et carte bancaire)", "select:vives=Marevaka : ciel bleu, soleil, rouge et or,rouge=Rouge royal et or,vert=Vert sapin et or,bleu=Bleu marial et or,douces=Douces : crème et rose"],
      ["noel_encre", "Encre (impression et aperçu)", "select:complete=Complète : fonds en couleur (pour un imprimeur),economie=Économie d’encre : fonds blancs (imprimante de bureau)"],
      ["noel_image", "Nativité sur la couverture (modèle Sainte Thérèse)", "select:tableau=Un tableau (Honthorst, ou l’image choisie ci-dessous),dessin=Le dessin du Séminaire,aucune=Aucune"],
      ["noel_img_nativite", "Image du tableau (vide = L’Adoration des bergers de Honthorst)", "image"],
      ["noel_legende", "Légende sous le tableau (vide = pas de légende)", "long"],
      ["noel_img_saint", "Photo du médaillon (vide = sainte Thérèse)", "image"],
      ["noel_ruban", "Texte du ruban sous le médaillon", "long"],
      ["noel_img_maison", "Photo au dos (vide = la maison du Séminaire)", "image"],
      ["noel_anges", "Anges à la trompette (intérieur gauche)", "select:oui=Oui,non=Non"],
      ["noel_guirlandes", "Guirlandes de sapin (couverture)", "select:oui=Oui,non=Non"],
      ["noel_ornements", "Ornements dorés des coins", "select:oui=Oui,non=Non"],
      ["noel_coins", "Style des quatre angles", "select:baroque=Baroque doré (volutes et perle rouge),rosace=Rosace d’or et feuillage,filigrane=Filigrane d’or (fines volutes),lys=Fleur de lys et rayons,roses=Rose et vrilles d’or"],
      ["noel_feux", "Feux d’artifice autour de la nouvelle année", "select:oui=Oui,non=Non"],
      ["noel_decor", "Décor des coins (modèle Roses et houx)", "select:roses_houx=Roses et houx,roses=Roses seules,aucun=Sans décor"],
      ["noel_bleu", "Couleur du texte (modèle marial)", "color"],
      ["noel_or", "Couleur de l’or", "color"],
      ["noel_fond", "Couleur du fond (modèle Roses et houx)", "color"]
    ]],
    ["Noël · le texte à côté de la carte", [
      ["noel_titre_page", "Titre", "long"],
      ["noel_voeux", "Texte des vœux (une ligne vide = un nouveau paragraphe)", "area"],
      ["noel_voeux_mg", "Dernière ligne, en gras (vide = pas affichée ; la phrase en malgache est déjà sur la couverture)", "long"]
    ]],
    ["Noël · carte pliée (modèle Sainte Thérèse) : intérieur et dos", [
      ["noel_signature", "Signature, à l’intérieur", "long"],
      ["noel_nouvel_an", "Nouvel An : l’année en chiffres dorés (vide = pas de décor de Nouvel An)", "text"],
      ["noel_bonne_annee", "Nouvel An : le souhait sous l’année", "text"],
      ["noel_dos", "Dos de la carte : adresse ou site", "long"],
      ["noel_env_exp", "Enveloppe (C6) : l’expéditeur, une ligne par ligne", "area"]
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
    ]],
    ["Fête patronale · l’invitation (même carte que Noël, autre contenu)", [
      ["fp_carte", "Montrer l’invitation (carte) dans l’onglet Fêtes", "select:non=Non (en préparation),oui=Oui"],
      ["fp_modele", "Modèle de l’invitation", "select:therese=Sainte Thérèse (médaillon, pluie de roses),nuit=Nuit étoilée,vitrail=Vitrail (verres de couleur),icone=Icône dorée (fond d’or),malagasy=Malagasy (lamba et terre rouge),enluminure=Enluminure (manuscrit, vigne et or),mosaique=Mosaïque (tesselles d’or et de bleu),brocart=Brocart (velours rouge et or),banque_v=Carte bancaire debout (105 × 148),banque_h=Carte bancaire couchée (148 × 105, pliée en haut)"],
      ["fp_couleurs", "Couleurs de l’invitation", "select:vives=Marevaka (ciel bleu et soleil),rouge=Rouge royal et or,vert=Vert sapin et or,bleu=Bleu marial et or,douces=Douces (crème et rose)"],
      ["fp_encre", "Encre (impression et aperçu)", "select:complete=Complète : fonds en couleur (pour un imprimeur),economie=Économie d’encre : fonds blancs (imprimante de bureau)"],
      ["fp_titre_carte", "Couverture : grand titre", "text"],
      ["fp_malgache", "Couverture : ligne en malgache (vide = pas affichée)", "long"],
      ["fp_img", "Couverture : image dans le cadre doré (vide = la maison du Séminaire)", "image"],
      ["fp_legende", "Légende sous l’image (vide = pas affichée)", "long"],
      ["fp_img_saint", "Médaillon de sainte Thérèse (vide = l’image d’origine)", "image"],
      ["fp_acclamation", "Intérieur gauche : bandeau rouge", "text"],
      ["fp_verset_carte", "Intérieur gauche : verset (Bible de Jérusalem, sans les guillemets)", "area"],
      ["fp_verset_carte_ref", "Référence du verset", "text"],
      ["fp_verset_mg", "Verset en malgache (vide = pas affiché)", "area"],
      ["fp_verset_mg_ref", "Référence du verset en malgache", "text"],
      ["fp_devise", "Intérieur gauche : phrase en bas", "long"],
      ["fp_devise_ref", "Auteur de la phrase", "text"],
      ["fp_titre_inv", "Intérieur droit : titre", "text"],
      ["fp_invitation", "Intérieur droit : texte de l’invitation (la date, l’heure et le lieu s’ajoutent tout seuls)", "area"],
      ["fp_invitation_mg", "Texte en malgache (vide = pas affiché)", "area"],
      ["fp_signature", "Signature", "long"],
      ["fp_anges", "Anges à la trompette", "select:oui=Oui,non=Non"],
      ["fp_guirlandes", "Guirlandes de roses sur la couverture", "select:oui=Oui,non=Non"],
      ["fp_ornements", "Ornements dorés aux coins", "select:oui=Oui,non=Non"],
      ["fp_coins", "Style des quatre angles", "select:baroque=Baroque doré (volutes et perle rouge),rosace=Rosace d’or et feuillage,filigrane=Filigrane d’or (fines volutes),lys=Fleur de lys et rayons,roses=Rose et vrilles d’or"]
    ]]
  ];

  let F = { ...DEFAUT };
  let charge = false;
  let numero = 0;
  const couleur = (c, d) => (/^#[0-9a-f]{6}$/i.test(String(c || "")) ? String(c) : d);
  const plein = (x) => String(x == null ? "" : x).trim() !== "";
  const majuscule = (t) => String(t || "").replace(/^./, (c) => c.toUpperCase());
  const dateFr = (d) => { try { return d ? majuscule(skDateFr(d)) : ""; } catch (e) { return ""; } };

  /* ---------- mise à jour automatique (décision du Père Préfet, 1er janvier 2027) ----------
     Calculée à l’affichage, sans rien écrire dans la base :
     - Noël paraît du 1er dimanche de l’Avent au Baptême du Seigneur, avec les années justes ;
     - la fête patronale est le dernier dimanche d’octobre ; le lendemain, l’édition suivante est annoncée, « programme à venir ».
     Une date enregistrée et pas encore passée est toujours respectée. « fetes_auto » = non : tout reste à la main. */
  const isoJ = (a, m, j) => new Date(Date.UTC(a, m, j)).toISOString().slice(0, 10), semJ = (a, m, j) => new Date(Date.UTC(a, m, j)).getUTCDay();
  const avent1 = (a) => isoJ(a, 11, 25 - (semJ(a, 11, 25) || 7) - 21);
  const bapteme = (a) => { const e = 2 + (7 - semJ(a, 0, 2)) % 7; return isoJ(a, 0, e + (e >= 7 ? 1 : 7)); }; /* même règle que liturgieDuJour */
  const patronale = (a) => isoJ(a, 9, 31 - semJ(a, 9, 31));
  const jourFetes = () => (typeof jourMg == "function" ? jourMg() : TODAY);
  const decaler = (t, n) => String(t == null ? "" : t).replace(/\b20\d\d\b/g, (x) => String(Number(x) + n));
  const noelAnnees = (R, annee) => {
    const m = String(R.noel_annee || "").match(/\b20\d\d\b/) || String(R.noel_pied || "").match(/\b20\d\d\b/), n = m ? annee - Number(m[0]) : 0;
    if (!n) return R;
    const S = { ...R };
    CHAMPS.forEach(([, l]) => l.forEach(([k, , g]) => { if (/^noel_/.test(k) && k !== "noel_legende" && ["text", "long", "area"].includes(g)) S[k] = decaler(R[k], n); }));
    return S;
  };
  /* l’édition suivante de la fête patronale, ou null si la date enregistrée n’est pas passée */
  function patronaleSuivante(R, jour) {
    const d = String(R.fp_date || "");
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || jour <= d) return null;
    let a = Number(d.slice(0, 4)) + 1;
    while (patronale(a) < jour) a++;
    return { annee: a, date: patronale(a), titre: decaler(R.fp_titre, a - Number(d.slice(0, 4))) };
  }
  /* ce que la page publique montre ce jour-là */
  function fetesDuJour(R0, jour = jourFetes()) {
    if (R0.fetes_auto === "non") return R0;
    const a = Number(jour.slice(0, 4)), noel = jour <= bapteme(a) ? a - 1 : jour >= avent1(a) ? a : 0;
    const R = noel ? { ...noelAnnees(R0, noel) } : { ...R0, noel_afficher: "non" }, s = patronaleSuivante(R0, jour);
    if (s) Object.assign(R, { fp_titre: s.titre, fp_date: s.date, fp_heure: "", fp_lieu: "", fp_programme: "", fp_participation: "", fp_reservations: "", fp_note: "Programme à venir.", fp_carte: "non", fp_attente: true });
    return R;
  }
  /* le formulaire de l’administration : les années du Noël en cours, ou du prochain */
  function fetesPreparer(R, jour = jourFetes()) {
    if (R.fetes_auto === "non") return R;
    const a = Number(jour.slice(0, 4));
    return noelAnnees(R, jour <= bapteme(a) ? a - 1 : a);
  }
  function fetesEtat(R0, jour = jourFetes()) {
    if (R0.fetes_auto === "non") return "Mise à jour automatique arrêtée : la page montre exactement ce qui est enregistré.";
    const R = fetesDuJour(R0, jour), a = Number(jour.slice(0, 4)), l = [];
    l.push(R0.noel_afficher === "non" ? "Noël caché par votre réglage" : R.noel_afficher === "non" ? `Noël caché jusqu’au ${dateFr(avent1(a)).toLowerCase()}` : `Noël affiché jusqu’au ${dateFr(bapteme(jour <= bapteme(a) ? a : a + 1)).toLowerCase()}`);
    l.push(R0.fp_afficher === "non" ? "fête patronale cachée par votre réglage" : `fête patronale du ${dateFr(R.fp_date).toLowerCase()}${R.fp_attente ? ", programme à venir" : ""}`);
    return `Aujourd’hui, la page montre : ${l.join(" ; ")}.`;
  }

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
.fnt .fnt-ref{font-family:'Cormorant Garamond',Georgia,serif;font-weight:700;letter-spacing:.15mm;text-transform:none}
.fnt .fnt-ti{font-family:'Great Vibes',cursive;line-height:1;color:#9E3A54;text-shadow:0 .3mm 0 rgba(184,134,11,.55),0 0 1.8mm rgba(255,226,122,.65)}
.fnt .fnt-or{background:linear-gradient(180deg,#E6C873 0%,#B8912F 45%,#8E6A1E 60%,#D9B860 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
</style>`;
  function defsT(u, or) {
    return `<defs>
<radialGradient id="tFond${u}" cx=".5" cy=".2" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#FBF3EC"/><stop offset="1" stop-color="#F3E3D8"/></radialGradient>
<linearGradient id="tOr${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7DC7A"/><stop offset=".3" stop-color="${esc(or)}"/><stop offset=".5" stop-color="#FFF6C8"/><stop offset=".72" stop-color="#A87A12"/><stop offset="1" stop-color="#F2CB55"/></linearGradient>
<radialGradient id="tHalo${u}"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".95"/><stop offset=".6" stop-color="#FCE9C8" stop-opacity=".55"/><stop offset="1" stop-color="#FCE9C8" stop-opacity="0"/></radialGradient>
<radialGradient id="tRg${u}" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#FFE3EA"/><stop offset=".55" stop-color="#F7B6C6"/><stop offset="1" stop-color="#E58AA2"/></radialGradient><radialGradient id="tRc${u}" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#E0708E"/><stop offset="1" stop-color="#F4B3C3"/></radialGradient><g id="tRz${u}"><g fill="url(#tRg${u})" stroke="#C9788A" stroke-width=".22"><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(0)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(72)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(144)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(216)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(288)"/></g><g fill="#FBD3DD" stroke="#D88CA0" stroke-width=".18"><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(36) scale(.66)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(108) scale(.66)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(180) scale(.66)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(252) scale(.66)"/><path d="M0,-5 C2.7,-5 4.3,-2.3 3.4,.2 C2.5,2.3 -2.5,2.3 -3.4,.2 C-4.3,-2.3 -2.7,-5 0,-5Z" transform="rotate(324) scale(.66)"/></g><circle r="1.9" fill="url(#tRc${u})" stroke="#B85C70" stroke-width=".18"/><path d="M.4 -.9 C1.4 -.8 1.4 .8 .1 1 C-1.2 1.1 -1.5 -.4 -.6 -1.2 C.4 -2 1.9 -1.1 1.9 .3" fill="none" stroke="#A84A62" stroke-width=".25" stroke-linecap="round"/></g>
<path id="tLv${u}" d="M0 0 q3.5 -2.6 8 0 q-4.5 2.6 -8 0z" fill="#8DB58A" stroke="#5F8A5C" stroke-width=".25"/>
<ellipse id="tPt${u}" rx="1.6" ry=".9" fill="#EAA9B6" stroke="#C9788A" stroke-width=".15" opacity=".85"/>
<ellipse id="tPv${u}" rx="1.5" ry=".85" fill="#A78BFA" stroke="#7C3AED" stroke-width=".15" opacity=".85"/>
<g id="tHx${u}"><path d="M0,0 L2.3,-2.6 L4,-.9 L6.3,-3.7 L8,-1.4 L10.6,-4 L12,-1.1 L16,0 L12,1.1 L10.6,4 L8,1.4 L6.3,3.7 L4,.9 L2.3,2.6 Z" fill="#2F5A3A" stroke="#1F4029" stroke-width=".25" stroke-linejoin="round"/><path d="M.8,0 L14.8,0" stroke="#1F4029" stroke-width=".22"/></g>
<g id="tBa${u}"><circle r="1.4" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><circle cx="2.2" cy="-1.4" r="1.25" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><circle cx="2" cy="1.4" r="1.15" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><circle cx="-.4" cy="-.4" r=".35" fill="#E36A70"/></g>
<g id="tSp${u}"><path d="M0,0 C6,-3 12,-8.5 15,-16.5" fill="none" stroke="#2E4D35" stroke-width=".7"/><path d="M0.95,-1.65 l-1.66,-2.51 M0.95,-1.65 l2.72,-0.91 M2.17,-3.30 l-1.57,-2.36 M2.17,-3.30 l2.56,-0.85 M3.54,-4.95 l-1.47,-2.22 M3.54,-4.95 l2.40,-0.80 M5.00,-6.60 l-1.37,-2.07 M5.00,-6.60 l2.25,-0.75 M6.53,-8.25 l-1.28,-1.93 M6.53,-8.25 l2.09,-0.70 M8.13,-9.90 l-1.18,-1.78 M8.13,-9.90 l1.93,-0.64 M9.78,-11.55 l-1.08,-1.63 M9.78,-11.55 l1.77,-0.59 M11.48,-13.20 l-0.99,-1.49 M11.48,-13.20 l1.61,-0.54 M13.22,-14.85 l-0.89,-1.34 M13.22,-14.85 l1.45,-0.48" stroke="#3F6B4A" stroke-width=".55" stroke-linecap="round"/></g>
<g id="tBo${u}"><line x1="0" y1="-7" x2="0" y2="-2.4" stroke="#B8912F" stroke-width=".25"/><rect x="-.8" y="-2.8" width="1.6" height="1" rx=".2" fill="url(#tOr${u})"/><circle r="2.3" cy="0" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><path d="M-1.2 -.9 q.6 -.7 1.4 -.6" stroke="#F3A5A9" stroke-width=".4" fill="none" stroke-linecap="round"/></g>
<path id="tEt${u}" d="M0 -3 L.7 -.7 L3 0 L.7 .7 L0 3 L-.7 .7 L-3 0 L-.7 -.7Z" fill="url(#tOr${u})"/>
<g id="tCl${u}"><path d="M-4.2 4 C-4.2 -1 -3 -5.2 0 -5.2 C3 -5.2 4.2 -1 4.2 4 L5.4 5.4 L-5.4 5.4 Z" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".25"/><circle cy="6.4" r="1.1" fill="#9C7524"/><path d="M-3 -1 Q0 -2 3 -1" fill="none" stroke="#FFF3C9" stroke-width=".35" opacity=".8"/></g>
<g id="tAn${u}"><path d="M13 18 C5 8 -1 3 -3.5 3.6 C0 8.2 1.6 12.6 6.6 17.6 C2 15.8 -1.4 16.6 -3.2 18.8 C2.6 21.8 8.6 22 12.6 20.4 Z" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".25"/><path d="M3 9 C6 11 8 13 10 16 M1 13 C4 14.4 6.6 16 9 18" fill="none" stroke="#8E6A1E" stroke-width=".22" opacity=".7"/><path d="M15.6 16 C12.4 22 10.4 28.4 8.4 35 L27 35 C25 28.4 23 22 20.2 16 Z" fill="#FFFDF4" stroke="url(#tOr${u})" stroke-width=".55"/><path d="M9.2 32.4 L26.2 32.4" stroke="url(#tOr${u})" stroke-width=".8"/><path d="M14.4 22 C16.6 24 19.4 24 21.6 22" fill="none" stroke="url(#tOr${u})" stroke-width=".4"/><circle cx="17.9" cy="11.6" r="5.4" fill="none" stroke="url(#tOr${u})" stroke-width=".55"/><circle cx="17.9" cy="12.4" r="3.4" fill="#F6D3B0" stroke="#B8860B" stroke-width=".25"/><path d="M14.6 11.6 C14.6 8.4 21 8.2 21.2 11.4 C20 10 16 10 14.6 11.6Z" fill="#C98A3A"/><path d="M16.3 12.8 q.6 .5 1.2 0 M18.5 12.8 q.6 .5 1.2 0" fill="none" stroke="#7A4A22" stroke-width=".25" stroke-linecap="round"/><path d="M17.3 14.4 q.6 .4 1.2 0" fill="none" stroke="#C2185B" stroke-width=".25" stroke-linecap="round"/><circle cx="16.2" cy="13.9" r=".55" fill="#F7A6A6" opacity=".7"/><circle cx="19.6" cy="13.9" r=".55" fill="#F7A6A6" opacity=".7"/><path d="M19.4 18.4 L26.6 12" stroke="#F6D3B0" stroke-width="1.5" stroke-linecap="round"/><path d="M24.4 13.4 L37.4 4.4" stroke="url(#tOr${u})" stroke-width="1.1" stroke-linecap="round"/><path d="M36.2 3.4 L39.6 1 L40.6 6.6 Z" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".25"/></g>
<g id="tFeu${u}" stroke="url(#tOr${u})" stroke-width=".45" stroke-linecap="round">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6, r1 = 1.6, r2 = i % 2 ? 4.6 : 6.4; return `<line x1="${(Math.cos(a) * r1).toFixed(2)}" y1="${(Math.sin(a) * r1).toFixed(2)}" x2="${(Math.cos(a) * r2).toFixed(2)}" y2="${(Math.sin(a) * r2).toFixed(2)}"/>`; }).join("")}<circle r=".8" fill="#FFF1B8" stroke="none"/></g>
<g id="tNv${u}"><path d="M0 0 C-2 -3.4 -7.5 -4.2 -8 -1 C-8.4 1.6 -3.2 1.4 0 0Z M0 0 C2 -3.4 7.5 -4.2 8 -1 C8.4 1.6 3.2 1.4 0 0Z" fill="#D7192F" stroke="#8E0F1D" stroke-width=".3"/><path d="M-6.6 -1.4 C-4.6 -2.6 -2.4 -1.6 -1 -.4 M6.6 -1.4 C4.6 -2.6 2.4 -1.6 1 -.4" fill="none" stroke="#FF8A95" stroke-width=".35" opacity=".8"/><path d="M-.8 .4 L-3.6 7.5 L-2 6.6 L-1.2 8.2 L.6 .8Z M.8 .4 L3.6 7.5 L2 6.6 L1.2 8.2 L-.6 .8Z" fill="#C3142A" stroke="#8E0F1D" stroke-width=".25"/><ellipse rx="1.6" ry="1.3" fill="#E8293F" stroke="#8E0F1D" stroke-width=".3"/></g>
<g id="tNo${u}"><path d="M0 0 q-3 -3 -5.5 -1.2 q1.6 2.4 5.5 1.2z M0 0 q3 -3 5.5 -1.2 q-1.6 2.4 -5.5 1.2z" fill="#B3202A" stroke="#7E1820" stroke-width=".2"/><path d="M0 0 l-2.4 4.5 M0 0 l2.4 4.5" stroke="#B3202A" stroke-width=".9" stroke-linecap="round"/><circle r=".9" fill="#7E1820"/></g>
</defs>`;
  }
  /* bouquet de Noël : sapin, houx, baies et roses de sainte Thérèse */
  function bouquetT(u, x, y, sx, k) {
    const U = (id, t) => `<use href="#${id}${u}" transform="${t}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${sx * (k || 1)} ${k || 1})">${U("tSp", "translate(-2 3) rotate(-80) scale(1.25)")}${U("tSp", "translate(2 3) rotate(-8) scale(1.2)")}${U("tSp", "translate(0 2) rotate(-45) scale(1.05)")}${U("tHx", "translate(-6 1) rotate(195) scale(1.2)")}${U("tHx", "translate(5 -5) rotate(-55) scale(1.15)")}${U("tHx", "translate(4 3) rotate(15) scale(1.05)")}${U("tLv", "translate(9 2) rotate(-20) scale(1.1)")}${U("tRz", "translate(0 0) scale(1.45)")}${U("tRz", "translate(-8 -4) rotate(30) scale(1.05)")}${U("tRz", "translate(8.5 -4.5) rotate(-20) scale(.95)")}${U("tBa", "translate(-11 4)")}${U("tBa", "translate(13 2) scale(.9)")}${U("tNv", "translate(0 7.5) scale(.7)")}</g>`;
  }
  /* guirlande drapée : sapin le long d'une courbe, boules et noeuds de velours */
  function guirlande(u, x0, y0, cx, cy, x1, y1) {
    const pt = (t) => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
    const ang = (t) => { const [a, b] = pt(Math.max(0, t - .02)), [c, d] = pt(Math.min(1, t + .02)); return Math.atan2(d - b, c - a) * 180 / Math.PI; };
    let g = "";
    for (let i = 0; i <= 14; i++) { const t = i / 14, [x, y] = pt(t), a = ang(t); g += `<use href="#tSp${u}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a - 60 + (i % 2) * 120).toFixed(0)}) scale(.62)"/>`; }
    for (let i = 1; i < 14; i += 2) { const [x, y] = pt(i / 14); g += `<use href="#tBa${u}" transform="translate(${x.toFixed(1)} ${(y + .8).toFixed(1)}) scale(.6)"/>`; }
    [.3, .62].forEach((t, i) => { const [x, y] = pt(t); g += `<use href="#tBo${u}" transform="translate(${x.toFixed(1)} ${(y + 6.5).toFixed(1)}) scale(${i ? .95 : 1.1})"/>`; });
    [0, 1].forEach((t) => { const [x, y] = pt(t); g += `<use href="#tNv${u}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.75)"/>`; });
    return g;
  }
  /* guirlande de roses (fête patronale) : feuillage le long de la courbe, roses, étoiles d'or suspendues, nœuds de velours */
  function guirlandeR(u, x0, y0, cx, cy, x1, y1) {
    const pt = (t) => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
    const ang = (t) => { const [a, b] = pt(Math.max(0, t - .02)), [c, d] = pt(Math.min(1, t + .02)); return Math.atan2(d - b, c - a) * 180 / Math.PI; };
    let g = "";
    for (let i = 0; i <= 16; i++) { const t = i / 16, [x, y] = pt(t), a = ang(t); g += `<use href="#tLv${u}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a - 50 + (i % 2) * 100).toFixed(0)}) scale(.85)"/>`; }
    [.12, .3, .5, .7, .88].forEach((t, i) => { const [x, y] = pt(t); g += `<use href="#tRz${u}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${i * 37}) scale(${i % 2 ? .8 : 1})"/>`; });
    [.21, .6].forEach((t, i) => { const [x, y] = pt(t); g += `<line x1="${x.toFixed(1)}" y1="${(y + 1).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 6).toFixed(1)}" stroke="#C9A656" stroke-width=".2"/><use href="#tEt${u}" transform="translate(${x.toFixed(1)} ${(y + 7.5).toFixed(1)}) scale(${i ? .8 : .95})"/>`; });
    [0, 1].forEach((t) => { const [x, y] = pt(t); g += `<use href="#tNv${u}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.75)"/>`; });
    return g;
  }
  /* les quatre angles : plusieurs styles au choix (le même dessin est retourné pour chaque coin) */
  const COINS = {
    baroque: (u) => `<g id="tCoin${u}" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".2" transform="translate(4.6 4.6) scale(.6) translate(-4 -4)"><path d="M4 4 C13 3.2 19 6 21.5 12 C18.5 8.6 14.5 7.4 10.5 8.6 C13.5 10.2 14.2 13.6 12.4 15.6 C11.2 12.4 8.8 10.4 5.6 10.6 C7.2 8.4 6.4 5.6 4 4Z"/><path d="M4 4 C3.2 13 6 19 12 21.5 C8.6 18.5 7.4 14.5 8.6 10.5 C10.2 13.5 13.6 14.2 15.6 12.4 C12.4 11.2 10.4 8.8 10.6 5.6 C8.4 7.2 5.6 6.4 4 4Z"/><circle cx="5.4" cy="5.4" r="2.1"/><circle cx="5.4" cy="5.4" r="1" fill="#E01F3D" stroke="none"/><circle cx="23.5" cy="13.4" r=".8"/><circle cx="13.4" cy="23.5" r=".8"/></g>
`,
    rosace: (u) => `<g id="tCoin${u}">${[0, 1, 2].map((k) => `<ellipse cx="${10.4 + k * 3.5}" cy="${k % 2 ? 7.9 : 5.9}" rx="1.7" ry=".7" transform="rotate(${k % 2 ? 28 : -28} ${10.4 + k * 3.5} ${k % 2 ? 7.9 : 5.9})" fill="#2F8F4E" stroke="#1F5E33" stroke-width=".15"/><ellipse cx="${k % 2 ? 7.9 : 5.9}" cy="${10.4 + k * 3.5}" rx=".7" ry="1.7" transform="rotate(${k % 2 ? 28 : -28} ${k % 2 ? 7.9 : 5.9} ${10.4 + k * 3.5})" fill="#2F8F4E" stroke="#1F5E33" stroke-width=".15"/>`).join("")}<path d="M8.6 6.9 H20.5 M6.9 8.6 V20.5" stroke="url(#tOr${u})" stroke-width=".3"/><circle cx="21.6" cy="6.9" r=".75" fill="url(#tOr${u})"/><circle cx="6.9" cy="21.6" r=".75" fill="url(#tOr${u})"/><g fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".15">${[...Array(8)].map((_, k) => `<ellipse cx="6.9" cy="4.7" rx=".95" ry="1.7" transform="rotate(${k * 45} 6.9 6.9)"/>`).join("")}</g><circle cx="6.9" cy="6.9" r="1.35" fill="#E01F3D" stroke="url(#tOr${u})" stroke-width=".35"/><circle cx="6.5" cy="6.5" r=".4" fill="#FFD1D8"/></g>`,
    filigrane: (u) => `<g id="tCoin${u}" fill="none" stroke="url(#tOr${u})" stroke-linecap="round"><path d="M5.6 5.6 C5.6 11 8.6 14 13.2 13.2 C16.2 12.6 16.4 9.2 14 9.1 C12.2 9 12.1 11.2 13.6 11.3" stroke-width=".42"/><path d="M5.6 5.6 C11 5.6 14 8.6 13.2 13.2 C12.6 16.2 9.2 16.4 9.1 14 C9 12.2 11.2 12.1 11.3 13.6" stroke-width=".42"/><path d="M8.2 5.3 C12.5 4.6 16.5 5.8 20 5.1 C22 4.7 23 5.6 22.4 6.6 C21.8 7.4 20.7 6.8 21.2 6.1" stroke-width=".3"/><path d="M5.3 8.2 C4.6 12.5 5.8 16.5 5.1 20 C4.7 22 5.6 23 6.6 22.4 C7.4 21.8 6.8 20.7 6.1 21.2" stroke-width=".3"/><path d="M9.5 7 C11 6.2 12.4 6.6 13.2 7.6 M7 9.5 C6.2 11 6.6 12.4 7.6 13.2" stroke-width=".22"/><rect x="4.4" y="4.4" width="2.4" height="2.4" transform="rotate(45 5.6 5.6)" fill="#E01F3D" stroke-width=".3"/><circle cx="16.6" cy="16.6" r=".55" fill="url(#tOr${u})" stroke="none"/></g>`,
    lys: (u) => `<g id="tCoin${u}"><g stroke="url(#tOr${u})" stroke-width=".22" opacity=".8">${[-30, -15, 0, 15, 30].map((a) => `<line x1="9.6" y1="9.6" x2="${(9.6 + Math.cos((45 + a) * Math.PI / 180) * 9).toFixed(2)}" y2="${(9.6 + Math.sin((45 + a) * Math.PI / 180) * 9).toFixed(2)}"/>`).join("")}</g><path d="M9 5.2 H21 M5.2 9 V21" stroke="url(#tOr${u})" stroke-width=".3"/>${[13, 16.5, 20].map((x) => `<circle cx="${x}" cy="5.2" r=".45" fill="url(#tOr${u})"/><circle cx="5.2" cy="${x}" r=".45" fill="url(#tOr${u})"/>`).join("")}<g transform="translate(6.2 6.2) rotate(135) scale(1)" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".2"><path d="M0 -9 C1.6 -6.5 1.8 -3.5 .9 -1 L-.9 -1 C-1.8 -3.5 -1.6 -6.5 0 -9Z"/><path id="tLyc${u}" d="M.9 -1.6 C3 -4.5 6.2 -4.2 6 -1.6 C5.8 .2 3.6 .4 3.2 -1 C4.4 -1 4.6 -2.2 3.8 -2.6 C2.8 -3 1.6 -1.6 1.2 -.4Z"/><use href="#tLyc${u}" transform="scale(-1 1)"/><rect x="-2.6" y="-1.1" width="5.2" height="1.5" rx=".45" fill="#E01F3D"/><path d="M-.8 .5 L0 3.4 L.8 .5Z"/></g></g>`,
    roses: (u) => `<g id="tCoin${u}"><path d="M9 5.6 C12 4.4 14.5 6.6 17 5.4 C19 4.4 20.6 5.2 20.4 6.6 C20.2 7.8 18.8 7.6 19 6.8 M5.6 9 C4.4 12 6.6 14.5 5.4 17 C4.4 19 5.2 20.6 6.6 20.4 C7.8 20.2 7.6 18.8 6.8 19" fill="none" stroke="url(#tOr${u})" stroke-width=".35" stroke-linecap="round"/><use href="#tLv${u}" transform="translate(8.6 7.2) rotate(-12) scale(.8)"/><use href="#tLv${u}" transform="translate(7.2 8.6) rotate(102) scale(.8)"/><use href="#tLv${u}" transform="translate(9.6 9.6) rotate(45) scale(.7)"/><use href="#tRz${u}" transform="translate(6.9 6.9) scale(.62)"/><circle cx="13" cy="5.3" r=".5" fill="url(#tOr${u})"/><circle cx="5.3" cy="13" r=".5" fill="url(#tOr${u})"/></g>`
  };
  /* éclats de lumière blancs, pour faire briller l'or */
  const eclats = (L) => L.map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k || 1})"><circle r="1.5" fill="#FFFFFF" opacity=".45"/><path d="M0 -3.2 L.32 -.32 L3.2 0 L.32 .32 L0 3.2 L-.32 .32 L-3.2 0 L-.32 -.32Z" fill="#FFFFFF"/></g>`).join("");
  const coinT = (u, orne) => (COINS[orne] || COINS.baroque)(u);
  function cadreT(u, extra, or, vif, rayons, orne, eco) {
    const W = 148, H = 210;
    return `<svg class="fnt-l" viewBox="0 0 ${W} ${H}" aria-hidden="true">${defsT(u, or || "#A9853F")}
<rect width="${W}" height="${H}" fill="${eco ? "#FFFFFF" : `url(#tFond${u})`}"/>${vif && !eco ? `<linearGradient id="tCiel${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD0FF"/><stop offset=".28" stop-color="#DCEEFF"/><stop offset=".5" stop-color="#FFF8E1"/><stop offset="1" stop-color="#FFFDF5"/></linearGradient><radialGradient id="tSol${u}" cx=".5" cy="0" r=".6"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#FFF3B0" stop-opacity=".95"/><stop offset=".7" stop-color="#FFE27A" stop-opacity=".35"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient><rect width="${W}" height="${H}" fill="url(#tCiel${u})"/><rect width="${W}" height="${H * .75}" fill="url(#tSol${u})"/><g stroke="#FFE27A" stroke-width="2.4" opacity="${rayons ? .42 : 0}">${[...Array(13)].map((_, i) => { const a = Math.PI * (0.12 + i * 0.0635); return `<line x1="74" y1="-4" x2="${(74 + Math.cos(a) * 190).toFixed(1)}" y2="${(-4 + Math.sin(a) * 190).toFixed(1)}"/>`; }).join("")}</g>` : ""}
<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="4" fill="none" stroke="url(#tOr${u})" stroke-width=".7"/>
<rect x="7" y="7" width="${W - 14}" height="${H - 14}" rx="3" fill="none" stroke="url(#tOr${u})" stroke-width=".18" stroke-dasharray=".3 .7" stroke-linecap="round"/>
<rect x="8.6" y="8.6" width="${W - 17.2}" height="${H - 17.2}" rx="2.4" fill="none" stroke="url(#tOr${u})" stroke-width=".25"/>
${orne === false ? "" : `${coinT(u, orne)}<g transform="translate(${W} 0) scale(-1 1)"><use href="#tCoin${u}"/></g><g transform="translate(0 ${H}) scale(1 -1)"><use href="#tCoin${u}"/></g><g transform="translate(${W} ${H}) scale(-1 -1)"><use href="#tCoin${u}"/></g>
<g id="tFl${u}" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".15"><path d="M0 -1.6 C3 -1.6 6 -4.6 10 -3.6 C7.2 -2.4 5.2 -.6 0 0 C5.2 .6 7.2 2.4 10 3.6 C6 4.6 3 1.6 0 1.6Z"/><path d="M0 -1.6 C-3 -1.6 -6 -4.6 -10 -3.6 C-7.2 -2.4 -5.2 -.6 0 0 C-5.2 .6 -7.2 2.4 -10 3.6 C-6 4.6 -3 1.6 0 1.6Z"/><circle r="1.5"/><circle r=".7" fill="#E01F3D" stroke="none"/></g>
<use href="#tFl${u}" transform="translate(${W / 2} ${H - 5.2}) scale(.7)"/><use href="#tFl${u}" transform="translate(5.2 ${H / 2}) rotate(90) scale(.7)"/><use href="#tFl${u}" transform="translate(${W - 5.2} ${H / 2}) rotate(90) scale(.7)"/>`}
${extra}${vif && !eco ? eclats([[W / 2, 5, .9], [5, H / 2, .8], [W - 5, H / 2, .8], [9.5, 9.5, .7], [W - 9.5, H - 9.5, .7]]) : ""}</svg>`;
  }
  /* pétales et petites étoiles, placés à la main pour rester légers et loin du texte */
  const semis = (u, L) => L.map(([g, x, y, a, k], i) => `<use href="#${g === "p" ? (i % 3 === 2 ? "tPv" : "tPt") : "tEt"}${u}" transform="translate(${x} ${y}) rotate(${a}) scale(${k})"/>`).join("");

  /* Nativité en couleurs (dessin original) : étable, Marie, Joseph, l’Enfant, le bœuf, l’âne et un agneau ; dessin 100 × 80 */
  const nativiteT = (u, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" stroke-linejoin="round" stroke-linecap="round">
<radialGradient id="nLum${u}"><stop offset="0" stop-color="#FFF4C2"/><stop offset=".55" stop-color="#FFD66B" stop-opacity=".55"/><stop offset="1" stop-color="#FFD66B" stop-opacity="0"/></radialGradient>
<ellipse cx="50" cy="76" rx="49" ry="4.5" fill="#E2C27A"/>
<rect x="14" y="31" width="72" height="44" fill="#8B5A2B" stroke="#5A3A1E" stroke-width=".5"/>
<rect x="18" y="35" width="64" height="40" fill="#4A2E17"/>
<circle cx="50" cy="60" r="30" fill="url(#nLum${u})"/>
<rect x="11" y="29" width="4.5" height="47" fill="#6B4423" stroke="#4A2E17" stroke-width=".4"/><rect x="84.5" y="29" width="4.5" height="47" fill="#6B4423" stroke="#4A2E17" stroke-width=".4"/>
<path d="M3 33 L50 7 L97 33 L93 37 L50 13.5 L7 37 Z" fill="#C8562E" stroke="#7A3418" stroke-width=".5"/>
<path d="M14 30.5 L50 11 M24 25 L50 11 M86 30.5 L50 11 M76 25 L50 11" stroke="#9E3F1F" stroke-width=".35" opacity=".7"/>
<path d="M20 57 q-1 -6 3 -8 q4 -1 8 1 q3 2 2 7 q-1 4 -6 4 q-6 0 -7 -4z" fill="#9A7458" stroke="#5A3A1E" stroke-width=".4"/><ellipse cx="25.5" cy="59" rx="4" ry="2.6" fill="#D8B898" stroke="#5A3A1E" stroke-width=".3"/><path d="M20.5 50 q-3 -2 -4 -5 M31 50 q3 -2 4 -5" fill="none" stroke="#EDE3CF" stroke-width="1"/><circle cx="23" cy="54" r=".6" fill="#2B1A0E"/><circle cx="28.5" cy="54" r=".6" fill="#2B1A0E"/>
<path d="M69 49 l-2.5 -9 l2.5 1.5z M76 49 l2.5 -9 l-2.5 1.5z" fill="#8C8C8C" stroke="#555" stroke-width=".35"/><ellipse cx="72.5" cy="55" rx="5" ry="6.5" fill="#9A9A9A" stroke="#555" stroke-width=".4"/><ellipse cx="72.5" cy="60" rx="3.4" ry="2.4" fill="#DADADA" stroke="#555" stroke-width=".3"/><circle cx="70.5" cy="53.5" r=".6" fill="#222"/><circle cx="74.5" cy="53.5" r=".6" fill="#222"/>
<circle cx="37" cy="45" r="6.5" fill="#FFE27A" opacity=".85"/><path d="M27.5 75 C27.5 62 30 52 35 47.5 L39.5 47.5 C44 52 46.5 62 47 75 Z" fill="#2F6FD6" stroke="#1D4ED8" stroke-width=".4"/><path d="M33 75 C33.5 66 35 58 37.5 54 C40 58 41 66 41.5 75 Z" fill="#F7A8C0"/><path d="M32.5 47 C32.5 41.5 41.5 41.5 41.5 47 L40.5 52 L33.5 52 Z" fill="#FFFFFF" stroke="#C9D7EE" stroke-width=".35"/><circle cx="37" cy="46.2" r="3" fill="#F2C9A0"/><path d="M42 60 q4 2 6.5 5" fill="none" stroke="#F2C9A0" stroke-width="1.4"/>
<circle cx="65" cy="40" r="6.5" fill="#FFE27A" opacity=".85"/><path d="M58 75 C58 59 60 47 63 43.5 L67 43.5 C70 47 72 59 72 75 Z" fill="#E8901F" stroke="#B4650C" stroke-width=".4"/><path d="M62 75 C62.5 64 63.5 55 65 49 C66.5 55 67.5 64 68 75 Z" fill="#2E8B57"/><circle cx="65" cy="40.2" r="3" fill="#E9B98C"/><path d="M62.2 41 q2.8 5 5.6 0 q-.5 3.6 -2.8 4.2 q-2.3 -.6 -2.8 -4.2z" fill="#6B4423"/><path d="M62 38.5 q3 -3.2 6 0" fill="none" stroke="#6B4423" stroke-width="1"/><path d="M76 33 V75" stroke="#7B4F2C" stroke-width="1.2"/><path d="M76 33 q2.5 -2 1.5 -4" fill="none" stroke="#7B4F2C" stroke-width="1.2"/>
<circle cx="50" cy="63" r="7" fill="#FFE27A" opacity=".9"/>
<path d="M41.5 66 H58.5 L56 72.5 H44 Z" fill="#A0662F" stroke="#5A3A1E" stroke-width=".45"/><path d="M44.5 72.5 L42 76 M55.5 72.5 L58 76" stroke="#5A3A1E" stroke-width=".9"/>
<path d="M42 66 l2 -2 M45 66 l1.5 -2.4 M48 66 l1 -2 M52 66 l-1 -2.2 M55 66 l-1.5 -2 M58 66 l-2 -2" stroke="#E8C25A" stroke-width=".6"/>
<ellipse cx="51" cy="64" rx="6" ry="2.6" fill="#FFFDF5" stroke="#E8D8B0" stroke-width=".3"/><circle cx="45.6" cy="63.4" r="2.1" fill="#F2C9A0"/>
<g fill="#FFFFFF" stroke="#D0CBC0" stroke-width=".3"><circle cx="88" cy="71" r="2.6"/><circle cx="91" cy="70" r="2.6"/><circle cx="93.5" cy="71.5" r="2.4"/><circle cx="90" cy="72.5" r="2.6"/></g><ellipse cx="86" cy="69" rx="1.6" ry="1.9" fill="#3B3B3B"/>
<path d="M8 75 l3 -3 M18 76 l2 -3 M80 76 l2 -3 M96 75 l-3 -3" stroke="#C9A33F" stroke-width=".6"/>
</g>`;

  /* Enveloppe C6 (162 × 114 mm) au nom du Séminaire, pour la carte fermée (105 × 148,5 mm, format A6, depuis la v870) */
  function enveloppeT(R, D) {
    const th = theme(R), vif = !!th, u = "-e" + (++numero), W = 162, H = 114;
    const or = vif && couleur(R.noel_or, DEFAUT.noel_or) === DEFAUT.noel_or ? "#D4A017" : couleur(R.noel_or, DEFAUT.noel_or);
    const exp = String(R.noel_env_exp || "").split("\n").map((x) => x.trim()).filter(Boolean);
    const svg = `<svg class="fnt-l" viewBox="0 0 ${W} ${H}" style="width:${W}mm;height:${H}mm" aria-hidden="true">${defsT(u, or)}
${vif ? `<linearGradient id="eCiel${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4F1FF"/><stop offset=".45" stop-color="#FFFBEA"/><stop offset="1" stop-color="#FFFDF5"/></linearGradient><rect width="${W}" height="${H}" fill="url(#eCiel${u})"/>` : `<rect width="${W}" height="${H}" fill="#FBF6F0"/>`}
<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="3" fill="none" stroke="url(#tOr${u})" stroke-width=".6"/>
<rect x="5.8" y="5.8" width="${W - 11.6}" height="${H - 11.6}" rx="2.4" fill="none" stroke="#C9788A" stroke-width=".22" stroke-dasharray=".6 .9" stroke-linecap="round"/>
${semis(u, [["e", 128, 18, 0, 1.1], ["p", 140, 30, 30, 1.1], ["e", 146, 14, 0, .7], ["e", 112, 16, 0, .8], ["p", 116, 30, 30, 1], ["e", 60, 46, 0, .6], ["p", 100, 44, -20, .9], ["e", 16, 64, 0, .6], ["p", 150, 104, 40, .8]])}
${(R.__fete ? rosesF : bouquetT)(u, 27, 97, 1, .8)}${gloireF(u, 18.5, 17.5, 8)}${(R.__fete ? guirlandeR : guirlande)(u, 108, R.__fete ? 15 : 21, 131, R.__fete ? 33 : 37, 152, R.__fete ? 15 : 21)}
<g stroke="${esc(or)}" stroke-width=".4" stroke-dasharray=".4 1.1" stroke-linecap="round">${[60, 72, 84, 96].map((y) => `<line x1="68" y1="${y}" x2="148" y2="${y}"/>`).join("")}</g>${D ? destSvg(D) : ""}
</svg>`;
    const h = `${CSS_T}<div class="fnt" style="width:${W}mm;height:${H}mm">${svg}
<img src="logo-144.webp" alt="" style="position:absolute;left:11mm;top:10mm;width:15mm;height:15mm;object-fit:contain;mix-blend-mode:multiply">
<div style="position:absolute;left:28mm;top:10.5mm;right:40mm">${exp.map((x, i) => `<p style="text-align:left!important;font-size:${i ? 8.5 : 9.5}pt;line-height:1.3;${i ? "" : "font-family:Cinzel,serif;font-weight:600;letter-spacing:.3mm;color:#7A4E2D"}">${esc(x)}</p>`).join("")}</div>
<p style="position:absolute;left:61mm;top:52mm;text-align:left!important;font-family:'Great Vibes',cursive;font-size:18pt;color:#9E3A54">À</p>
<p class="fnt-ti" style="position:absolute;left:12mm;top:40mm;text-align:left!important;font-size:15pt">${esc(R.noel_titre || "")}</p>
</div>`;
    return vif ? raviver(h, th) : h;
  }

  /* crèche au trait doré (étable, étoile, Marie, Joseph, l’Enfant) ; dessin 100 × 80, placé à (x, y) */
  const crecheT = (u, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="url(#tOr${u})" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">
<path d="M8 38 L50 14 L92 38"/><path d="M15 34 V78 M85 34 V78 M2 78 H98"/><path d="M50 14 L42 64 M50 14 L58 64" stroke-opacity=".35"/>
<path d="M41 68 H59 L56 74 H44 Z"/><path d="M44 74 L41 78 M56 74 L59 78"/><ellipse cx="50.5" cy="66.5" rx="6" ry="2.4"/><circle cx="46" cy="65.5" r="3.6" stroke-opacity=".6"/>
<circle cx="31" cy="50" r="2.6"/><circle cx="31" cy="50" r="4.6" stroke-opacity=".5"/><path d="M28.5 53 C26.5 62 25.5 70 25 77 H37 C36.5 70 35.5 62 33.5 53"/>
<circle cx="69" cy="46" r="2.6"/><circle cx="69" cy="46" r="4.6" stroke-opacity=".5"/><path d="M66.5 49 C65 60 64.5 70 64 77 H74 C73.5 70 73 60 71.5 49"/><path d="M77 42 V77"/></g>`;
  const VIVES = [["#FBF6F0", "#FFFDF2"], ["#5A3825", "#1E40AF"], ["#7A4E2D", "#1D4ED8"], ["#9E3A54", "#E0112B"], ["#6E4A35", "#2563EB"], ["#F4CCD3", "#FFA3BA"], ["#EAA9B6", "#FF6F91"], ["#C9788A", "#E91E63"], ["#B85C70", "#C2185B"], ["#C9A656", "#F2B705"], ["#2F5A3A", "#12A150"], ["#1F4029", "#0B6B30"], ["#2E4D35", "#178A40"], ["#3F6B4A", "#22B05A"], ["#B3202A", "#F01E32"], ["#FFE3EA", "#FFD6E2"], ["#F7B6C6", "#FF86A8"], ["#E58AA2", "#F0477A"], ["#FBD3DD", "#FFBCD0"], ["#E0708E", "#E01F63"], ["#E3C36A", "#FFD95C"], ["#E9CF83", "#FFF1B8"], ["#9C7524", "#B8860B"], ["#D4AF5A", "#F5C842"], ["#9FD0FF", "#2E93FF"], ["#FFFDF5", "#FFE3EE"], ["#FFF8E1", "#FFF3C4"], ["#DCEEFF", "#9FD2FF"]];
  /* Autres thèmes : mêmes ors, mêmes verts ; fond, textes, titres et roses changent */
  const COMMUN = VIVES.filter(([a]) => ["#C9A656", "#2F5A3A", "#1F4029", "#2E4D35", "#3F6B4A", "#B3202A", "#E3C36A", "#E9CF83", "#9C7524", "#D4AF5A"].includes(a));
  const ROSES_ROUGES = [["#F4CCD3", "#F7A1A8"], ["#EAA9B6", "#E5484D"], ["#C9788A", "#B3001B"], ["#B85C70", "#8A0012"], ["#FFE3EA", "#FFD0D3"], ["#F7B6C6", "#F06B73"], ["#E58AA2", "#C8102E"], ["#FBD3DD", "#FFB3B8"], ["#E0708E", "#A50021"]];
  const ROSES_VIVES = VIVES.filter(([a]) => ["#F4CCD3", "#EAA9B6", "#C9788A", "#B85C70", "#FFE3EA", "#F7B6C6", "#E58AA2", "#FBD3DD", "#E0708E"].includes(a));
  const THEMES = {
    vives: VIVES,
    rouge: [["#FBF6F0", "#FFF8F0"], ["#5A3825", "#5C1A1A"], ["#7A4E2D", "#9B1B1B"], ["#9E3A54", "#B3001B"], ["#6E4A35", "#7A2E2E"], ["#9FD0FF", "#FFC9A8"], ["#DCEEFF", "#FFEBDC"], ...ROSES_ROUGES, ...COMMUN],
    vert: [["#FBF6F0", "#FBFFF6"], ["#5A3825", "#14532D"], ["#7A4E2D", "#166534"], ["#9E3A54", "#C8102E"], ["#6E4A35", "#1F6B3A"], ["#9FD0FF", "#A8E0B5"], ["#DCEEFF", "#E3F6E7"], ...ROSES_VIVES, ...COMMUN],
    bleu: [["#FBF6F0", "#F7FAFF"], ["#5A3825", "#1E3A8A"], ["#7A4E2D", "#1D4ED8"], ["#9E3A54", "#1E40AF"], ["#6E4A35", "#2B4C9B"], ["#9FD0FF", "#7DB8FF"], ["#DCEEFF", "#D4E6FF"], ...ROSES_VIVES, ...COMMUN]
  };
  const theme = (R) => (THEMES[R.noel_couleurs] ? R.noel_couleurs : R.noel_couleurs === "douces" ? "" : "vives");
  const raviver = (h, th) => (THEMES[th || "vives"] || VIVES).reduce((x, [a, b]) => x.split(a).join(b), h);
  /* image choisie dans les réglages (photo envoyée, gardée dans le réglage) ou image du site */
  const image = (v, d) => (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(v || "")) ? String(v) : d);
  /* bouquet de roses seules (fête patronale : pas de sapin ni de houx) */
  function rosesF(u, x, y, sx, k) {
    const U = (id, t) => `<use href="#${id}${u}" transform="${t}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${sx * (k || 1)} ${k || 1})">${U("tLv", "translate(-3 2) rotate(160) scale(1.5)")}${U("tLv", "translate(3 2) rotate(20) scale(1.5)")}${U("tLv", "translate(-4 -4) rotate(220) scale(1.25)")}${U("tLv", "translate(4 -5) rotate(-50) scale(1.25)")}${U("tLv", "translate(-1 4) rotate(100) scale(1.2)")}${U("tLv", "translate(9 2) rotate(-20) scale(1.1)")}${U("tRz", "translate(0 0) scale(1.45)")}${U("tRz", "translate(-8 -4) rotate(30) scale(1.05)")}${U("tRz", "translate(8.5 -4.5) rotate(-20) scale(.95)")}${U("tPt", "translate(-12 5) rotate(30)")}${U("tPt", "translate(13 4) rotate(-40)")}${U("tNo", "translate(0 7.5) scale(.9)")}</g>`;
  }
  /* l'invitation à la fête patronale : la carte de Noël « Sainte Thérèse », avec le contenu de la fête */
  /* gloire dorée (rayons alternés) derrière le médaillon ou le logo */
  const gloireF = (u, cx, cy, r, k) => `<g transform="translate(${cx} ${cy}) scale(${k || 1})"><circle r="${r * .95}" fill="url(#tHalo${u})"/><g stroke="url(#tOr${u})" stroke-linecap="round">${[...Array(48)].map((_, i) => { const a = i * Math.PI / 24, r2 = i % 2 ? r * .78 : i % 4 ? r * .92 : r * 1.12; return `<line x1="${(Math.cos(a) * r * .55).toFixed(2)}" y1="${(Math.sin(a) * r * .55).toFixed(2)}" x2="${(Math.cos(a) * r2).toFixed(2)}" y2="${(Math.sin(a) * r2).toFixed(2)}" stroke-width="${i % 2 ? .25 : .5}"/>`; }).join("")}</g><g fill="#FFD95C">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6 + Math.PI / 24; return `<circle cx="${(Math.cos(a) * r * 1.02).toFixed(2)}" cy="${(Math.sin(a) * r * 1.02).toFixed(2)}" r=".55"/>`; }).join("")}</g>${eclats([[r * .7, -r * .7, .55], [-r * .75, r * .6, .45]])}</g>`;
  /* sceau de cire rouge à la rose d'or, au dos */
  const sceauF = (u, cx, cy, r) => { const pts = [...Array(36)].map((_, i) => { const a = i * Math.PI / 18, rr = r * (i % 2 ? .93 : 1.02) * (1 + (i % 5 === 0 ? .04 : 0)); return `${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`; }).join(" ");
    return `<radialGradient id="sCire${u}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#E8414F"/><stop offset=".55" stop-color="#B3121F"/><stop offset="1" stop-color="#6E0A12"/></radialGradient><g filter="drop-shadow(0 .5px .8px rgba(60,10,10,.45))"><polygon points="${pts}" fill="url(#sCire${u})"/><circle cx="${cx}" cy="${cy}" r="${r * .74}" fill="none" stroke="#7A0C16" stroke-width=".5" opacity=".7"/><circle cx="${cx}" cy="${cy}" r="${r * .68}" fill="none" stroke="url(#tOr${u})" stroke-width=".45"/>${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(cx + Math.cos(a) * r * .82).toFixed(2)}" cy="${(cy + Math.sin(a) * r * .82).toFixed(2)}" r=".35" fill="url(#tOr${u})"/>`; }).join("")}<g transform="translate(${cx} ${cy}) scale(${r / 6})"><use href="#tLv${u}" transform="translate(-1 1.5) rotate(150) scale(.55)"/><use href="#tLv${u}" transform="translate(1 1.5) rotate(30) scale(.55)"/><g fill="url(#tOr${u})" stroke="#7A5512" stroke-width=".14">${[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${(Math.cos(a) * 1.25).toFixed(2)}" cy="${(Math.sin(a) * 1.25).toFixed(2)}" r="1.25"/>`; }).join("")}<circle r="1.05"/><path d="M0 0 C.5 -.1 .55 .5 .1 .6 C-.6 .7 -.75 -.2 -.3 -.6 C.3 -1.1 1 -.6 .95 .1" fill="none" stroke-width=".18"/></g></g></g>`; };
  /* pluie de roses : pétales le long des bords, loin du texte */
  const pluieF = (u, y0, y1, n, etoiles) => { const L = []; for (let i = 0; i < n; i++) { const g = i % 2 ? 1 : 0, y = y0 + (y1 - y0) * ((i * 0.618) % 1), x = g ? 122 + ((i * 7) % 15) : 12 + ((i * 11) % 15); L.push([etoiles && i % 3 === 0 ? "e" : "p", x, Math.round(y), (i * 47) % 180 - 90, .8 + ((i * 13) % 7) / 10]); } return semis(u, L); };
  function mapFete(R) {
    const quand = [dateFr(R.fp_date), R.fp_heure].filter(plein).join(" · ");
    const lieu = [[dateFr(R.fp_date), plein(R.fp_heure) ? "à " + R.fp_heure : ""].filter(plein).join(", "), R.fp_lieu].filter(plein).join(", ");
    return { ...R, __fete: 1, noel_modele: ["therese", ...MODELES_G].includes(R.fp_modele) ? R.fp_modele : "therese", noel_couleurs: R.fp_couleurs, noel_encre: R.fp_encre, noel_image: "tableau", noel_img_nativite: R.fp_img, noel_legende: R.fp_legende,
      noel_img_saint: R.fp_img_saint, noel_ruban: R.fp_saint, noel_titre: R.fp_titre_carte, noel_sous_titre: quand, noel_malgache: R.fp_malgache, noel_annee: R.fp_titre,
      noel_guirlandes: R.fp_guirlandes, noel_anges: R.fp_anges, noel_ornements: R.fp_ornements, noel_coins: R.fp_coins, noel_acclamation: R.fp_acclamation,
      noel_verset: R.fp_verset_carte, noel_verset_ref: R.fp_verset_carte_ref, noel_verset_mg: R.fp_verset_mg, noel_verset_mg_ref: R.fp_verset_mg_ref,
      noel_devise: R.fp_devise, noel_devise_ref: R.fp_devise_ref, noel_titre_page: R.fp_titre_inv,
      noel_voeux: [R.fp_invitation, lieu ? lieu + "." : ""].filter(plein).join("\n\n"), noel_voeux_mg: R.fp_invitation_mg, noel_signature: R.fp_signature,
      noel_nouvel_an: "", noel_pied: R.fp_titre };
  }
  /* petites icônes d'or devant chaque moment du programme, choisies d'après les mots de la ligne */
  function iconeProg(l, or) {
    const o = esc(or), sv = (c) => `<svg viewBox="0 0 20 20" style="display:inline-block;width:4.6mm;height:4.6mm;vertical-align:-1.1mm;margin-right:1.4mm" aria-hidden="true">${c}</svg>`;
    if (/messe|eucharist|célébration|office|vêpres|adoration|prière|chapelet/i.test(l)) return sv(`<path d="M5 4.6 H15 C15 9.2 12.6 11 10 11 C7.4 11 5 9.2 5 4.6Z" fill="${o}" stroke="#8E6A1E" stroke-width=".5"/><path d="M9.2 11 H10.8 V14.6 H9.2Z" fill="${o}"/><path d="M5.6 17.6 C5.6 15.6 7.8 14.6 10 14.6 C12.2 14.6 14.4 15.6 14.4 17.6Z" fill="${o}" stroke="#8E6A1E" stroke-width=".5"/><circle cx="10" cy="3.6" r="2.6" fill="#FFFDF2" stroke="${o}" stroke-width=".6"/><path d="M10 2.3 V4.9 M8.7 3.6 H11.3" stroke="#B3202A" stroke-width=".5"/>`);
    if (/repas|déjeuner|dîner|agape|sakafo|buffet|apéritif|goûter|collation/i.test(l)) return sv(`<circle cx="10" cy="10.5" r="6.2" fill="#FFFDF2" stroke="${o}" stroke-width=".9"/><circle cx="10" cy="10.5" r="4" fill="none" stroke="${o}" stroke-width=".4"/><path d="M2.4 3 V17.5 M1.5 3 V6.6 C1.5 7.8 3.3 7.8 3.3 6.6 V3" fill="none" stroke="${o}" stroke-width=".7" stroke-linecap="round"/><path d="M17.7 3 C19.3 5.2 19.3 8.4 17.7 9.4 V17.5" fill="none" stroke="${o}" stroke-width=".9" stroke-linecap="round"/>`);
    if (/animation|chant|chorale|musique|concert|spectacle|danse|jeux|kermesse|théâtre|veillée/i.test(l)) return sv(`<path d="M7.4 15 V5.2 L16.4 3.2 V13" fill="none" stroke="${o}" stroke-width="1"/><path d="M7.4 7.4 L16.4 5.4" stroke="${o}" stroke-width="1"/><ellipse cx="5.4" cy="15.2" rx="2.3" ry="1.7" transform="rotate(-20 5.4 15.2)" fill="${o}"/><ellipse cx="14.4" cy="13.2" rx="2.3" ry="1.7" transform="rotate(-20 14.4 13.2)" fill="${o}"/>`);
    if (/accueil|arrivée|ouverture|procession/i.test(l)) return sv(`<path d="M10 2 L12 8 L18 10 L12 12 L10 18 L8 12 L2 10 L8 8Z" fill="${o}" stroke="#8E6A1E" stroke-width=".4"/>`);
    return sv(`<path d="M10 4 C11.4 6.6 13.4 8.6 16 10 C13.4 11.4 11.4 13.4 10 16 C8.6 13.4 6.6 11.4 4 10 C6.6 8.6 8.6 6.6 10 4Z" fill="${o}"/>`);
  }
  function programmeT(R, or, box) {
    box = box || { top: 131, h: 44, l: 30 };
    const prog = String(R.fp_programme || "").split("\n").map((l) => l.trim()).filter(Boolean);
    const ligne = (l) => { const m = l.match(/^([^:]{1,14}?)\s*:\s*(.+)$/); return `<p style="font-size:12pt;line-height:1.5">${iconeProg(l, or)}${m ? `<b style="font-family:Cinzel,serif;font-size:9.5pt;color:${esc(or)}">${esc(m[1])}</b> · ${esc(m[2])}` : esc(l)}</p>`; };
    if (!prog.length && !plein(R.fp_participation) && !plein(R.fp_reservations)) return "";
    return `<div class="fnt-c" style="top:${box.top}mm;height:${box.h}mm;${box.r != null ? `left:${box.l}mm;right:${box.r}mm;padding:0 1mm` : `padding:0 ${box.l}mm`};display:flex;flex-direction:column;justify-content:center">${prog.length ? `<p class="fnt-cap" style="font-size:10pt;letter-spacing:.8mm;color:${esc(or)};margin-bottom:1.2mm">Programme</p>${prog.map(ligne).join("")}` : ""}
${plein(R.fp_participation) ? `<p style="margin-top:2mm;font-size:11pt">Participation : <b>${esc(R.fp_participation)}</b></p>` : ""}
${plein(R.fp_reservations) ? `<p style="margin-top:1.5mm;font-size:10.5pt;font-style:italic">${esc(R.fp_reservations)}</p>` : ""}</div>`;
  }
  function facesTherese(R) {
    const BQ = R.__fete ? rosesF : bouquetT;
    const th = theme(R), vif = !!th;
    const or = vif && couleur(R.noel_or, DEFAUT.noel_or) === DEFAUT.noel_or ? "#D4A017" : couleur(R.noel_or, DEFAUT.noel_or), t = (x) => esc(x);
    const eco = R.noel_encre === "economie";
    const face = (u, deco, corps, rayons) => `${CSS_T}<div class="fnt"${eco ? ' style="background:#FFFFFF"' : ""}>${cadreT(u, deco, or, vif, rayons, R.noel_ornements === "non" ? false : R.noel_coins || "baroque", eco)}${corps}</div>`;
    const medaillon = (u, l, tp, w) => `<div style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;height:${(w * 1.32).toFixed(1)}mm"><svg viewBox="0 0 50 66" style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.8" ry="31.8" fill="#FFFDF6"/></svg><img src="${esc(image(R.noel_img_saint, "sk-therese-marial.webp"))}" alt="" style="position:absolute;left:8%;top:6%;width:84%;height:88%;object-fit:cover;object-position:50% 20%;border-radius:50%"><svg viewBox="0 0 50 66" style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"><ellipse cx="25" cy="33" rx="23.8" ry="31.8" fill="none" stroke="url(#tOr${u})" stroke-width="1.6"/><ellipse cx="25" cy="33" rx="21.2" ry="29.2" fill="none" stroke="#C9788A" stroke-width=".45"/></svg></div>`;
    const entete = [R.noel_entete_1, R.noel_entete_2].filter(plein).map(t).join(" · ");
    const filet = `<svg viewBox="0 0 60 6" style="width:46mm;height:4.6mm;display:block;margin:2mm auto 1mm" aria-hidden="true"><line x1="2" y1="3" x2="24" y2="3" stroke="${esc(or)}" stroke-width=".4"/><line x1="36" y1="3" x2="58" y2="3" stroke="${esc(or)}" stroke-width=".4"/><path d="M30 .2 L30.9 2.1 L32.8 3 L30.9 3.9 L30 5.8 L29.1 3.9 L27.2 3 L29.1 2.1Z" fill="${esc(or)}"/></svg>`;
    const etoileB = (cx, cy, k) => `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="9" fill="url(#tHalo-X)"/><g stroke="#C9A656" stroke-width=".25" opacity=".7">${[...Array(16)].map((_, i) => { const a = i * Math.PI / 8, r1 = 4.5, r2 = i % 2 ? 9 : 13; return `<line x1="${(Math.cos(a) * r1).toFixed(2)}" y1="${(Math.sin(a) * r1).toFixed(2)}" x2="${(Math.cos(a) * r2).toFixed(2)}" y2="${(Math.sin(a) * r2).toFixed(2)}"/>`; }).join("")}</g><path d="M0 -7.5 L1.3 -1.3 L7.5 0 L1.3 1.3 L0 9.5 L-1.3 1.3 L-7.5 0 L-1.3 -1.3Z" fill="url(#tOr-X)" stroke="#8E6A1E" stroke-width=".2"/><path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#B8912F" stroke-width=".5"/></g>`;
    const eB = (u, cx, cy, k) => etoileB(cx, cy, k).replace(/-X\)/g, u + ")");

    /* 1. couverture */
    const u1 = "-t" + (++numero);
    const couv = face(u1,
      semis(u1, [["e",18,58,0,1],["e",130,58,0,1],["e",16,96,0,.8],["e",132,96,0,.8],["p",20,78,20,1.2],["p",128,78,-20,1.2]]) + `<g fill="#FFD95C">${[[24,26],[124,26],[14,44],[134,44],[30,62],[118,62],[12,112],[136,112],[22,132],[126,132],[16,152],[132,152],[26,170],[122,170],[40,104],[108,104]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${(i % 3 ? .45 : .7)}"/>`).join("")}</g>` + `<ellipse cx="74" cy="142" rx="56" ry="40" fill="url(#tHalo${u1})"/>` +
      eB(u1, 74, 17, .72) + gloireF(u1, 74, 50.5, 27) + (R.__fete ? "" : pluieF(u1, 44, 185, 22, 1)) + (R.__fete ? pluieF(u1, 40, 185, 26) + semis(u1, [["p",22,30,20,1.3],["p",126,30,-30,1.3],["p",34,44,70,1.1],["p",114,44,-60,1.1],["p",16,70,10,1.2],["p",132,70,-20,1.2],["p",28,100,50,1],["p",120,104,-40,1],["p",14,132,30,1.1],["p",134,128,-10,1.1]]) : "") +
      `<ellipse cx="74" cy="51" rx="25" ry="23" fill="url(#tHalo${u1})"/>` + (R.noel_guirlandes !== "non" ? (R.__fete ? guirlandeR : guirlande)(u1, 15, 22, 34, 42, 56, 33) + (R.__fete ? guirlandeR : guirlande)(u1, 133, 22, 114, 42, 92, 33) : "") +
      BQ(u1, 53, 68, 1, .95) + BQ(u1, 95, 68, -1, .95) + (R.noel_image === "dessin" ? (vif ? nativiteT(u1, 35, 124, .78) : crecheT(u1, 52, 136, .44)) : "") + BQ(u1, 29, 193, 1, .92) + BQ(u1, 119, 193, -1, .92),
      `${medaillon(u1, 60, 32, 28)}
${plein(R.noel_ruban) ? `<div class="fnt-c" style="top:71.5mm"><p style="display:inline-block;padding:.6mm 5mm;border-radius:3mm;background:#9E3A54;color:#FFF8F0;font-size:9pt;font-style:italic;font-weight:600">${t(R.noel_ruban)}</p></div>` : ""}
<div class="fnt-c" style="top:79mm;padding:0 14mm">
${plein(R.noel_titre) ? `<p class="fnt-ti" style="font-size:46pt">${t(R.noel_titre)}</p>` : ""}
${plein(R.noel_sous_titre) ? `<p class="fnt-cap" style="margin-top:2mm;font-size:9pt;color:${esc(or)}">${t(R.noel_sous_titre)}</p>` : ""}
${plein(R.noel_malgache) ? `<p style="margin-top:1.5mm;font-size:12pt;font-style:italic;font-weight:600">${t(R.noel_malgache)}</p>` : ""}
</div>
${R.noel_image === "tableau" || !["dessin", "aucune"].includes(R.noel_image) ? `<div style="position:absolute;left:32mm;top:113.5mm;width:84mm;height:58mm;padding:1.1mm;border-radius:2.4mm;background:linear-gradient(135deg,#F2D98A,#B8912F 40%,#FCEBB0 55%,#9C7524 80%,#E3C36A);box-shadow:0 1.4mm 3.5mm rgba(60,40,10,.35)"><div style="width:100%;height:100%;padding:1.6mm;border-radius:1.6mm;background:#FFFBEF;box-shadow:inset 0 0 0 .25mm #C9A656">${R.__fete && !image(R.noel_img_nativite, "") ? `<div style="width:100%;height:100%;overflow:hidden;border-radius:.8mm;box-shadow:0 0 0 .3mm #B8912F"><img src="marial-maison6-m.webp" alt="" style="display:block;width:100%;height:100%;object-fit:cover;object-position:50% 88%;transform:scale(1.45);transform-origin:50% 86%"></div>` : `<img src="${esc(image(R.noel_img_nativite, R.__fete ? "marial-maison6-m.webp" : "fetes-nativite-honthorst.webp"))}" alt="${esc(R.noel_legende || "Nativité")}" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:.8mm;box-shadow:0 0 0 .3mm #B8912F">`}</div>${[["left:-1.6mm;top:-1.6mm", ""], ["right:-1.6mm;top:-1.6mm", "scaleX(-1)"], ["left:-1.6mm;bottom:-1.6mm", "scaleY(-1)"], ["right:-1.6mm;bottom:-1.6mm", "scale(-1,-1)"]].map(([pos, tr]) => `<svg viewBox="0 0 12 12" style="position:absolute;${pos};width:7mm;height:7mm;transform:${tr || "none"}" aria-hidden="true"><path d="M1 11 V3 Q1 1 3 1 H11" fill="none" stroke="#8E6A1E" stroke-width=".7"/><circle cx="3.2" cy="3.2" r="1.5" fill="#D4A017" stroke="#8E6A1E" stroke-width=".3"/><path d="M6 1 q1.5 -.9 2.6 0 q-1.2 1 -2.6 0z M1 6 q-.9 1.5 0 2.6 q1 -1.2 0 -2.6z" fill="#D4A017"/></svg>`).join("")}</div>${plein(R.noel_legende) ? `<div class="fnt-c" style="top:172.6mm;padding:0 31mm"><p style="font-size:9pt;line-height:1.15;font-style:italic;color:#6E4A35">${t(R.noel_legende)}</p></div>` : ""}` : ""}
${R.noel_image === "tableau" || !["dessin", "aucune"].includes(R.noel_image) ? `<svg viewBox="0 0 148 210" style="position:absolute;left:0;top:0;width:148mm;height:210mm;pointer-events:none" aria-hidden="true">${BQ(u1, 33, 170, 1, (R.__fete ? .62 : .5) * (plein(R.noel_legende) ? .8 : 1))}${BQ(u1, 115, 170, -1, (R.__fete ? .62 : .5) * (plein(R.noel_legende) ? .8 : 1))}<use href="#tNv${u1}" transform="translate(74 113.6) scale(1.15)"/></svg>` : ""}${plein(R.noel_annee) ? `<div class="fnt-c" style="bottom:14mm"><p class="fnt-cap" style="font-size:9pt;color:#7A4E2D">${t(R.noel_annee)}</p></div>` : ""}`, true);

    /* 2. intérieur gauche (verso de la couverture) : la Parole, solennelle et éclatante */
    const u2 = "-t" + (++numero);
    const nb = (x) => esc(x).replace(/ ([!?:;»])/g, "&nbsp;$1").replace(/« /g, "«&nbsp;");
    const coinOr = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="url(#tOr${u2})" stroke-width=".5" stroke-linecap="round"><path d="M0 14 V3 Q0 0 3 0 H14"/><path d="M3.2 10 q0 -6.8 6.8 -6.8"/><path d="M14 0 q2.5 0 3 2.2 q-2.2 .6 -3 -2.2z M0 14 q0 2.5 2.2 3 q.6 -2.2 -2.2 -3z" fill="url(#tOr${u2})"/><circle cx="5.6" cy="5.6" r="1" fill="url(#tOr${u2})"/></g>`;
    const intg = face(u2,
      semis(u2, [["e",22,56,0,.9],["e",126,58,0,.9]]) +
      `<ellipse cx="74" cy="41" rx="30" ry="22" fill="url(#tHalo${u2})"/>` +
      (R.noel_anges !== "non" ? `<use href="#tAn${u2}" transform="translate(18 14) scale(1.05)"/><g transform="translate(130 14) scale(-1.05 1.05)"><use href="#tAn${u2}"/></g>` : BQ(u2, 29, 24, 1, .85) + BQ(u2, 119, 24, -1, .85)) + `<g transform="translate(74 56.5)"><path d="M-54 -1 L-46 -4.6 L-46 4.6 Z M54 -1 L46 -4.6 L46 4.6 Z" fill="#A5121F"/><path d="M-58 -4 L-48 -4 L-48 5 L-58 5 L-55 .5 Z M58 -4 L48 -4 L48 5 L58 5 L55 .5 Z" fill="#C3142A" stroke="url(#tOr${u2})" stroke-width=".35"/><path d="M-47 -5.4 Q0 -9.6 47 -5.4 L47 4 Q0 -.2 -47 4 Z" fill="#D7192F" stroke="url(#tOr${u2})" stroke-width=".6"/><path d="M-45 -3.9 Q0 -8 45 -3.9 M-45 2.5 Q0 -1.7 45 2.5" fill="none" stroke="#F2C744" stroke-width=".25"/></g>` + eB(u2, 74, 39, 1) +
      `<rect x="17" y="66" width="114" height="86" rx="3.5" fill="#FFFFFF" fill-opacity=".9" stroke="url(#tOr${u2})" stroke-width="1.1"/><rect x="19.2" y="68.2" width="109.6" height="81.6" rx="2.6" fill="none" stroke="url(#tOr${u2})" stroke-width=".3"/>` +
      coinOr(21, 70, 1, 1) + coinOr(127, 70, -1, 1) + coinOr(21, 148, 1, -1) + coinOr(127, 148, -1, -1) +
      BQ(u2, 18, 109, 1, R.__fete ? .55 : .45) + BQ(u2, 130, 109, -1, R.__fete ? .55 : .45) + BQ(u2, 74, 194, 1, .85) + (R.__fete ? pluieF(u2, 160, 186, 8) + `<use href="#tEt${u2}" transform="translate(54 190) scale(1.3)"/><use href="#tEt${u2}" transform="translate(94 190) scale(1.3)"/>` + semis(u2, [["p",40,176,30,1.1],["p",108,178,-30,1.1],["p",24,184,60,1],["p",124,186,-50,1]]) : `<use href="#tBo${u2}" transform="translate(54 192) scale(1)"/><use href="#tBo${u2}" transform="translate(94 192) scale(1)"/>`),
      `${plein(R.noel_acclamation) ? `<div class="fnt-c" style="top:51.6mm;padding:0 22mm"><p class="fnt-cap" style="font-size:10.5pt;letter-spacing:.9mm;line-height:1.2;color:#FFF1B8;text-shadow:0 .2mm .4mm rgba(90,10,20,.6)">${t(R.noel_acclamation)}</p></div>` : ""}
<div class="fnt-c" style="top:68mm;height:82mm;padding:0 21mm;display:flex;flex-direction:column;justify-content:center">
${plein(R.noel_verset) ? `<p style="font-size:16pt;font-style:italic;font-weight:700;line-height:1.35"><span style="color:${esc(or)};font-size:24pt;line-height:0;position:relative;top:1.5mm">“</span> ${nb(R.noel_verset)} <span style="color:${esc(or)};font-size:24pt;line-height:0;position:relative;top:1.5mm">”</span></p>${plein(R.noel_verset_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:10.5pt;margin-top:1.5mm;color:${esc(or)}">${t(R.noel_verset_ref)}</p>` : ""}` : ""}
${filet}
${plein(R.noel_verset_mg) ? `<p style="margin-top:.5mm;font-size:13pt;font-style:italic;line-height:1.35;color:#6E4A35">«&nbsp;${nb(R.noel_verset_mg)}&nbsp;»</p>${plein(R.noel_verset_mg_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:10.5pt;margin-top:1.5mm;color:${esc(or)}">${t(R.noel_verset_mg_ref)}</p>` : ""}` : ""}
</div>
${plein(R.noel_devise) ? `<div class="fnt-c" style="top:156mm;padding:0 12mm"><p class="fnt-ti" style="font-size:21pt;white-space:nowrap">${t(R.noel_devise)}</p>${plein(R.noel_devise_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:10pt;margin-top:.5mm;color:${esc(or)}">${t(R.noel_devise_ref)}</p>` : ""}</div>` : ""}`);

    /* 3. intérieur droit : les vœux dans un cadre doré, puis la nouvelle année */
    const u3 = "-t" + (++numero);
    const an = R.__fete ? "" : String(R.noel_nouvel_an || "").trim();
    const coin3 = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="url(#tOr${u3})" stroke-width=".5" stroke-linecap="round"><path d="M0 14 V3 Q0 0 3 0 H14"/><path d="M3.2 10 q0 -6.8 6.8 -6.8"/><path d="M14 0 q2.5 0 3 2.2 q-2.2 .6 -3 -2.2z M0 14 q0 2.5 2.2 3 q.6 -2.2 -2.2 -3z" fill="url(#tOr${u3})"/><circle cx="5.6" cy="5.6" r="1" fill="url(#tOr${u3})"/></g>`;
    const intd = face(u3,
      semis(u3, [["e",16,16,0,.7],["e",132,16,0,.7]]) +
      `<rect x="14" y="31" width="120" height="96" rx="3.5" fill="#FFFFFF" fill-opacity=".9" stroke="url(#tOr${u3})" stroke-width="1.1"/><rect x="16.2" y="33.2" width="115.6" height="91.6" rx="2.6" fill="none" stroke="url(#tOr${u3})" stroke-width=".3"/>` +
      coin3(18, 35, 1, 1) + coin3(130, 35, -1, 1) + coin3(18, 123, 1, -1) + coin3(130, 123, -1, -1) +
      (an ? (R.noel_feux !== "non" ? `<use href="#tFeu${u3}" transform="translate(30 138) scale(1.1)"/><use href="#tFeu${u3}" transform="translate(118 138) scale(1.1)"/><use href="#tFeu${u3}" transform="translate(50 130) scale(.7)"/><use href="#tFeu${u3}" transform="translate(98 130) scale(.7)"/><use href="#tFeu${u3}" transform="translate(74 126) scale(.6)"/>` : "") + `<g transform="translate(74 152)"><g fill="#C9A656">${[[-44,-14,.9],[-48,6,.6],[44,-14,.9],[48,6,.6],[-22,-22,.6],[22,-22,.6],[0,-27,.7],[-40,18,.5],[40,18,.5]].map(([x, y, k]) => `<use href="#tEt${u3}" transform="translate(${x} ${y}) scale(${k})"/>`).join("")}</g><use href="#tCl${u3}" transform="translate(-33 -4) rotate(-16) scale(1.25)"/><use href="#tCl${u3}" transform="translate(33 -4) rotate(16) scale(1.25)"/><use href="#tNo${u3}" transform="translate(0 -14) scale(1.1)"/></g>` : "") +
      BQ(u3, 17, 124, 1, R.__fete ? .55 : .45) + BQ(u3, 131, 124, -1, R.__fete ? .55 : .45) + (R.__fete ? pluieF(u3, 132, 186, 8) + `<ellipse cx="74" cy="152" rx="52" ry="30" fill="url(#tHalo${u3})"/><rect x="27" y="130" width="94" height="46" rx="3" fill="#FFFFFF" fill-opacity=".88" stroke="url(#tOr${u3})" stroke-width=".9"/><rect x="29" y="132" width="90" height="42" rx="2.2" fill="none" stroke="url(#tOr${u3})" stroke-width=".25"/>` + coin3(31, 134, .7, .7) + coin3(117, 134, -.7, .7) + coin3(31, 172, .7, -.7) + coin3(117, 172, -.7, -.7) + `<use href="#tNv${u3}" transform="translate(74 130) scale(1.05)"/><use href="#tFl${u3}" transform="translate(74 176) scale(.8)"/>` + semis(u3, [["p",22,140,20,1.1],["p",126,146,-30,1.1],["e",18,170,0,.8],["e",130,170,0,.8],["p",30,178,60,1],["p",118,180,-50,1]]) : "") + BQ(u3, 29, 194, 1, .85) + BQ(u3, 119, 194, -1, .85),
      `${plein(R.noel_titre_page) ? `<div class="fnt-c" style="top:14mm;padding:0 12mm"><p class="fnt-ti" style="font-size:24pt">${t(R.noel_titre_page)}</p></div>` : ""}
<div class="fnt-c" style="top:33mm;height:92mm;padding:0 21mm;display:flex;flex-direction:column;justify-content:center">
${String(R.noel_voeux || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x, i) => `<p style="font-size:12.5pt;line-height:1.42;${i ? "margin-top:2.5mm" : ""}">${t(x)}</p>`).join("")}
${plein(R.noel_voeux_mg) ? `<p style="margin-top:3.5mm;font-size:12.5pt;font-weight:700">${t(R.noel_voeux_mg)}</p>` : ""}
${plein(R.noel_signature) ? `<p class="fnt-cap" style="margin-top:4mm;font-size:8.5pt;color:${esc(or)}">${t(R.noel_signature)}</p>` : ""}
</div>
${an ? `<div class="fnt-c" style="top:144mm"><p class="fnt-cap" style="font-size:30pt;letter-spacing:1.5mm;line-height:1"><span class="fnt-or">${t(an)}</span></p>${plein(R.noel_bonne_annee) ? `<p class="fnt-ti" style="margin-top:1.5mm;font-size:22pt">${t(R.noel_bonne_annee)}</p>` : ""}</div>` : ""}${R.__fete ? programmeT(R, or) : ""}`);

    /* 4. dos : la maison du Séminaire dans un médaillon doré */
    const u4 = "-t" + (++numero);
    const dos = face(u4,
      semis(u4, [["e",24,40,0,.8],["e",124,40,0,.8]]) + gloireF(u4, 74, 26, 13) + pluieF(u4, 30, 185, 16, !R.__fete) + sceauF(u4, 74, 166, 8) +
      `<ellipse cx="74" cy="72" rx="40" ry="28.5" fill="none" stroke="url(#tOr${u4})" stroke-width="1.4"/><ellipse cx="74" cy="72" rx="42.2" ry="30.7" fill="none" stroke="url(#tOr${u4})" stroke-width=".3"/>` +
      BQ(u4, 40, 98, 1, .75) + BQ(u4, 108, 98, -1, .75) + BQ(u4, 74, 194, 1, .8),
      `<img src="logo-144.webp" alt="" style="position:absolute;left:66mm;top:18mm;width:16mm;height:16mm;object-fit:contain;mix-blend-mode:multiply">
<div style="position:absolute;left:34.6mm;top:44.1mm;width:78.8mm;height:55.8mm;border-radius:50%;overflow:hidden;background:#DCEEFF">${R.noel_img_maison ? `<img src="${esc(image(R.noel_img_maison, "marial-maison6-m.webp"))}" alt="" style="display:block;width:100%;height:100%;object-fit:cover">` : `<img src="marial-maison6-m.webp" alt="" style="display:block;width:100%;height:100%;object-fit:cover;object-position:50% 88%;transform:scale(1.35);transform-origin:50% 80%">`}</div>
<div class="fnt-c" style="top:109mm;padding:0 16mm">${[R.noel_entete_1, R.noel_entete_2].filter(plein).map((x) => `<p class="fnt-cap" style="font-size:10pt;color:#7A4E2D;margin-top:1.2mm">${t(x)}</p>`).join("")}${plein(R.noel_ruban) ? `<p class="fnt-ti" style="font-size:17pt;margin-top:2mm">${t(R.noel_ruban)}</p>` : ""}</div>
${plein(R.noel_pied) ? `<div class="fnt-c" style="top:140mm"><p class="fnt-cap" style="font-size:9pt;color:${esc(or)}">${t(R.noel_pied)}</p></div>` : ""}
${plein(R.noel_dos) ? `<div class="fnt-c" style="top:150mm;padding:0 18mm"><p style="font-size:11pt">${t(R.noel_dos)}</p></div>` : ""}`);

    const L = [["Couverture", couv], ["Intérieur, à gauche", intg], ["Intérieur, à droite", intd], ["Dos", dos]];
    return vif ? L.map(([n, h]) => [n, raviver(h, th)]) : L;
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
  /* ---------- Autres modèles de la carte pliée : Nuit de Bethléem, Vitrail, Icône dorée, Malagasy,
     et « carte bancaire » (seulement la disposition : debout 105 × 148, ou couchée 148 × 105 pliée en haut).
     Même contenu que la carte « Sainte Thérèse » (Noël ou fête patronale), autre habillage. ---------- */
  const MODELES_G = ["nuit", "vitrail", "icone", "malagasy", "enluminure", "mosaique", "brocart", "banque_v", "banque_h"];
  const couchee = (R) => R.noel_modele === "banque_h";
  const dimsFaces = (R) => (couchee(R) ? [794, 561] : [560, 794]);
  const BANQUE = { vives: ["#0B1E5B", "#3B1F7A", "#0E7490"], rouge: ["#4A0710", "#8E1027", "#C2410C"], vert: ["#05372A", "#0F6B4F", "#1E7A6B"], bleu: ["#0B2A66", "#1D4ED8", "#38BDF8"], "": ["#5B4126", "#9C7A45", "#C9A15A"] };
  const CSS_G = `<style>
.fnt.fg-nuit{background:#0A1640;color:#F8EFD4}.fg-nuit .fnt-ti{color:#F7D774;text-shadow:0 0 2mm rgba(247,215,116,.55)}.fg-nuit .fnt-cap{color:#F2D27A}
.fg-nuit .fg-p{background:rgba(8,18,56,.66);border:.5mm solid #D4AF37;box-shadow:inset 0 0 0 .9mm rgba(8,18,56,.66),inset 0 0 0 1.15mm rgba(212,175,55,.7),0 0 4mm rgba(247,215,116,.3)}
.fnt.fg-vitrail{background:#1B1B1B;color:#2A1B12}.fg-vitrail .fnt-ti{color:#8B0F1A;text-shadow:0 .3mm 0 rgba(212,175,55,.6)}.fg-vitrail .fnt-cap{color:#1E3A8A}
.fg-vitrail .fg-p{background:rgba(255,255,255,.75);border:.8mm solid #1B1B1B;box-shadow:inset 0 0 0 .5mm #D4AF37}
.fnt.fg-icone{background:#D9AE4A;color:#3B0A0A}.fg-icone .fnt-ti{color:#7A0E14;text-shadow:0 .25mm 0 rgba(255,240,190,.8)}.fg-icone .fnt-cap{color:#7A0E14}.fg-icone .fnt-or{background:none;color:#7A0E14;-webkit-text-fill-color:#7A0E14}
.fg-icone .fg-p{background:#FBF3DD;border:.6mm solid #7A0E14;box-shadow:inset 0 0 0 .8mm #FBF3DD,inset 0 0 0 1.1mm #B8862A,0 .8mm 2mm rgba(60,20,0,.3)}
.fnt.fg-malagasy{background:#A8401F;color:#3A1E10}.fg-malagasy .fnt-ti{font-family:Lobster,cursive;color:#FFF3D6;text-shadow:0 .4mm 0 #5A1E0A}.fg-malagasy .fnt-cap{color:#FFE7B0}.fg-malagasy .fnt-or{background:none;color:#FFE7B0;-webkit-text-fill-color:#FFE7B0;text-shadow:0 .4mm 0 #5A1E0A}
.fg-malagasy .fg-p{background:#FFF6E5;border:.8mm solid #1F6B46;box-shadow:inset 0 0 0 1.3mm #FFF6E5,inset 0 0 0 1.7mm #B23A48,0 .8mm 2.5mm rgba(60,20,0,.35)}
.fg-malagasy .fg-p .fnt-ti,.fg-malagasy .fg-in .fnt-ti{color:#B23A48;text-shadow:none}.fg-malagasy .fg-p .fnt-cap,.fg-malagasy .fg-in .fnt-cap{color:#1F6B46}
.fnt.fg-banque{background:#0B1E5B;color:#FFFFFF}.fg-banque .fnt-ti{color:#FFFFFF;text-shadow:0 .35mm 0 rgba(0,0,0,.45),0 -.2mm 0 rgba(255,255,255,.35),0 0 2mm rgba(255,255,255,.25)}
.fg-banque .fnt-cap{color:#F1E3B5;text-shadow:0 .25mm 0 rgba(0,0,0,.45),0 -.15mm 0 rgba(255,255,255,.3)}
.fg-banque .fg-p{background:linear-gradient(135deg,rgba(255,255,255,.2),rgba(255,255,255,.07));border:.3mm solid rgba(255,255,255,.45);box-shadow:0 1mm 3mm rgba(0,0,0,.25)}
.fnt.fg-enluminure{background:#F6EBD0;color:#3B2414}.fg-enluminure .fnt-ti{color:#8B1A1A;text-shadow:0 .3mm 0 rgba(212,175,55,.55)}.fg-enluminure .fnt-cap{color:#1E3A8A}
.fg-enluminure .fg-p{background:rgba(255,250,236,.85);border:.35mm solid #8B1A1A;box-shadow:inset 0 0 0 .7mm rgba(255,250,236,.85),inset 0 0 0 .95mm #1E3A8A}
.fnt.fg-mosaique{background:#C99A2E;color:#2B1A0C}.fg-mosaique .fnt-ti{color:#0B3B6E;text-shadow:0 .3mm 0 rgba(255,244,200,.85)}.fg-mosaique .fnt-cap{color:#7A0E14}.fg-mosaique .fnt-or{background:none;color:#0B3B6E;-webkit-text-fill-color:#0B3B6E}
.fg-mosaique .fg-p{background:#FFF8E6;border:1mm solid #0E7490;box-shadow:inset 0 0 0 .6mm #FFF8E6,inset 0 0 0 1mm #B8862A,0 1mm 2.5mm rgba(40,20,0,.35)}
.fnt.fg-brocart{background:#7A0F1E;color:#3B0A0A}.fg-brocart .fnt-ti{color:#F7DC7A;text-shadow:0 .4mm 0 #3B0508,0 0 2mm rgba(247,220,122,.35)}.fg-brocart .fnt-cap{color:#F3D98B}
.fg-brocart .fg-p{background:#FFF7E8;border:.8mm solid #D4AF37;box-shadow:inset 0 0 0 1.2mm #FFF7E8,inset 0 0 0 1.5mm #7A0F1E,0 1mm 3mm rgba(30,0,0,.45)}
.fg-brocart .fg-p .fnt-ti,.fg-brocart .fg-in .fnt-ti{color:#8B1A1A;text-shadow:none}.fg-brocart .fg-p .fnt-cap,.fg-brocart .fg-in .fnt-cap{color:#7A0F1E}.fnt.fg-brocart>p{color:#FCEBC4}
.fnt.fg-malagasy>p,.fnt.fg-nuit>p,.fnt.fg-banque>p{color:#FFF3D6}
.fnt.fg.fg-eco{background:#FFFFFF;color:#3B2414}.fg-eco *{text-shadow:none!important}.fg-eco .fnt-ti{color:#9E1B32!important}.fg-eco .fnt-cap{color:#8E6A1E!important}
.fg-eco .fnt-or{background:linear-gradient(180deg,#E6C873 0%,#B8912F 45%,#8E6A1E 60%,#D9B860 100%)!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important}
.fg-eco p:not(.fnt-ti):not(.fnt-cap):not([style*="background"]){color:#3B2414!important}.fg-eco p[style*="rgba(255,255,255,.16)"]{background:#0B1E5B!important}
.fg-eco .fg-p{background:#FFFFFF!important;box-shadow:none!important;border:.35mm solid #C9A656!important}.fg .fg-p{position:absolute;border-radius:3mm}.fg p.fg-l{text-align:left!important}.fg p.fg-r{text-align:right!important}
</style>`;
  /* le décor de fond, propre à chaque modèle (n = numéro de la face : 0 couverture, 1 et 2 intérieur, 3 dos) */
  function fondG(st, u, W, H, n, R, or) {
    const tr = (i, a) => ((Math.sin(i * 12.9898 + a * 78.233) * 43758.5453) % 1 + 1) % 1;
    let g = "";
    /* v838 : « Économie d’encre » : fond blanc, cadre de la couleur du modèle, angles dorés, quelques étoiles ou pétales ; les bouquets et les images restent */
    if (R.noel_encre === "economie") {
      const ac = { nuit: "#1E3A8A", vitrail: "#1B1B1B", icone: "#7A0E14", malagasy: "#1F6B46", enluminure: "#8B1A1A", mosaique: "#0E7490", brocart: "#7A0F1E", banque: "#0B1E5B" }[st] || "#8E6A1E";
      g += `<rect width="${W}" height="${H}" fill="#FFFFFF"/><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="2.5" fill="none" stroke="${ac}" stroke-width=".6"/><rect x="7" y="7" width="${W - 14}" height="${H - 14}" rx="2" fill="none" stroke="url(#tOr${u})" stroke-width=".35"/>${coinsP(u, 7, 7, W - 7, H - 7)}`;
      g += [...Array(10)].map((_, i) => `<use href="#${R.__fete && i % 2 ? "tPt" : "tEt"}${u}" transform="translate(${(i % 2 ? W - 13 + tr(i, 8) * 4 : 9 + tr(i, 8) * 4).toFixed(1)} ${(22 + tr(i, 9) * (H - 44)).toFixed(1)}) rotate(${(tr(i, 10) * 90).toFixed(0)}) scale(${(.5 + tr(i, 11) * .4).toFixed(2)})"/>`).join("");
      return `<svg class="fnt-l" viewBox="0 0 ${W} ${H}" style="width:${W}mm;height:${H}mm" aria-hidden="true">${defsT(u, or)}${g}</svg>`;
    }
    if (st === "nuit") {
      g += `<radialGradient id="gN${u}" cx=".5" cy=".12" r="1.05"><stop offset="0" stop-color="#3159C4"/><stop offset=".35" stop-color="#18307E"/><stop offset=".7" stop-color="#0C1A4F"/><stop offset="1" stop-color="#060D2E"/></radialGradient><rect width="${W}" height="${H}" fill="url(#gN${u})"/>`;
      g += `<ellipse cx="${W * .55}" cy="${H * .3}" rx="${W * .7}" ry="${H * .09}" transform="rotate(-24 ${W * .55} ${H * .3})" fill="#BFD4FF" opacity=".08"/>`;
      g += [...Array(120)].map((_, i) => `<circle cx="${(tr(i, 1) * W).toFixed(1)}" cy="${(tr(i, 2) * H).toFixed(1)}" r="${(.12 + tr(i, 3) * .38).toFixed(2)}" fill="${i % 7 ? "#FFFFFF" : "#FFE6A0"}" opacity="${(.45 + tr(i, 4) * .55).toFixed(2)}"/>`).join("");
      g += [...Array(9)].map((_, i) => `<use href="#tEt${u}" transform="translate(${(tr(i, 5) * W).toFixed(1)} ${(tr(i, 6) * H).toFixed(1)}) scale(${(.6 + tr(i, 7) * .5).toFixed(2)})"/>`).join("");
      const etoile = (cx, cy, k) => `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="16" fill="url(#tHalo${u})" opacity=".55"/><path d="M0 -40 L.8 -2 L0 60 L-.8 -2Z M-26 0 L-1 -.6 L26 0 L-1 .6Z" fill="#FFF3C4" opacity=".75"/><path d="M0 -10 L1.8 -1.8 L10 0 L1.8 1.8 L0 13 L-1.8 1.8 L-10 0 L-1.8 -1.8Z" fill="url(#tOr${u})" stroke="#FFF6C8" stroke-width=".3"/><circle r="1.6" fill="#FFFFFF"/></g>`;
      if (n === 0) {
        g += etoile(W / 2, couchee(R) ? 18 : 12, couchee(R) ? .55 : .5);
        if (!R.__fete) g += `<path d="M0 ${H} V${H - 22} H10 V${H - 28} H18 V${H - 22} H24 V${H - 34} Q30 ${H - 43} 36 ${H - 34} V${H - 22} H44 V${H - 30} H52 V${H - 38} H56 V${H - 30} H62 V${H - 24} H${W - 62} V${H - 30} H${W - 56} V${H - 38} H${W - 52} V${H - 30} H${W - 44} V${H - 34} Q${W - 38} ${H - 44} ${W - 32} ${H - 34} V${H - 22} H${W - 24} V${H - 28} H${W - 16} V${H - 22} H${W} V${H}Z" fill="#050A22"/>` + [[14, H - 25], [27, H - 30], [33, H - 30], [48, H - 27], [W - 49, H - 27], [W - 35, H - 30], [W - 28, H - 30], [W - 13, H - 25]].map(([x, y]) => `<rect x="${x}" y="${y}" width="1.4" height="1.8" fill="#F7D774" opacity=".85"/>`).join("");
      } else g += etoile(W - 22, 20, .3);
      g += `<radialGradient id="gNh${u}" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#FFC861" stop-opacity=".55"/><stop offset=".45" stop-color="#E9A24A" stop-opacity=".18"/><stop offset="1" stop-color="#E9A24A" stop-opacity="0"/></radialGradient><rect width="${W}" height="${H}" fill="url(#gNh${u})"/>`;
      if (n === 0) g += `<path d="M${W * .78} ${H * .08} Q${W * .6} ${H * .11} ${W / 2 + 6} ${couchee(R) ? 20 : 14}" stroke="#FFF3C4" stroke-width=".5" fill="none" opacity=".55"/>`;
      if (n === 1 || n === 2) { const fil = (x0, x1, sag) => `<path d="M${x0} 8 Q${(x0 + x1) / 2} ${8 + sag} ${x1} 8" fill="none" stroke="#D4AF37" stroke-width=".25" opacity=".8"/>` + [.15, .32, .5, .68, .85].map((tt, k) => { const x = x0 + (x1 - x0) * tt, y = 8 + 2 * sag * tt * (1 - tt) * 2; return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 3 + (k % 2) * 3).toFixed(1)}" stroke="#D4AF37" stroke-width=".18"/><use href="#tEt${u}" transform="translate(${x.toFixed(1)} ${(y + 4.5 + (k % 2) * 3).toFixed(1)}) scale(${k % 2 ? .75 : .95})"/>`; }).join(""); g += fil(8, 34, 5) + fil(W - 34, W - 8, 5); }
      g += `<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="3" fill="none" stroke="url(#tOr${u})" stroke-width=".7"/><rect x="7" y="7" width="${W - 14}" height="${H - 14}" rx="2.2" fill="none" stroke="url(#tOr${u})" stroke-width=".2" stroke-dasharray=".3 .8"/>`;
    }
    if (st === "vitrail") {
      const C = ["#B3122E", "#1D4ED8", "#15803D", "#D4A017", "#7C3AED", "#0E7490", "#C2410C", "#2563EB"], b = 13;
      g += `<linearGradient id="gVl${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".25"/></linearGradient><linearGradient id="gVi${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCF0"/><stop offset=".5" stop-color="#FFF4D6"/><stop offset="1" stop-color="#FBE7B8"/></linearGradient>`;
      g += `<rect width="${W}" height="${H}" fill="#1B1B1B"/>`;
      const piece = (pts, i) => `<polygon points="${pts}" fill="${C[i % C.length]}" stroke="#1B1B1B" stroke-width=".8" stroke-linejoin="round"/>`;
      let i = 0;
      const nx = Math.round(W / 12), ny = Math.round(H / 12), sx = W / nx, sy = H / ny;
      for (let k = 0; k < nx; k++) { const x0 = k * sx, x1 = x0 + sx; g += piece(`${x0},0 ${x1},0 ${k % 2 ? x0 : x1},${b}`, i++) + piece(`${k % 2 ? x1 : x0},0 ${x0},${b} ${x1},${b}`, i += 3) + piece(`${x0},${H} ${x1},${H} ${k % 2 ? x1 : x0},${H - b}`, i += 2) + piece(`${k % 2 ? x0 : x1},${H} ${x0},${H - b} ${x1},${H - b}`, i += 5); }
      for (let k = 0; k < ny; k++) { const y0 = k * sy, y1 = y0 + sy; if (y1 <= b || y0 >= H - b) continue; g += piece(`0,${y0} 0,${y1} ${b},${k % 2 ? y0 : y1}`, i += 3) + piece(`${b},${y0} ${b},${y1} 0,${k % 2 ? y1 : y0}`, i += 2) + piece(`${W},${y0} ${W},${y1} ${W - b},${k % 2 ? y1 : y0}`, i += 5) + piece(`${W - b},${y0} ${W - b},${y1} ${W},${k % 2 ? y0 : y1}`, i += 3); }
      const ros = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="${b * .62}" fill="#D4A017" stroke="#1B1B1B" stroke-width=".9"/>${[...Array(8)].map((_, k) => `<path d="M${cx} ${cy} L${(cx + Math.cos(k * Math.PI / 4) * b * .62).toFixed(2)} ${(cy + Math.sin(k * Math.PI / 4) * b * .62).toFixed(2)} A${b * .62} ${b * .62} 0 0 1 ${(cx + Math.cos((k + 1) * Math.PI / 4) * b * .62).toFixed(2)} ${(cy + Math.sin((k + 1) * Math.PI / 4) * b * .62).toFixed(2)}Z" fill="${C[(k * 3) % C.length]}" stroke="#1B1B1B" stroke-width=".6"/>`).join("")}<circle cx="${cx}" cy="${cy}" r="${b * .2}" fill="#FFF3C4" stroke="#1B1B1B" stroke-width=".6"/>`;
      g += ros(b / 2, b / 2) + ros(W - b / 2, b / 2) + ros(b / 2, H - b / 2) + ros(W - b / 2, H - b / 2);
      g += `<rect width="${W}" height="${H}" fill="url(#gVl${u})"/>`;
      g += `<rect x="${b}" y="${b}" width="${W - 2 * b}" height="${H - 2 * b}" fill="url(#gVi${u})" stroke="#1B1B1B" stroke-width="1.3"/><rect x="${b + 1.6}" y="${b + 1.6}" width="${W - 2 * b - 3.2}" height="${H - 2 * b - 3.2}" fill="none" stroke="url(#tOr${u})" stroke-width=".45"/>`;
      g += `<path d="M${b} ${b} L${W * .45} ${H - b}" stroke="#FFFFFF" stroke-width="${W * .18}" opacity=".12"/>`;
    }
    if (st === "icone") {
      g += `<linearGradient id="gI${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B8862A"/><stop offset=".3" stop-color="#F3D98B"/><stop offset=".55" stop-color="#D9AE4A"/><stop offset=".78" stop-color="#F6E3A1"/><stop offset="1" stop-color="#B07B22"/></linearGradient>`;
      g += `<rect width="${W}" height="${H}" fill="url(#gI${u})"/>`;
      g += [...Array(70)].map((_, i) => `<circle cx="${(tr(i, 1) * W).toFixed(1)}" cy="${(tr(i, 2) * H).toFixed(1)}" r="${(.3 + tr(i, 3) * .9).toFixed(2)}" fill="#FFF6D0" opacity="${(.12 + tr(i, 4) * .2).toFixed(2)}"/>`).join("");
      g += `<rect x="3" y="3" width="${W - 6}" height="${H - 6}" fill="none" stroke="#7A0E14" stroke-width="6"/><rect x="6.6" y="6.6" width="${W - 13.2}" height="${H - 13.2}" fill="none" stroke="#1E3A5F" stroke-width=".7"/>`;
      const dots = []; for (let x = 10; x <= W - 10; x += 2.4) dots.push([x, 9.4], [x, H - 9.4]); for (let y = 12.4; y <= H - 12.4; y += 2.4) dots.push([9.4, y], [W - 9.4, y]);
      g += `<g fill="#8E6A1E" opacity=".75">${dots.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".42"/>`).join("")}</g>`;
      const croix = (x, y) => `<g transform="translate(${x} ${y})"><circle r="3.4" fill="#7A0E14" stroke="url(#tOr${u})" stroke-width=".5"/><path d="M-.7 -2.4 H.7 V-.7 H2.4 V.7 H.7 V2.4 H-.7 V.7 H-2.4 V-.7 H-.7Z" fill="url(#tOr${u})"/></g>`;
      g += croix(3.2, 3.2) + croix(W - 3.2, 3.2) + croix(3.2, H - 3.2) + croix(W - 3.2, H - 3.2);
      g += `<g fill="#F3D98B">${[...Array(Math.floor((W - 12) / 8))].map((_, k) => `<circle cx="${10 + k * 8}" cy="3" r=".7"/><circle cx="${10 + k * 8}" cy="${H - 3}" r=".7"/>`).join("")}${[...Array(Math.floor((H - 12) / 8))].map((_, k) => `<circle cx="3" cy="${10 + k * 8}" r=".7"/><circle cx="${W - 3}" cy="${10 + k * 8}" r=".7"/>`).join("")}</g>`;
    }
    if (st === "malagasy") {
      g += `<linearGradient id="gM${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E2F14"/><stop offset=".5" stop-color="#B5482A"/><stop offset="1" stop-color="#C9672F"/></linearGradient><pattern id="pM${u}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M4 0 L8 4 L4 8 L0 4Z" fill="none" stroke="#FFE7B0" stroke-width=".25"/></pattern>`;
      g += `<rect width="${W}" height="${H}" fill="url(#gM${u})"/><rect width="${W}" height="${H}" fill="url(#pM${u})" opacity=".18"/>`;
      const bande = (y0, sens) => { const S = [[1.2, "#1B1B1B"], [2, "#E9C46A"], [.8, "#1B1B1B"], [2.4, "#2A7F62"], [.8, "#F4EBD0"], [2.4, "#B23A48"], [.8, "#1B1B1B"], [2, "#E9C46A"], [1.6, "#1B1B1B"]]; let y = y0, h = ""; (sens < 0 ? S.slice().reverse() : S).forEach(([e, c]) => { h += `<rect x="0" y="${y.toFixed(2)}" width="${W}" height="${e}" fill="${c}"/>`; y += e; }); const ym = y0 + 7.8; h += [...Array(Math.floor(W / 6))].map((_, k) => `<path d="M${3 + k * 6} ${ym - 1.1} L${4.2 + k * 6} ${ym} L${3 + k * 6} ${ym + 1.1} L${1.8 + k * 6} ${ym}Z" fill="#F4EBD0"/>`).join(""); return h; };
      g += bande(4, 1) + bande(H - 18, -1);
      g += `<g stroke="#E9C46A" stroke-width=".35" fill="none" opacity=".85"><path d="M5.5 22 ${[...Array(Math.floor((H - 44) / 4))].map((_, k) => `L${k % 2 ? 5.5 : 8} ${24 + k * 4}`).join(" ")}"/><path d="M${W - 5.5} 22 ${[...Array(Math.floor((H - 44) / 4))].map((_, k) => `L${k % 2 ? W - 5.5 : W - 8} ${24 + k * 4}`).join(" ")}"/></g>`;
      g += `<g stroke="#1B1B1B" stroke-width=".3">${[...Array(Math.floor(W / 1.6))].map((_, k) => `<line x1="${(k * 1.6 + .8).toFixed(1)}" y1="${H - 4}" x2="${(k * 1.6 + .8).toFixed(1)}" y2="${H - .5}"/>`).join("")}</g>`;
    }
    if (st === "enluminure") {
      g += `<radialGradient id="gE${u}" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#FFF8E4"/><stop offset=".7" stop-color="#F3E3BE"/><stop offset="1" stop-color="#D9BC86"/></radialGradient><rect width="${W}" height="${H}" fill="url(#gE${u})"/>`;
      g += [...Array(40)].map((_, i) => `<circle cx="${(tr(i, 1) * W).toFixed(1)}" cy="${(tr(i, 2) * H).toFixed(1)}" r="${(2 + tr(i, 3) * 6).toFixed(1)}" fill="#C8A26A" opacity="${(.03 + tr(i, 4) * .05).toFixed(2)}"/>`).join("");
      const vigne = (pts) => { let h = `<path d="M${pts.map((q) => q.join(" ")).join(" L")}" fill="none" stroke="#2F6B3A" stroke-width=".45"/>`; pts.forEach(([x, y], k) => { if (k % 2) h += `<path d="M${x} ${y} q2.4 -1.2 3.6 -3.4 q-2.6 .2 -3.6 3.4z" fill="#3F8F4A"/><circle cx="${x + 3.4}" cy="${y - 3.6}" r=".75" fill="#D4A017"/>`; else h += `<g transform="translate(${x} ${y})">${[0, 1, 2, 3, 4].map((j) => `<circle cx="${(Math.cos(j * 1.2566) * 1.3).toFixed(2)}" cy="${(Math.sin(j * 1.2566) * 1.3).toFixed(2)}" r="1.1" fill="${k % 4 ? "#1E40AF" : "#B3122E"}"/>`).join("")}<circle r=".7" fill="#F7DC7A"/></g>`; }); return h; };
      const L = [], B = [], T = [], Rr = []; for (let y = 16; y <= H - 16; y += 7) { L.push([8 + (y / 7 % 2 ? 1.6 : -1.2), y]); Rr.push([W - 8 + (y / 7 % 2 ? -1.6 : 1.2), y]); } for (let x = 16; x <= W - 16; x += 7) { T.push([x, 8 + (x / 7 % 2 ? 1.4 : -1)]); B.push([x, H - 8 + (x / 7 % 2 ? -1.4 : 1)]); }
      g += vigne(L) + vigne(Rr) + vigne(T) + vigne(B);
      const coinE = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-6" y="-6" width="12" height="12" fill="#1E3A8A" stroke="url(#tOr${u})" stroke-width=".8"/><rect x="-4.2" y="-4.2" width="8.4" height="8.4" fill="#8B1A1A"/><path d="M0 -3.4 L.9 -.9 L3.4 0 L.9 .9 L0 3.4 L-.9 .9 L-3.4 0 L-.9 -.9Z" fill="url(#tOr${u})"/></g>`;
      g += coinE(8.5, 8.5) + coinE(W - 8.5, 8.5) + coinE(8.5, H - 8.5) + coinE(W - 8.5, H - 8.5);
      g += `<rect x="13.5" y="13.5" width="${W - 27}" height="${H - 27}" fill="none" stroke="#8B1A1A" stroke-width=".35"/><rect x="14.6" y="14.6" width="${W - 29.2}" height="${H - 29.2}" fill="none" stroke="url(#tOr${u})" stroke-width=".3"/>`;
    }
    if (st === "mosaique") {
      g += `<pattern id="pT${u}" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><rect width="3.2" height="3.2" fill="#C9A24A"/><rect x=".2" y=".2" width="1.3" height="1.3" fill="#E8C35A"/><rect x="1.7" y=".2" width="1.3" height="1.3" fill="#D4A733"/><rect x=".2" y="1.7" width="1.3" height="1.3" fill="#C99A2E"/><rect x="1.7" y="1.7" width="1.3" height="1.3" fill="#F3D98B"/></pattern><pattern id="pB${u}" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><rect width="3.2" height="3.2" fill="#1B2A3A"/><rect x=".2" y=".2" width="1.3" height="1.3" fill="#0E7490"/><rect x="1.7" y=".2" width="1.3" height="1.3" fill="#1D4ED8"/><rect x=".2" y="1.7" width="1.3" height="1.3" fill="#0B3B6E"/><rect x="1.7" y="1.7" width="1.3" height="1.3" fill="#14A3B8"/></pattern><radialGradient id="gMo${u}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".35"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>`;
      g += `<rect width="${W}" height="${H}" fill="url(#pB${u})"/><rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="url(#pT${u})"/><rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="#FFF6DC" opacity=".42"/><rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="url(#gMo${u})"/>`;
      g += `<rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="none" stroke="#B3122E" stroke-width="1.4"/><rect x="11" y="11" width="${W - 22}" height="${H - 22}" fill="none" stroke="#F7F0DC" stroke-width=".6"/>`;
      g += `<g fill="#B3122E" stroke="#F7F0DC" stroke-width=".3">${[...Array(Math.floor((W - 10) / 9))].map((_, k) => `<path d="M${9 + k * 9} 4.5 l2.2 -2.2 l2.2 2.2 l-2.2 2.2z"/><path d="M${9 + k * 9} ${H - 4.5} l2.2 -2.2 l2.2 2.2 l-2.2 2.2z"/>`).join("")}${[...Array(Math.floor((H - 10) / 9))].map((_, k) => `<path d="M2.3 ${11 + k * 9} l2.2 -2.2 l2.2 2.2 l-2.2 2.2z"/><path d="M${W - 6.7} ${11 + k * 9} l2.2 -2.2 l2.2 2.2 l-2.2 2.2z"/>`).join("")}</g>`;
    }
    if (st === "brocart") {
      g += `<pattern id="pD${u}" width="18" height="24" patternUnits="userSpaceOnUse"><g fill="none" stroke="#F3D98B" stroke-width=".3" opacity=".28"><path d="M9 2 C13 6 13 10 9 12 C5 10 5 6 9 2Z"/><path d="M9 12 C12 14 15 13 16 10 M9 12 C6 14 3 13 2 10"/><path d="M9 12 V20 M9 16 C11 17 12 19 11 21 M9 16 C7 17 6 19 7 21"/><circle cx="9" cy="7" r="1.1"/><path d="M0 0 C2 3 2 5 0 6 M18 0 C16 3 16 5 18 6 M0 24 C2 21 2 19 0 18 M18 24 C16 21 16 19 18 18"/></g></pattern><radialGradient id="gDr${u}" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#A4182C"/><stop offset=".7" stop-color="#7A0F1E"/><stop offset="1" stop-color="#4A0710"/></radialGradient>`;
      g += `<rect width="${W}" height="${H}" fill="url(#gDr${u})"/><rect width="${W}" height="${H}" fill="url(#pD${u})"/>`;
      g += `<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="2" fill="none" stroke="url(#tOr${u})" stroke-width="1.6"/><rect x="7.6" y="7.6" width="${W - 15.2}" height="${H - 15.2}" rx="1.4" fill="none" stroke="url(#tOr${u})" stroke-width=".35"/>`;
      g += `<g fill="url(#tOr${u})">${[...Array(Math.floor((W - 16) / 5))].map((_, k) => `<circle cx="${10 + k * 5}" cy="5" r=".75"/><circle cx="${10 + k * 5}" cy="${H - 5}" r=".75"/>`).join("")}${[...Array(Math.floor((H - 16) / 5))].map((_, k) => `<circle cx="5" cy="${10 + k * 5}" r=".75"/><circle cx="${W - 5}" cy="${10 + k * 5}" r=".75"/>`).join("")}</g>`;
      const cart = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="url(#tOr${u})" stroke="#6E4A10" stroke-width=".2"><path d="M0 0 C6 0 10 2 12 6 C9 4.5 6 4.6 4 6.2 C6 7.4 6.4 9.8 5 11.4 C4.2 9 2.4 7.6 0 7.8 C1.4 5.6 1 2.6 0 0Z"/><circle cx="2.2" cy="2.2" r="1.3" fill="#B3122E"/></g>`;
      g += cart(6.5, 6.5, 1, 1) + cart(W - 6.5, 6.5, -1, 1) + cart(6.5, H - 6.5, 1, -1) + cart(W - 6.5, H - 6.5, -1, -1);
    }
    if (st === "banque") {
      const [c0, c1, c2] = BANQUE[theme(R)] || BANQUE.vives;
      g += `<linearGradient id="gB${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="gBn${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".45" stop-color="#FFE9F6" stop-opacity=".22"/><stop offset=".55" stop-color="#D8F3FF" stop-opacity=".26"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>`;
      g += `<rect width="${W}" height="${H}" fill="url(#gB${u})"/>`;
      g += `<g fill="none" stroke="#FFFFFF" stroke-width=".22" opacity=".1">${[...Array(18)].map((_, k) => { const y = k * H / 16; return `<path d="M-10 ${y.toFixed(1)} C${W * .3} ${(y - 14).toFixed(1)} ${W * .6} ${(y + 14).toFixed(1)} ${W + 10} ${y.toFixed(1)}"/>`; }).join("")}</g>`;
      g += `<rect x="${-W * .2}" y="${H * .3}" width="${W * 1.4}" height="${H * .22}" fill="url(#gBn${u})" transform="rotate(-28 ${W / 2} ${H / 2})"/>`;
      g += `<circle cx="${W * .85}" cy="${H * .12}" r="${W * .35}" fill="#FFFFFF" opacity=".05"/><circle cx="${W * .1}" cy="${H * .95}" r="${W * .45}" fill="#000000" opacity=".1"/>`;
      g += [[0, 0, W * .55, 0, 0, H * .4, .06], [W, 0, W, H * .45, W * .5, 0, .05], [0, H, W * .4, H, 0, H * .55, .07], [W, H, W * .6, H, W, H * .6, .04], [W * .3, H * .35, W * .75, H * .5, W * .45, H * .7, .035]].map(([a, b, c, d, e, f, o]) => `<polygon points="${a},${b} ${c},${d} ${e},${f}" fill="#FFFFFF" opacity="${o}"/>`).join("");
      const cx = W * (couchee(R) ? .3 : .5), cy = H * (couchee(R) ? .55 : .62), rr = Math.min(W, H) * .32;
      g += `<g fill="none" stroke="#FFFFFF" stroke-width=".3" opacity=".09">${[...Array(12)].map((_, k) => `<ellipse cx="${cx}" cy="${cy}" rx="${rr}" ry="${rr * .38}" transform="rotate(${k * 15} ${cx} ${cy})"/>`).join("")}<circle cx="${cx}" cy="${cy}" r="${rr * .3}"/></g>`;
      g += [...Array(12)].map((_, i) => `<use href="#${R.__fete && i % 2 ? "tPt" : "tEt"}${u}" transform="translate(${(i % 2 ? W - 11 + tr(i, 8) * 4 : 7 + tr(i, 8) * 4).toFixed(1)} ${(14 + tr(i, 9) * (H - 28)).toFixed(1)}) rotate(${(tr(i, 10) * 90).toFixed(0)}) scale(${(.45 + tr(i, 11) * .45).toFixed(2)})" opacity=".85"/>`).join("");
      g += `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="6" fill="none" stroke="#FFFFFF" stroke-opacity=".38" stroke-width=".35"/><rect x="6.2" y="6.2" width="${W - 12.4}" height="${H - 12.4}" rx="4.6" fill="none" stroke="url(#tOr${u})" stroke-width=".5"/>`;
    }
    return `<svg class="fnt-l" viewBox="0 0 ${W} ${H}" style="width:${W}mm;height:${H}mm" aria-hidden="true">${defsT(u, or)}${g}</svg>`;
  }
  /* emblème doré (style carte bancaire) : une plaque d'or gravée d'une rose */
  const plaqueG = (u, x, y, w, h) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="2" fill="url(#tOr${u})" stroke="#8E6A1E" stroke-width=".3"/><g fill="none" stroke="#8E6A1E" stroke-width=".25" opacity=".8"><path d="M${w * .32} 0 V${h * .3} M${w * .68} 0 V${h * .3} M${w * .32} ${h} V${h * .7} M${w * .68} ${h} V${h * .7} M0 ${h * .5} H${w * .2} M${w} ${h * .5} H${w * .8}"/></g><g transform="translate(${w / 2} ${h / 2}) scale(${h / 7})" fill="#F7DC7A" stroke="#7A5512" stroke-width=".14">${[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${(Math.cos(a) * 1.25).toFixed(2)}" cy="${(Math.sin(a) * 1.25).toFixed(2)}" r="1.25"/>`; }).join("")}<circle r="1.05"/></g></g>`;

  /* coins dorés en filigrane posés sur un cadre (x0, y0) – (x1, y1) */
  const coinsP = (u, x0, y0, x1, y1) => [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].map(([x, y, a, b]) => `<g transform="translate(${x} ${y}) scale(${a} ${b})" fill="none" stroke="url(#tOr${u})" stroke-width=".45" stroke-linecap="round"><path d="M2 12 V4.5 Q2 2 4.5 2 H12"/><path d="M4.6 9.5 q0 -4.9 4.9 -4.9"/><circle cx="5" cy="5" r=".9" fill="url(#tOr${u})"/><path d="M12 2 q2.4 0 2.8 2 q-2 .5 -2.8 -2z M2 12 q0 2.4 2 2.8 q.5 -2 -2 -2.8z" fill="url(#tOr${u})"/></g>`).join("");
  /* pastille holographique (reflets arc-en-ciel) avec une étoile ou une rose */
  const holoG = (u, x, y, w, h, fete) => `<linearGradient id="hG${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD1F0"/><stop offset=".2" stop-color="#C9B8FF"/><stop offset=".4" stop-color="#A8F0FF"/><stop offset=".6" stop-color="#C8FFD1"/><stop offset=".8" stop-color="#FFF4B0"/><stop offset="1" stop-color="#FFC4D8"/></linearGradient><g transform="translate(${x} ${y})"><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="url(#hG${u})" stroke="#FFFFFF" stroke-width=".3" opacity=".92"/><g stroke="#FFFFFF" stroke-width=".18" opacity=".55">${[...Array(7)].map((_, k) => `<line x1="${(w * k / 6).toFixed(1)}" y1="0" x2="${(w * k / 6 - h * .5).toFixed(1)}" y2="${h}"/>`).join("")}</g>${fete ? `<use href="#tRz${u}" transform="translate(${w / 2} ${h / 2}) scale(${h / 13})"/>` : `<path transform="translate(${w / 2} ${h / 2}) scale(${h / 16})" d="M0 -6 L1.3 -1.3 L6 0 L1.3 1.3 L0 6 L-1.3 1.3 L-6 0 L-1.3 -1.3Z" fill="#FFFFFF" stroke="#8E6A1E" stroke-width=".3"/>`}</g>`;
  function facesG(R) {
    const mod = R.noel_modele, st = mod.startsWith("banque") ? "banque" : mod, H_ = couchee(R);
    const W = H_ ? 210 : 148, H = H_ ? 148.5 : 210, t = (x) => esc(x), dy = st === "malagasy" ? 7 : st === "nuit" ? 6 : 0;
    const or = st === "icone" ? "#7A0E14" : st === "malagasy" ? "#1F6B46" : st === "vitrail" ? "#B8862A" : st === "enluminure" ? "#8B1A1A" : st === "mosaique" ? "#7A0E14" : st === "brocart" ? "#B8862A" : "#D4AF37";
    const orT = st === "banque" ? "#F1E3B5" : st === "nuit" ? "#F2D27A" : or;
    const face = (n, corps, extra) => { const u = "-g" + (++numero); return `${CSS_T}${CSS_G}<div class="fnt fg fg-${st}${R.noel_encre === "economie" ? " fg-eco" : ""}" style="width:${W}mm;height:${H}mm">${fondG(st, u, W, H, n, R, or).replace("</svg>", (extra ? extra(u) : "") + "</svg>")}${corps}</div>`; };
    const cadreImg = { enluminure: "border:.8mm solid #1E3A8A;border-radius:1mm;box-shadow:0 0 0 .6mm #F7DC7A,0 0 0 1.2mm #8B1A1A,0 1.2mm 3mm rgba(60,30,0,.3)", mosaique: "border:1.2mm solid #0E7490;border-radius:50% 50% 1mm 1mm / 22% 22% 1mm 1mm;box-shadow:0 0 0 .6mm #F7F0DC,0 0 0 1.4mm #B3122E,0 1.5mm 3mm rgba(40,20,0,.4)", brocart: "border:1mm solid #D4AF37;border-radius:2mm;box-shadow:0 0 0 .5mm #4A0710,0 0 0 1.1mm #F3D98B,0 1.5mm 4mm rgba(0,0,0,.5)", nuit: "border:.6mm solid #D4AF37;border-radius:1.5mm;box-shadow:0 0 5mm rgba(247,215,116,.5)", vitrail: "border:1mm solid #1B1B1B;border-radius:50% 50% 1.5mm 1.5mm / 26% 26% 1.5mm 1.5mm;box-shadow:0 0 0 .5mm #D4AF37", icone: "border:1.2mm solid #7A0E14;border-radius:50% 50% 1mm 1mm / 24% 24% 1mm 1mm;box-shadow:0 0 0 .7mm #F3D98B,0 0 0 1.5mm #7A0E14,0 1.5mm 3mm rgba(60,20,0,.35)", malagasy: "border:1mm solid #F4EBD0;border-radius:1mm;box-shadow:0 0 0 .8mm #1F6B46,0 0 0 1.6mm #E9C46A,0 1.5mm 3mm rgba(40,10,0,.4)", banque: "border:.35mm solid rgba(255,255,255,.65);border-radius:3mm;box-shadow:0 1.5mm 4mm rgba(0,0,0,.4)" }[st];
    const maison = !image(R.noel_img_nativite, "") && R.__fete;
    const img = (l, tp, w, h) => R.noel_image === "aucune" ? "" : `<div style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;height:${h}mm;overflow:hidden;${cadreImg}"><img src="${esc(maison ? "marial-maison6-m.webp" : image(R.noel_img_nativite, "fetes-nativite-honthorst.webp"))}" alt="${esc(R.noel_legende || "")}" style="display:block;width:100%;height:100%;object-fit:cover;${maison ? "object-position:50% 88%;transform:scale(1.45);transform-origin:50% 86%" : ""}"></div>`;
    const legende = (tp, l, w, al) => plein(R.noel_legende) && R.noel_image !== "aucune" ? `<p style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;font-size:9pt;line-height:1.15;font-style:italic;opacity:.9;${al ? "text-align:" + al + "!important" : ""}">${t(R.noel_legende)}</p>` : "";
    const ring = { enluminure: "#1E3A8A", mosaique: "#0E7490", brocart: "#D4AF37", nuit: "#D4AF37", vitrail: "#1B1B1B", icone: "#7A0E14", malagasy: "#F4EBD0", banque: "rgba(255,255,255,.85)" }[st];
    const med = (l, tp, w) => `<div style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;height:${(w * 1.3).toFixed(1)}mm;border-radius:50%;overflow:hidden;border:${(w / 28).toFixed(2)}mm solid ${ring};box-shadow:0 0 0 ${(w / 50).toFixed(2)}mm #F7DC7A,0 1mm 3mm rgba(0,0,0,.35);background:#FFFDF6"><img src="${esc(image(R.noel_img_saint, "sk-therese-marial.webp"))}" alt="" style="display:block;width:100%;height:100%;object-fit:cover;object-position:50% 20%"></div>`;
    const ruban = (tp, l, w, al) => plein(R.noel_ruban) ? `<div class="fnt-c" style="top:${tp}mm;${l != null ? `left:${l}mm;right:auto;width:${w}mm;text-align:${al || "center"}` : ""}"><p style="display:inline-block;padding:.5mm 4mm;border-radius:3mm;background:${st === "malagasy" ? "#1F6B46" : st === "banque" ? "rgba(255,255,255,.16)" : "#9E1B32"};color:#FFF8F0;font-size:8.5pt;font-style:italic;font-weight:600;border:.25mm solid ${st === "banque" ? "rgba(255,255,255,.5)" : "#D4AF37"}">${t(R.noel_ruban)}</p></div>` : "";
    const nb = (x) => esc(x).replace(/ ([!?:;»])/g, "&nbsp;$1").replace(/« /g, "«&nbsp;");
    const verset = (fs) => `${plein(R.noel_verset) ? `<p style="font-size:${fs}pt;font-style:italic;font-weight:600;line-height:1.35">“&nbsp;${nb(R.noel_verset)}&nbsp;”</p>${plein(R.noel_verset_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:10pt;margin-top:1.2mm;color:${orT}">${t(R.noel_verset_ref)}</p>` : ""}` : ""}
${plein(R.noel_verset_mg) ? `<p style="margin-top:3mm;font-size:${fs - 3}pt;font-style:italic;line-height:1.35;opacity:.9">«&nbsp;${nb(R.noel_verset_mg)}&nbsp;»</p>${plein(R.noel_verset_mg_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:9.5pt;margin-top:1mm;color:${orT}">${t(R.noel_verset_mg_ref)}</p>` : ""}` : ""}`;
    const voeux = (fs) => `${String(R.noel_voeux || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x, i) => `<p style="font-size:${fs}pt;line-height:1.42;${i ? "margin-top:2.2mm" : ""}">${t(x)}</p>`).join("")}
${plein(R.noel_voeux_mg) ? `<p style="margin-top:3mm;font-size:${fs}pt;font-weight:700">${t(R.noel_voeux_mg)}</p>` : ""}
${plein(R.noel_signature) ? `<p class="fnt-cap" style="margin-top:3.5mm;font-size:8pt;color:${orT}">${t(R.noel_signature)}</p>` : ""}`;
    const an = R.__fete ? "" : String(R.noel_nouvel_an || "").trim();
    const anBloc = (tp) => an ? `<div class="fnt-c" style="top:${tp}mm"><p class="fnt-cap" style="font-size:28pt;letter-spacing:1.5mm;line-height:1"><span class="fnt-or">${t(an)}</span></p>${plein(R.noel_bonne_annee) ? `<p class="fnt-ti" style="margin-top:1mm;font-size:${st === "malagasy" ? 15 : 20}pt">${t(R.noel_bonne_annee)}</p>` : ""}</div>` : "";
    const prog = (box) => R.__fete ? `<div class="fg-p" style="left:${box.l}mm;right:${box.l}mm;top:${box.top - 2}mm;height:${box.h + 4}mm"></div><div class="fg-in">${programmeT(R, or, box)}</div>` : "";
    const entete = [R.noel_entete_1, R.noel_entete_2].filter(plein);
    const fleurs = (u, pts, k) => pts.map(([x, y, s]) => (R.__fete ? rosesF : bouquetT)(u, x, y, s, k)).join("");
    const logo = (l, tp, w) => `<img src="logo-144.webp" alt="" style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;height:${w}mm;object-fit:contain;${st === "nuit" || st === "banque" || st === "malagasy" || st === "brocart" || st === "mosaique" ? "background:#FFFFFF;border-radius:50%;padding:.6mm;box-shadow:0 0 0 .3mm " + ring : "mix-blend-mode:multiply"}">`;
    const dosMaison = (l, tp, w, h) => `<div style="position:absolute;left:${l}mm;top:${tp}mm;width:${w}mm;height:${h}mm;overflow:hidden;${cadreImg};${st === "banque" ? "" : "border-radius:50%"}">${R.noel_img_maison ? `<img src="${esc(image(R.noel_img_maison, "marial-maison6-m.webp"))}" alt="" style="display:block;width:100%;height:100%;object-fit:cover">` : `<img src="marial-maison6-m.webp" alt="" style="display:block;width:100%;height:100%;object-fit:cover;object-position:50% 88%;transform:scale(1.35);transform-origin:50% 80%">`}</div>`;

    if (!H_) {
      /* ----- debout (105 × 148 fermée) ----- */
      const banque = st === "banque";
      const couv = banque ? face(0, `${logo(11, 11, 12)}
${entete.length ? `<div style="position:absolute;left:26mm;top:12.5mm;right:12mm">${entete.map((x, i) => `<p class="fnt-cap fg-l" style="font-size:${i ? 6.5 : 7.2}pt;letter-spacing:.35mm;line-height:1.35">${t(x)}</p>`).join("")}</div>` : ""}
<div style="position:absolute;left:12mm;top:48mm;right:12mm">${plein(R.noel_titre) ? `<p class="fnt-ti fg-l" style="font-size:40pt">${t(R.noel_titre)}</p>` : ""}${plein(R.noel_sous_titre) ? `<p class="fnt-cap fg-l" style="margin-top:2mm;font-size:8.5pt">${t(R.noel_sous_titre)}</p>` : ""}${plein(R.noel_malgache) ? `<p class="fg-l" style="margin-top:1.2mm;font-size:10.5pt;font-style:italic">${t(R.noel_malgache)}</p>` : ""}</div>
${img(12, 98, 124, 62)}${legende(161.5, 12, 124, "right")}
<div style="position:absolute;left:12mm;bottom:13mm;right:40mm">${plein(R.noel_ruban) ? `<p class="fnt-cap fg-l" style="font-size:7.5pt;letter-spacing:.5mm">${t(R.noel_ruban)}</p>` : ""}${plein(R.noel_annee) ? `<p class="fnt-cap fg-l" style="font-size:10pt;letter-spacing:.9mm;margin-top:1mm">${t(R.noel_annee)}</p>` : ""}</div>
${med(114, 168, 22)}`, (u) => plaqueG(u, 12, 31, 17, 13) + holoG(u, W - 36, 30, 22, 15, R.__fete) + eclats([[W - 20, 26, .8], [30, 92, .6]]))
        : face(0, `${med(59, 15 + dy, 30)}${ruban(55.5 + dy)}
<div class="fnt-c" style="top:${64 + dy}mm;padding:0 12mm">${plein(R.noel_titre) ? `<p class="fnt-ti" style="font-size:${st === "malagasy" ? 34 : 42}pt">${t(R.noel_titre)}</p>` : ""}${plein(R.noel_sous_titre) ? `<p class="fnt-cap" style="margin-top:2mm;font-size:8.5pt">${t(R.noel_sous_titre)}</p>` : ""}${plein(R.noel_malgache) ? `<p style="margin-top:1.2mm;font-size:11pt;font-style:italic;font-weight:600;${st === "malagasy" || st === "nuit" || st === "brocart" ? "color:#FFF3D6" : ""}">${t(R.noel_malgache)}</p>` : ""}</div>
${img(30, 104 + dy, 88, 56 - dy)}${legende(161.5, 30, 88)}
${plein(R.noel_annee) ? `<div class="fnt-c" style="bottom:${st === "malagasy" ? 22 : 13}mm"><p class="fnt-cap" style="font-size:9.5pt;letter-spacing:.9mm;${st === "nuit" ? "color:#F7D774" : ""}">${t(R.noel_annee)}</p></div>` : ""}`, (u) => (["vitrail", "icone", "mosaique", "brocart"].includes(st) ? gloireF(u, 74, 34.5, 26) : "") + (["malagasy", "icone", "enluminure", "brocart"].includes(st) ? fleurs(u, [[40, 44 + dy, 1], [108, 44 + dy, -1]], .7) : ""));
      const intg = face(1, `${plein(R.noel_acclamation) ? `<div class="fnt-c" style="top:${st === "malagasy" ? 25 : 20}mm;padding:0 16mm"><p class="fnt-cap" style="font-size:10.5pt;letter-spacing:.9mm">${t(R.noel_acclamation)}</p></div>` : ""}
<div class="fg-p" style="left:17mm;right:17mm;top:34mm;height:112mm"></div>
<div class="fnt-c fg-in" style="top:34mm;height:112mm;padding:0 23mm;display:flex;flex-direction:column;justify-content:center">${verset(14.5)}</div>
${plein(R.noel_devise) ? `<div class="fnt-c" style="top:153mm;padding:0 12mm"><p class="fnt-ti" style="font-size:${st === "malagasy" ? 15 : 19}pt">${t(R.noel_devise)}</p>${plein(R.noel_devise_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:9.5pt;margin-top:.6mm">${t(R.noel_devise_ref)}</p>` : ""}</div>` : ""}`, (u) => (banque ? plaqueG(u, W / 2 - 7, 9, 14, 10.5) + coinsP(u, 17, 34, W - 17, 146) : "") + (st !== "banque" && st !== "nuit" ? fleurs(u, [[W / 2, st === "malagasy" ? 182 : 188, 1]], .7) : "") + (st === "nuit" ? (R.__fete ? fleurs(u, [[W / 2, 186, 1]], .8) : crecheT(u, 55, 168, .38)) + coinsP(u, 17, 34, W - 17, 146) : ""));
      const intd = face(2, `${plein(R.noel_titre_page) ? `<div class="fnt-c" style="top:${st === "malagasy" ? 22 : 16}mm;padding:0 12mm"><p class="fnt-ti" style="font-size:${st === "malagasy" ? 18 : 22}pt">${t(R.noel_titre_page)}</p></div>` : ""}
<div class="fg-p" style="left:15mm;right:15mm;top:${st === "malagasy" ? 36 : 32}mm;height:${R.__fete ? 92 : 98}mm"></div>
<div class="fnt-c fg-in" style="top:${st === "malagasy" ? 36 : 32}mm;height:${R.__fete ? 92 : 98}mm;padding:0 21mm;display:flex;flex-direction:column;justify-content:center">${voeux(11.5)}</div>
${anBloc(st === "malagasy" ? 140 : 145)}${prog({ top: 134, h: 44, l: 28 })}`, (u) => (st === "nuit" || st === "banque" ? coinsP(u, 15, st === "malagasy" ? 36 : 32, W - 15, (st === "malagasy" ? 36 : 32) + (R.__fete ? 92 : 98)) : "") + (an && st !== "banque" ? `<use href="#tCl${u}" transform="translate(42 154) scale(1.3)"/><use href="#tCl${u}" transform="translate(106 154) scale(-1.3 1.3)"/>` : ""));
      const dos = face(3, `${logo(66, st === "malagasy" ? 23 : 16, 16)}
${dosMaison(36, st === "malagasy" ? 42 : 38, 76, 52)}
<div class="fnt-c" style="top:${st === "malagasy" ? 100 : 96}mm;padding:0 16mm">${entete.map((x) => `<p class="fnt-cap" style="font-size:9.5pt;margin-top:1.2mm">${t(x)}</p>`).join("")}${plein(R.noel_ruban) ? `<p class="fnt-ti" style="font-size:${st === "malagasy" ? 14 : 17}pt;margin-top:2mm">${t(R.noel_ruban)}</p>` : ""}</div>
${plein(R.noel_pied) ? `<div class="fnt-c" style="top:130mm"><p class="fnt-cap" style="font-size:8.5pt">${t(R.noel_pied)}</p></div>` : ""}
${plein(R.noel_dos) ? `<div class="fnt-c" style="top:139mm;padding:0 18mm"><p style="font-size:10.5pt;${st === "nuit" || st === "banque" ? "color:#FFFFFF" : st === "malagasy" || st === "brocart" ? "color:#FFF3D6" : ""}">${t(R.noel_dos)}</p></div>` : ""}`, (u) => sceauF(u, 74, st === "malagasy" ? 166 : 168, 8));
      return [["Couverture", couv], ["Intérieur, à gauche", intg], ["Intérieur, à droite", intd], ["Dos", dos]];
    }
    /* ----- couchée (148 × 105 fermée, pliée en haut) : faces de 210 × 148,5 ----- */
    const couv = face(0, `${logo(14, 13, 14)}
${entete.length ? `<div style="position:absolute;left:31mm;top:14.5mm;width:80mm">${entete.map((x, i) => `<p class="fnt-cap fg-l" style="font-size:${i ? 7 : 7.8}pt;letter-spacing:.4mm;line-height:1.35">${t(x)}</p>`).join("")}</div>` : ""}
<div style="position:absolute;left:15mm;top:52mm;width:100mm">${plein(R.noel_titre) ? `<p class="fnt-ti fg-l" style="font-size:40pt">${t(R.noel_titre)}</p>` : ""}${plein(R.noel_sous_titre) ? `<p class="fnt-cap fg-l" style="margin-top:2mm;font-size:8.5pt">${t(R.noel_sous_titre)}</p>` : ""}${plein(R.noel_malgache) ? `<p class="fg-l" style="margin-top:1.2mm;font-size:10pt;font-style:italic">${t(R.noel_malgache)}</p>` : ""}</div>
${img(118, 14, 80, 92)}${legende(107.5, 118, 80, "right")}
<div style="position:absolute;left:15mm;bottom:13mm;width:100mm">${plein(R.noel_ruban) ? `<p class="fnt-cap fg-l" style="font-size:7.5pt;letter-spacing:.5mm">${t(R.noel_ruban)}</p>` : ""}${plein(R.noel_annee) ? `<p class="fnt-cap fg-l" style="font-size:10.5pt;letter-spacing:1mm;margin-top:1mm">${t(R.noel_annee)}</p>` : ""}</div>
${med(174, 112, 20)}`, (u) => plaqueG(u, 15, 33, 18, 13.5) + holoG(u, 38, 32.5, 20, 14, R.__fete) + eclats([[W - 16, 12, .8], [110, 40, .6]]));
    const intg = face(1, `${plein(R.noel_acclamation) ? `<div class="fnt-c" style="top:13mm;padding:0 20mm"><p class="fnt-cap" style="font-size:10.5pt;letter-spacing:.9mm">${t(R.noel_acclamation)}</p></div>` : ""}
<div class="fg-p" style="left:22mm;right:22mm;top:24mm;height:88mm"></div>
<div class="fnt-c" style="top:24mm;height:88mm;padding:0 30mm;display:flex;flex-direction:column;justify-content:center">${verset(16.5)}</div>
${plein(R.noel_devise) ? `<div class="fnt-c" style="top:117mm;padding:0 14mm"><p class="fnt-ti" style="font-size:21pt">${t(R.noel_devise)}</p>${plein(R.noel_devise_ref) ? `<p class="fnt-cap fnt-ref" style="font-size:9.5pt;margin-top:.4mm">${t(R.noel_devise_ref)}</p>` : ""}</div>` : ""}`, (u) => plaqueG(u, 14, 12, 13, 10) + coinsP(u, 22, 24, W - 22, 112));
    const intd = face(2, `${plein(R.noel_titre_page) ? `<div class="fnt-c" style="top:9mm;padding:0 14mm"><p class="fnt-ti" style="font-size:24pt">${t(R.noel_titre_page)}</p></div>` : ""}
<div class="fg-p" style="left:14mm;width:${R.__fete || an ? 118 : 182}mm;top:26mm;height:${R.__fete || an ? 108 : 108}mm"></div>
<div class="fnt-c" style="top:26mm;height:108mm;left:14mm;right:auto;width:${R.__fete || an ? 118 : 182}mm;padding:0 7mm;display:flex;flex-direction:column;justify-content:center">${voeux(12.5)}</div>
${an ? `<div class="fnt-c" style="top:58mm;left:136mm;right:12mm"><p class="fnt-cap" style="font-size:26pt;letter-spacing:1.2mm;line-height:1"><span class="fnt-or">${t(an)}</span></p>${plein(R.noel_bonne_annee) ? `<p class="fnt-ti" style="margin-top:1.5mm;font-size:17pt">${t(R.noel_bonne_annee)}</p>` : ""}</div>` : ""}
${R.__fete ? `<div class="fg-p" style="left:138mm;right:14mm;top:26mm;height:108mm"></div><div class="fg-in">${programmeT(R, or, { top: 28, h: 104, l: 140, r: 16 })}</div>` : ""}`, (u) => coinsP(u, 14, 26, R.__fete || an ? 132 : W - 14, 134));
    const dos = face(3, `${dosMaison(16, 20, 92, 66)}
${logo(146, 14, 16)}
<div class="fnt-c" style="top:36mm;left:112mm;right:8mm">${entete.map((x) => `<p class="fnt-cap" style="font-size:10pt;margin-top:1.2mm">${t(x)}</p>`).join("")}${plein(R.noel_ruban) ? `<p class="fnt-ti" style="font-size:18pt;margin-top:2.5mm">${t(R.noel_ruban)}</p>` : ""}${plein(R.noel_pied) ? `<p class="fnt-cap" style="font-size:9pt;margin-top:4mm">${t(R.noel_pied)}</p>` : ""}${plein(R.noel_dos) ? `<p style="font-size:11.5pt;margin-top:2.5mm;color:#FFFFFF">${t(R.noel_dos)}</p>` : ""}</div>`, (u) => sceauF(u, 62, 116, 10));
    return [["Couverture", couv], ["Intérieur, en haut", intg], ["Intérieur, en bas", intd], ["Dos", dos]];
  }
  const faces = (R) => (MODELES_G.includes(R.noel_modele) ? facesG(R) : R.noel_modele === "therese" || !["sakafo", "roses"].includes(R.noel_modele) ? facesTherese(R) : [["Carte", carte(R)]]);
  function placerCarte(boite, html, L, Ha) {
    L = L || 560; Ha = Ha || 794;
    try { skPolices(); } catch (e) {}
    boite.innerHTML = `<div class="fnc-zoom" style="width:${L}px;transform-origin:0 0">${html}</div>`;
    const z = boite.firstElementChild;
    const ajuster = () => { const k = Math.min(1, (boite.clientWidth || L) / L); z.style.transform = `scale(${k})`; boite.style.height = Math.round(Ha * k) + "px"; };
    ajuster();
    try { if (boite._ro) boite._ro.disconnect(); boite._ro = new ResizeObserver(ajuster); boite._ro.observe(boite); } catch (e) {}
  }

  /* v836 : planches d’impression avec une marge de sécurité (au moins 5 mm partout : les imprimantes de bureau
     n’impriment pas les 3 à 5 mm du bord) et des traits de coupe aux coins de chaque carte, comme les cartes d’étudiant
     (.ce-cut) et les couvertures (.lvc-coupe). Chaque feuille porte la classe « fn-p » : printPages (app.js) n’y ajoute
     donc plus la page du code QR du site, qui décalait tout le recto-verso.
     cartes : [{ x, y, w, h, html, pli }] en mm ; pli « v » = plier au milieu de la largeur, « h » = au milieu de la hauteur. */
  const TC = { e: 1, l: 3.5 };
  function feuilleFn(pw, ph, cartes, traits) {
    const f2 = (x) => (+x).toFixed(2);
    const dans = (x, y) => cartes.some((r) => x >= r.x - .01 && x <= r.x + r.w + .01 && y >= r.y - .01 && y <= r.y + r.h + .01);
    const hors = ([x1, y1, x2, y2]) => !dans((x1 + x2) / 2, (y1 + y2) / 2) && Math.min(x1, x2) >= 0 && Math.min(y1, y2) >= 0 && Math.max(x1, x2) <= pw && Math.max(y1, y2) <= ph;
    const vus = new Set(), coupe = [], plis = [];
    const garder = (L, seg) => { const k = seg.map(f2).join(" "); if (!vus.has(k) && hors(seg)) { vus.add(k); L.push(seg); } };
    if (traits !== false) cartes.forEach((r) => {
      [[r.x, r.y, -1, -1], [r.x + r.w, r.y, 1, -1], [r.x, r.y + r.h, -1, 1], [r.x + r.w, r.y + r.h, 1, 1]].forEach(([x, y, sx, sy]) => {
        garder(coupe, [x + sx * TC.e, y, x + sx * (TC.e + TC.l), y]);
        garder(coupe, [x, y + sy * TC.e, x, y + sy * (TC.e + TC.l)]);
      });
      if (r.pli === "v") { const x = r.x + r.w / 2; garder(plis, [x, r.y - TC.e, x, r.y - TC.e - TC.l]); garder(plis, [x, r.y + r.h + TC.e, x, r.y + r.h + TC.e + TC.l]); }
      if (r.pli === "h") { const y = r.y + r.h / 2; garder(plis, [r.x - TC.e, y, r.x - TC.e - TC.l, y]); garder(plis, [r.x + r.w + TC.e, y, r.x + r.w + TC.e + TC.l, y]); }
    });
    const ligne = ([x1, y1, x2, y2]) => `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}"/>`;
    const svg = coupe.length || plis.length ? `<svg viewBox="0 0 ${pw} ${ph}" style="position:absolute;left:0;top:0;width:${pw}mm;height:${ph}mm;pointer-events:none" aria-hidden="true"><g stroke="#333" stroke-width=".2" fill="none">${coupe.map(ligne).join("")}</g><g stroke="#777" stroke-width=".2" stroke-dasharray="1 .8" fill="none">${plis.map(ligne).join("")}</g></svg>` : "";
    /* v867 : la feuille fait 0,5 mm de moins que la page, et la dernière n’appelle pas de saut de page :
       Edge sous Windows ajoutait une 3e page blanche (arrondi du format A4). v870 : pour la carte bord à bord, ce demi-millimètre est pris dans le fond. */
    return `<div class="fn-p" style="width:${pw}mm;height:${ph - .5}mm;overflow:hidden;position:relative;break-after:page;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact">${cartes.map((r) => `<div style="position:absolute;left:${f2(r.x)}mm;top:${f2(r.y)}mm;width:${f2(r.w)}mm;height:${f2(r.h)}mm;overflow:hidden">${r.html}</div>`).join("")}${svg}</div>`;
  }
  /* une face (dessinée en L × H mm) réduite à k, éventuellement tournée d’un demi-tour */
  const reduite = (h, L, H, k, rot) => `<div style="width:${(L * k).toFixed(2)}mm;height:${(H * k).toFixed(2)}mm;overflow:hidden;position:relative;flex:none"><div style="width:${L}mm;height:${H}mm;zoom:${k}${rot ? ";transform:rotate(180deg)" : ""}">${h}</div></div>`;

  /* Carte pliée une fois. v870 : impression bord à bord (imprimante « sans marges ») ; chaque carte est exactement
     une demi-feuille A4 (fermée : 105 × 148,5 mm, format A6, pour l’enveloppe C6). Une seule coupe, au milieu de la
     feuille ; aucun trait sur la carte : chaque face a son cadre, la limite des deux cartes et le pli se voient.
     Recto : dos | couverture (deux fois) ; verso : intérieur gauche | intérieur droit.
     La disposition est symétrique : en retournant sur le bord long, le recto et le verso coïncident. */
  function imprimer(R) {
    try { skPolices(); } catch (e) {}
    const F4 = faces(R);
    if (F4.length < 4) {
      const k = .93, w = 148 * k, h = 210 * k;
      printPages(`<style>@page{size:148mm 210mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${feuilleFn(148, 210, [{ x: (148 - w) / 2, y: (210 - h) / 2, w, h, html: reduite(F4[0][1], 148, 210, k) }])}`);
      return;
    }
    if (couchee(R)) {
      /* carte bancaire couchée : feuille A4 à l’italienne, deux colonnes ; dans chaque colonne, le dos (tourné) en haut, la couverture en bas */
      /* v870 : chaque colonne est une demi-feuille, bord à bord (148,5 × 210 mm, fermée 148,5 × 105 mm) ; une seule coupe, verticale, au milieu */
      const k = .7072;
      const col = (hh, bb, rot) => `${reduite(hh, 210, 148.5, k, rot)}${reduite(bb, 210, 148.5, k)}`;
      const feuilleH = (hh, bb, rot) => feuilleFn(297, 210, [0, 1].map((i) => ({ x: i * 148.5, y: 0, w: 148.5, h: 210, html: col(hh, bb, rot) })), false);
      printPages(`<style>@page{size:297mm 210mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${feuilleH(F4[3][1], F4[0][1], true)}${feuilleH(F4[1][1], F4[2][1])}`);
      return;
    }
    /* face de 148 × 210 réduite à 105 mm de large (149 mm de haut) : le demi-millimètre de trop, en bas, est dans le fond */
    const k = +(105 / 148).toFixed(4);
    const ouverte = (g, d) => `<div style="display:flex">${reduite(g, 148, 210, k)}${reduite(d, 148, 210, k)}</div>`;
    const feuille = (g, d) => feuilleFn(210, 297, [0, 1].map((i) => ({ x: 0, y: i * 148.5, w: 210, h: 148.5, html: ouverte(g, d) })), false);
    printPages(`<style>@page{size:210mm 297mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${feuille(F4[3][1], F4[0][1])}${feuille(F4[1][1], F4[2][1])}`);
  }
  /* l’enveloppe s’imprime sur l’enveloppe C6 elle-même : pas de traits de coupe, seulement une marge de sécurité */
  function imprimerEnveloppe(R) {
    try { skPolices(); } catch (e) {}
    const k = .91, w = 162 * k, h = 114 * k;
    printPages(`<style>@page{size:162mm 114mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${feuilleFn(162, 114, [{ x: (162 - w) / 2, y: (114 - h) / 2, w, h, html: reduite(enveloppeT(R), 162, 114, k) }], false)}`);
  }
  /* ---------- Diffuser la carte : téléphone, WhatsApp, écran, affiche, e-mail ----------
     La carte (HTML + SVG) est dessinée dans une image : SVG <foreignObject> → canvas → JPEG.
     Les images du site et les polices sont mises dans l'image (data:), sinon le navigateur les ignore. */
  const FONDS = { vives: ["#0B2A66", "#1D4ED8"], rouge: ["#4A0A12", "#9B1B1B"], vert: ["#0B3320", "#166534"], bleu: ["#0B2A66", "#2B4C9B"], "": ["#5A3825", "#9E3A54"] };
  const enData = {};
  async function versData(url) {
    if (!url || /^(data:|#)/.test(url)) return url;
    if (!enData[url]) enData[url] = fetch(url).then((r) => { if (!r.ok) throw new Error("Image introuvable : " + url); return r.blob(); })
      .then((b) => new Promise((ok, ko) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = ko; f.readAsDataURL(b); }));
    return enData[url];
  }
  let policesTexte = null;
  async function policesCss() {
    if (policesTexte == null) { try { policesTexte = await fetch("polices-sk.css").then((r) => (r.ok ? r.text() : "")); } catch (e) { policesTexte = ""; } }
    return policesTexte;
  }
  const BASE_CSS = ":where(*,*::before,*::after){box-sizing:border-box;border:0 solid;margin:0;padding:0}:where(img,svg){display:block;vertical-align:middle}:where(img){max-width:100%;height:auto}";
  /* une face (L × H en px CSS) dessinée sur un canvas de largeur lpx */
  async function dessiner(html, L, H, lpx) {
    const d = document.createElement("div");
    d.innerHTML = html;
    const tous = [...d.querySelectorAll("img[src]")].map((i) => [i, "src", i.getAttribute("src")])
      .concat([...d.querySelectorAll("image")].map((i) => [i, i.hasAttribute("href") ? "href" : "xlink:href", i.getAttribute("href") || i.getAttribute("xlink:href")]));
    await Promise.all(tous.map(async ([el, a, u]) => { try { el.setAttribute(a, await versData(u)); } catch (e) { el.remove(); } }));
    const k = lpx / L, hpx = Math.round(H * k);
    const xml = new XMLSerializer().serializeToString(d);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lpx}" height="${hpx}"><foreignObject x="0" y="0" width="${lpx}" height="${hpx}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${L}px;height:${H}px;position:relative;overflow:hidden;transform:scale(${k});transform-origin:0 0;font-family:'Cormorant Garamond',Georgia,serif;line-height:1.5;color:#1f2937;background:#fff"><style>${(await policesCss()).replace(/<\//g, "<\\/")}${BASE_CSS}</style>${xml}</div></foreignObject></svg>`;
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await img.decode();
    await new Promise((r) => setTimeout(r, 250)); /* Safari : laisser le temps aux polices */
    const c = document.createElement("canvas");
    c.width = lpx; c.height = hpx;
    c.getContext("2d").drawImage(img, 0, 0, lpx, hpx);
    return c;
  }
  const versFichier = (c, nom) => new Promise((ok, ko) => c.toBlob((b) => (b ? ok(new File([b], nom, { type: "image/jpeg" })) : ko(new Error("Image impossible sur ce navigateur"))), "image/jpeg", 0.9));
  /* les morceaux : couverture et message (intérieur droit), ou la carte seule */
  async function morceaux(R, lpx) {
    R = { ...R, noel_encre: "complete", fp_encre: "complete" }; /* v838 : les images gardent les fonds en couleur, même en « Économie d’encre » */
    const F4 = faces(R);
    const [L, Hh] = F4.length > 1 ? dimsFaces(R) : [560, 794];
    const cv = await dessiner(F4[0][1], L, Hh, lpx);
    const ms = F4.length > 3 ? await dessiner(F4[2][1], L, Hh, lpx) : null;
    return [cv, ms];
  }
  function toile(w, h, R) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"), [a, b] = FONDS[theme(R)] || FONDS.vives, g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    return [c, x];
  }
  function ombre(x, img, X, Y, w, h) {
    x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = Math.round(w * 0.04); x.shadowOffsetY = Math.round(w * 0.015);
    x.drawImage(img, X, Y, w, h); x.restore();
    x.strokeStyle = "#E3C36A"; x.lineWidth = Math.max(2, w * 0.004); x.strokeRect(X, Y, w, h);
  }
  const pref = (R) => (R.__fete ? "invitation-fete-patronale" : "carte-noel");
  const FORMATS = {
    /* téléphone et WhatsApp : la couverture et le message, chacun 1080 px de large */
    telephone: async (R) => { const [cv, ms] = await morceaux(R, 1080); return [[cv, pref(R) + "-couverture.jpg"], ...(ms ? [[ms, pref(R) + "-message.jpg"]] : [])]; },
    /* statut WhatsApp (et fond d'écran) : 1080 × 1920 */
    statut: async (R) => { const [cv] = await morceaux(R, 960), [c, x] = toile(1080, 1920, R); ombre(x, cv, 60, Math.round((1920 - cv.height) / 2), 960, cv.height); return [[c, pref(R) + "-statut.jpg"]]; },
    /* écran, télévision, projecteur : 1920 × 1080, couverture et message côte à côte */
    ecran: async (R) => {
      const lw = couchee(R) ? 860 : 680, [cv, ms] = await morceaux(R, lw), [c, x] = toile(1920, 1080, R), y = Math.round((1080 - cv.height) / 2), g0 = Math.round((1920 - 2 * lw - 40) / 2);
      if (ms) { ombre(x, cv, g0, y, lw, cv.height); ombre(x, ms, g0 + lw + 40, y, lw, ms.height); } else ombre(x, cv, Math.round((1920 - lw) / 2), y, lw, cv.height);
      return [[c, pref(R) + "-ecran.jpg"]];
    },
    /* e-mail : une seule image, carte ouverte (couverture et message), 1600 px de large */
    email: async (R) => {
      const [cv, ms] = await morceaux(R, 800);
      if (!ms) return [[cv, pref(R) + ".jpg"]];
      const c = document.createElement("canvas"); c.width = 1600; c.height = cv.height;
      const x = c.getContext("2d"); x.drawImage(cv, 0, 0); x.drawImage(ms, 800, 0);
      return [[c, pref(R) + "-email.jpg"]];
    }
  };
  async function fichiers(R, f) { return Promise.all((await FORMATS[f](R)).map(([c, n]) => versFichier(c, n))); }
  function telecharger(liste) {
    liste.forEach((f, i) => setTimeout(() => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, i * 600));
  }
  /* le texte qui accompagne la carte (WhatsApp, e-mail) */
  function texteVoeux(R) {
    if (R.__fete) {
      const l = [[R.fp_titre_carte, R.fp_saint].filter(plein).join(" · ")];
      if (plein(R.fp_invitation)) l.push(String(R.fp_invitation).trim());
      const quand = [dateFr(R.fp_date), plein(R.fp_heure) ? "à " + R.fp_heure : ""].filter(plein).join(", ");
      if (quand || plein(R.fp_lieu)) l.push([quand, R.fp_lieu].filter(plein).join("\n"));
      const prog = String(R.fp_programme || "").split("\n").map((x) => x.trim()).filter(Boolean);
      if (prog.length) l.push("Programme :\n" + prog.map((x) => "• " + x).join("\n"));
      if (plein(R.fp_participation)) l.push("Participation : " + R.fp_participation);
      if (plein(R.fp_reservations)) l.push(R.fp_reservations);
      if (plein(R.fp_invitation_mg)) l.push(R.fp_invitation_mg);
      l.push([R.fp_signature, R.noel_dos].filter(plein).join("\n"));
      return l.filter(plein).join("\n\n");
    }
    const l = [];
    if (plein(R.noel_titre_page)) l.push(R.noel_titre_page);
    if (plein(R.noel_voeux)) l.push(String(R.noel_voeux).trim());
    if (plein(R.noel_verset)) l.push(`« ${R.noel_verset} »${plein(R.noel_verset_ref) ? " (" + R.noel_verset_ref + ")" : ""}`);
    if (plein(R.noel_voeux_mg)) l.push(R.noel_voeux_mg);
    const s = [R.noel_signature, R.noel_dos].filter(plein).join("\n");
    if (s) l.push(s);
    return l.join("\n\n");
  }
  const objetMail = (R) => (R.__fete ? "Invitation : " + [R.fp_titre_carte, dateFr(R.fp_date)].filter(plein).join(", ") : [R.noel_titre, R.noel_sous_titre].filter(plein).join(" ")) + " · Grand Séminaire de Faliarivo";
  /* les boutons, pour l'onglet public (court) et pour l'administration (complet) */
  function boutonsDiffuser(complet, fete) {
    const quoi = fete ? "l’invitation" : "la carte", z = `data-fn-zone="${fete ? "fete" : "noel"}"`;
    const b = (act, txt) => `<button type="button" class="btn btn-ghost btn-sm" data-fn-diff="${act}">${txt}</button>`;
    if (!complet) return `<div ${z}><div class="flex flex-wrap gap-2 mt-2">${b("partager", "📱 Partager (WhatsApp…)")}${b("telephone", "⬇ Images pour téléphone")}</div><p class="text-sm mt-1" data-fn-diff-msg role="status"></p></div>`;
    return `<div class="cadre-info mt-4" ${z}><p class="eyebrow mb-2">📤 Envoyer et afficher ${quoi}</p>
<p class="text-sm mb-1"><b>📱 Téléphone et WhatsApp</b> : la couverture et le message, en deux images.</p>
<div class="flex flex-wrap gap-2">${b("partager", "📱 Partager (WhatsApp…)")}${b("telephone", "⬇ Images pour téléphone")}${b("statut", "⬇ Statut WhatsApp (1080 × 1920)")}</div>
<p class="text-sm mt-3 mb-1"><b>🖼 Affichage</b> : affiche à imprimer pour le panneau ou l’église, image pour la télévision ou le projecteur.</p>
<div class="flex flex-wrap gap-2">${b("affiche", "🖨 Affiche A4 (ou A3)")}${b("ecran", "⬇ Image pour écran (1920 × 1080)")}</div>
<p class="text-sm mt-3 mb-1"><b>✉️ E-mail</b> : télécharger l’image, préparer le message, puis joindre l’image.</p>
<div class="flex flex-wrap gap-2">${b("email", "⬇ Image pour e-mail")}${b("mail", "✉ Préparer l’e-mail")}${b("copier", fete ? "📋 Copier le texte de l’invitation" : "📋 Copier le texte des vœux")}</div>
<p class="text-sm mt-2" data-fn-diff-msg role="status"></p></div>`;
  }
  /* affiche : couverture puis message, chacun sur une page A4 (choisir A3 dans l'imprimante pour agrandir) */
  function imprimerAffiche(R) {
    try { skPolices(); } catch (e) {}
    const F4 = faces(R);
    /* v836 : agrandie autant que possible, avec 5 mm de marge au moins (rien n’est mangé au bord de la feuille) */
    const page = (h, pw, ph, L, H) => { const k = Math.min((pw - 10) / L, (ph - 10) / H), w = L * k, hh = H * k; return feuilleFn(pw, ph, [{ x: (pw - w) / 2, y: (ph - hh) / 2, w, h: hh, html: reduite(h, L, H, +k.toFixed(4)) }], false); };
    if (couchee(R)) {
      printPages(`<style>@page{size:297mm 210mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${page(F4[0][1], 297, 210, 210, 148.5)}${page(F4[2][1], 297, 210, 210, 148.5)}`);
      return;
    }
    printPages(`<style>@page{size:210mm 297mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${page(F4[0][1], 210, 297, 148, 210)}${F4.length > 3 ? page(F4[2][1], 210, 297, 148, 210) : ""}`);
  }
  function brancherDiffuser(racine, lireR) {
    racine.querySelectorAll("[data-fn-diff]").forEach((bt) => {
      const zone = bt.closest("[data-fn-zone]") || racine;
      const msg = (t) => { const m = zone.querySelector("[data-fn-diff-msg]"); if (m) m.textContent = t; };
      bt.onclick = async () => {
        const R0 = lireR(), R = zone.dataset && zone.dataset.fnZone === "fete" ? mapFete(R0) : R0, act = bt.dataset.fnDiff;
        if (act === "affiche") { imprimerAffiche(R); return; }
        if (act === "mail") { location.href = `mailto:?subject=${encodeURIComponent(objetMail(R))}&body=${encodeURIComponent(texteVoeux(R) + "\n\n(Image en pièce jointe.)")}`; msg("Message préparé : joignez l’image « " + pref(R) + "-email.jpg » (bouton « Image pour e-mail »)."); return; }
        if (act === "copier") { try { await navigator.clipboard.writeText(texteVoeux(R)); msg("Texte copié : collez-le dans le message."); } catch (e) { msg("Copie impossible sur ce navigateur."); } return; }
        bt.disabled = true; msg("Préparation de l’image…");
        try {
          try { skPolices(); } catch (e) {}
          const liste = await fichiers(R, act === "partager" ? "telephone" : act);
          if (act === "partager") {
            const donnees = { files: liste, text: texteVoeux(R), title: objetMail(R) };
            if (navigator.canShare && navigator.canShare({ files: liste })) {
              try { await navigator.share(donnees); msg(""); } catch (e) { if (e && e.name !== "AbortError") throw e; msg(""); }
            } else {
              telecharger(liste);
              msg("Ce navigateur ne partage pas directement : les images sont téléchargées. Envoyez-les dans WhatsApp, avec le texte des vœux.");
            }
          } else {
            telecharger(liste);
            msg(liste.length > 1 ? `${liste.length} images téléchargées.` : "Image téléchargée : " + liste[0].name);
          }
        } catch (e) {
          msg("Image impossible ici : " + ((e && e.message) || e) + ". Essayez avec Chrome, ou utilisez « Imprimer ».");
        } finally { bt.disabled = false; }
      };
    });
  }
  const BOITE = 'class="fn-boite" style="width:100%;overflow:hidden;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.12);background:#fff"';
  function vitrine(R, nom) {
    const F4 = faces(R);
    if (F4.length < 4) return `<div ${BOITE} data-fn-face="0" style="max-width:420px"></div>`;
    return `<div style="max-width:420px"><div ${BOITE} data-fn-face="0" role="img" aria-label="${esc(nom)}"></div>
<p class="text-xs text-muted mt-2">${couchee(R) ? "Carte couchée, pliée en haut, 148,5 × 105 mm fermée (A6) : couverture, intérieur (en haut et en bas) et dos. Impression : une feuille A4 à l’italienne recto-verso (retourner sur le bord long) donne 2 cartes ; imprimer sans marges (bord à bord), puis une seule coupe, au milieu de la feuille, et plier en haut." : "Carte pliée une fois, 105 × 148,5 mm fermée (A6) : couverture, intérieur (gauche et droite) et dos. Impression : une feuille A4 recto-verso (retourner sur le bord long) donne 2 cartes ; imprimer sans marges (bord à bord), puis une seule coupe, au milieu de la feuille, et plier."}</p>
<div class="grid grid-cols-3 gap-2 mt-2">${[1, 2, 3].map((i) => `<figure style="margin:0"><div ${BOITE} data-fn-face="${i}"></div><figcaption class="text-xs text-muted mt-1" style="text-align:center">${esc(F4[i][0])}</figcaption></figure>`).join("")}</div>
<figure style="margin:.75rem 0 0"><div ${BOITE} data-fn-env></div><figcaption class="text-xs text-muted mt-1" style="text-align:center">Enveloppe C6 (162 × 114 mm)</figcaption></figure></div>`;
  }
  function remplir(racine, R) {
    const Rf = mapFete(R), cache = {};
    const pour = (b) => (b.closest('[data-fn-quoi="fete"]') ? ["f", Rf] : ["n", R]);
    racine.querySelectorAll("[data-fn-face]").forEach((b) => { const [k, RR] = pour(b); const F4 = cache[k] || (cache[k] = faces(RR)); const f = F4[Number(b.dataset.fnFace)]; if (f) placerCarte(b, f[1], ...dimsFaces(RR)); });
    racine.querySelectorAll("[data-fn-env]").forEach((b) => placerCarte(b, enveloppeT(pour(b)[1]), 612, 431));
  }

  /* v836 : rappel des réglages de la fenêtre d’impression, sous chaque bouton « Imprimer » */
  const CONSEIL_IMPR = '<p class="text-xs text-muted mt-1">Dans la fenêtre d’impression : <b>Marges : aucune</b>, <b>Échelle : 100 %</b>, recto-verso sur le bord long ; dans les options de l’imprimante : <b>sans marges</b> (bord à bord). Une seule coupe, au milieu. Faites d’abord un essai sur papier ordinaire.</p>';
  const paragraphes = (t) => String(t || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p class="mb-3">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");

  /* ---------- l'onglet public ---------- */
  async function publicRender() {
    const app = $("#fetesApp");
    if (!app) return;
    if (!charge) { app.innerHTML = '<p class="text-muted">Chargement…</p>'; await lire(); }
    const R = fetesDuJour(F), morceaux = [];
    if (R.noel_afficher !== "non") {
      morceaux.push(`<div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start max-w-4xl">
  <div>${vitrine(R, "Carte de vœux : " + [R.noel_titre, R.noel_sous_titre].filter(plein).join(" "))}
  <button type="button" class="btn btn-ghost btn-sm mt-3" data-fn-print>🖨 Imprimer (A4, 2 cartes)</button>${faces(R).length > 1 ? ' <button type="button" class="btn btn-ghost btn-sm mt-3" data-fn-env-print>✉ Imprimer l’enveloppe (C6)</button>' : ""}${CONSEIL_IMPR}${boutonsDiffuser(false)}</div>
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
  ${R.fp_carte === "oui" ? `<div class="mt-4" data-fn-quoi="fete">${vitrine(mapFete(R), "Invitation : " + [R.fp_titre_carte, R.fp_saint].filter(plein).join(", "))}
  <button type="button" class="btn btn-ghost btn-sm mt-3" data-fn-print-f>🖨 Imprimer (A4, 2 cartes)</button> <button type="button" class="btn btn-ghost btn-sm mt-3" data-fn-env-print-f>✉ Imprimer l’enveloppe (C6)</button>${CONSEIL_IMPR}${boutonsDiffuser(false, true)}</div>` : ""}
  ${R.fp_carte !== "oui" ? "" : '<p class="mt-4"><button type="button" class="btn btn-sm" data-fn-repondre>✉️ Répondre à l’invitation (code sur votre carte)</button></p>'}
</div>`);
    }
    app.innerHTML = morceaux.join("") || '<p class="text-muted">Aucune fête n’est annoncée pour le moment.</p>';
    remplir(app, R);
    const b = app.querySelector("[data-fn-print]");
    if (b) b.onclick = () => imprimer(R);
    const be = app.querySelector("[data-fn-env-print]");
    if (be) be.onclick = () => imprimerEnveloppe(R);
    const bf = app.querySelector("[data-fn-print-f]");
    if (bf) bf.onclick = () => imprimer(mapFete(R));
    const bef = app.querySelector("[data-fn-env-print-f]");
    if (bef) bef.onclick = () => imprimerEnveloppe(mapFete(R));
    brancherDiffuser(app, () => R);
    const rp = app.querySelector("[data-fn-repondre]");
    if (rp) rp.onclick = () => ouvrirReponse("");
  }

  /* ---------- v938 · enveloppes, partie B (SQL 295) : un code par invité, imprimé sur sa carte ; il sert SEULEMENT à répondre
     (je viendrai / je ne pourrai pas venir, combien, un mot). La carte part aussi par email (fonction « inviter » v80).
     Le visiteur ne lit jamais la table : deux fonctions de la base, avec le code. ---------- */
  const CODE_LETTRES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const codeNet = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const codeLisible = (c) => { const x = codeNet(c); return x.length === 8 ? x.slice(0, 4) + " " + x.slice(4) : x; };
  function codeNeuf() { const a = new Uint32Array(8); crypto.getRandomValues(a); return [...a].map((n) => CODE_LETTRES[n % CODE_LETTRES.length]).join(""); }
  function destBLigne(d) {
    if (!("code" in d)) return "";
    if (DEST.fete !== "patronale") return d.email ? `<span class="block text-xs">${esc(d.email)}${d.email_envoye_le ? " (carte envoyée)" : ""}</span>` : "";
    const r = d.reponse === "oui" ? `<span style="color:var(--ok)">✓ viendra${d.personnes > 1 ? ` (${Number(d.personnes)} personnes)` : ""}</span>` : d.reponse === "non" ? '<span style="color:var(--bad)">✗ ne viendra pas</span>' : '<span class="text-muted">pas encore de réponse</span>';
    return `<span class="block text-xs">${d.code ? `Code <b class="font-mono">${esc(codeLisible(d.code))}</b> · ` : ""}${d.email ? `${esc(d.email)}${d.email_envoye_le ? " (carte envoyée)" : ""} · ` : ""}${r}${d.mot ? ` · « ${esc(d.mot)} »` : ""}</span>`;
  }
  function destBHtml(L) {
    if (!L.length || !("code" in L[0])) return L.length && DEST.fete === "patronale" ? '<p class="text-xs text-muted mb-2">Codes de réponse et envoi par email : exécutez d’abord 295_fetes_reponses.sql dans Supabase.</p>' : "";
    const sans = L.filter((d) => !d.code).length, aEnv = L.filter((d) => d.email && !d.email_envoye_le).length, oui = L.filter((d) => d.reponse === "oui"), non = L.filter((d) => d.reponse === "non").length, pers = oui.reduce((s, d) => s + (Number(d.personnes) || 1), 0);
    if (DEST.fete !== "patronale") return `<div class="cadre-info text-sm mb-3"><button type="button" class="btn btn-ghost btn-sm" data-destb-email${aEnv ? "" : " disabled"}>📧 Envoyer la carte par email (${aEnv})</button><p class="text-xs text-muted mt-2">Chaque destinataire qui a un email reçoit la carte une seule fois.</p></div>`;
    return `<div class="cadre-info text-sm mb-3"><p><b>Réponses :</b> ${oui.length} ${oui.length > 1 ? "viendront" : "viendra"} (${pers} personne${pers > 1 ? "s" : ""}), ${non} ${non > 1 ? "ne viendront pas" : "ne viendra pas"}, ${L.length - oui.length - non} sans réponse.</p>
      <div class="flex flex-wrap gap-2 mt-2">${sans ? `<button type="button" class="btn btn-sm" data-destb-codes>🔑 Donner un code à chacun (${sans})</button>` : ""}<button type="button" class="btn btn-ghost btn-sm" data-destb-email${aEnv ? "" : " disabled"}>📧 Envoyer la carte par email (${aEnv})</button><button type="button" class="btn btn-ghost btn-sm" data-destb-copier>📋 Copier les réponses</button></div>
      <p class="text-xs text-muted mt-2">Le code, imprimé sur la carte au nom, sert seulement à répondre sur le site (onglet « Fêtes » › « Répondre à l’invitation »). L’email part une seule fois par personne, avec la carte et le code.</p></div>`;
  }
  function destBBrancher(z, R, ligne) {
    z.querySelectorAll("[data-dest-email]").forEach((b) => b.onclick = async () => {
      const d = ligne(b), v = prompt(`Email de ${destNom(d)} (vide pour l’effacer) :`, d.email || "");
      if (v == null) return;
      const em = v.trim();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast("Email non valable", em, "warn"); return; }
      const { error } = await sb.from("fetes_destinataires").update({ email: em || null, email_envoye_le: null }).eq("id", d.id);
      if (error) { toast("Non enregistré", /email|column|schema cache/i.test(error.message || "") ? "Exécutez d’abord 295_fetes_reponses.sql dans Supabase." : errText(error), "bad"); return; }
      destRender(R);
    });
    const c = z.querySelector("[data-destb-codes]");
    if (c) c.onclick = async () => {
      c.disabled = true; let n = 0;
      for (const d of DEST.liste.filter((x) => !x.code)) {
        for (let essai = 0; essai < 4; essai++) { const { error } = await sb.from("fetes_destinataires").update({ code: codeNeuf() }).eq("id", d.id).is("code", null); if (!error) { n++; break; } if (!/duplicate|unique/i.test(error.message || "")) { toast("Codes interrompus", errText(error), "bad"); essai = 9; } }
      }
      toast("Codes donnés", `${n} code(s) ; imprimez les cartes au nom pour qu’ils y figurent.`); destRender(R);
    };
    const e = z.querySelector("[data-destb-email]");
    if (e) e.onclick = async () => {
      const aEnv = DEST.liste.filter((d) => d.email && !d.email_envoye_le).length;
      if (!aEnv || !confirm(`Envoyer la carte par email à ${aEnv} destinataire(s) ? Chacun la reçoit une seule fois, avec son code de réponse.`)) return;
      e.disabled = true; e.textContent = "📧 Préparation de la carte…";
      try {
        const R2 = DEST.fete === "noel" ? R : mapFete(R), f = await fichiers(R2, "telephone");
        const images = await Promise.all(f.slice(0, 2).map((x) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok({ nom: x.name, b64: String(r.result).split(",")[1] }); r.onerror = ko; r.readAsDataURL(x); })));
        const objet = DEST.fete === "patronale" ? [R.fp_titre_carte || "Invitation", R.fp_saint].filter(plein).join(" · ") : "Joyeux Noël";
        let envoyes = 0, restants = aEnv, tour = 0; const erreurs = [];
        while (restants > 0 && tour++ < 30) {
          e.textContent = `📧 Envoi… ${envoyes}/${aEnv}`;
          const { data, error } = await sb.functions.invoke("inviter", { body: { action: "fetes_cartes_email", fete: DEST.fete, annee: DEST.annee, images, objet, texte: texteVoeux(R2), limite: 20 } });
          if (error || !data || !data.ok) { toast("Envoi interrompu", (data && data.erreur) || (error && /action inconnue/i.test(String(error.message || "")) ? "Déployez d’abord la fonction « inviter » v80." : errText(error)), "bad"); break; }
          envoyes += data.envoyes; restants = data.restants; (data.erreurs || []).forEach((x) => erreurs.push(x));
          if (!data.envoyes) break;
        }
        toast(envoyes ? "Cartes envoyées" : "Aucune carte envoyée", `${envoyes} email(s)${erreurs.length ? " ; refusés : " + erreurs.slice(0, 3).join(" ; ") : ""}`, erreurs.length ? "warn" : undefined);
      } catch (x) { toast("Carte non préparée", String(x && x.message || x), "bad"); }
      destRender(R);
    };
    const k = z.querySelector("[data-destb-copier]");
    if (k) k.onclick = () => {
      const t = ["N°\tDestinataire\tRéponse\tPersonnes\tMot"].concat(DEST.liste.map((d) => [d.identifiant, destNom(d), d.reponse === "oui" ? "viendra" : d.reponse === "non" ? "ne viendra pas" : "", d.reponse === "oui" ? d.personnes || 1 : "", d.mot || ""].join("\t"))).join("\n");
      navigator.clipboard && navigator.clipboard.writeText(t).then(() => toast("Copié", "Collez dans Excel ou Word."), () => toast("Copie impossible", "", "warn"));
    };
  }
  async function ouvrirReponse(code0) {
    let d = document.getElementById("fnRepDlg");
    if (!d) { document.body.insertAdjacentHTML("beforeend", '<dialog id="fnRepDlg" class="fond-dlg" aria-labelledby="fnRepT" style="width:min(94vw,520px)"></dialog>'); d = document.getElementById("fnRepDlg"); }
    const etape1 = (msg) => {
      d.innerHTML = `<h2 id="fnRepT" class="h2 mb-2">Répondre à l’invitation</h2><p class="text-sm text-muted mb-3">Le code est imprimé sur votre carte (8 lettres et chiffres).</p>
        <form data-rep-f class="flex flex-col gap-2"><label class="text-sm"><span class="block font-semibold mb-1">Votre code</span><input class="field font-mono" data-rep-code autocomplete="off" autocapitalize="characters" maxlength="12" required value="${esc(codeLisible(code0))}"></label>
        ${msg ? `<p class="text-sm" style="color:var(--bad)" role="alert">${esc(msg)}</p>` : ""}<p class="flex gap-2 mt-2"><button class="btn btn-sm">Continuer</button><button type="button" class="btn btn-ghost btn-sm" data-rep-x>Fermer</button></p></form>`;
      d.querySelector("[data-rep-x]").onclick = () => d.close();
      d.querySelector("[data-rep-f]").onsubmit = async (ev) => { ev.preventDefault(); code0 = codeNet(d.querySelector("[data-rep-code]").value); await lireCode(); };
    };
    const lireCode = async () => {
      if (codeNet(code0).length !== 8) return etape1("Le code a 8 lettres et chiffres.");
      if (!sb) return etape1("Connexion au site impossible pour le moment.");
      const { data, error } = await sb.rpc("fetes_reponse_lire", { p_code: codeNet(code0) });
      if (error) return etape1(/fetes_reponse_lire|function|schema cache/i.test(error.message || "") ? "La réponse en ligne n’est pas encore ouverte. Vous pouvez répondre au secrétariat : +261 38 21 220 21." : "Réponse impossible pour le moment. Réessayez plus tard.");
      if (!data) return etape1("Ce code n’est pas reconnu. Vérifiez-le sur votre carte.");
      const dejaNon = data.reponse === "non", nom = [data.formule, data.prenoms, String(data.nom || "").toUpperCase()].filter((x) => String(x || "").trim()).join(" ");
      d.innerHTML = `<h2 id="fnRepT" class="h2 mb-1">Répondre à l’invitation</h2><p class="text-sm mb-3">Pour : <b>${esc(nom)}</b>${data.repondu_le ? ` · réponse déjà donnée le ${esc(new Date(data.repondu_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }))}, vous pouvez la changer` : ""}</p>
        <form data-rep-f2 class="flex flex-col gap-3"><fieldset class="flex flex-col gap-1"><legend class="font-semibold text-sm mb-1">Votre réponse</legend>
          <label class="flex items-center gap-2"><input type="radio" name="rep" value="oui"${dejaNon ? "" : " checked"}> Je viendrai</label>
          <label class="flex items-center gap-2"><input type="radio" name="rep" value="non"${dejaNon ? " checked" : ""}> Je ne pourrai pas venir</label></fieldset>
          <label class="text-sm" data-rep-nb><span class="block font-semibold mb-1">Nombre de personnes (vous compris)</span><input type="number" class="field" min="1" max="20" value="${Number(data.personnes) || 1}" data-rep-pers></label>
          <label class="text-sm"><span class="block font-semibold mb-1">Un mot (facultatif)</span><textarea class="field" rows="3" maxlength="500" data-rep-mot>${esc(data.mot || "")}</textarea></label>
          <p class="flex gap-2"><button class="btn btn-sm">Envoyer ma réponse</button><button type="button" class="btn btn-ghost btn-sm" data-rep-x>Fermer</button></p></form>`;
      const nb = d.querySelector("[data-rep-nb]"), maj = () => { nb.hidden = d.querySelector("input[name=rep]:checked").value !== "oui"; };
      d.querySelectorAll("input[name=rep]").forEach((r) => r.onchange = maj); maj();
      d.querySelector("[data-rep-x]").onclick = () => d.close();
      d.querySelector("[data-rep-f2]").onsubmit = async (ev) => {
        ev.preventDefault();
        const rep = d.querySelector("input[name=rep]:checked").value;
        const { data: r, error: x } = await sb.rpc("fetes_repondre", { p_code: codeNet(code0), p_reponse: rep, p_personnes: Number(d.querySelector("[data-rep-pers]").value) || 1, p_mot: d.querySelector("[data-rep-mot]").value });
        if (x || !r || !r.ok) { toast("Réponse non envoyée", "Réessayez dans un moment, ou appelez le secrétariat : +261 38 21 220 21.", "bad"); return; }
        d.innerHTML = `<h2 id="fnRepT" class="h2 mb-2">Merci</h2><p>${rep === "oui" ? "Votre venue est notée. Nous nous réjouissons de vous accueillir." : "Votre réponse est notée. Nous vous remercions de nous avoir prévenus."}</p><p class="text-sm text-muted mt-2">Vous pouvez changer votre réponse plus tard avec le même code.</p><p class="mt-3"><button type="button" class="btn btn-sm" data-rep-x>Fermer</button></p>`;
        d.querySelector("[data-rep-x]").onclick = () => d.close();
      };
    };
    if (codeNet(code0).length === 8) { d.innerHTML = '<p class="text-muted">Recherche du code…</p>'; d.open || d.showModal(); await lireCode(); } else etape1("");
    d.open || d.showModal();
  }

  /* ---------- Administration › Fêtes ---------- */
  function champ([k, libelle, genre], R) {
    const v = R[k] == null ? "" : R[k];
    if (genre === "color") return `<label class="text-sm"><span class="block font-semibold mb-1">${esc(libelle)}</span><input type="color" data-fn="${esc(k)}" value="${esc(couleur(v, DEFAUT[k]))}" style="width:4rem;height:2.5rem;padding:2px;border:1px solid var(--line, #ccc);border-radius:6px;background:transparent;cursor:pointer"></label>`;
    if (genre === "image") { const ok = image(v, ""); return `<div class="text-sm sm:col-span-2"><span class="block font-semibold mb-1">${esc(libelle)}</span><div class="flex flex-wrap items-center gap-2"><img alt="" data-fn-img="${esc(k)}" src="${esc(ok)}" style="width:4.5rem;height:3.2rem;object-fit:cover;border-radius:4px;border:1px solid #C9A656;${ok ? "" : "display:none"}"><input type="hidden" data-fn="${esc(k)}" value="${esc(ok)}"><button type="button" class="btn btn-ghost btn-sm" data-fn-choisir="${esc(k)}">📷 ${ok ? "Changer" : "Choisir"} une image…</button><button type="button" class="btn btn-ghost btn-sm" data-fn-retirer="${esc(k)}" ${ok ? "" : "hidden"}>✕ Image d’origine</button></div></div>`; }
    if (genre === "long") return `<label class="text-sm sm:col-span-2"><span class="block font-semibold mb-1">${esc(libelle)}</span><input class="field" type="text" data-fn="${esc(k)}" value="${esc(v)}"></label>`;
    if (genre === "area") return `<label class="text-sm sm:col-span-2"><span class="block font-semibold mb-1">${esc(libelle)}</span><textarea class="field" rows="3" data-fn="${esc(k)}">${esc(v)}</textarea></label>`;
    if (genre.startsWith("select:")) return `<label class="text-sm"><span class="block font-semibold mb-1">${esc(libelle)}</span><select class="field" data-fn="${esc(k)}">${genre.slice(7).split(",").map((o) => { const [val, lib] = o.split("="); return `<option value="${esc(val)}" ${String(v) === val ? "selected" : ""}>${esc(lib)}</option>`; }).join("")}</select></label>`;
    return `<label class="text-sm"><span class="block font-semibold mb-1">${esc(libelle)}</span><input class="field" type="${esc(genre)}" data-fn="${esc(k)}" value="${esc(v)}"></label>`;
  }

  /* v837 : textes de la carte de Noël qui répètent la couverture (anciens textes d’origine encore enregistrés dans la base) */
  function repetitions(R) {
    const L = [], sansPoint = (x) => String(x || "").replace(/\s*!\s*$/, "").trim();
    if (/sainte année/i.test(R.noel_titre_page || "") && plein(R.noel_nouvel_an) && plein(R.noel_bonne_annee)) L.push(["noel_titre_page", `Titre de l’intérieur : « ${R.noel_titre_page} » répète le vœu de nouvel an (couverture et bloc « ${R.noel_nouvel_an} · ${R.noel_bonne_annee} »). Nouveau texte : « ${DEFAUT.noel_titre_page} ».`]);
    if (plein(R.noel_voeux_mg) && sansPoint(R.noel_voeux_mg) === sansPoint(R.noel_malgache)) L.push(["noel_voeux_mg", `La phrase en malgache « ${sansPoint(R.noel_voeux_mg)} » est déjà sur la couverture. Nouveau texte de l’intérieur : vide (ou une autre phrase, écrite par un locuteur).`]);
    return L;
  }
  async function adminRender() {
    const e = $("#adm-fetes");
    if (!e) return;
    e.innerHTML = '<p class="text-muted">Chargement…</p>';
    await lire();
    F = fetesPreparer(F);
    const suite = F.fetes_auto === "non" ? null : patronaleSuivante(F, jourFetes());
    e.innerHTML = `<div class="flex flex-col gap-5 max-w-5xl">
  <div><h2 class="h2">✨ Fêtes</h2><p class="text-sm text-muted">L’onglet « Fêtes » du site : la carte de vœux de Noël et la fête patronale. Un champ laissé vide n’apparaît pas sur le site. Citations bibliques en français : Bible de Jérusalem.</p></div>
  <div class="cadre-info text-sm" id="fnAuto"><p>${esc(fetesEtat(F))}</p>${suite ? `<p class="mt-2"><button type="button" class="btn btn-ghost btn-sm" id="fnSuite">📅 Préparer l’édition suivante (${suite.annee})</button></p>` : ""}</div>
  <details class="bg-surface border border-line rounded-lg p-4"><summary class="font-semibold cursor-pointer">📖 Mode d’emploi pour les responsables (chaque année)</summary>
    <ol class="text-sm mt-3" style="list-style:decimal;padding-left:1.3rem;line-height:1.6">
      <li><b>Nouvelle année</b> : rien à faire. Noël paraît seul du 1er dimanche de l’Avent au Baptême du Seigneur, avec les bonnes années ; il se cache le reste de l’année. Relisez les textes avant l’Avent. Pour tout régler à la main : « Mise à jour automatique » sur Non, puis « 📅 Passer à l’année suivante ».</li>
      <li><b>Choisir le modèle</b> : « Modèle de la carte » (Sainte Thérèse, Nuit de Bethléem, Vitrail, Icône dorée, Malagasy, Enluminure, Mosaïque, Brocart, Carte bancaire debout ou couchée, marial, Roses et houx), puis « Couleurs » (Marevaka, Rouge royal, Vert sapin, Bleu marial ou Douces). L’aperçu change aussitôt.</li>
      <li><b>Choisir les images</b> : le tableau de la Nativité, la photo du médaillon et la photo du dos peuvent être remplacés par une image de l’ordinateur ou du téléphone (« 📷 Choisir une image… »). N’utilisez que des images libres de droits (œuvres anciennes du domaine public, photos du Séminaire). Indiquez le peintre et l’œuvre dans « Légende sous le tableau ».</li>
      <li><b>Choisir le décor</b> : anges, guirlandes, ornements dorés et feux d’artifice se montrent ou se cachent un par un.</li>
      <li><b>Les textes</b> : versets en français tirés de la <b>Bible de Jérusalem</b> uniquement ; faites relire le verset et les lignes en malgache par un locuteur, à partir du Baiboly utilisé au Séminaire. <b>⚠️ Le verset malgache (Lk 2, 14) n’a pas encore été relu : ne lancez aucun tirage avant cette relecture.</b> Les références s’écrivent comme dans la Bible de Jérusalem (« Lc 2, 14 », « Mt 1, 23 ») : la carte les garde telles quelles.</li>
      <li><b>Enregistrer</b> : « Enregistrer les réglages ». L’onglet Fêtes du site est aussitôt à jour, sans nouvelle version du site.</li>
      <li><b>Imprimer la carte</b> : « 🖨 Imprimer (A4, 2 cartes) ». <b>Toujours un essai sur papier ordinaire d’abord</b>, pour vérifier que le recto et le verso coïncident. Puis papier de 250 à 300 g, mat ou satiné. Dans la fenêtre d’impression : <b>Marges : aucune</b>, <b>Échelle : 100 %</b> (ou « Taille réelle », jamais « Ajuster à la page »), <b>recto-verso en retournant sur le bord long</b> (pour la carte couchée, certaines imprimantes demandent « bord court » : l’essai le dira). La carte s’imprime <b>bord à bord</b> : dans les options de l’imprimante, choisir l’impression <b>sans marges</b> (« sans bordure »). Une seule coupe : au milieu de la feuille, là où les deux cartes se touchent (à 148,5 mm). Puis plier chaque carte en deux, là où les deux faces se touchent (carte fermée : 105 × 148,5 mm, format A6 ; couchée : 148,5 × 105 mm). Une imprimante qui n’imprime pas jusqu’au bord laisse un mince blanc sur le pourtour. Pour une imprimante de bureau, choisissez « Encre : Économie d’encre » (fonds blancs) ; gardez « Complète » pour un imprimeur.</li>
      <li><b>Imprimer les enveloppes</b> : « ✉ Imprimer l’enveloppe (C6) », sur enveloppes C6 (114 × 162 mm), avec « Marges : aucune » et « Échelle : 100 % ». Le dessin garde 5 mm de blanc sur les bords. Faites d’abord un essai sur papier ordinaire.</li>
      <li><b>Envoyer et afficher</b> (cadre « 📤 Envoyer et afficher la carte ») : « 📱 Partager (WhatsApp…) » sur le téléphone ; « Statut WhatsApp » ; « Affiche A4 (ou A3) » pour le panneau ; « Image pour écran » pour la télévision ou le projecteur ; pour l’e-mail, télécharger l’image, « Préparer l’e-mail », puis joindre l’image.</li>
      <li><b>Invitation à la fête patronale</b> (dernier dimanche d’octobre) : même carte que Noël, avec son propre contenu, dans le groupe « Fête patronale · l’invitation ». Remplir la date, l’heure, le lieu et le programme, choisir les couleurs et l’image, puis regarder l’« Aperçu de l’invitation ». Mettre « Montrer l’invitation » sur Oui quand tout est confirmé, <b>avant d’envoyer les cartes</b> : le bouton « Répondre à l’invitation » ne paraît sur le site qu’à ce moment-là (le lien de l’email, lui, marche toujours). Imprimer et envoyer comme la carte de Noël.</li>
      <li><b>Après la fête patronale</b> : dès le lendemain, la page annonce seule l’édition suivante (dernier dimanche d’octobre), « programme à venir ». Quand le programme est prêt : « 📅 Préparer l’édition suivante », relisez l’heure, le lieu et le programme, puis enregistrez.</li>
    </ol>
  </details>
  ${repetitions(F).length ? `<div class="cadre-info text-sm" id="fnRepet"><p><b>Carte de Noël : des textes se répètent.</b> Les textes d’origine ont changé (version 837), mais les réglages enregistrés gardent les anciens :</p><ul style="list-style:disc;padding-left:1.2rem;margin:.4rem 0">${repetitions(F).map(([, m]) => `<li>${esc(m)}</li>`).join("")}</ul><p>Rien n’est changé sans vous : <button type="button" class="btn btn-ghost btn-sm" id="fnRepetOk">Mettre les nouveaux textes dans le formulaire</button>, relisez l’aperçu, puis « Enregistrer les réglages ».</p></div>` : ""}
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
    <details class="bg-surface border border-line rounded-lg p-4" open><summary class="font-semibold cursor-pointer">⚙️ Réglages (tout est modifiable)</summary>
      ${CHAMPS.map(([titre, liste]) => `<p class="eyebrow mt-4 mb-2">${esc(titre)}</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${liste.map((c) => champ(c, F)).join("")}</div>`).join("")}
      <div class="flex flex-wrap gap-2 mt-4"><button type="button" class="btn btn-sm" id="fnSauver">Enregistrer les réglages</button><button type="button" class="btn btn-ghost btn-sm" id="fnAnnee">📅 Passer à l’année suivante</button><button type="button" class="btn btn-ghost btn-sm" id="fnOrigine">↺ Reprendre les textes d’origine</button></div>
      <p class="text-sm mt-2" id="fnMsg" role="status"></p>
    </details>
    <div><p class="eyebrow mb-2">Aperçu de la carte (mis à jour pendant la saisie)</p><div id="fnApercu"></div>
      <div class="flex flex-wrap gap-2 mt-3"><button type="button" class="btn btn-ghost btn-sm" id="fnPrint">🖨 Imprimer (A4, 2 cartes)</button><button type="button" class="btn btn-ghost btn-sm" id="fnEnv">✉ Imprimer l’enveloppe (C6)</button><button type="button" class="btn btn-ghost btn-sm" id="fnVoir">Voir l’onglet Fêtes →</button></div>${CONSEIL_IMPR}${boutonsDiffuser(true)}
      <p class="eyebrow mt-8 mb-2">Aperçu de l’invitation à la fête patronale</p><div id="fnApercuF" data-fn-quoi="fete"></div>
      <div class="flex flex-wrap gap-2 mt-3"><button type="button" class="btn btn-ghost btn-sm" id="fnPrintF">🖨 Imprimer l’invitation (A4, 2 cartes)</button><button type="button" class="btn btn-ghost btn-sm" id="fnEnvF">✉ Imprimer l’enveloppe (C6)</button></div>${CONSEIL_IMPR}${boutonsDiffuser(true, true)}</div>
  </div>
  ${destAcces() ? destBloc() : ""}
</div>`;
    const lireForm = () => { const R = { ...F }; e.querySelectorAll("[data-fn]").forEach((x) => { R[x.dataset.fn] = x.value; }); return R; };
    let t = null;
    const apercu = () => { const R = lireForm(), z = $("#fnApercu"), zf = $("#fnApercuF"); z.innerHTML = vitrine(R, "Aperçu de la carte"); remplir(z, R); zf.innerHTML = vitrine(mapFete(R), "Aperçu de l’invitation"); remplir(zf, R); };
    apercu();
    e.querySelectorAll("[data-fn]").forEach((x) => x.addEventListener("input", () => { clearTimeout(t); t = setTimeout(apercu, 250); $("#fnMsg").textContent = "Modifications non enregistrées."; }));
    const majImage = (k, v) => {
      const x = e.querySelector(`[data-fn="${k}"]`), im = e.querySelector(`[data-fn-img="${k}"]`), ch = e.querySelector(`[data-fn-choisir="${k}"]`), rt = e.querySelector(`[data-fn-retirer="${k}"]`);
      if (x) x.value = v;
      if (im) { im.src = v; im.style.display = v ? "" : "none"; }
      if (ch) ch.textContent = v ? "📷 Changer une image…" : "📷 Choisir une image…";
      if (rt) rt.hidden = !v;
      apercu();
      $("#fnMsg").textContent = "Modifications non enregistrées.";
    };
    e.querySelectorAll("[data-fn-choisir]").forEach((b) => b.onclick = () => {
      const k = b.dataset.fnChoisir, f = document.createElement("input");
      f.type = "file"; f.accept = "image/*";
      f.onchange = () => {
        const fi = f.files && f.files[0];
        if (!fi) return;
        const lr = new FileReader();
        lr.onload = () => {
          const g = new Image();
          g.onload = () => {
            const m = Math.min(1, 1200 / Math.max(g.naturalWidth, g.naturalHeight)), c = document.createElement("canvas");
            c.width = Math.round(g.naturalWidth * m); c.height = Math.round(g.naturalHeight * m);
            c.getContext("2d").drawImage(g, 0, 0, c.width, c.height);
            if (Math.max(g.naturalWidth, g.naturalHeight) < 700) toast("Image petite", "Elle risque d’être floue à l’impression.", "warn");
            majImage(k, c.toDataURL("image/jpeg", 0.82));
          };
          g.onerror = () => toast("Image illisible", "Choisissez une image JPEG ou PNG.", "bad");
          g.src = lr.result;
        };
        lr.readAsDataURL(fi);
      };
      f.click();
    });
    e.querySelectorAll("[data-fn-retirer]").forEach((b) => b.onclick = () => majImage(b.dataset.fnRetirer, ""));
    if ($("#fnSuite")) $("#fnSuite").onclick = () => {
      const mettre = (k, v) => { const x = e.querySelector(`[data-fn="${k}"]`); if (x) x.value = v; };
      mettre("fp_titre", suite.titre); mettre("fp_date", suite.date); mettre("fp_carte", "non");
      apercu();
      $("#fnMsg").textContent = `Édition ${suite.annee} préparée : relisez l’heure, le lieu, le programme et l’invitation, puis « Enregistrer les réglages ».`;
    };
    $("#fnAnnee").onclick = () => {
      if (lireForm().fetes_auto !== "non") { $("#fnMsg").textContent = "Inutile : la mise à jour automatique avance déjà les années."; return; }
      let n = 0;
      e.querySelectorAll("[data-fn]").forEach((x) => {
        if (!/^noel_/.test(x.dataset.fn) || /^noel_img_/.test(x.dataset.fn) || x.tagName === "SELECT" || x.type === "color" || x.type === "hidden") return;
        const v = x.value.replace(/\b(20\d\d)\b/g, (a) => { n++; return String(Number(a) + 1); });
        x.value = v;
      });
      apercu();
      $("#fnMsg").textContent = n ? `${n} année(s) avancée(s) d’un an : relisez les textes, puis « Enregistrer les réglages ».` : "Aucune année trouvée dans les textes de Noël.";
    };
    const bRep = $("#fnRepetOk");
    if (bRep) bRep.onclick = () => {
      repetitions(lireForm()).forEach(([k]) => { const x = e.querySelector(`[data-fn="${k}"]`); if (x) x.value = DEFAUT[k]; });
      apercu();
      $("#fnRepet").innerHTML = "<p>Nouveaux textes mis dans le formulaire : relisez l’aperçu, puis cliquez sur « Enregistrer les réglages ».</p>";
      $("#fnMsg").textContent = "Modifications non enregistrées.";
    };
    $("#fnOrigine").onclick = () => {
      e.querySelectorAll("[data-fn]").forEach((x) => { x.value = DEFAUT[x.dataset.fn] == null ? "" : DEFAUT[x.dataset.fn]; });
      e.querySelectorAll("[data-fn-img]").forEach((k) => majImage(k.dataset.fnImg, ""));
      apercu();
      $("#fnMsg").textContent = "Textes d’origine remis : cliquez sur « Enregistrer les réglages » pour les garder.";
    };
    $("#fnPrint").onclick = () => imprimer(lireForm());
    $("#fnEnv").onclick = () => imprimerEnveloppe(lireForm());
    $("#fnPrintF").onclick = () => imprimer(mapFete(lireForm()));
    $("#fnEnvF").onclick = () => imprimerEnveloppe(mapFete(lireForm()));
    $("#fnVoir").onclick = () => showTab("fetes");
    brancherDiffuser(e, lireForm);
    destBrancher(e, lireForm);
    $("#fnSauver").onclick = async () => {
      const R = lireForm();
      ["noel_or", "noel_fond"].forEach((k) => { R[k] = couleur(R[k], DEFAUT[k]); });
      const b = $("#fnSauver");
      b.disabled = true;
      const { error } = await sb.from("reglages").upsert({ cle: "fetes", valeur: R, modifie_le: new Date().toISOString() });
      b.disabled = false;
      if (error) { $("#fnMsg").textContent = ""; toast("Non enregistré", errText(error), "bad"); return; }
      F = { ...DEFAUT, ...R };
      const et = $("#fnAuto p"); if (et) et.textContent = fetesEtat(F); const bs = $("#fnSuite"); if (bs) bs.hidden = !(F.fetes_auto !== "non" && patronaleSuivante(F, jourFetes()));
      $("#fnMsg").textContent = "Enregistré : l’onglet Fêtes est à jour.";
      toast("Enregistré", "Réglages des fêtes");
    };
  }


  /* ---------- v889 : destinataires des fêtes et enveloppes au nom (partie A, SQL 278) ----------
     Données personnelles : la table fetes_destinataires n’est lue que par le Père Préfet et le secrétariat (règles de la base).
     L’identifiant (N-2026-0001, F-2027-0001) est donné par la base, dans l’ordre de la liste, et jamais réutilisé. */
  const DEST_FORMULES = ["Son Excellence Monseigneur", "Révérend Père", "Révérende Sœur", "Révérende Mère", "Frère", "Monsieur", "Madame", "Monsieur et Madame"];
  const DEST_GROUPES = [["eveques", "Évêques et diocèses"], ["congregations", "Congrégations"], ["bienfaiteurs", "Bienfaiteurs"], ["professeurs", "Professeurs"], ["familles", "Familles"], ["paroisses", "Paroisses"], ["autres", "Autres"]];
  const DEST = { fete: "noel", annee: 0, liste: [], ok: true, apercu: null };
  const destGroupe = (g) => (DEST_GROUPES.find((x) => x[0] === g) || DEST_GROUPES[6])[1];
  const destNom = (d) => [d.formule, d.prenoms, String(d.nom || "").toUpperCase()].filter((x) => String(x || "").trim()).join(" ");
  const destCle = (d) => sans(`${d.nom || ""} ${d.prenoms || ""}`).replace(/[^a-z0-9]+/g, " ").trim();
  function destAcces() { const p = state.profil || {}, r = (x) => p.role === x || (typeof aRole == "function" && aRole(x)); return !!(p.type === "enseignant" && (r("prefet") || r("secretariat"))); }
  /* le nom sur la ligne « À » (y = 60), réduit s’il est trop long ; fonction ou adresse sur les lignes suivantes ; identifiant en bas à droite */
  function destSvg(D) {
    /* largeur estimée d’un texte (mm), un peu large exprès : capitales plus larges que les minuscules, police de secours */
    const L = 79, larg = (t, fs) => [...t].reduce((a, c) => a + (/[A-ZÀ-Ý0-9MW]/.test(c) ? .74 : /[ .,’\-ilj]/.test(c) ? .3 : .52), 0) * fs, place = (t, fs) => Math.min(fs, fs * L / Math.max(1, larg(t, fs)));
    const nom = destNom(D), deb = [D.formule, D.prenoms].filter((x) => String(x || "").trim()).join(" "), NOM = String(D.nom || "").toUpperCase();
    /* le nom tient sur la ligne « À » ; sinon formule et prénoms sur la première ligne, NOM sur la deuxième */
    let L1 = place(nom, 5) >= 3.8 ? [nom] : [deb, NOM];
    const lignes = L1.concat([D.ligne1, D.ligne2].map((x) => String(x || "").trim()).filter(Boolean)).slice(0, 4);
    const ligne = (t, y, fs) => {
      const f = Math.max(3, place(t, fs)), trop = larg(t, f) > L;
      return `<text x="69" y="${y - 1.4}" font-family="Cormorant Garamond, Georgia, serif" font-size="${f.toFixed(2)}" fill="#2B2B2B"${trop ? ` textLength="${L}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(t)}</text>`;
    };
    return `<g data-dest="${esc(D.identifiant || "")}">${lignes.map((t, i) => ligne(t, [60, 72, 84, 96][i], i < L1.length ? 5 : 4.4)).join("")}${D.identifiant ? `<text x="148" y="107.5" text-anchor="end" font-family="Arial, sans-serif" font-size="2.3" fill="#777">${esc(D.identifiant)}</text>` : ""}</g>`;
  }
  function imprimerEnveloppes(R, liste) {
    if (!liste.length) { toast("Aucune enveloppe", "La liste choisie est vide.", "warn"); return; }
    try { skPolices(); } catch (e) {}
    const k = .91, w = 162 * k, h = 114 * k;
    printPages(`<style>@page{size:162mm 114mm;margin:0}#printArea>.fn-p:last-child{break-after:auto!important}</style>${liste.map((D) => feuilleFn(162, 114, [{ x: (162 - w) / 2, y: (114 - h) / 2, w, h, html: reduite(enveloppeT(R, D), 162, 114, k) }], false)).join("")}`);
  }
  function destAnneeDefaut(R, fete) {
    const m = String(fete === "noel" ? R.noel_annee || "" : R.fp_date || R.fp_titre || "").match(/20\d\d/);
    return m ? Number(m[0]) : new Date().getFullYear();
  }
  async function destCharger() {
    const { data, error } = await sb.from("fetes_destinataires").select("*").eq("fete", DEST.fete).eq("annee", DEST.annee).order("numero");
    DEST.ok = !error;
    DEST.erreur = error;
    DEST.liste = error ? [] : data || [];
  }
  /* collage depuis Excel : une ligne par personne, colonnes séparées par des tabulations (ou des points-virgules) :
     formule, nom, prénoms, ligne 1, ligne 2, groupe, email (facultatif, v938) */
  const DEST_ABREV = { "mgr": "Son Excellence Monseigneur", "monseigneur": "Son Excellence Monseigneur", "s e": "Son Excellence Monseigneur", "son excellence": "Son Excellence Monseigneur",
    "p": "Révérend Père", "pere": "Révérend Père", "r p": "Révérend Père", "rp": "Révérend Père", "reverend pere": "Révérend Père",
    "sr": "Révérende Sœur", "soeur": "Révérende Sœur", "reverende soeur": "Révérende Sœur", "mere": "Révérende Mère", "reverende mere": "Révérende Mère",
    "fr": "Frère", "frere": "Frère", "m": "Monsieur", "mr": "Monsieur", "monsieur": "Monsieur", "mme": "Madame", "madame": "Madame",
    "m et mme": "Monsieur et Madame", "monsieur et madame": "Monsieur et Madame", "m mme": "Monsieur et Madame" };
  const destNorm = (x) => sans(String(x || "")).replace(/[^a-z0-9]+/g, " ").trim();
  function destFormule(x) { const n = destNorm(x); return DEST_FORMULES.find((f) => destNorm(f) === n) || DEST_ABREV[n] || null; }
  function destGroupeDe(x) { const n = destNorm(x); if (!n) return "autres"; const g = DEST_GROUPES.find(([k, l]) => k === n || destNorm(l) === n || destNorm(l).startsWith(n)); return g ? g[0] : null; }
  function destLireCollage(t) {
    const bons = [], refus = [];
    String(t || "").split(/\r?\n/).forEach((l, i) => {
      if (!l.trim()) return;
      const c = (l.includes("\t") ? l.split("\t") : l.split(";")).map((x) => x.trim());
      const f = destFormule(c[0]), g = destGroupeDe(c[5]);
      if (!f) return refus.push(`ligne ${i + 1} : formule « ${c[0] || "vide"} » inconnue`);
      if (!c[1]) return refus.push(`ligne ${i + 1} : nom vide`);
      if (g == null) return refus.push(`ligne ${i + 1} : groupe « ${c[5]} » inconnu`);
      const em = String(c[6] || "").trim();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return refus.push(`ligne ${i + 1} : email « ${em} » non valable`);
      bons.push({ formule: f, nom: c[1].slice(0, 120), prenoms: (c[2] || "").slice(0, 120), ligne1: (c[3] || "").slice(0, 120), ligne2: (c[4] || "").slice(0, 120), groupe: g, ...(em ? { email: em.slice(0, 160) } : {}) });
    });
    return { bons, refus };
  }
  async function destAjouter(rangs, msg) {
    const deja = new Set(DEST.liste.map(destCle)), vus = new Set(), doubles = [];
    rangs.forEach((d) => { const k = destCle(d); if (deja.has(k) || vus.has(k)) doubles.push(destNom(d)); vus.add(k); });
    let garder = rangs;
    if (doubles.length) {
      const oui = confirm(`Doublon possible (${doubles.length}) : ${doubles.slice(0, 8).join(" ; ")}${doubles.length > 8 ? "…" : ""}\n\nOK : les ajouter quand même. Annuler : les laisser de côté.`);
      if (!oui) { const d2 = new Set(DEST.liste.map(destCle)); garder = rangs.filter((d) => { const k = destCle(d); if (d2.has(k)) return false; d2.add(k); return true; }); }
    }
    if (!garder.length) { msg("Rien à ajouter."); return 0; }
    const { error } = await sb.from("fetes_destinataires").insert(garder.map((d) => ({ ...d, fete: DEST.fete, annee: DEST.annee })));
    if (error) { msg(""); toast("Non ajouté", /fetes_destinataires|schema cache|relation/i.test(error.message || "") ? "Exécutez d’abord 278_fetes_destinataires.sql dans Supabase." : errText(error), "bad"); return 0; }
    await destCharger();
    msg(`${garder.length} destinataire(s) ajouté(s), avec leur numéro.`);
    return garder.length;
  }
  function destOptions(liste, v) { return liste.map((x) => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`; }).join(""); }
  function destHtml(R) {
    if (!DEST.ok) return `<p class="text-sm" style="color:var(--bad)">${/fetes_destinataires|schema cache|relation|42P01/i.test(String(DEST.erreur && (DEST.erreur.message || DEST.erreur.code) || "")) ? "Exécutez d’abord 278_fetes_destinataires.sql dans Supabase, puis rechargez la page." : "Liste indisponible : " + esc(errText(DEST.erreur))}</p>`;
    const L = DEST.liste, gr = [...new Set(L.map((d) => d.groupe))];
    return `<p class="text-sm mb-2"><b>${L.length}</b> destinataire(s) · ${L.filter((d) => d.remis_le).length} remis ou envoyé(s).</p>${destBHtml(L)}
      <div class="flex flex-wrap gap-2 mb-3"><button type="button" class="btn btn-sm" data-dest-tout>✉ Imprimer toutes les enveloppes (${L.length})</button>
        ${gr.length > 1 ? `<label class="text-sm flex items-center gap-1">Un groupe : <select class="field py-1" data-dest-gsel>${gr.map((g) => `<option value="${esc(g)}">${esc(destGroupe(g))} (${L.filter((d) => d.groupe === g).length})</option>`).join("")}</select></label><button type="button" class="btn btn-ghost btn-sm" data-dest-groupe>✉ Imprimer ce groupe</button>` : ""}
        <button type="button" class="btn btn-ghost btn-sm" data-dest-vierge>✉ Enveloppe vierge</button></div>
      <div class="overflow-x-auto"><table class="text-sm"><thead><tr><th>N°</th><th>Destinataire</th><th>Groupe</th><th>Remise</th><th><span class="vh-in">Actions</span></th></tr></thead><tbody>
      ${L.map((d) => `<tr data-dest-id="${d.id}"><td class="font-mono text-xs whitespace-nowrap">${esc(d.identifiant)}</td><td><b>${esc(destNom(d))}</b>${d.ligne1 || d.ligne2 ? `<span class="block text-xs text-muted">${esc([d.ligne1, d.ligne2].filter(Boolean).join(" · "))}</span>` : ""}${destBLigne(d)}</td><td class="text-xs">${esc(destGroupe(d.groupe))}</td>
        <td><label class="text-xs flex items-center gap-1"><input type="checkbox" data-dest-remis${d.remis_le ? " checked" : ""}> ${d.remis_le ? esc(new Date(d.remis_le).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })) : "non"}</label></td>
        <td class="whitespace-nowrap"><button type="button" class="linkbtn text-xs" data-dest-voir>👁 Aperçu</button> · <button type="button" class="linkbtn text-xs" data-dest-un>✉ Imprimer</button>${DEST.carte ? ' · <button type="button" class="linkbtn text-xs" data-dest-carte>🖨 Carte au nom</button>' : ""} · <button type="button" class="linkbtn text-xs" data-dest-email>✎ Email</button> · <button type="button" class="linkbtn text-xs" data-dest-retirer style="color:var(--bad)">Retirer</button></td></tr>`).join("") || '<tr><td colspan="5" class="text-muted text-center py-4">Aucun destinataire pour cette fête.</td></tr>'}
      </tbody></table></div>`;
  }
  async function destRender(R) {
    const z = $("#fnDestCorps");
    if (!z) return;
    if (!DEST.annee) DEST.annee = destAnneeDefaut(R, DEST.fete);
    z.innerHTML = '<p class="text-muted text-sm">Chargement…</p>';
    await destCharger();
    z.innerHTML = destHtml(R);
    const ap = $("#fnDestApercu"), voir = (D) => { DEST.apercu = D; if (ap) ap.innerHTML = `<p class="eyebrow mb-1">Aperçu de l’enveloppe ${esc(D.identifiant || "")}</p>${reduite(enveloppeT(R, D), 162, 114, .6)}`; };
    if (DEST.liste.length) voir(DEST.liste.find((d) => DEST.apercu && d.id === DEST.apercu.id) || DEST.liste[0]); else if (ap) ap.innerHTML = "";
    const ligne = (b) => DEST.liste.find((d) => String(d.id) === b.closest("[data-dest-id]").dataset.destId);
    z.querySelectorAll("[data-dest-voir]").forEach((b) => b.onclick = () => voir(ligne(b)));
    z.querySelectorAll("[data-dest-un]").forEach((b) => b.onclick = () => imprimerEnveloppes(R, [ligne(b)]));
    z.querySelectorAll("[data-dest-carte]").forEach((b) => b.onclick = () => { const C2 = carteAuNom(R, ligne(b)); imprimer(DEST.fete === "noel" ? C2 : mapFete(C2)); });
    const t = z.querySelector("[data-dest-tout]"); if (t) t.onclick = () => imprimerEnveloppes(R, DEST.liste);
    const g = z.querySelector("[data-dest-groupe]"); if (g) g.onclick = () => imprimerEnveloppes(R, DEST.liste.filter((d) => d.groupe === z.querySelector("[data-dest-gsel]").value));
    const v = z.querySelector("[data-dest-vierge]"); if (v) v.onclick = () => imprimerEnveloppe(R);
    z.querySelectorAll("[data-dest-retirer]").forEach((b) => b.onclick = async () => {
      const d = ligne(b);
      if (!confirm(`Retirer ${destNom(d)} (${d.identifiant}) de la liste ? Ses données sont effacées ; le numéro ${d.identifiant} ne sera pas redonné.`)) return;
      const { error } = await sb.from("fetes_destinataires").delete().eq("id", d.id);
      if (error) { toast("Non retiré", errText(error), "bad"); return; }
      toast("Retiré", `${d.identifiant} : données effacées.`);
      destRender(R);
    });
    destBBrancher(z, R, ligne);
    z.querySelectorAll("[data-dest-remis]").forEach((c) => c.onchange = async () => {
      const d = ligne(c), { error } = await sb.from("fetes_destinataires").update({ remis_le: c.checked ? new Date().toISOString() : null }).eq("id", d.id);
      if (error) { toast("Non enregistré", errText(error), "bad"); c.checked = !c.checked; return; }
      destRender(R);
    });
  }
  function destBloc() {
    return `<details class="bg-surface border border-line rounded-lg p-4" id="fnDest"><summary class="font-semibold cursor-pointer">✉ Destinataires et enveloppes au nom (Préfet et secrétariat)</summary>
      <p class="text-sm text-muted mt-2">Une liste par fête. Chaque destinataire reçoit un numéro (N-2026-0001 pour Noël, F-2027-0001 pour la fête patronale), dans l’ordre de la liste ; un numéro n’est jamais redonné, même si la ligne est retirée. L’enveloppe porte le nom sur la ligne « À », la fonction ou l’adresse dessous si elles sont saisies, et le numéro en petit en bas à droite. Ces données personnelles ne sont vues que par le Père Préfet et le secrétariat.</p>
      <div class="flex flex-wrap gap-3 items-end mt-3"><label class="text-sm"><span class="block text-muted">Fête</span><select class="field py-1" id="fnDestFete"><option value="noel">Noël</option><option value="patronale">Fête patronale</option></select></label>
        <label class="text-sm"><span class="block text-muted">Année</span><input type="number" class="field py-1" id="fnDestAnnee" style="max-width:7rem" min="2020" max="2100"></label>
        <button type="button" class="btn btn-ghost btn-sm" id="fnDestReprendre">↺ Reprendre la liste de l’année précédente</button></div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4 items-start"><div id="fnDestCorps"></div><div id="fnDestApercu"></div></div>
      <details class="mt-4 border border-line rounded-lg p-3"><summary class="font-semibold cursor-pointer text-sm">➕ Ajouter un destinataire</summary>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
          <label class="text-sm"><span class="block text-muted">Formule</span><select class="field" id="fnDestFormule">${destOptions(DEST_FORMULES, "Révérend Père")}</select></label>
          <label class="text-sm"><span class="block text-muted">Groupe</span><select class="field" id="fnDestGroupe">${destOptions(DEST_GROUPES, "autres")}</select></label>
          <label class="text-sm"><span class="block text-muted">Nom</span><input class="field" id="fnDestNom" maxlength="120"></label>
          <label class="text-sm"><span class="block text-muted">Prénoms</span><input class="field" id="fnDestPrenoms" maxlength="120"></label>
          <label class="text-sm"><span class="block text-muted">Fonction ou adresse, ligne 1 (facultatif)</span><input class="field" id="fnDestL1" maxlength="120"></label>
          <label class="text-sm"><span class="block text-muted">Ligne 2 (facultatif)</span><input class="field" id="fnDestL2" maxlength="120"></label></div>
        <button type="button" class="btn btn-sm mt-2" id="fnDestAjouter">Ajouter</button></details>
      <details class="mt-3 border border-line rounded-lg p-3"><summary class="font-semibold cursor-pointer text-sm">📋 Coller une liste depuis Excel</summary>
        <p class="text-xs text-muted mt-2">Une ligne par personne, dans cet ordre : formule, nom, prénoms, fonction ou adresse (ligne 1), ligne 2, groupe. Formules comprises : celles de la liste, et Mgr, P., R.P., Sr, Fr, M., Mme, M. et Mme. Groupe : évêques, congrégations, bienfaiteurs, professeurs, familles, paroisses ou autres (vide : autres).</p>
        <textarea class="field mt-2" id="fnDestColle" rows="5" style="width:100%;font-family:monospace;font-size:12px"></textarea>
        <button type="button" class="btn btn-sm mt-2" id="fnDestColler">Ajouter la liste collée</button></details>
      ${destBloc2()}
      <p class="text-sm mt-2" id="fnDestMsg" role="status"></p></details>`;
  }
  function destBrancher(e, lireForm) {
    const b = e.querySelector("#fnDest");
    if (!b) return;
    const msg = (t) => { const m = $("#fnDestMsg"); if (m) m.textContent = t; };
    const R = () => lireForm(), fete = $("#fnDestFete"), an = $("#fnDestAnnee");
    const regler = () => { DEST.fete = fete.value; DEST.annee = Number(an.value) || destAnneeDefaut(R(), DEST.fete); an.value = DEST.annee; };
    fete.value = DEST.fete;
    an.value = DEST.annee || destAnneeDefaut(R(), DEST.fete);
    b.addEventListener("toggle", () => { if (b.open) { regler(); destRender(R()); } });
    fete.onchange = () => { DEST.annee = 0; an.value = destAnneeDefaut(R(), fete.value); regler(); destRender(R()); };
    an.onchange = () => { regler(); destRender(R()); };
    $("#fnDestAjouter").onclick = async () => {
      const d = { formule: $("#fnDestFormule").value, nom: $("#fnDestNom").value.trim(), prenoms: $("#fnDestPrenoms").value.trim(), ligne1: $("#fnDestL1").value.trim(), ligne2: $("#fnDestL2").value.trim(), groupe: $("#fnDestGroupe").value };
      if (!d.nom) { toast("Nom manquant", "Écrivez au moins le nom.", "warn"); return; }
      regler();
      if (await destAjouter([d], msg)) { ["#fnDestNom", "#fnDestPrenoms", "#fnDestL1", "#fnDestL2"].forEach((s) => { $(s).value = ""; }); destRender(R()); }
    };
    $("#fnDestColler").onclick = async () => {
      regler();
      const { bons, refus } = destLireCollage($("#fnDestColle").value);
      if (refus.length) toast(`${refus.length} ligne(s) non comprise(s)`, refus.slice(0, 4).join(" · "), "warn");
      if (!bons.length) { msg(refus.length ? "Aucune ligne comprise : corrigez la liste et recollez-la." : "Rien à ajouter."); return; }
      if (await destAjouter(bons, msg)) { $("#fnDestColle").value = ""; destRender(R()); }
    };
    $("#fnDestReprendre").onclick = async () => {
      regler();
      const { data, error } = await sb.from("fetes_destinataires").select("formule, nom, prenoms, ligne1, ligne2, groupe, numero").eq("fete", DEST.fete).eq("annee", DEST.annee - 1).order("numero");
      if (error) { toast("Liste indisponible", errText(error), "bad"); return; }
      if (!(data || []).length) { msg(`Aucune liste pour ${DEST.fete === "noel" ? "Noël" : "la fête patronale"} ${DEST.annee - 1}.`); return; }
      if (await destAjouter(data.map(({ numero, ...d }) => d), msg)) destRender(R());
    };

    destBrancher2(R);
  }

  /* ---------- v890 : nom dans la carte (option), étiquettes d’adresse A4, liste de contrôle ---------- */
  const destSalut = (d) => `${[d.formule, String(d.prenoms || "").trim() || String(d.nom || "").toUpperCase()].filter(Boolean).join(" ")},`;
  /* la ligne d’adresse est le premier paragraphe du texte de l’intérieur (les vœux, ou le texte de l’invitation) */
  const carteAuNom = (R, d) => ({ ...R, noel_voeux: `${destSalut(d)}\n\n${R.noel_voeux || ""}`.trim(), fp_invitation: plein(R.fp_invitation) ? `${destSalut(d)}\n\n${R.fp_invitation}${d.code ? `\n\nPour répondre : ${location.host || "gstf-faliarivo.ovh"}, code ${codeLisible(d.code)}` : ""}` : R.fp_invitation });
  const ETIQ_DEF = { col: 3, lig: 8, l: 70, h: 37, haut: 0, gauche: 0, ecH: 0, ecV: 0 };
  function etiqReglages() { try { return { ...ETIQ_DEF, ...JSON.parse(localStorage.getItem("gstf-etiquettes") || "{}") }; } catch (e) { return { ...ETIQ_DEF }; } }
  function imprimerEtiquettes(liste, g) {
    if (!liste.length) { toast("Aucune étiquette", "La liste choisie est vide.", "warn"); return; }
    const n = g.col * g.lig, pages = [];
    for (let i = 0; i < liste.length; i += n) pages.push(liste.slice(i, i + n));
    const et = (d, k) => { const c = k % g.col, r = Math.floor(k / g.col), x = g.gauche + c * (g.l + g.ecH), y = g.haut + r * (g.h + g.ecV);
      return `<div style="position:absolute;left:${x}mm;top:${y}mm;width:${g.l}mm;height:${g.h}mm;padding:3mm 4mm;box-sizing:border-box;overflow:hidden;font-family:Georgia,serif;font-size:10pt;line-height:1.25;display:flex;flex-direction:column;justify-content:center">
        <div style="font-weight:700">${esc(destNom(d))}</div>${[d.ligne1, d.ligne2].filter(Boolean).map((x) => `<div>${esc(x)}</div>`).join("")}<div style="position:absolute;right:2mm;bottom:1.2mm;font:6pt Arial,sans-serif;color:#777">${esc(d.identifiant || "")}</div></div>`; };
    printPages(`<style>@page{size:210mm 297mm;margin:0}.etq-p{position:relative;width:210mm;height:297mm;break-after:page}.etq-p:last-child{break-after:auto}</style>${pages.map((p) => `<div class="etq-p">${p.map(et).join("")}</div>`).join("")}`);
  }
  function controleLignes() { return DEST.liste.map((d) => [d.identifiant, destNom(d), destGroupe(d.groupe), d.remis_le ? "☑ " + new Date(d.remis_le).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "☐"]); }
  const controleTitre = () => `Liste de contrôle des enveloppes · ${DEST.fete === "noel" ? "Noël" : "Fête patronale"} ${DEST.annee}`;
  function imprimerControle() {
    printPages(`<div style="font-family:Georgia,serif;padding:12mm"><h1 style="font-size:15pt;margin-bottom:2mm">${esc(controleTitre())}</h1><p style="font-size:9pt;color:#555;margin-bottom:4mm">Document interne du secrétariat. ${DEST.liste.length} destinataire(s), établi le ${esc(new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}.</p>
      <table style="width:100%;border-collapse:collapse;font-size:10pt"><thead><tr>${["N°", "Destinataire", "Groupe", "Remise ou envoyée"].map((x) => `<th style="border:1px solid #999;padding:4px;text-align:left;background:#F1E9EA">${x}</th>`).join("")}</tr></thead><tbody>${controleLignes().map((r) => `<tr>${r.map((c) => `<td style="border:1px solid #999;padding:4px">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
  }
  async function controleWord() {
    if (typeof cmWordDoc != "function" || typeof cmDocx != "function") { toast("Word indisponible", "Rechargez la page, puis réessayez.", "warn"); return; }
    const D = await cmDocx();
    if (!D) return;
    const doc = cmWordDoc(D, { titre: controleTitre(), lignes: [{ t: `Document interne du secrétariat. ${DEST.liste.length} destinataire(s).`, r: { italics: !0, size: 18, color: "555555" }, apres: 200 }],
      entetes: ["N°", "Destinataire", "Groupe", "Remise ou envoyée"], rangs: controleLignes(), largeurs: [1500, 4200, 1826, 1500] });
    telecharger(`GSTF_controle_enveloppes_${DEST.fete}_${DEST.annee}.docx`, await D.Packer.toBlob(doc));
    toast("Fichier Word prêt", "Regardez dans vos téléchargements.");
  }
  function destBloc2() {
    const g = etiqReglages(), n = (k, lab, max) => `<label class="text-xs"><span class="block text-muted">${lab}</span><input type="number" class="field py-1" data-etq="${k}" value="${g[k]}" min="0" max="${max}" step="0.5" style="max-width:6rem"></label>`;
    return `<div class="flex flex-wrap gap-2 mt-3"><button type="button" class="btn btn-ghost btn-sm" id="fnDestCtrl">🖨 Liste de contrôle</button><button type="button" class="btn btn-ghost btn-sm" id="fnDestCtrlW">📄 Liste de contrôle (Word)</button></div>
      <label class="flex items-center gap-2 text-sm mt-3"><input type="checkbox" id="fnDestCarte"> Écrire le nom dans la carte (une ligne en tête de l’intérieur, par exemple « Révérend Père Jean, »)</label>
      <details class="mt-3 border border-line rounded-lg p-3"><summary class="font-semibold cursor-pointer text-sm">🏷 Étiquettes d’adresse (planche A4)</summary>
        <p class="text-xs text-muted mt-2">Pour les imprimantes qui impriment mal sur une enveloppe. Les mesures sont en millimètres ; elles sont gardées sur cet appareil. Faites d’abord un essai sur papier ordinaire, posé sur la planche.</p>
        <div class="flex flex-wrap gap-2 mt-2">${n("col", "Colonnes", 6)}${n("lig", "Lignes", 14)}${n("l", "Largeur", 210)}${n("h", "Hauteur", 297)}${n("haut", "Marge du haut", 50)}${n("gauche", "Marge de gauche", 50)}${n("ecH", "Écart entre colonnes", 20)}${n("ecV", "Écart entre lignes", 20)}</div>
        <div class="flex flex-wrap gap-2 mt-2"><button type="button" class="btn btn-sm" id="fnEtqTout">🏷 Imprimer les étiquettes</button><button type="button" class="btn btn-ghost btn-sm" id="fnEtqDef">↺ Mesures d’origine (3 × 8, 70 × 37 mm)</button></div></details>`;
  }
  function destBrancher2(R) {
    const lireG = () => { const g = { ...ETIQ_DEF }; document.querySelectorAll("[data-etq]").forEach((x) => { const v = Number(String(x.value).replace(",", ".")); if (!isNaN(v)) g[x.dataset.etq] = v; }); g.col = Math.max(1, Math.round(g.col)); g.lig = Math.max(1, Math.round(g.lig)); try { localStorage.setItem("gstf-etiquettes", JSON.stringify(g)); } catch (e) {} return g; };
    const q = (s) => document.querySelector(s);
    q("#fnDestCtrl") && (q("#fnDestCtrl").onclick = () => imprimerControle());
    q("#fnDestCtrlW") && (q("#fnDestCtrlW").onclick = () => controleWord());
    q("#fnEtqTout") && (q("#fnEtqTout").onclick = () => imprimerEtiquettes(DEST.liste, lireG()));
    q("#fnEtqDef") && (q("#fnEtqDef").onclick = () => { document.querySelectorAll("[data-etq]").forEach((x) => { x.value = ETIQ_DEF[x.dataset.etq]; }); lireG(); });
    const c = q("#fnDestCarte");
    if (c) { c.checked = !!DEST.carte; c.onchange = () => { DEST.carte = c.checked; destRender(R()); }; }
  }

  window.FETES = { public: publicRender, admin: adminRender, DEFAUT, repondre: ouvrirReponse, invitation: (R) => faces(mapFete({ ...DEFAUT, ...(R || {}) })).concat([["Enveloppe", enveloppeT(mapFete({ ...DEFAUT, ...(R || {}) }))]]), faces: (R) => faces({ ...DEFAUT, ...(R || {}) }), enveloppe: (R, D) => enveloppeT({ ...DEFAUT, ...(R || {}) }, D), images: (R, f) => fichiers({ ...DEFAUT, ...(R || {}) }, f || "telephone") };
  window.__M_fetes = 1;
})();
