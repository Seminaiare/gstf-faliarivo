/* GSTF · m-souhait.js (v1142) : un souhait de 4 secondes à chaque ouverture de l’accueil ou de Serasera. Demande du Père Préfet.
   Le texte suit, dans cet ordre : l’anniversaire et la fête patronale de la personne (vus d’elle seule), les jours saints, la fête du jour,
   puis, en alternance, le souhait du GSTF, le saint du jour et le temps liturgique. Tout est calculé sur l’appareil (liturgieDuJour, app.js).
   Trois animations : « doux » (apparition), « ruban » (défilement), « lum » (lumières dorées : fêtes seulement) ; en Carême, « doux » seulement.
   Jamais pendant un appel, dans une discussion ouverte, ni quand on arrive par une notification. Un toucher le ferme.
   Anniversaire et fête patronale : le jour et le mois seulement, choisis dans ⋮ › « 🎂 Ma fête et mon anniversaire », gardés dans le compte
   (user_metadata.gstf_fetes, lisible par la personne seule). Pour un étudiant, la date de naissance de sa fiche sert si rien n’est choisi. */
(function () {
  const COUPE = "gstf-souhait-non", TOUR = "gstf-souhait-tour", GARDE = "gstf-souhait-dates", MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } return null; };
  const profil = () => { try { return (typeof state !== "undefined" && state && state.profil && state.profil.type !== "inconnu" && state.profil) || null; } catch { return null; } };
  const prete = () => { try { return typeof PAS_A_MOI === "function" && !!PAS_A_MOI(); } catch { return false; } };
  const jourMois = x => /^\d\d-\d\d$/.test(x || "") ? x : "";
  const jour = () => { try { return jourMg(); } catch { return new Date(Date.now() + 108e5).toISOString().slice(0, 10); } };
  /* né un 29 février : fêté le 28 les autres années */
  const estLe = (md, j) => !!md && (md === j.slice(5) || md === "02-29" && j.slice(5) === "02-28" && new Date(+j.slice(0, 4), 1, 29).getMonth() !== 1);
  let D = null;   /* dates de la personne : { u, n, f } */
  async function dates() {
    const p = profil(); if (!p || typeof sb === "undefined" || !sb) return null;
    try {
      const { data: { session } } = await sb.auth.getSession(); if (!session) return null; const u = session.user.id;
      if (D && D.u === u) return D;
      const m = (session.user.user_metadata || {}).gstf_fetes || {}; let n = jourMois(m.n), garde = null; const f = jourMois(m.f);
      try { garde = JSON.parse(ls(GARDE) || "null"); } catch { }
      if (!n && p.type === "etudiant") {
        if (garde && garde.u === u) n = jourMois(garde.n);
        else if (navigator.onLine !== false) { const r = await sb.from("etudiants").select("date_naissance").eq("id", p.id).maybeSingle(); if (r && !r.error) { n = jourMois(String((r.data && r.data.date_naissance) || "").slice(5, 10)); if (!prete()) ls(GARDE, JSON.stringify({ u, n })); } }
      }
      return D = { u, n, f };
    } catch { return null; }
  }
  function appel() {
    const p = profil(); if (!p) return ""; const nom = String(p.nom || ""), prenom = String(p.prenoms || "").trim().split(/\s+/)[0];
    return /^Mgr\b/.test(nom) ? "Monseigneur" : /^P\.?\s/.test(nom) ? "mon Père" : prenom;
  }
  const minus = t => t.replace(/^(Saint|Sainte|Saints|Saintes|Bienheureux|Bienheureuse|Les|Le|La|L’)(?=[\s\p{L}])/u, x => x.toLowerCase());
  function lit(j) { try { return liturgieDuJour(j) || {}; } catch { return {}; } }
  /* rend { titre, sous, fete (lumières), sobre (apparition douce seulement) } ; tour : numéro de l’ouverture, pour alterner */
  function texte(j, heure, d, qui, tour) {
    const L = lit(j), m = L.temps || "", lib = L.libelle || "", memoire = ((L.facult || [])[0] || "").replace(" (commémoraison)", ""), a = qui ? ", " + qui : "", soir = heure >= 18 || heure < 4, sobre = /Carême|Semaine sainte|Triduum/.test(m);
    const date = Number(j.slice(8)) + (j.slice(8) === "01" ? "er " : " ") + MOIS[Number(j.slice(5, 7)) - 1], sous = date + (L.fete || memoire ? " · " + minus(L.fete || memoire) : "");
    if (d && estLe(d.n, j)) return { titre: "Joyeux anniversaire" + a + " ! Que le Seigneur vous bénisse et vous garde.", sous: "De la part de toute la maison", fete: true };
    if (d && estLe(d.f, j)) return { titre: "Bonne fête" + a + " ! Que votre saint patron veille sur vous.", sous: "Le GSTF prie avec vous", fete: true };
    if (/^Vendredi saint/.test(lib)) return { titre: "Que la croix du Christ soit notre paix et notre espérance.", sous: "Vendredi saint", sobre: true };
    if (/^Samedi saint/.test(lib)) return { titre: "Dans le silence, veillons dans l’espérance.", sous: "Samedi saint", sobre: true };
    if (/^Mercredi des Cendres/.test(lib)) return { titre: "Bonne entrée en Carême, dans la prière, le partage et la paix.", sous: "Mercredi des Cendres", sobre: true };
    if (/^Dimanche de Pâques/.test(lib)) return { titre: "Le Christ est ressuscité ! Sainte fête de Pâques" + a + ".", sous: date, fete: true };
    if (/fidèles défunts/.test(L.fete || "")) return { titre: "Prions ensemble pour nos défunts. Que le Seigneur leur donne la paix.", sous: "2 novembre · Commémoration des fidèles défunts", sobre: true };
    if (L.fete) { if (/^(Solennité|Fête)/.test(L.rang || "")) return { titre: "Belle fête" + a + " ! L’Église célèbre aujourd’hui " + minus(L.fete.replace(/ \(reportée\)$/, "").replace(/^Tous les Saints/, "tous les saints").split(",")[0]) + ".", sous: L.rang + " · " + minus(L.fete), fete: !sobre, sobre }; }
    if (/^Dimanche|dimanche/.test(lib) && tour % 2 === 0) return { titre: (sobre ? "Bon dimanche" + a + ". Que le Seigneur guide vos pas vers Pâques." : "Bon dimanche" + a + " ! Que la joie du Ressuscité habite votre journée."), sous: lib, sobre };
    const choix = [soir ? "Bonne soirée" + a + ". Que le Seigneur vous accorde un repos paisible." : "Le GSTF vous souhaite une journée remplie de joie, de sérénité et de paix."];
    const saint = L.fete || memoire;
    if (/^(Saint|Bienheureu|Les saint)/.test(saint)) { const nom = minus(saint.split(",")[0]), pl = /^les | et (ses|saint|sainte|leurs) /.test(nom); choix.push((soir ? "Bonne soirée" : "Bonne journée") + a + " ! Que " + nom + " vous accompagne" + (pl ? "nt" : "") + "."); }
    const T = { "Avent": "Bonne marche vers Noël, dans l’attente et la joie.", "Temps de Noël": "Que la lumière de Noël éclaire votre " + (soir ? "soirée." : "journée."), "Carême": "Bonne route vers Pâques, dans la prière, le partage et la paix.", "Semaine sainte": "Sainte semaine, dans la prière et le recueillement.", "Triduum pascal": "Saint Triduum, dans la prière et le recueillement.", "Temps pascal": "Que la paix du Christ ressuscité soit avec vous." }[m];
    if (T) choix.push(T); else choix.push((soir ? "Bonne soirée" : "Bonne journée") + a + " ! Que la paix du Christ soit avec vous.");
    return { titre: choix[tour % choix.length], sous, sobre };
  }
  function css() {
    if (document.getElementById("souhaitCss")) return; const s = document.createElement("style"); s.id = "souhaitCss";
    s.textContent = `.souhait{position:fixed;z-index:65;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;padding:.6rem 1.1rem;background:#0e204e;color:#fff;cursor:pointer;animation:souhFond 4s ease both}
.souhait.carte{border-radius:16px;border:1px solid #e3b341}.souhait>div{position:relative;z-index:1;max-width:34rem}.souhait b{display:block;text-wrap:balance;font:600 1.4rem/1.25 "Cormorant Garamond",Georgia,serif}.souhait small{display:block;margin-top:.3rem;font-size:.86rem;color:#d3def5}
.souhait.doux>div,.souhait.lum>div{animation:souhDoux 4s ease both}.souhait.ruban>div{animation:souhRuban 4s ease-in-out both}
.souhait i{position:absolute;bottom:-8px;width:5px;height:5px;border-radius:50%;background:#f3d77a;animation:souhLum 4s ease-out both}
@keyframes souhFond{0%{opacity:0}8%,90%{opacity:1}100%{opacity:0}}@keyframes souhDoux{0%{opacity:0;transform:translateY(8px)}14%,86%{opacity:1;transform:none}100%{opacity:0}}
@keyframes souhRuban{0%{transform:translateX(110vw)}18%,84%{transform:none}100%{transform:translateX(-110vw)}}@keyframes souhLum{0%{transform:none;opacity:0}25%{opacity:1}100%{transform:translateY(-230px);opacity:0}}
@media (prefers-reduced-motion:reduce){.souhait,.souhait>div{animation:none!important}.souhait i{display:none}}
.souh-d{border:0;border-radius:16px;padding:1.2rem;max-width:min(26rem,92vw);background:var(--surface,#fff);color:var(--ink,#111)}.souh-d::backdrop{background:#0008}.souh-d label{display:block;margin:.8rem 0 .2rem;font-weight:600}.souh-d select,.souh-d input[type=search]{min-height:42px;padding:.3rem .5rem;border:1px solid var(--line,#ccc);border-radius:10px;background:inherit;color:inherit;font:inherit}.souh-d input[type=search]{width:100%;box-sizing:border-box}.souh-d .li button{display:block;width:100%;text-align:left;min-height:42px;padding:.3rem .5rem;border:0;border-bottom:1px solid var(--line,#ccc);background:none;color:inherit;font:inherit;cursor:pointer}`;
    document.head.append(s);
  }
  const libre = () => !document.hidden && !document.getElementById("msgAppel") && !document.querySelector(".msg-wrap.ouvert,dialog[open]") && !window.GSTF_SALON && !window.GSTF_DECROCHER;
  function montrer(t, anim, cible) {
    css(); document.querySelectorAll(".souhait").forEach(x => x.remove());
    const E = document.createElement("div"), D0 = document.createElement("div"), b = document.createElement("b"), s = document.createElement("small");
    E.className = "souhait " + anim; E.setAttribute("role", "status"); b.textContent = t.titre; s.textContent = t.sous; D0.append(b, s); E.append(D0);
    const r = cible && cible.getBoundingClientRect();
    if (r && r.width > 200 && r.bottom > 90) Object.assign(E.style, { left: r.left + "px", top: Math.max(0, r.top) + "px", width: r.width + "px", height: r.bottom - Math.max(0, r.top) + "px" });
    else { const h = document.querySelector("header"), y = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0, w = Math.min(640, innerWidth - 24); E.classList.add("carte"); Object.assign(E.style, { left: (innerWidth - w) / 2 + "px", top: Math.min(y + 10, innerHeight / 2) + "px", width: w + "px", minHeight: "104px" }); }
    if (anim === "lum") for (let k = 0; k < 22; k++) { const i = document.createElement("i"); i.style.left = k * 4.4 + 2 + "%"; i.style.animationDelay = (k * 37 % 100) / 100 + "s"; E.append(i); }
    const fin = () => { clearTimeout(E.__t); E.remove(); }; E.onclick = fin; E.__t = setTimeout(fin, 4000); document.body.append(E); return E;
  }
  let N = 0;
  /* onglet : « accueil » ou « messagerie ». Au plus 6 s d’attente : page prête, profil lu, liste de Serasera dessinée. */
  async function ouvrir(onglet) {
    if (ls(COUPE) === "1") return; const n = ++N, t0 = Date.now(), attend = ms => new Promise(ok => setTimeout(ok, ms));
    const la = () => n === N && (typeof currentTab === "undefined" || currentTab === onglet);
    if (window.GSTF_SALON || /^#messagerie=/.test(location.hash)) return;   /* arrivée par une notification */
    for (;;) {
      if (!la()) return; const sp = document.getElementById("splash"), pret = !sp || sp.hidden || sp.classList.contains("part"), H = document.querySelector("#msgList .msg-haut");
      if (pret && window.GSTF_SITE_PRET && (onglet !== "messagerie" || H || document.querySelector("#msgApp .msg-vide"))) break;
      if (Date.now() - t0 > 6000) return; await attend(150);
    }
    const d = await Promise.race([dates(), attend(1500).then(() => null)]); if (!la() || !libre()) return;
    const tour = Number(ls(TOUR) || 0) || 0; ls(TOUR, String((tour + 1) % 1e6));
    const t = texte(jour(), new Date().getHours(), d, appel(), tour), anim = t.fete ? "lum" : t.sobre ? "doux" : tour % 2 ? "ruban" : "doux";
    montrer(t, anim, onglet === "messagerie" ? document.querySelector("#msgList .msg-haut") : null);
  }
  /* ── réglage ── */
  async function reglage() {
    css(); const d = (await dates()) || {}, el = (t, p, ...k) => { const e = document.createElement(t); Object.assign(e, p || {}); e.append(...k); return e; };
    const F = el("dialog", { className: "souh-d", id: "souhaitD" }), choix = {};
    const date = (cle, titre, v) => {
      const j = el("select", { id: "souh-" + cle + "-j" }), m = el("select", { id: "souh-" + cle + "-m" });
      j.setAttribute("aria-label", titre + " : jour"); m.setAttribute("aria-label", titre + " : mois");
      j.append(el("option", { value: "" }, "Jour"), ...Array.from({ length: 31 }, (_, i) => el("option", { value: String(i + 1).padStart(2, "0") }, String(i + 1)))); m.append(el("option", { value: "" }, "Mois"), ...MOIS.map((x, i) => el("option", { value: String(i + 1).padStart(2, "0") }, x)));
      const poser = x => { m.value = (x || "").slice(0, 2); j.value = (x || "").slice(3); }; poser(v); choix[cle] = { lire: () => j.value && m.value ? m.value + "-" + j.value : "", incomplet: () => !j.value !== !m.value || !!j.value && Number(j.value) > new Date(2024, Number(m.value), 0).getDate(), poser };
      return [el("label", { htmlFor: j.id }, titre), j, " ", m];
    };
    const q = el("input", { type: "search", placeholder: "Chercher mon saint : Thomas, Thérèse…" }), li = el("div", { className: "li" }), er = el("p", { className: "text-sm" }), non = el("input", { type: "checkbox", checked: ls(COUPE) !== "1" }); er.setAttribute("aria-live", "polite"); q.setAttribute("aria-label", "Chercher mon saint patron");
    const sans = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    q.oninput = () => { const v = sans(q.value.trim()); li.replaceChildren(); if (v.length < 3 || typeof CAL_ROMAIN === "undefined") return; let k = 0; for (const x of Object.keys(CAL_ROMAIN).sort()) for (const y of CAL_ROMAIN[x]) if (k < 6 && sans(y.nom).split(/[^a-z]+/).some(z => z.startsWith(v))) { k++; li.append(el("button", { type: "button", onclick: () => { choix.f.poser(x); li.replaceChildren(); q.value = y.nom; } }, Number(x.slice(3)) + " " + MOIS[+x.slice(0, 2) - 1] + " · " + y.nom)); } if (!k) li.append(el("p", { className: "text-sm" }, "Aucun saint à ce nom dans le calendrier : choisissez le jour ci-dessus.")); };
    const ok = el("button", { type: "button", className: "btn", id: "souhaitOk", onclick: async () => {
      if (choix.n.incomplet() || choix.f.incomplet()) { er.textContent = "Choisissez un jour et un mois qui existent, ou laissez les deux vides."; return; }
      ls(COUPE, non.checked ? null : "1"); ok.disabled = true;
      let r; try { r = await sb.auth.updateUser({ data: { gstf_fetes: { n: choix.n.lire(), f: choix.f.lire() } } }); } catch (e) { r = { error: e }; } ok.disabled = false;
      if (r && r.error) { er.textContent = "Dates non enregistrées. Vérifiez la connexion, puis réessayez."; return; }
      ls(GARDE, null); D = null; F.close(); try { toast("🎂 Enregistré", "Les autres membres ne voient pas vos dates."); } catch { } } }, "Enregistrer");
    F.append(el("h2", { className: "font-display text-2xl" }, "Ma fête et mon anniversaire"), el("p", { className: "text-sm text-muted" }, "GSTF vous le souhaite ce jour-là. Le jour et le mois seulement ; les autres membres ne les voient pas."),
      ...date("n", "Mon anniversaire", d.n), ...date("f", "Ma fête patronale", d.f), el("div", { style: "margin-top:.6rem" }, q, li), el("label", {}, non, " Afficher les souhaits sur cet appareil"), er,
      el("div", { style: "display:flex;gap:.6rem;margin-top:1rem" }, ok, el("button", { type: "button", className: "btn btn-ghost", onclick: () => F.close() }, "Fermer")));
    F.addEventListener("close", () => F.remove()); document.body.append(F); F.showModal(); return F;
  }
  try { if (typeof sb !== "undefined" && sb) sb.auth.onAuthStateChange(e => { if (e === "SIGNED_OUT") { D = null; ls(GARDE, null); } }); } catch { }
  window.SOUHAIT = { ouvrir, texte, montrer, reglage, estLe };
  window.__M_souhait = 1;
})();
