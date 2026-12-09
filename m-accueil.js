/* GSTF : morceau « accueil » (v683), chargé après app.js.
   Améliore la page d'accueil sans toucher au code qui la fabrique : si ce morceau ne se charge pas,
   la page reste exactement comme avant.
   - visiteur ou membre (classe sur <html>, l'ordre des blocs est dans site.css) ;
   - bandeau d'appel : « Découvrir le Séminaire » pour les visiteurs ;
   - tuiles « Prier et vivre » sans doublon avec la carte liturgique ;
   - Actualités : 3 d'abord ; Prochaines dates : ouvertes, 5 premières ;
   - Chiffres : carte et congrégations dépliables ;
   - Formation : introduction raccourcie ;
   - Intentions : un bouton, le formulaire à la demande ;
   - Nous contacter : adresse, téléphone, WhatsApp, itinéraire (réglage « contact »). */
(() => {
  const $q = (s, r = document) => r.querySelector(s);
  const html = document.documentElement;
  const panneau = $q("#panel-accueil");
  if (!panneau) { window.__M_accueil = 1; return; }

  /* 1. visiteur ou membre : la page sait qui est connecté quand le profil est chargé (body.sans-compte) */
  /* v936 : le robot des bannières Facebook et YouTube (adresse « ?banniere= ») photographie l’en-tête du thème : il reste visible pour lui */
  if (/[?&]banniere=/.test(location.search)) html.classList.add("acc-banniere");
  function majVue() {
    const visiteur = /[?&]visiteur=1\b/.test(location.search) || document.body.classList.contains("sans-compte");
    const connu = visiteur || (typeof state !== "undefined" && state.profil);
    if (!connu) return;
    html.classList.toggle("acc-visiteur", !!visiteur);
    html.classList.toggle("acc-membre", !visiteur);
  }
  new MutationObserver(majVue).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  const fait = new WeakSet();
  const uneFois = (el, f) => { if (el && !fait.has(el)) { fait.add(el); try { f(el); } catch (e) { console.warn("m-accueil", e); } } };

  /* 5. bandeau d'appel : un bouton « Découvrir le Séminaire » (visiteurs) */
  function bandeau() {
    const bar = $q("#accHeroBar"), t = $q("#heroTitre"), so = $q("#heroSous");
    uneFois(bar, (bar) => {
      bar.insertAdjacentHTML("afterbegin", `<div class="acc-nom"><p class="acc-nom-t"></p><p class="acc-nom-s"></p></div>`);
      bar.querySelector(".acc-nom-t").textContent = (t && t.textContent.trim()) || "Grand Séminaire de Théologie";
      bar.querySelector(".acc-nom-s").textContent = (so && so.textContent.trim()) || "Sainte Thérèse de l’Enfant-Jésus · Faliarivo-Ambanidia, Antananarivo";
    });
    const b = $q("#accHeroBar > div.flex");
    uneFois(b, (b) => {
      b.insertAdjacentHTML("beforeend", '<button type="button" class="btn btn-ghost acc-decouvrir" data-acc-decouvrir>Découvrir le Séminaire ↓</button>');
      b.querySelector("[data-acc-decouvrir]").addEventListener("click", () => { const s = $q("#accStudium"); s && s.scrollIntoView({ behavior: "smooth", block: "start" }); });
    });
    const st = document.getElementById("accDecouvrirStyle");
    if (!st) document.head.insertAdjacentHTML("beforeend", '<style id="accDecouvrirStyle">html.acc-membre .acc-decouvrir{display:none!important}</style>');
  }

  /* 6. tuiles : retirer « Office divin » et « Rosaire » quand la carte liturgique a déjà ces boutons */
  function tuiles() {
    const g = $q("#accMarialTuiles .mar-grille");
    if (!g || g.classList.contains("sans-doublon")) return;
    const carte = $q("#accMarial");
    const txt = carte ? carte.innerText : "";
    const doublons = [...g.querySelectorAll(".mar-tu")].filter((t) =>
      (t.dataset.marGo === "prieres" && /Prière du temps présent/i.test(txt)) || (/rosaire/i.test(t.innerText) && /Rosaire/.test(txt)));
    if (doublons.length !== 2 || g.querySelectorAll(".mar-tu").length !== 6) return;
    doublons.forEach((t) => { t.hidden = true; t.style.display = "none"; });
    g.classList.add("sans-doublon");
  }

  /* 7. Actualités : 3 d'abord, puis un bouton pour les autres */
  function actus() {
    const a = $q("#actusAccueil"), grille = a && $q(".grid", a);
    if (!grille || grille.children.length <= 3 || a.dataset.accActus === String(grille.children.length)) return;
    a.dataset.accActus = String(grille.children.length);
    a.classList.add("acc-court-actus");
    let b = $q("[data-acc-actus]", a);
    if (!b) { a.insertAdjacentHTML("beforeend", '<p style="margin-top:1rem"><button type="button" class="btn btn-ghost btn-sm" data-acc-actus></button></p>'); b = $q("[data-acc-actus]", a); b.addEventListener("click", () => { a.classList.remove("acc-court-actus"); b.parentElement.remove(); }); }
    b.textContent = `Voir les ${grille.children.length - 3} autres actualités`;
  }

  /* 8. Prochaines dates : ouvertes, 5 premières, puis « Toutes les dates » */
  function dates() {
    const d = $q("#accDates details.acc-replie-dates"), ul = $q("#nextDates");
    if (!d || !ul || !ul.children.length) return;
    uneFois(d, (d) => {
      d.open = true;
      const s = $q("summary", d); if (s) s.style.display = "none";
      const box = $q("#accDates");
      box.classList.add("acc-court-dates");
      if (ul.children.length > 5) {
        ul.insertAdjacentHTML("afterend", '<p style="margin-top:.6rem"><button type="button" class="linkbtn text-sm" data-acc-dates>Toutes les prochaines dates ▾</button></p>');
        $q("[data-acc-dates]", box).addEventListener("click", (e) => { box.classList.remove("acc-court-dates"); e.target.parentElement.remove(); });
      }
    });
  }

  /* 9. Chiffres : la carte et les congrégations derrière « Voir l'origine des étudiants » */
  function chiffres() {
    const z = $q("#accChiffres #carteDioc");
    const bloc = z && z.closest("#accChiffres .mt-6");
    if (!bloc || bloc.parentElement.classList.contains("acc-origine")) return;
    const det = document.createElement("details");
    det.className = "acc-origine";
    det.innerHTML = "<summary>Voir l’origine des étudiants : carte des diocèses et congrégations</summary>";
    bloc.before(det); det.appendChild(bloc);
  }

  /* 4. Formation : l'introduction en 3 lignes, « Lire tout » pour la suite */
  function formation() {
    const p = $q("#accPiliers > p.text-base");
    uneFois(p, (p) => {
      p.classList.add("acc-court");
      p.insertAdjacentHTML("afterend", '<p style="margin:0 0 1.1rem"><button type="button" class="linkbtn text-sm" data-acc-pil>Lire tout ▾</button></p>');
      const b = p.nextElementSibling.firstElementChild;
      b.addEventListener("click", () => { p.classList.remove("acc-court"); b.parentElement.remove(); });
    });
  }

  /* 10. Intentions : un bouton, le formulaire à la demande */
  function intentions() {
    const c = $q("#accIntentions"), f = $q("#intForm");
    uneFois(f, () => {
      c.classList.add("acc-int-ferme");
      f.insertAdjacentHTML("beforebegin", '<p><button type="button" class="btn" data-acc-int>🙏 Confier une intention</button></p>');
      const b = $q("[data-acc-int]", c);
      b.addEventListener("click", () => { c.classList.remove("acc-int-ferme"); b.parentElement.remove(); const i = $q("#intTexte, textarea", f); i && i.focus(); });
    });
    /* le bouton du haut (« Confier une intention de prière ») ouvre aussi le formulaire */
    const haut = $q("#accAujourdhui");
    uneFois(haut, (h) => h.addEventListener("click", (e) => { if (!e.target.closest || !e.target.closest("[data-gstf-act='raccourci-intention']")) return; c && c.classList.remove("acc-int-ferme"); const b = c && $q("[data-acc-int]", c); b && b.parentElement.remove(); }, true));
  }

  /* 14. Nous contacter : de quoi venir au Séminaire, sans changer de page */
  let contactLu = false;
  async function contact() {
    const box = $q("#accContact > div");
    if (!box || contactLu || typeof reglageLire !== "function") return;
    contactLu = true;
    let c = {};
    try { const r = await reglageLire("contact"); c = (r && r.data && r.data.valeur) || {}; } catch (e) { return; }
    const esc2 = (t) => String(t || "").replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[x]));
    const tel = c.telephone || c.secretariat_tel, wa = c.whatsapp, mail = c.email;
    const carte = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Grand Séminaire de Théologie Faliarivo Ambanidia Antananarivo");
    const waUrl = wa && typeof waLien === "function" ? waLien(wa) : wa ? "https://wa.me/" + String(wa).replace(/\D/g, "") : "";
    box.insertAdjacentHTML("beforeend", `<div class="acc-venir">
      <span>📍 Lot VB 5 bis, Faliarivo-Ambanidia, 101 Antananarivo${c.acces ? ` · <span class="text-muted">${esc2(c.acces)}</span>` : ""}</span>
      ${c.messes ? `<span>⛪ ${esc2(c.messes)}</span>` : ""}
      <span class="acc-venir-l">${tel ? `<a href="tel:${esc2(String(tel).replace(/\s/g, ""))}">📞 ${esc2(tel)}</a>` : ""}${waUrl ? `<a href="${esc2(waUrl)}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ""}${mail ? `<a href="mailto:${esc2(mail)}">✉️ ${esc2(mail)}</a>` : ""}<a href="${esc2(carte)}" target="_blank" rel="noopener">🗺 Itinéraire</a></span></div>`);
    const h = $q("#accContact h2"); if (h) h.textContent = "Venir au Séminaire, poser une question";
  }

  /* 15. (v836) Outils d'administration : hors de la page publique, derrière un seul bouton « Modifier la page ».
     Les boutons restent fabriqués par le site ; ils sont seulement masqués tant que la modification n'est pas ouverte.
     Le bouton n'apparaît que s'il y a au moins un outil sur la page (donc jamais pour un visiteur). */
  const OUTILS = "[data-dir-gerer], #homMaj, #homAj, #homListe, [data-hom-masq], [data-une-art], [data-perso='visiteur'], #equipeModif, [data-pub-reseaux]";
  const marquer = (el, a) => { if (el && !el.hasAttribute(a)) el.setAttribute(a, ""); };
  function edition(on) {
    html.classList.toggle("acc-edition", !!on);
    const b = $q("[data-acc-edit]");
    if (b) { b.textContent = on ? "✓ Terminer les modifications" : "✏️ Modifier la page"; b.setAttribute("aria-pressed", on ? "true" : "false"); }
    const bande = $q("#accEditBande");
    if (bande) bande.hidden = !on;
  }
  function outils() {
    const t = [...panneau.querySelectorAll(OUTILS)];
    t.forEach((el) => marquer(el, "data-acc-outil"));
    /* les conteneurs qui ne portent que des outils disparaissent avec eux (pas de trou dans la page) */
    const d = $q("#directAcc");
    if (d && d.querySelector("[data-dir-gerer]") && d.textContent.replace(/\s+/g, " ").trim() === d.querySelector("[data-dir-gerer]").textContent.trim()) marquer(d, "data-acc-outil");
    else if (d) d.removeAttribute("data-acc-outil");
    const hs = $q("#homMaj"); if (hs && hs.parentElement && hs.parentElement.tagName === "SPAN") marquer(hs.parentElement, "data-acc-outil");
    panneau.querySelectorAll("p.une-art").forEach((p) => { if (![...p.children].some((c) => !c.hasAttribute("data-acc-outil"))) marquer(p, "data-acc-outil"); });
    /* v841 : le bouton n’apparaît que pour un compte connecté qui a de vrais outils (pas pour un visiteur :
       « Sur nos réseaux » est dans le menu de partage de tout le monde) */
    const vrais = t.filter((el) => !el.matches("[data-pub-reseaux]"));
    if (!vrais.length || html.classList.contains("acc-visiteur") || document.body.classList.contains("sans-compte")) { const b = $q("[data-acc-edit]"); b && (b.closest(".acc-edit-seul") || b).remove(); edition(false); return; }
    if (!$q("#accEditBande")) {
      panneau.insertAdjacentHTML("afterbegin", '<div id="accEditBande" class="acc-edit-bande" role="status" hidden><span>✏️ <b>Modification de la page</b> : les boutons d’administration sont visibles. Les visiteurs ne les voient jamais.</span><button type="button" class="btn btn-sm" data-acc-edit-fin>✓ Terminer</button></div>');
      $q("[data-acc-edit-fin]").addEventListener("click", () => edition(false));
    }
    const rang = $q("#accPerso:not([hidden]) > div.flex.flex-wrap:last-of-type"), deja = $q("[data-acc-edit]");
    if (deja && rang && !rang.contains(deja)) {   /* la carte « Bonjour » est arrivée après : le bouton y prend sa place */
      const seul = deja.closest(".acc-edit-seul");
      deja.className = "btn-voile acc-edit-btn"; rang.appendChild(deja); seul && seul.remove();
    }
    if (!deja) {
      const btn = '<button type="button" class="btn-voile acc-edit-btn" data-acc-edit aria-pressed="false" title="Montrer les boutons d’administration de cette page (direct, homélie, « À la une »…)">✏️ Modifier la page</button>';
      if (rang) rang.insertAdjacentHTML("beforeend", btn);
      else $q("#accEditBande").insertAdjacentHTML("afterend", '<div class="acc-edit-seul">' + btn.replace("btn-voile", "btn btn-ghost btn-sm") + "</div>");
      $q("[data-acc-edit]").addEventListener("click", () => edition(!html.classList.contains("acc-edition")));
      edition(html.classList.contains("acc-edition"));
    }
  }
  /* l'Aide conduit vers un outil (ex. « Annoncer un direct ») : la modification s'ouvre d'elle-même */
  if (typeof window.aideCible === "function" && !window.aideCible.__accEdit) {
    const orig = window.aideCible;
    const f = function (e) {
      try {
        if (e && e.el && !html.classList.contains("acc-edition")) {
          const vise = String(e.el).split("|").some((s) => { try { return [...document.querySelectorAll(s.trim())].some((x) => panneau.contains(x) && (x.matches("[data-acc-outil]") || x.querySelector("[data-acc-outil]"))); } catch (er) { return false; } });
          if (vise && $q("[data-acc-edit]")) edition(true);
        }
      } catch (er) {}
      return orig.apply(this, arguments);
    };
    f.__accEdit = 1;
    window.aideCible = f;
  }

  /* 16. (v836) Doublons : chaque chose une seule fois sur la page */
  const doublon = (el, oui) => { if (el) el.classList.toggle("acc-doublon", !!oui); };
  function doublons() {
    /* « Devenir séminariste » : seulement dans le bloc du bas (Rejoindre · Soutenir) ; en haut restent « Soutenir » (et « Découvrir » pour un visiteur) */
    doublon($q("#accHeroBar [data-go-inscription]"), !!$q("#accAppel [data-go-inscription]"));
    /* « Soutenir » : la carte « Aidez à former les prêtres de demain » redit le bloc du bas */
    const lien = $q("#accLiens");
    if (lien && $q("#accAppel [data-go-tab='soutenir']")) { doublon($q(".acc-soutien", lien), true); lien.classList.add("acc-liens-seul"); }
    /* tuiles « Prier et vivre » : pas de tuile vers un bloc déjà présent sur la page */
    const vu = (s) => { const e = $q(s); return !!e && !e.hidden && !e.closest("[hidden]"); };
    panneau.querySelectorAll("#accMarialTuiles .mar-tu").forEach((t) => {
      const g = t.dataset.marGo;
      doublon(t, (g === "#homelieAcc" && vu("#homelieAcc")) || (g === "agenda" && vu("#accDates")) || g === "intention" ||
        (g === "soutenir" && vu("#accAppel")) || (g === "contact" && vu("#accContact")));
    });
    /* « Confier une intention » : une seule fois, juste sous la carte de la liturgie (« Aujourd’hui ») */
    const auj = $q("#accAujourdhui"), int = $q("#accIntentions"), lit = $q("#panel-accueil > #accMarial") || auj;
    if (int && lit && int.previousElementSibling !== lit) {
      const r = auj && $q("[data-gstf-act='raccourci-intention']", auj);
      if (r) doublon(r.parentElement, true);
      lit.after(int);
      int.dataset.revele = "1"; int.classList.remove("revele");   /* il fait partie du haut de page : pas d’apparition au défilement */
      int.classList.add("acc-int-auj");
      const b = $q("[data-acc-int]", int);
      if (b) { b.className = "btn btn-ghost btn-sm"; b.textContent = "🙏 Confier une intention de prière"; }
    }
    const vie = $q("#accVie");
    if (vie) doublon(vie, ![...vie.children].some((c) => !c.hidden));
  }

  /* 17. (v840) le premier écran immédiat (#accRapide) s’efface dès que le vrai haut de page est là */
  function rapide() { const r = $q("#accRapide"), m = $q("#accMarial"); if (r && m && m.children.length) r.remove(); }

  /* 18. (v844) mise en page : quand il ne reste que des tuiles de lecture (articles, bibliothèque…),
     le titre « Prier et vivre aujourd’hui » ne dit plus vrai : il devient « À découvrir aussi », placé en fin de page (visiteur) */
  function miseEnPage() {
    const z = $q("#accMarialTuiles"); if (!z) return;
    const h = $q(".mar-sec", z); if (!h) return;
    const PRIERE = ["#homelieAcc", "agenda", "intention", "prieres", "liturgie", "meditation"];
    const restent = [...z.querySelectorAll(".mar-tu")].filter((t) => !t.hidden && !t.classList.contains("acc-doublon"));
    const priere = restent.some((t) => PRIERE.some((g) => (t.dataset.marGo || "").includes(g)));
    const fin = restent.length > 0 && !priere;
    if (!h.dataset.orig) h.dataset.orig = h.textContent;
    /* v931 : « À découvrir aussi » est retiré (une seule fois chaque chose) : ces tuiles de lecture redisaient le menu et le pied de page */
    if (h.textContent !== h.dataset.orig) h.textContent = h.dataset.orig;
    doublon(z, fin);
  }

  /* 19. (v845) Avertissements pour l’administration : ce qui a vieilli sur la page publique.
     Visibles seulement pour un compte qui a le bouton « Modifier la page » ; jamais pour un visiteur.
     « Masquer pour aujourd’hui » les cache jusqu’au lendemain (sur cet appareil). */
  const JOUR_MG = () => new Intl.DateTimeFormat("fr-CA", { timeZone: "Indian/Antananarivo" }).format(new Date());
  const jours = (d, auj) => Math.round((Date.parse(auj) - Date.parse(String(d).slice(0, 10))) / 864e5);
  const dateFr = (d) => { try { return new Date(String(d).slice(0, 10) + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); } catch (e) { return String(d).slice(0, 10); } };
  function avertissements(d) {
    const auj = d.auj, l = [];
    if (Array.isArray(d.homelies)) {
      const h = d.homelies.map((x) => x && (x.dimanche || x.publie_le)).filter(Boolean).sort().pop();
      if (!h) l.push(["homelie", "Aucune homélie n’est en ligne."]);
      else if (jours(h, auj) > 8) l.push(["homelie", `La dernière homélie en ligne est celle du ${dateFr(h)} (il y a ${jours(h, auj)} jours).`]);
    }
    if (Array.isArray(d.meditations) && d.meditations.length) {
      const m = d.meditations.map((x) => x && x.publie_le).filter(Boolean).sort().pop();
      if (m && jours(m, auj) > 1) l.push(["meditation", `La méditation du jour n’est pas publiée : la dernière date du ${dateFr(m)}.`]);
    }
    if (Array.isArray(d.actus)) {
      const pub = d.actus.filter((x) => x && x.statut !== "en_attente");
      const a = pub.map((x) => String(x.publie_le || x.date_evenement || "").slice(0, 10)).filter(Boolean).sort().pop();
      if (!a) l.push(["actus", "Aucune actualité publiée."]);
      else if (jours(a, auj) > 30) l.push(["actus", `Aucune actualité publiée depuis le ${dateFr(a)} (${jours(a, auj)} jours).`]);
      const att = d.actus.filter((x) => x && x.statut === "en_attente").length;
      if (att) l.push(["actus-att", att === 1 ? "1 actualité attend d’être validée." : `${att} actualités attendent d’être validées.`]);
    }
    if (Array.isArray(d.directs)) {
      const t = Date.parse(auj + "T23:59:59+03:00");
      d.directs.forEach((x) => {
        const fin = x && x.fin_ms;
        if (x && !x.lien && fin && fin < d.maintenant && t - fin < 7 * 864e5) l.push(["direct", "Le direct « " + String(x.titre || "sans titre") + " » est terminé : ajoutez le lien de la rediffusion."]);   /* texte brut : échappé à l’affichage (avertir) */
      });
    }
    return l;
  }
  window.__accAvertissements = avertissements;   /* pour les essais */
  function avertir() {
    const z = $q("#accAvert");
    const admin = !!$q("[data-acc-edit]") && !html.classList.contains("acc-visiteur");
    if (!admin) { z && z.remove(); return; }
    const auj = JOUR_MG();
    let cache = ""; try { cache = localStorage.getItem("gstf-acc-avert") || ""; } catch (e) {}
    const d = { auj, maintenant: Date.now() };
    try { d.homelies = typeof HOMELIES !== "undefined" && HOMELIES; } catch (e) {}
    try { d.actus = typeof ACTUS !== "undefined" && ACTUS; } catch (e) {}
    try { d.meditations = typeof homEcrites === "function" && typeof ARTICLES !== "undefined" && ARTICLES ? homEcrites() : null; } catch (e) {}
    try { d.directs = typeof DIRECTS !== "undefined" && Array.isArray(DIRECTS) ? DIRECTS.map((x) => ({ titre: x.titre, lien: x.lien, fin_ms: typeof directFin === "function" ? +directFin(x) : 0 })) : null; } catch (e) {}
    const l = cache === auj ? [] : avertissements(d);
    const cle = l.map((x) => x[1]).join("|");
    if (!l.length) { z && z.remove(); return; }
    if (z && z.dataset.cle === cle) return;
    const html_ = '<div id="accAvert" class="acc-avert" role="status"><p class="acc-avert-t">⚠️ À mettre à jour sur la page d’accueil</p><ul>' +
      l.map((x) => "<li>" + x[1].replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])) + "</li>").join("") +
      '</ul><p class="acc-avert-b"><button type="button" class="btn btn-sm" data-acc-avert-mod>✏️ Modifier la page</button> <button type="button" class="linkbtn text-sm" data-acc-avert-cacher>Masquer pour aujourd’hui</button></p></div>';
    if (z) z.outerHTML = html_; else { const perso = $q("#accPerso"); perso ? perso.insertAdjacentHTML("afterend", html_) : panneau.insertAdjacentHTML("afterbegin", html_); }
    const n = $q("#accAvert"); n.dataset.cle = cle;
    $q("[data-acc-avert-mod]", n).addEventListener("click", () => { edition(true); const b = $q("#accEditBande"); b && b.scrollIntoView({ block: "nearest" }); });
    $q("[data-acc-avert-cacher]", n).addEventListener("click", () => { try { localStorage.setItem("gstf-acc-avert", auj); } catch (e) {} n.remove(); });
  }

  /* 20. (v845) La page d’accueil se met à jour seule : toutes les 15 minutes tant qu’elle est affichée
     (actualités, direct annoncé, homélie), jamais pendant une saisie, une fenêtre ouverte, la modification de la page
     ou la lecture d’une vidéo. Le changement de jour (minuit à Madagascar) recharge déjà la page (app.js). */
  const MAJ_MIN = 15;
  function libre() {
    if (document.hidden || navigator.onLine === false) return false;
    try { if (typeof currentTab !== "undefined" && currentTab !== "accueil") return false; } catch (e) {}
    if (html.classList.contains("acc-edition") || document.querySelector("dialog[open]")) return false;
    if (window.scrollY > 400) return false;   /* on lit plus bas : on ne bouge pas la page sous ses yeux */
    const a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false;
    if (document.querySelector("#panel-accueil iframe") || [...document.querySelectorAll("#panel-accueil video")].some((v) => !v.paused)) return false;
    return true;
  }
  function seMettreAJour() {
    if (!libre()) return;
    try {
      if (typeof viderCaches === "function") viderCaches();
      try { DIRECTS = null; } catch (e) {}
      try { HOMELIES = null; } catch (e) {}
      if (typeof rafraichirVueCourante === "function") rafraichirVueCourante();
      if (typeof chargerDirect === "function") Promise.resolve(chargerDirect()).catch(() => {});
      if (typeof chargerHomelie === "function") Promise.resolve(chargerHomelie()).catch(() => {});
      const y = window.scrollY;
      [300, 1500].forEach((ms) => setTimeout(() => { if (window.scrollY < y - 30) window.scrollTo(0, y); }, ms));   /* la page ne remonte pas toute seule */
      panneau.dataset.majA = String(Date.now());
    } catch (e) {}
  }
  if (!window.__accMajT) window.__accMajT = setInterval(seMettreAJour, MAJ_MIN * 60e3);
  window.__accSeMettreAJour = seMettreAJour;   /* pour les essais */

  /* 22. (v931) Une seule fois chaque chose, pied de page compris.
     a. « Nous suivre et nous joindre » : la carte « Suivez-nous » reçoit l’adresse, les téléphones et « Nous écrire » ;
        le bloc « Venir au Séminaire » disparaît (son réglage « masqué » passe à la carte, dans app.js).
     b. « Recevoir les notifications » : une seule fois (le cadre « Bonjour » d’abord, pour un membre).
     c. « Soutenir » : une seule fois, dans le bloc du bas ; le bandeau du haut ne le redit pas.
     d. Le pied de page, sur l’accueil, ne redit pas ce que la page montre déjà (réseaux, contact, liens des tuiles).
     e. Un titre de section qui répète le précédent est retiré. */
  function uneSeuleFois() {
    const liens = $q("#accLiens"), carte = liens && $q(".acc-carte:not(.acc-soutien)", liens), cont = $q("#accContact");
    if (carte && cont) {
      const h = $q("h2", carte); if (h && h.textContent !== "Nous suivre et nous joindre") h.textContent = "Nous suivre et nous joindre";
      const v = $q(".acc-venir", cont), bc = $q("[data-go-tab='contact']", carte); if (v && !carte.contains(v)) bc ? bc.parentElement.before(v) : $q(".notif-zone", carte) ? $q(".notif-zone", carte).before(v) : carte.append(v);
      const b = $q("[data-go-tab='contact']", cont);
      if (b && !carte.contains(b)) { const p = document.createElement("p"); p.className = "mt-3"; b.className = "btn btn-sm"; b.textContent = "✉️ Nous écrire, plan d’accès →"; p.append(b); (v && carte.contains(v) ? v : $q("#accPartSite", carte) || carte.lastElementChild).after(p); }
      doublon(cont, true);
    }
    const zp = [...panneau.querySelectorAll(".notif-zone")].find((z) => z.closest(".acc-perso,#accPerso")), zl = liens && $q(".notif-zone", liens);
    doublon(zl, !!(zp && zp.offsetParent));
    doublon($q("#accHeroBar [data-go-tab='soutenir']"), !!$q("#accAppel [data-go-tab='soutenir']"));
    const ici = !panneau.hidden;
    html.classList.toggle("acc-sur-accueil", ici);
    const pied = $q("footer.gutter") || [...document.querySelectorAll("footer")].find((f) => !f.closest("blockquote,#panel-accueil"));
    if (pied) {
      const vu = (s) => [...panneau.querySelectorAll(s)].some((e) => e.offsetParent && !e.closest(".acc-doublon,[hidden]"));
      pied.querySelectorAll("li > [data-go-tab]").forEach((b) => b.parentElement.classList.toggle("pied-doublon", ici && b.dataset.goTab !== "accueil" && vu(`[data-go-tab="${b.dataset.goTab}"],[data-mar-go="${b.dataset.goTab}"]`)));
      const res = $q("[data-reseaux]", pied); res && res.classList.toggle("pied-doublon", ici && vu("#accSuivre a"));
      /* un lien du pied de page vers une adresse déjà présente sur l’accueil (hors portes « Vous êtes… », qui orientent) */
      const adr = new Set([...panneau.querySelectorAll("a[href]")].filter((a) => a.offsetParent && !a.closest(".acc-doublon,[hidden],#accPortes,#accPartSite")).map((a) => a.getAttribute("href")));
      pied.querySelectorAll("a[href]").forEach((a) => { const h = a.getAttribute("href"); (a.closest("li") || a).classList.toggle("pied-doublon", ici && !a.closest("#pdTel,#pdMail") && adr.has(h)); });
      ici && vu("[data-go-tab='soutenir']") && pied.querySelectorAll("a[href*='soutenir-seminaire']").forEach((a) => (a.closest("li") || a).classList.add("pied-doublon"));
      ici && vu("[data-go-tab='contact']") && pied.querySelectorAll("a[href*='contact-acces']").forEach((a) => (a.closest("li") || a).classList.add("pied-doublon"));
      const venir = ici && vu(".acc-venir");
      ["#pdTel", "#pdMail"].forEach((s) => { const e = $q(s, pied); e && e.parentElement.classList.toggle("pied-doublon", venir); });
    }
    let prec = "";
    panneau.querySelectorAll("h2, h3").forEach((h) => {
      if (!h.offsetParent || h.closest("template,dialog,.acc-doublon")) return;
      const t = h.textContent.trim().toLowerCase();
      h.classList.toggle("acc-doublon", !!t && t === prec);
      if (!h.classList.contains("acc-doublon")) prec = t;
    });
    if (!document.getElementById("accUneFoisStyle")) document.head.insertAdjacentHTML("beforeend", '<style id="accUneFoisStyle">html.acc-sur-accueil footer .pied-doublon{display:none!important}</style>');
  }
  new MutationObserver(() => { try { uneSeuleFois(); } catch (e) {} }).observe(panneau, { attributes: true, attributeFilter: ["hidden"] });

  /* 23. (v933) Deux accueils. Visiteur : la présentation détaillée (Studium, devise, Parole du Recteur, prochaines dates)
     rejoint « En savoir plus » ; membre connecté : « Le Séminaire » ouvre ou replie la présentation (le cadre « Bonjour » d’abord). */
  function deuxAccueils() {
    const plus = $q("#accPlus > div");
    if (html.classList.contains("acc-visiteur") && plus) ["#accDates", "#accRecteur", "#deviseBloc", "#accStudium"].forEach((s) => { const e = $q("#panel-accueil > " + s); e && plus.prepend(e); });
    const b = $q("[data-acc-sem]");
    uneFois(b, (b) => b.addEventListener("click", () => {
      const o = html.classList.toggle("acc-sem-ouvert"); b.setAttribute("aria-expanded", String(o));
      if (o) setTimeout(() => { const s = $q("#accStudium") || $q("#accPiliers"); s && s.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }));
  }

  /* 21. (v846) Mesure : quelle porte d’entrée les visiteurs choisissent. Chaque choix est compté une fois par visite,
     comme une « page » nommée « porte · … », dans les visites du site (Administration › Visites). Rien de personnel :
     le même identifiant anonyme que pour les pages. Envoi « keepalive » : il part même si la page change aussitôt. */
  const PORTES_VUES = new Set();
  function noterPorte(nom) {
    try {
      const page = ("porte · " + nom).slice(0, 40);
      if (PORTES_VUES.has(page)) return; PORTES_VUES.add(page);
      if (/^(localhost|127\.)/.test(location.hostname) && !window.__accPorteEssai) return;
      const c = typeof CONFIG !== "undefined" && CONFIG; if (!c || !c.SUPABASE_URL || !c.SUPABASE_KEY) return;
      const v = localStorage.getItem("gstf-v"); if (!v || !/^[a-z0-9]{8,40}$/.test(v)) return;
      const src = sessionStorage.getItem("gstf-src") || "";
      const ua = navigator.userAgent, l = Math.min(screen.width, screen.height);
      const app = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? "tablette" : /Mobi|iPhone|Android/i.test(ua) || l < 500 ? "téléphone" : "ordinateur";
      fetch(c.SUPABASE_URL + "/rest/v1/rpc/noter_visite", {
        method: "POST", keepalive: true,
        headers: { apikey: c.SUPABASE_KEY, Authorization: "Bearer " + c.SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_visiteur: v, p_page: page, p_pays: "", p_source: src, p_appareil: app })
      }).catch(() => {});
    } catch (e) {}
  }
  panneau.addEventListener("click", (ev) => {
    const p = ev.target && ev.target.closest ? ev.target.closest("#accPortes [data-porte]") : null;
    if (p) noterPorte(p.dataset.porte);
  }, true);

  function tout() { rapide(); majVue(); bandeau(); tuiles(); actus(); dates(); chiffres(); formation(); intentions(); contact(); outils(); doublons(); miseEnPage(); avertir(); uneSeuleFois(); deuxAccueils(); }
  let t = 0;
  const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(tout, 120); });
  mo.observe(panneau, { childList: true, subtree: true });
  tout();
  window.__M_accueil = 1;
})();
