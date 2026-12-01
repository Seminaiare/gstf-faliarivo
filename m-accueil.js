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
    uneFois(haut, (h) => h.addEventListener("click", () => { c && c.classList.remove("acc-int-ferme"); const b = c && $q("[data-acc-int]", c); b && b.parentElement.remove(); }, true));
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

  function tout() { majVue(); bandeau(); tuiles(); actus(); dates(); chiffres(); formation(); intentions(); contact(); }
  let t = 0;
  const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(tout, 120); });
  mo.observe(panneau, { childList: true, subtree: true });
  tout();
  window.__M_accueil = 1;
})();
