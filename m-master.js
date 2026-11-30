/* GSTF : morceau « master », chargé à la demande (v673).
   Mémoires de Master II, première version :
   - Administration › Notes et documents › Master II : demandes de compte, mémoires, comptes, dépôts, étapes ;
     la validation « prêt à imprimer » est réservée au Préfet des études (contrôlée aussi par la base).
   - Portail Étudiant › Mon mémoire (compte Master II) : déposer son travail (Word, PDF, OpenDocument, photos),
     suivre les étapes, lire les remarques.
   - Formulaire public « Demander un compte Master II ».
   Base : 202_memoires_master.sql ; comptes : fonction « master2 ».
   v674 : mise aux normes du GSTF à partir du Word déposé : PDF A4 (Paged.js) et Word (.docx), dans le navigateur. */
(() => {
  const M2 = { mem: [], dem: [], dep: [], jour: [], sel: null, filtre: "cours", q: "", prefet: null };
  const ETAPES = [
    ["inscrit", "Inscrit"], ["depose", "Déposé"], ["a_corriger", "À corriger"], ["a_valider", "À valider par vous"],
    ["pret", "Prêt à imprimer"], ["soutenu", "Soutenu"], ["archive", "Archivé"],
  ];
  const ETAPES_ETU = {
    inscrit: "Inscrit : en attente du premier dépôt", depose: "Déposé : reçu par le Séminaire",
    a_corriger: "À corriger : lisez les remarques", a_valider: "En lecture chez le Préfet des études",
    pret: "Validé : prêt à imprimer", soutenu: "Soutenu", archive: "Archivé",
  };
  const PILL = { inscrit: "p-gris", depose: "p-warn", a_corriger: "p-gris", a_valider: "p-bleu", pret: "p-ok", soutenu: "p-ok", archive: "p-gris" };
  const lblEtape = (e) => (ETAPES.find((x) => x[0] === e) || [e, e])[1];
  const TYPES = ".docx,.doc,.pdf,.odt,image/jpeg,image/png,image/webp,image/heic,image/heif";
  const TYPES_RE = /\.(docx?|pdf|odt|jpe?g|png|webp|heic|heif)$/i;
  const MAX = 50 * 1024 * 1024;
  const SPECIALITES = ["théologie dogmatique", "théologie morale", "Écriture sainte", "théologie pastorale", "liturgie", "droit canonique", "histoire de l’Église", "théologie spirituelle", "autre"];
  const taille = (n) => (n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(n / 1024)) + " Ko");
  const quand = (d) => { try { return new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
  const nomComplet = (m) => [m.titre_rel, m.prenoms, m.nom].filter(Boolean).join(" ");
  const sqlManque = (e) => /m2_|mon_profil_master|schema cache|does not exist|relation/i.test((e && (e.message || e.hint)) || "");
  const MSG_SQL = '<p class="text-sm text-muted">Exécutez d’abord <b>202_memoires_master.sql</b> dans Supabase (SQL Editor), puis rouvrez cette page.</p>';
  const ERR_DEM = { trop_de_demandes: "Vous avez déjà envoyé une demande aujourd’hui : le Préfet des études vous répondra.", nom_incomplet: "Écrivez votre prénom et votre nom.", contact_manquant: "Indiquez un téléphone ou une adresse email pour recevoir votre identifiant." };
  const errMsg = (e) => { const t = (e && (e.message || e.erreur)) || String(e || ""); for (const k in ERR_DEM) if (t.includes(k)) return ERR_DEM[k]; if (/prefet_seul/.test(t)) return "Seul le Préfet des études peut valider un mémoire."; if (/memoire_ferme/.test(t)) return "Votre mémoire est validé : les dépôts sont fermés. Adressez-vous au Préfet des études."; return errText(e); };

  /* ---------- style commun ---------- */
  function styleUneFois() {
    if (document.getElementById("m2Style")) return;
    document.head.insertAdjacentHTML("beforeend", `<style id="m2Style">
.m2 .carte{background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 2px #1018280a,0 2px 8px #1018280d;padding:16px}
.m2 .ligne{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.m2 .cpt{flex:1 1 120px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px}
.m2 .cpt b{display:block;font-size:22px;color:var(--accent);font-family:var(--font-title)}
.m2 .cpt span{font-size:12.5px;color:var(--muted)}
.m2 table{width:100%;border-collapse:collapse;font-size:13.5px}
.m2 th{text-align:left;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-ink);font-weight:600;padding:8px;border-bottom:1px solid var(--line)}
.m2 td{padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
.m2 tr[data-m]{cursor:pointer}.m2 tr[data-m]:hover td{background:color-mix(in srgb,var(--accent) 4%,transparent)}
.m2 tr.sel td{background:color-mix(in srgb,var(--accent) 8%,transparent)}
.m2 .pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;white-space:nowrap}
.m2 .p-ok{background:#e3f3e8;color:#1f6b3a}.m2 .p-warn{background:#fdf0dc;color:#8a5208}.m2 .p-bleu{background:#e4edfc;color:#1d4fb8}.m2 .p-gris{background:#eef0f4;color:#4b5263}
.m2 .tm{color:var(--muted);font-size:12.5px}
.m2 .frise{display:flex;margin:10px 0 16px}
.m2 .frise div{flex:1;text-align:center;font-size:11px;color:var(--muted);position:relative;padding-top:20px;line-height:1.25}
.m2 .frise div:before{content:"";position:absolute;top:6px;left:0;right:0;height:3px;background:var(--line)}
.m2 .frise div:after{content:"";position:absolute;top:1px;left:calc(50% - 7px);width:14px;height:14px;border-radius:50%;background:var(--surface);border:3px solid var(--line)}
.m2 .frise .ok:before,.m2 .frise .ok:after{background:var(--accent);border-color:var(--accent)}
.m2 .frise .ici{color:var(--accent);font-weight:700}
.m2 .frise .ici:after{background:#fff;border-color:var(--accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 20%,transparent)}
.m2 .g2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px}
.m2 .liste{list-style:none;margin:0;padding:0;font-size:13.5px}
.m2 .liste li{padding:7px 0;border-bottom:1px dashed var(--line);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.m2 .liste li:last-child{border-bottom:0}
.m2 .depot{border:2px dashed color-mix(in srgb,var(--accent) 45%,var(--line));border-radius:12px;padding:16px;text-align:center;background:color-mix(in srgb,var(--accent) 4%,var(--surface))}
.m2 .etu-etapes{list-style:none;margin:0;padding:0}
.m2 .etu-etapes li{display:flex;gap:10px;align-items:center;padding:5px 0;font-size:14px}
.m2 .etu-etapes b.r{width:22px;height:22px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:12px;background:var(--line);color:var(--muted)}
.m2 .etu-etapes li.ok b.r{background:var(--accent);color:#fff}
.m2 .etu-etapes li.ici b.r{background:var(--surface);border:2px solid var(--accent);color:var(--accent)}
.m2 .etu-etapes li.ici{font-weight:700;color:var(--accent)}
.m2 .remarque{border-left:3px solid var(--accent);background:color-mix(in srgb,var(--accent) 6%,var(--surface));border-radius:6px;padding:8px 10px;font-size:13.5px;margin-top:8px}
.m2 label.ch{display:block;font-size:13px}.m2 label.ch span{display:block;font-weight:600;margin-bottom:3px}
.m2 .gf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:760px){.m2 .g2,.m2 .gf{grid-template-columns:1fr}.m2 .cache-tel{display:none}.m2 .frise div{font-size:9.5px}}
#m2Dlg{max-width:min(600px,calc(100vw - 24px));width:100%;border:1px solid var(--line);border-radius:12px;padding:20px;background:var(--surface);color:var(--ink)}
#m2Dlg::backdrop{background:#0006}
</style>`);
  }
  function dialogue(html) {
    styleUneFois();
    let d = document.getElementById("m2Dlg");
    if (!d) { document.body.insertAdjacentHTML("beforeend", '<dialog id="m2Dlg" class="m2"></dialog>'); d = document.getElementById("m2Dlg"); }
    d.innerHTML = html;
    d.querySelectorAll("[data-fermer]").forEach((b) => b.addEventListener("click", () => d.close()));
    if (!d.open) d.showModal();
    return d;
  }
  const champ = (k, lbl, v = "", attrs = "") => `<label class="ch"><span>${esc(lbl)}</span><input class="field" data-k="${k}" value="${esc(v)}" ${attrs}></label>`;
  const choix = (k, lbl, opts, v = "") => `<label class="ch"><span>${esc(lbl)}</span><select class="field" data-k="${k}">${opts.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
  const lireChamps = (r) => { const o = {}; r.querySelectorAll("[data-k]").forEach((i) => { o[i.dataset.k] = i.value.trim(); }); return o; };

  /* ---------- formulaire public : demander un compte ---------- */
  window.m2DemandeOuvrir = function () {
    const d = dialogue(`<p class="eyebrow mb-1">Master II · Université Catholique de Madagascar</p>
      <h2 class="h2 mb-2">Demander un compte pour déposer votre mémoire</h2>
      <p class="tm" style="margin:0 0 12px">Le Préfet des études examine votre demande, puis vous envoie votre identifiant et votre mot de passe (par WhatsApp ou par email).</p>
      <form id="m2DemForm"><div class="gf">
        ${choix("titre_rel", "Vous êtes", ["Fr.", "Abbé", "P.", "Sr", "M.", "Mme"], "Fr.")}
        ${champ("diocese", "Diocèse ou congrégation", "", 'maxlength="120"')}
        ${champ("prenoms", "Prénom(s)", "", 'required maxlength="80" autocomplete="given-name"')}
        ${champ("nom", "Nom", "", 'required maxlength="80" autocomplete="family-name"')}
        ${champ("telephone", "Téléphone (WhatsApp)", "", 'maxlength="30" inputmode="tel" autocomplete="tel"')}
        ${champ("email_perso", "Adresse email", "", 'maxlength="120" type="email" autocomplete="email"')}
      </div>
      <div style="margin-top:10px">${champ("titre", "Titre (même provisoire) de votre mémoire", "", 'maxlength="300"')}</div>
      <div class="gf" style="margin-top:10px">
        ${choix("specialite", "Spécialité", SPECIALITES, SPECIALITES[0])}
        ${champ("directeur", "Directeur de mémoire", "", 'maxlength="120"')}
      </div>
      <label class="ch" style="margin-top:10px"><span>Message (facultatif)</span><textarea class="field" data-k="message" rows="2" maxlength="1000"></textarea></label>
      <p id="m2DemErr" class="text-sm" style="color:var(--bad);margin:8px 0 0" hidden></p>
      <div class="flex flex-wrap gap-2 mt-4"><button class="btn" type="submit">Envoyer ma demande</button><button class="btn btn-ghost" type="button" data-fermer>Annuler</button></div></form>`);
    d.querySelector("#m2DemForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const p = lireChamps(d), er = d.querySelector("#m2DemErr"), b = d.querySelector("[type=submit]");
      er.hidden = true;
      if (p.prenoms.length < 2 || p.nom.length < 2) { er.textContent = ERR_DEM.nom_incomplet; er.hidden = false; return; }
      if (!p.telephone && !p.email_perso) { er.textContent = ERR_DEM.contact_manquant; er.hidden = false; return; }
      if (p.email_perso && !isEmail(p.email_perso)) { er.textContent = "Adresse email invalide."; er.hidden = false; return; }
      b.disabled = true;
      const { error } = await sb.rpc("m2_demander", { p });
      b.disabled = false;
      if (error) { er.textContent = sqlManque(error) && !/trop_de|nom_inc|contact_m/.test(error.message || "") ? "Les demandes de compte ne sont pas encore ouvertes : réessayez plus tard." : errMsg(error); er.hidden = false; return; }
      d.innerHTML = `<h2 class="h2 mb-2">Demande envoyée ✓</h2><p>Merci. Le Préfet des études vous enverra votre identifiant et votre mot de passe${p.telephone ? " par WhatsApp" : " par email"}.</p><p class="tm">Ensuite : site du Séminaire › Mon espace › Étudiant, puis « Mon mémoire ».</p><div class="mt-4"><button class="btn" type="button" data-fermer>Fermer</button></div>`;
      d.querySelector("[data-fermer]").addEventListener("click", () => d.close());
    });
  };

  /* ---------- fiche d'accès (identifiant + mot de passe) ---------- */
  function ficheAcces(m, r) {
    const site = "https://gstf-faliarivo.ovh";
    const txt = `Bonjour ${[m.titre_rel, m.prenoms].filter(Boolean).join(" ")},\nvotre compte du site du Grand Séminaire de Faliarivo est prêt pour votre mémoire de Master II.\n\nSite : ${site}\nMon espace › Étudiant\nIdentifiant : ${r.identifiant}\nMot de passe : ${r.mot_de_passe}\n\nDéposez votre travail dans « Mon mémoire ». Après la première connexion, changez votre mot de passe (Mon espace › Changer mon mot de passe).`;
    const d = dialogue(`<p class="eyebrow mb-1">Fiche d’accès · Master II</p><h2 class="h2 mb-2">${esc(nomComplet(m))}</h2>
      <table style="width:100%;font-size:15px;margin:6px 0 10px"><tr><td class="tm" style="padding:4px 0">Identifiant</td><td><b style="font-family:ui-monospace,monospace">${esc(r.identifiant)}</b></td></tr>
      <tr><td class="tm" style="padding:4px 0">Mot de passe</td><td><b style="font-family:ui-monospace,monospace;font-size:17px">${esc(r.mot_de_passe)}</b></td></tr></table>
      <p class="tm" style="margin:0 0 10px">Ce mot de passe n’est montré qu’une fois. Envoyez-le maintenant ; vous pourrez en créer un nouveau à tout moment.</p>
      <div class="flex flex-wrap gap-2">${m.telephone ? `<a class="btn" target="_blank" rel="noopener" href="${esc(waLien(m.telephone) + "?text=" + encodeURIComponent(txt))}">📲 Envoyer par WhatsApp</a>` : ""}
      ${m.email_perso ? `<a class="btn btn-ghost" href="${esc("mailto:" + m.email_perso + "?subject=" + encodeURIComponent("Votre compte Master II – GSTF Faliarivo") + "&body=" + encodeURIComponent(txt))}">✉️ Par email</a>` : ""}
      <button class="btn btn-ghost" type="button" id="m2Copier">📋 Copier le message</button><button class="btn btn-ghost" type="button" data-fermer>Fermer</button></div>`);
    d.querySelector("#m2Copier").addEventListener("click", async () => { try { await navigator.clipboard.writeText(txt); toast("Message copié", "Collez-le dans WhatsApp ou un email."); } catch { toast("Copie impossible", "Sélectionnez le texte à la main.", "warn"); } });
  }
  async function appelFonction(body) {
    const { data, error } = await sb.functions.invoke("master2", { body });
    if (error) {
      const st = error.context && error.context.status;
      if (st === 404 || error.name === "FunctionsFetchError" || error.name === "FunctionsRelayError") throw new Error("Installez d’abord la fonction « master2 » dans Supabase (Edge Functions).");
      throw new Error(await lireErreurFonction(error));
    }
    if (data && data.erreur) throw new Error(data.erreur);
    return data;
  }

  /* ---------- Administration › Master II ---------- */
  async function charger() {
    const [m, d, p, j, pr] = await Promise.all([
      sb.from("m2_memoires").select("*").order("maj_le", { ascending: false }),
      sb.from("m2_demandes").select("*").eq("statut", "nouvelle").order("cree_le"),
      sb.from("m2_depots").select("*").order("version", { ascending: false }),
      sb.from("m2_journal").select("*").order("le", { ascending: false }).limit(500),
      M2.prefet === null ? sb.rpc("est_prefet").then((x) => x, () => ({ data: false })) : Promise.resolve({ data: M2.prefet }),
    ]);
    const e = m.error || d.error || p.error || j.error;
    if (e) throw e;
    M2.mem = m.data || []; M2.dem = d.data || []; M2.dep = p.data || []; M2.jour = j.data || [];
    M2.prefet = pr && pr.data === true;
  }
  window.renderAdminMaster2 = async function renderAdminMaster2(garder) {
    styleUneFois();
    const el = $("#adm-master2");
    if (!el) return;
    if (!garder) el.innerHTML = '<p class="text-muted">Chargement…</p>';
    try { await charger(); } catch (e) { el.innerHTML = sqlManque(e) ? MSG_SQL : `<p class="text-bad">${esc(errText(e))}</p>`; return; }
    dessinerAdmin(el);
  };
  function dessinerAdmin(el) {
    const encours = M2.mem.filter((m) => !["soutenu", "archive"].includes(m.etape));
    const n = (et) => M2.mem.filter((m) => m.etape === et).length;
    const q = M2.q.toLowerCase();
    let liste = M2.filtre === "cours" ? encours : M2.filtre === "fini" ? M2.mem.filter((m) => ["soutenu", "archive"].includes(m.etape)) : M2.mem;
    if (q) liste = liste.filter((m) => [m.prenoms, m.nom, m.titre, m.directeur, m.diocese].join(" ").toLowerCase().includes(q));
    const dernier = (id) => M2.dep.find((x) => x.memoire_id === id);
    el.innerHTML = `<div class="m2" style="display:flex;flex-direction:column;gap:14px">
      <p style="margin:0;color:var(--muted);max-width:62rem">Les mémoires de Master II. <b style="color:var(--ink)">L’étudiant dépose son travail</b> (Word, PDF ou photos) depuis « Mon mémoire » ; vous suivez chaque mémoire jusqu’à l’archivage. <b style="color:var(--ink)">La validation « prêt à imprimer » est réservée au Préfet des études.</b> La mise aux normes (page de titre, sigles, sommaire, table des matières, PDF A4 et Word) se fait d’un clic à partir du dernier Word déposé.</p>
      <div class="ligne">
        <div class="cpt"><b>${encours.length}</b><span>mémoire(s) en cours</span></div>
        <div class="cpt"><b>${n("depose")}</b><span>dépôt(s) à lire</span></div>
        <div class="cpt"><b>${n("a_valider")}</b><span>à valider</span></div>
        <div class="cpt"><b>${n("pret")}</b><span>prêt(s) à imprimer</span></div>
        <div class="cpt"><b>${M2.dem.length}</b><span>demande(s) de compte</span></div>
      </div>
      <div class="ligne">
        <button type="button" class="btn" id="m2Nouveau">＋ Nouveau mémoire</button>
        <a class="btn btn-ghost" href="/preparer-son-memoire.html" target="_blank" rel="noopener">📏 Normes du mémoire</a>
        <div class="seg" role="group" style="display:inline-flex;gap:4px">${[["cours", "En cours"], ["fini", "Soutenus et archivés"], ["tous", "Tous"]].map(([k, l]) => `<button type="button" class="btn btn-ghost btn-sm" data-f="${k}" aria-pressed="${M2.filtre === k}">${l}</button>`).join("")}</div>
        <input class="field" id="m2Q" style="max-width:240px;margin-left:auto" placeholder="🔎 Étudiant, titre, directeur…" value="${esc(M2.q)}">
      </div>
      ${M2.dem.length ? `<div class="carte"><h3 class="h2" style="font-size:17px;margin:0 0 6px">Demandes de compte (${M2.dem.length})</h3><ul class="liste">${M2.dem.map((x) => `<li><span style="flex:1 1 260px"><b>${esc([x.titre_rel, x.prenoms, x.nom].filter(Boolean).join(" "))}</b> <span class="tm">· ${esc(x.diocese || "—")} · ${esc(x.telephone || x.email_perso)}</span><br><span class="tm">${esc(x.titre || "titre non donné")}${x.directeur ? " · directeur : " + esc(x.directeur) : ""} · ${esc(quand(x.cree_le))}</span>${x.message ? `<br><span class="tm">« ${esc(x.message)} »</span>` : ""}</span><span class="ligne"><button type="button" class="btn btn-sm" data-acc="${x.id}">✓ Accepter et créer le compte</button><button type="button" class="btn btn-ghost btn-sm" data-ref="${x.id}">Refuser</button></span></li>`).join("")}</ul></div>` : ""}
      <div class="carte" style="padding:6px 10px 2px">${liste.length ? `<table><thead><tr><th>Étudiant</th><th>Titre du mémoire</th><th class="cache-tel">Directeur</th><th>Étape</th><th class="cache-tel">Dernier dépôt</th></tr></thead><tbody>${liste.map((m) => { const dd = dernier(m.id); return `<tr data-m="${m.id}" class="${M2.sel === m.id ? "sel" : ""}"><td><b>${esc(nomComplet(m))}</b><div class="tm">${esc(m.diocese)}</div></td><td>${esc(m.titre || "—")}<div class="tm">${esc(m.specialite)}</div></td><td class="cache-tel">${esc(m.directeur || "—")}</td><td><span class="pill ${PILL[m.etape] || "p-gris"}">${esc(lblEtape(m.etape))}</span>${m.user_id ? "" : '<div class="tm">pas de compte</div>'}</td><td class="cache-tel">${dd ? `v${dd.version} · ${esc(fmtDate(dd.depose_le.slice(0, 10), { day: "numeric", month: "short" }))}` : "—"}</td></tr>`; }).join("")}</tbody></table>` : `<p class="tm" style="padding:10px">${M2.mem.length ? "Aucun mémoire dans cette liste." : "Aucun mémoire pour l’instant. Les étudiants demandent un compte depuis Mon espace › Étudiant, ou vous créez le mémoire avec « ＋ Nouveau mémoire »."}</p>`}</div>
      <div id="m2Fiche"></div></div>`;
    el.querySelector("#m2Nouveau").addEventListener("click", () => formulaireMemoire(null));
    el.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { M2.filtre = b.dataset.f; dessinerAdmin(el); }));
    const qi = el.querySelector("#m2Q");
    qi.addEventListener("input", () => { M2.q = qi.value; clearTimeout(M2.t); M2.t = setTimeout(() => { dessinerAdmin(el); const z = el.querySelector("#m2Q"); z.focus(); z.setSelectionRange(z.value.length, z.value.length); }, 250); });
    el.querySelectorAll("tr[data-m]").forEach((tr) => tr.addEventListener("click", () => { M2.sel = M2.sel === tr.dataset.m ? null : tr.dataset.m; dessinerAdmin(el); if (M2.sel) el.querySelector("#m2Fiche").scrollIntoView({ behavior: "smooth", block: "start" }); }));
    el.querySelectorAll("[data-acc]").forEach((b) => b.addEventListener("click", async () => {
      const x = M2.dem.find((y) => y.id === b.dataset.acc);
      if (!(await confirmer("Accepter la demande ?", `<p>Le site crée le mémoire de <b>${esc([x.titre_rel, x.prenoms, x.nom].join(" "))}</b> et son compte de connexion. Vous recevrez l’identifiant et le mot de passe à lui envoyer.</p>`, "Accepter et créer le compte"))) return;
      b.disabled = true;
      try { const r = await appelFonction({ action: "creer_compte", demande_id: x.id, annee: typeof ANNEE !== "undefined" ? ANNEE : "" }); await renderAdminMaster2(true); M2.sel = r.memoire_id; dessinerAdmin(el); ficheAcces(M2.mem.find((m) => m.id === r.memoire_id) || x, r); }
      catch (e) { b.disabled = false; toast("Compte non créé", errText(e), "bad"); }
    }));
    el.querySelectorAll("[data-ref]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmer("Refuser la demande ?", "<p>La demande sera marquée « refusée ». Pensez à prévenir la personne.</p>", "Refuser", true))) return;
      const { error } = await sb.from("m2_demandes").update({ statut: "refusee", traite_le: new Date().toISOString() }).eq("id", b.dataset.ref);
      error ? toast("Impossible", errText(error), "bad") : (toast("Demande refusée", ""), renderAdminMaster2(true));
    }));
    if (M2.sel) dessinerFiche(el.querySelector("#m2Fiche"), M2.mem.find((m) => m.id === M2.sel));
  }

  function formulaireMemoire(m) {
    const v = m || { titre_rel: "Fr.", specialite: SPECIALITES[0], annee: typeof ANNEE !== "undefined" ? ANNEE : "" };
    const d = dialogue(`<h2 class="h2 mb-3">${m ? "Modifier le mémoire" : "Nouveau mémoire de Master II"}</h2><form id="m2MemForm"><div class="gf">
      ${choix("titre_rel", "Titre", ["Fr.", "Abbé", "P.", "Sr", "M.", "Mme"], v.titre_rel || "Fr.")}
      ${champ("diocese", "Diocèse ou congrégation", v.diocese || "", 'maxlength="120"')}
      ${champ("prenoms", "Prénom(s)", v.prenoms || "", 'required maxlength="80"')}
      ${champ("nom", "Nom", v.nom || "", 'required maxlength="80"')}
      ${champ("telephone", "Téléphone (WhatsApp)", v.telephone || "", 'maxlength="30"')}
      ${champ("email_perso", "Adresse email", v.email_perso || "", 'maxlength="120" type="email"')}</div>
      <div style="margin-top:10px">${champ("titre", "Titre du mémoire", v.titre || "", 'maxlength="300"')}</div>
      <div class="gf" style="margin-top:10px">${choix("specialite", "Spécialité", SPECIALITES.includes(v.specialite) ? SPECIALITES : [v.specialite, ...SPECIALITES], v.specialite)}
      ${champ("directeur", "Directeur de mémoire", v.directeur || "", 'maxlength="120"')}
      ${champ("annee", "Année académique", v.annee || "", 'maxlength="9" placeholder="2026-2027"')}</div>
      ${m ? `<label class="ch" style="margin-top:10px"><span>Note de l’administration (l’étudiant ne la voit pas)</span><textarea class="field" data-k="note_admin" rows="2">${esc(m.note_admin || "")}</textarea></label>` : ""}
      <div class="flex flex-wrap gap-2 mt-4"><button class="btn" type="submit">💾 Enregistrer</button><button class="btn btn-ghost" type="button" data-fermer>Annuler</button></div></form>`);
    d.querySelector("#m2MemForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const p = lireChamps(d);
      if (p.prenoms.length < 2 || p.nom.length < 2) { toast("Nom incomplet", "Écrivez le prénom et le nom.", "warn"); return; }
      p.maj_le = new Date().toISOString();
      const r = m ? await sb.from("m2_memoires").update(p).eq("id", m.id).select("id").single() : await sb.from("m2_memoires").insert(p).select("id").single();
      if (r.error) { toast("Non enregistré", errText(r.error), "bad"); return; }
      d.close(); M2.sel = r.data.id; toast("Enregistré", m ? "" : "Créez maintenant son compte avec « 🔑 Créer le compte »."); renderAdminMaster2(true);
    });
  }

  function dessinerFiche(box, m) {
    if (!box || !m) return;
    const deps = M2.dep.filter((x) => x.memoire_id === m.id), jour = M2.jour.filter((x) => x.memoire_id === m.id);
    const i = ETAPES.findIndex((x) => x[0] === m.etape);
    const bouton = (et, lbl, cls = "btn-ghost", extra = "") => `<button type="button" class="btn ${cls} btn-sm" data-et="${et}" ${extra}>${lbl}</button>`;
    box.innerHTML = `<div class="carte">
      <p class="eyebrow" style="margin:0">Mémoire de Master II · ${esc(m.specialite)}${m.annee ? " · " + esc(m.annee) : ""}</p>
      <h3 style="margin:2px 0 0;font-family:var(--font-title);font-size:22px;font-weight:600">${esc(m.titre || "Titre à préciser")}</h3>
      <p class="tm" style="margin:2px 0 0">${esc(nomComplet(m))}${m.diocese ? " · " + esc(m.diocese) : ""} · directeur : ${esc(m.directeur || "—")}${m.telephone ? ` · <a href="${esc(waLien(m.telephone))}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${m.email_perso ? ` · <a href="mailto:${esc(m.email_perso)}">${esc(m.email_perso)}</a>` : ""}</p>
      <div class="frise">${ETAPES.map(([k, l], j) => `<div class="${j < i ? "ok" : j === i ? "ici" : ""}">${esc(k === "a_valider" ? "À valider" : l)}</div>`).join("")}</div>
      ${boiteNormes(deps, m, false)}
      <div class="g2"><div>
        <h4 style="margin:0 0 6px;font-size:14.5px">Dépôts de l’étudiant (${deps.length})</h4>
        ${deps.length ? `<ul class="liste">${deps.map((x) => `<li><b>v${x.version}</b><span style="flex:1 1 200px">${esc(x.nom_fichier)} <span class="tm">· ${esc(taille(x.taille))} · ${esc(quand(x.depose_le))}</span>${x.commentaire ? `<br><span class="tm">« ${esc(x.commentaire)} »</span>` : ""}</span><button type="button" class="linkbtn text-sm" data-ouvrir="${esc(x.chemin)}">Ouvrir</button></li>`).join("")}</ul>` : '<p class="tm">Aucun dépôt pour l’instant.</p>'}
        <p style="margin:10px 0 0"><label class="btn btn-ghost btn-sm" style="cursor:pointer">📤 Déposer à sa place<input type="file" id="m2AdmFichier" accept="${TYPES}" hidden></label></p>
        <h4 style="margin:16px 0 6px;font-size:14.5px">Journal</h4>
        ${jour.length ? `<ul class="liste">${jour.slice(0, 12).map((x) => `<li><span class="pill ${PILL[x.etape] || "p-gris"}">${esc(lblEtape(x.etape))}</span><span style="flex:1 1 200px">${esc(x.remarque || "")}</span><span class="tm">${esc(quand(x.le))}</span></li>`).join("")}</ul>` : '<p class="tm">—</p>'}
      </div><div>
        <h4 style="margin:0 0 6px;font-size:14.5px">Compte de l’étudiant</h4>
        ${m.user_id ? `<p style="margin:0;text-align:left">Identifiant :<br><b style="font-family:ui-monospace,monospace;word-break:break-all">${esc(m.identifiant || "")}</b></p><p class="ligne" style="margin:8px 0 0"><button type="button" class="btn btn-ghost btn-sm" id="m2Mdp">🔑 Nouveau mot de passe</button></p>` : `<p class="tm" style="margin:0">Pas encore de compte.</p><p style="margin:8px 0 0"><button type="button" class="btn btn-sm" id="m2Compte">🔑 Créer le compte</button></p>`}
        <h4 style="margin:16px 0 6px;font-size:14.5px">Étape</h4>
        <label class="ch"><span>Remarque pour l’étudiant (il la lit dans « Mon mémoire »)</span><textarea class="field" id="m2Rem" rows="3" maxlength="2000" placeholder="Ex. : reprendre la bibliographie selon les normes du GSTF."></textarea></label>
        <div class="ligne" style="margin-top:8px">
          ${bouton("a_corriger", "↩ Renvoyer à corriger")}
          ${bouton("a_valider", "📖 À valider")}
          ${bouton("pret", "✅ Valider : prêt à imprimer", "", M2.prefet ? 'style="background:#2f7a4a;border-color:#2f7a4a"' : 'disabled title="Réservé au Préfet des études"')}
          ${bouton("soutenu", "🎓 Soutenu")}
          ${bouton("archive", "🗄 Archiver")}
        </div>
        ${M2.prefet ? "" : '<p class="tm" style="margin:6px 0 0">La validation « prêt à imprimer » est réservée au Préfet des études.</p>'}
        ${m.note_admin ? `<div class="remarque" style="border-color:var(--gold)"><b class="tm">Note de l’administration</b><br>${esc(m.note_admin)}</div>` : ""}
        <p class="ligne" style="margin:14px 0 0"><button type="button" class="btn btn-ghost btn-sm" id="m2Modif">✏️ Modifier les informations</button></p>
      </div></div></div>`;
    box.querySelectorAll("[data-ouvrir]").forEach((b) => b.addEventListener("click", () => ouvrirFichier(b.dataset.ouvrir)));
    brancherNormes(box, deps, m);
    box.querySelector("#m2Modif").addEventListener("click", () => formulaireMemoire(m));
    const c = box.querySelector("#m2Compte"), mp = box.querySelector("#m2Mdp");
    c && c.addEventListener("click", async () => { c.disabled = true; try { const r = await appelFonction({ action: "creer_compte", memoire_id: m.id }); await renderAdminMaster2(true); ficheAcces(m, r); } catch (e) { c.disabled = false; toast("Compte non créé", errText(e), "bad"); } });
    mp && mp.addEventListener("click", async () => { if (!(await confirmer("Nouveau mot de passe ?", "<p>L’ancien mot de passe ne marchera plus. Vous recevrez le nouveau à envoyer à l’étudiant.</p>", "Créer un nouveau mot de passe"))) return; try { ficheAcces(m, await appelFonction({ action: "nouveau_mdp", memoire_id: m.id })); } catch (e) { toast("Impossible", errText(e), "bad"); } });
    box.querySelectorAll("[data-et]").forEach((b) => b.addEventListener("click", async () => {
      const et = b.dataset.et, rem = box.querySelector("#m2Rem").value.trim();
      if (et === "a_corriger" && !rem) { toast("Remarque nécessaire", "Écrivez ce que l’étudiant doit corriger.", "warn"); box.querySelector("#m2Rem").focus(); return; }
      if (et === "pret" && !(await confirmer("Valider ce mémoire ?", `<p>« ${esc(m.titre || "")} » passe à <b>prêt à imprimer</b>. L’étudiant ne pourra plus déposer de nouvelle version.</p>`, "Valider"))) return;
      b.disabled = true;
      const { error } = await sb.rpc("m2_etape", { p_memoire: m.id, p_etape: et, p_remarque: rem });
      b.disabled = false;
      error ? toast("Étape non changée", errMsg(error), "bad") : (toast("Étape : " + lblEtape(et), rem ? "La remarque est visible par l’étudiant." : ""), renderAdminMaster2(true));
    }));
    const f = box.querySelector("#m2AdmFichier");
    f.addEventListener("change", async () => { if (f.files[0]) { await envoyer(m.id, [...f.files], "Déposé par l’administration"); renderAdminMaster2(true); } });
  }

  async function ouvrirFichier(chemin) {
    const w = window.open("", "_blank");
    const { data, error } = await sb.storage.from("memoires").createSignedUrl(chemin, 600);
    if (error || !data) { w && w.close(); toast("Fichier introuvable", errText(error), "bad"); return; }
    w ? (w.location.href = data.signedUrl) : (location.href = data.signedUrl);
  }

  /* ---------- envoi des fichiers (étudiant ou administration) ---------- */
  async function envoyer(memoireId, fichiers, commentaire) {
    for (const f of fichiers) {
      if (!TYPES_RE.test(f.name)) { toast("Fichier refusé", `« ${f.name} » : Word, PDF, OpenDocument ou photo seulement.`, "warn"); return false; }
      if (f.size > MAX) { toast("Fichier trop lourd", `« ${f.name} » dépasse 50 Mo. Enregistrez-le en PDF ou réduisez les images.`, "warn"); return false; }
    }
    let n = 0;
    for (const f of fichiers) {
      const propre = f.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "_").slice(-80);
      const chemin = `${memoireId}/${Date.now()}_${propre}`;
      const up = await sb.storage.from("memoires").upload(chemin, f, { contentType: f.type || "application/octet-stream", upsert: false });
      if (up.error) { toast("Envoi impossible", /bucket|not found/i.test(up.error.message || "") ? "Exécutez d’abord 202_memoires_master.sql dans Supabase." : errMsg(up.error), "bad"); return false; }
      const c = fichiers.length > 1 ? `${commentaire ? commentaire + " · " : ""}page ${++n} sur ${fichiers.length}` : commentaire;
      const { error } = await sb.rpc("m2_deposer", { p_memoire: memoireId, p_chemin: chemin, p_nom: f.name, p_type: f.type || "", p_taille: f.size, p_commentaire: c || "" });
      if (error) { toast("Dépôt non enregistré", errMsg(error), "bad"); return false; }
    }
    toast("Dépôt reçu ✓", fichiers.length > 1 ? `${fichiers.length} fichiers` : fichiers[0].name);
    return true;
  }

  /* ---------- Portail Étudiant › Mon mémoire ---------- */
  window.renderMonMemoirePortail = async function () {
    styleUneFois();
    const pan = $("#panel-etudiant");
    if (!pan) return;
    ["[data-login]", "#newStuCta", "#inscriptionBox", "#stuApp", "#stuNot"].forEach((s) => pan.querySelectorAll(s).forEach((x) => { x.hidden = true; }));
    let box = $("#m2Etu");
    if (!box) { pan.insertAdjacentHTML("afterbegin", '<div id="m2Etu" class="m2 max-w-3xl"></div>'); box = $("#m2Etu"); }
    box.hidden = false;
    box.innerHTML = '<p class="text-muted">Chargement…</p>';
    const mid = state.profil && state.profil.memoire_id;
    const [m, d, j] = await Promise.all([
      sb.from("m2_memoires").select("*").eq("id", mid).maybeSingle(),
      sb.from("m2_depots").select("*").eq("memoire_id", mid).order("version", { ascending: false }),
      sb.from("m2_journal").select("*").eq("memoire_id", mid).order("le", { ascending: false }).limit(50),
    ]);
    if (m.error || !m.data) { box.innerHTML = `<p class="text-bad">${esc(m.error ? errText(m.error) : "Mémoire introuvable : adressez-vous au Préfet des études.")}</p>`; return; }
    const me = m.data, deps = d.data || [], jour = j.data || [];
    const ferme = ["pret", "soutenu", "archive"].includes(me.etape);
    const ordre = ["inscrit", "depose", "a_valider", "pret", "soutenu", "archive"];
    const pos = me.etape === "a_corriger" ? 1 : ordre.indexOf(me.etape);
    const remarques = jour.filter((x) => x.remarque && x.etape !== "depose");
    box.innerHTML = `<p class="eyebrow" style="margin:0">Portail Étudiant · Master II</p>
      <h2 data-titre-page class="font-display text-3xl font-semibold" style="margin:2px 0 4px">Mon mémoire</h2>
      <p class="tm" style="margin:0 0 14px">${esc(me.titre || "Titre à préciser")} · directeur : ${esc(me.directeur || "—")}</p>
      ${me.etape === "a_corriger" && remarques[0] ? `<div class="remarque" style="margin:0 0 12px"><b>À corriger</b> · ${esc(quand(remarques[0].le))}<br>${esc(remarques[0].remarque)}</div>` : ""}
      <div class="carte" style="margin-bottom:12px">${ferme ? `<p style="margin:0"><b>✅ ${esc(ETAPES_ETU[me.etape])}</b></p><p class="tm" style="margin:4px 0 0">Les dépôts sont fermés. Pour une modification, adressez-vous au Préfet des études.</p>` : `
        <div class="depot"><div style="font-size:30px">📤</div><div style="font-weight:700;font-size:16px">Déposer mon travail</div>
        <div class="tm" style="margin:2px 0 10px">Word (de préférence), PDF, OpenDocument, ou photos des pages. 50 Mo au plus par fichier.</div>
        <label class="btn" style="cursor:pointer;display:inline-block">Choisir le fichier<input type="file" id="m2Fichier" accept="${TYPES}" multiple hidden></label>
        <input class="field" id="m2Com" style="margin-top:10px" maxlength="1000" placeholder="Un mot pour le Préfet des études (facultatif)"></div>`}
        <p class="tm" style="margin:8px 0 0">${deps.length ? `Dernier dépôt : version ${deps[0].version}, ${esc(quand(deps[0].depose_le))} ✓` : "Aucun dépôt pour l’instant."}</p></div>
      ${boiteNormes(deps, me, true)}
      <div class="carte" style="margin-bottom:12px"><p style="margin:0 0 6px;font-weight:700">Où en est mon mémoire</p><ol class="etu-etapes">
        ${ordre.map((k, x) => `<li class="${x < pos ? "ok" : x === pos ? "ici" : ""}"><b class="r">${x < pos ? "✓" : x + 1}</b>${esc(x === pos ? ETAPES_ETU[me.etape] : ETAPES_ETU[k].split(" :")[0])}</li>`).join("")}</ol></div>
      ${remarques.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">Remarques du Séminaire</p>${remarques.slice(0, 8).map((x) => `<div class="remarque"><span class="tm">${esc((ETAPES_ETU[x.etape] || x.etape).split(" :")[0])} · ${esc(quand(x.le))}</span><br>${esc(x.remarque)}</div>`).join("")}</div>` : ""}
      ${deps.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0 0 4px;font-weight:700">Mes dépôts</p><ul class="liste">${deps.map((x) => `<li><b>v${x.version}</b><span style="flex:1 1 180px">${esc(x.nom_fichier)} <span class="tm">· ${esc(taille(x.taille))} · ${esc(quand(x.depose_le))}</span></span><button type="button" class="linkbtn text-sm" data-ouvrir="${esc(x.chemin)}">Ouvrir</button></li>`).join("")}</ul></div>` : ""}
      <p class="tm">Les normes : <a href="/preparer-son-memoire.html" target="_blank" rel="noopener">🎓 Préparer son mémoire</a> · <button type="button" class="linkbtn" id="m2Pw">🔑 Changer mon mot de passe</button></p>`;
    box.querySelectorAll("[data-ouvrir]").forEach((b) => b.addEventListener("click", () => ouvrirFichier(b.dataset.ouvrir)));
    brancherNormes(box, deps, me);
    box.querySelector("#m2Pw").addEventListener("click", () => { window.scrollTo(0, 0); showPwPanel("change"); });
    const f = box.querySelector("#m2Fichier");
    f && f.addEventListener("change", async () => {
      const fs = [...f.files];
      if (!fs.length) return;
      const lbl = f.closest("label"); lbl.style.opacity = ".6"; lbl.firstChild.textContent = "Envoi en cours…";
      const ok = await envoyer(me.id, fs, box.querySelector("#m2Com").value.trim());
      if (ok) window.renderMonMemoirePortail(); else { lbl.style.opacity = ""; lbl.firstChild.textContent = "Choisir le fichier"; f.value = ""; }
    });
  };


  /* =====================================================================
     v674 : MISE AUX NORMES DU GSTF (page « Préparer son mémoire »)
     Word (.docx) déposé → lu dans le navigateur (rien n'est envoyé ailleurs) →
     page de titre, dédicace, remerciements, sigles et abréviations, sommaire,
     corps (titres, notes de bas de page, citations longues, bibliographie),
     table des matières à la fin avec les pages → PDF A4 (Paged.js) et Word (.docx).
     ===================================================================== */
  const LIB_MAMMOTH = "https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js";
  const LIB_DOCX = "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
  const SIGLES_CONNUS = {
    LG: "Lumen gentium", GS: "Gaudium et spes", DV: "Dei Verbum", SC: "Sacrosanctum Concilium", AG: "Ad gentes",
    UR: "Unitatis redintegratio", NA: "Nostra aetate", DH: "Dignitatis humanae", PO: "Presbyterorum ordinis",
    OT: "Optatam totius", AA: "Apostolicam actuositatem", CD: "Christus Dominus", PC: "Perfectae caritatis",
    OE: "Orientalium Ecclesiarum", IM: "Inter mirifica", DzH: "Denzinger-Hünermann, Symboles et définitions de la foi catholique",
    CEC: "Catéchisme de l’Église catholique", CIC: "Code de droit canonique", SCh: "Sources chrétiennes",
    PG: "Patrologie grecque (Migne)", PL: "Patrologie latine (Migne)", AAS: "Acta Apostolicae Sedis",
    CTI: "Commission théologique internationale", PDV: "Pastores dabo vobis", RH: "Redemptor hominis",
    DM: "Dives in misericordia", DeV: "Dominum et vivificantem", RM: "Redemptoris missio", FR: "Fides et ratio",
    VS: "Veritatis splendor", EV: "Evangelium vitae", EG: "Evangelii gaudium", LS: "Laudato si’", AL: "Amoris laetitia",
    FT: "Fratelli tutti", DCE: "Deus caritas est", SS: "Spe salvi", CiV: "Caritas in veritate", VD: "Verbum Domini",
    EN: "Evangelii nuntiandi", HV: "Humanae vitae", EdE: "Ecclesia de Eucharistia", NMI: "Novo millennio ineunte",
    CA: "Centesimus annus", SRS: "Sollicitudo rei socialis", LE: "Laborem exercens", FC: "Familiaris consortio",
    CL: "Christifideles laici", MD: "Mulieris dignitatem", RMa: "Redemptoris Mater", EiA: "Ecclesia in Africa",
    AM: "Africae munus", DI: "Dominus Iesus", LF: "Lumen fidei", BJ: "Bible de Jérusalem", TOB: "Traduction œcuménique de la Bible",
  };
  const ABREV_CONNUES = [["Ibid.", "Ibidem : même auteur, même ouvrage", /\bIbid\./], ["Id.", "Idem : même auteur, autre ouvrage", /(^|[\s(])Id\.\s/],
    ["op. cit.", "Opere citato : ouvrage déjà cité", /\bop\.\s?cit\./i], ["art. cit.", "Articulo citato : article déjà cité", /\bart\.\s?cit\./i],
    ["cf.", "Confer : se reporter à", /(^|[\s(])cf\./i]];
  const sansAcc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const MAJ = (s) => sansAcc(s).toUpperCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

  /* --- 1. lire le Word --- */
  async function lireWord(ab) {
    await chargerScript(LIB_MAMMOTH);
    const r = await window.mammoth.convertToHtml({ arrayBuffer: ab }, {
      styleMap: ["p[style-name='Quote'] => blockquote > p:fresh", "p[style-name='Intense Quote'] => blockquote > p:fresh",
        "p[style-name='Citation'] => blockquote > p:fresh", "p[style-name='Block Text'] => blockquote > p:fresh",
        "p[style-name='Title'] => p.titre-doc:fresh", "p[style-name='Subtitle'] => p.titre-doc:fresh",
        "p[style-name='Footnote Text'] => p:fresh", "r[style-name='Strong'] => strong", "r[style-name='Emphasis'] => em",
        "small-caps => span.pc"],
    });
    return r.value;
  }

  /* --- 2. du HTML au modèle --- */
  // run : { x, b, i, sup, sub, pc } ou { note: [runs] }
  function runsDe(n, f, notes, out) {
    out = out || [];
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { if (c.nodeValue) out.push({ x: c.nodeValue.replace(/\s+/g, " "), ...f }); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.tagName.toLowerCase();
      const a = c.matches("sup") && c.querySelector("a[href^='#footnote-'],a[href^='#endnote-']");
      if (a || (t === "a" && /^#(foot|end)note-\d/.test(c.getAttribute("href") || ""))) {
        const id = (a || c).getAttribute("href").slice(1);
        if (notes[id]) out.push({ note: notes[id] });
        continue;
      }
      if (t === "br") { out.push({ x: " ", ...f }); continue; }
      if (t === "img") continue;
      const g = { ...f };
      if (t === "strong" || t === "b") g.b = 1;
      if (t === "em" || t === "i") g.i = 1;
      if (t === "sup") g.sup = 1;
      if (t === "sub") g.sub = 1;
      if (c.classList.contains("pc")) g.pc = 1;
      runsDe(c, g, notes, out);
    }
    return out;
  }
  const texteDe = (runs) => runs.map((r) => r.x || "").join("").replace(/\s+/g, " ").trim();
  const nettoyerRuns = (runs) => { // espaces en trop au début et à la fin
    const r = runs.filter((x) => x.note || x.x);
    while (r.length && r[0].x != null && !r[0].x.trim()) r.shift();
    if (r.length && r[0].x != null) r[0] = { ...r[0], x: r[0].x.replace(/^\s+/, "") };
    while (r.length && r[r.length - 1].x != null && !r[r.length - 1].x.trim()) r.pop();
    if (r.length && r[r.length - 1].x != null) r[r.length - 1] = { ...r[r.length - 1], x: r[r.length - 1].x.replace(/\s+$/, "") };
    return r;
  };
  const toutGras = (el) => { const t = el.textContent.trim(); if (!t) return false; let g = ""; el.querySelectorAll("strong,b").forEach((s) => { g += s.textContent; }); return g.replace(/\s/g, "").length >= t.replace(/\s/g, "").length * 0.9; };

  function niveauTitre(texte, tag, gras, apresChap) {
    const T = MAJ(texte);
    if (T.length > 200) return null;
    if (/^((PREMIERE|DEUXIEME|TROISIEME|QUATRIEME|CINQUIEME|SIXIEME|SECONDE|DERNIERE)\s+PARTIE|PARTIE\s+([IVX]+|\d+|UNE|DEUX|TROIS|QUATRE)\b)/.test(T)) return { niv: 0 };
    if (/^CHAPITRE\s+([IVXLC]+|\d+|PREMIER|UN|DEUX|TROIS|QUATRE|CINQ|SIX|SEPT|HUIT|NEUF|DIX)\b/.test(T)) return { niv: 1 };
    const court = T.length < 70;
    if (court && (tag || gras || T === texte.trim().toUpperCase())) {
      if (/^(TABLE DES MATIERES|TABLE SOMMAIRE|SOMMAIRE|PLAN( DU MEMOIRE| DU TRAVAIL)?)\s*$/.test(T)) return { niv: 1, sp: "tdm" };
      if (/^(LISTE DES )?(SIGLES|ABREVIATIONS)( ET (ABREVIATIONS|SIGLES))?( UTILISE(E)?S)?\s*$/.test(T)) return { niv: 1, sp: "sigles" };
      if (/^REMERCIEMENTS?\s*$/.test(T)) return { niv: 1, sp: "remerciements" };
      if (/^DEDICACE\s*$/.test(T)) return { niv: 1, sp: "dedicace" };
      if (/^(BIBLIOGRAPHIE|REFERENCES BIBLIOGRAPHIQUES|SOURCES ET BIBLIOGRAPHIE|BIBLIOGRAPHIE GENERALE)\b/.test(T)) return { niv: 1, sp: "biblio" };
      if (/^(ANNEXES?|INDEX|GLOSSAIRE|RESUMES?|ABSTRACT|AVANT-PROPOS|PREFACE)\b/.test(T)) return { niv: 1, sp: "autre" };
      if (/^(INTRODUCTION|CONCLUSION) GENERALE\b/.test(T)) return { niv: 1, sp: "autre" };
      if (/^(INTRODUCTION|CONCLUSION)\s*$/.test(T)) return tag === "h1" || (!apresChap && /^INTRO/.test(T)) ? { niv: 1, sp: "autre" } : { niv: tag ? Math.min(4, Math.max(2, +tag[1])) : 2 };
    }
    if (tag || gras) {
      if (/^\d+\.\d+\.\d+/.test(T)) return { niv: 4 };
      if (/^\d+\.\d+/.test(T)) return { niv: 3 };
      if (/^(\d+|[IVX]+|[A-H])[.)]\s/.test(T) && (tag || court)) return { niv: 2 };
    }
    if (tag) return { niv: Math.min(4, Math.max(1, +tag[1])) };
    return null;
  }

  function analyser(html) {
    const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
    const notes = {};
    doc.querySelectorAll("li[id^='footnote-'],li[id^='endnote-']").forEach((li) => {
      li.querySelectorAll("a[href^='#footnote-ref-'],a[href^='#endnote-ref-']").forEach((a) => a.remove());
      const rr = []; li.querySelectorAll("p").forEach((p, k) => { if (k) rr.push({ x: " " }); runsDe(p, {}, {}, rr); });
      if (!li.querySelector("p")) runsDe(li, {}, {}, rr);
      notes[li.id] = nettoyerRuns(rr);
    });
    doc.querySelectorAll("ol").forEach((ol) => { if (ol.querySelector("li[id^='footnote-'],li[id^='endnote-']")) ol.remove(); });

    const brut = []; // blocs bruts
    const ajouterP = (el, extra) => {
      const imgs = [...el.querySelectorAll("img")].map((i) => i.getAttribute("src")).filter((s) => /^data:image\/(png|jpe?g|gif)/.test(s || ""));
      const runs = nettoyerRuns(runsDe(el, {}, notes));
      const t = texteDe(runs);
      imgs.forEach((src) => brut.push({ t: "img", src }));
      if (t || runs.some((r) => r.note)) brut.push({ t: "p", runs, texte: t, gras: toutGras(el), ...extra });
    };
    for (const el of doc.body.children) {
      const tag = el.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) { const runs = nettoyerRuns(runsDe(el, {}, notes)); brut.push({ t: "p", runs, texte: texteDe(runs), tag }); }
      else if (tag === "p") ajouterP(el, el.classList.contains("titre-doc") ? { titreDoc: 1 } : {});
      else if (tag === "blockquote") el.querySelectorAll("p").forEach((p) => ajouterP(p, { cit: 1 }));
      else if (tag === "ul" || tag === "ol") [...el.querySelectorAll(":scope > li")].forEach((li, k) => ajouterP(li, { puce: tag === "ul" ? "–" : k + 1 + "." }));
      else if (tag === "table") {
        const rows = [...el.querySelectorAll("tr")].map((tr) => [...tr.children].map((td) => nettoyerRuns(runsDe(td, {}, notes))));
        if (rows.length) brut.push({ t: "table", rows });
      } else ajouterP(el);
    }

    // 3. structure
    const R = { blocs: [], dedicace: [], remerciements: [], siglesEtu: {}, rapport: { titres: [0, 0, 0, 0, 0], notes: 0, mots: 0, cit: 0, biblio: 0, img: 0, tab: 0, ancienneGarde: 0, ancienTdm: 0, sansTitre: 0 } };
    let zone = "debut", vuChap = false, premier = brut.findIndex((b) => b.t === "p" && niveauTitre(b.texte, b.tag, b.gras, false));
    if (premier < 0) { R.rapport.sansTitre = 1; premier = 0; }
    const avant = brut.slice(0, premier);
    if (avant.length && avant.length <= 25 && avant.every((b) => b.t !== "p" || b.texte.length < 300)) R.rapport.ancienneGarde = avant.filter((b) => b.t === "p").length;
    else avant.forEach((b) => R.blocs.push(b.t === "p" ? { t: b.cit ? "cit" : "p", runs: b.runs, puce: b.puce } : b));
    let n = 0;
    for (const b of brut.slice(premier)) {
      if (zone === "tdm" && b.t === "p" && (/\.{2,}|…|\t/.test(b.texte) || /\s\d{1,3}\s*$/.test(b.texte))) continue; // lignes de l’ancien sommaire
      if (b.t !== "p") { if (zone === "sigles" || zone === "tdm") continue; (zone === "dedicace" || zone === "remerciements" ? R[zone] : R.blocs).push(b); continue; }
      const h = b.titreDoc ? null : niveauTitre(b.texte, b.tag, b.gras, vuChap);
      if (h) {
        if (h.sp === "tdm") { zone = "tdm"; R.rapport.ancienTdm = 1; continue; }
        if (h.sp === "sigles") { zone = "sigles"; continue; }
        if (h.sp === "dedicace" || h.sp === "remerciements") { zone = h.sp; continue; }
        if (zone === "tdm" && h.niv >= 2) continue; // lignes de l'ancien sommaire
        if (zone === "biblio" && h.niv >= 2) { R.blocs.push({ t: "h", niv: 2, rub: 1, runs: b.runs, texte: b.texte, id: "t" + ++n }); continue; }
        if (zone === "tdm" && R.blocs.some((x) => x.t === "h" && MAJ(x.texte) === MAJ(b.texte))) continue;
        zone = h.sp === "biblio" ? "biblio" : "corps";
        if (h.niv <= 1 && !h.sp) vuChap = true;
        R.rapport.titres[h.niv]++;
        R.blocs.push({ t: "h", niv: h.niv, sp: h.sp || "", runs: b.runs, texte: b.texte, id: "t" + ++n });
        continue;
      }
      if (zone === "tdm") continue;
      if (zone === "sigles") {
        const m = b.texte.match(/^([A-Za-zÀ-ÿ][\wÀ-ÿ.’'-]{0,11})\s*(?:[:=–—\t-]|\s{2,})\s*(.+)$/);
        if (m) R.siglesEtu[m[1].trim()] = m[2].trim();
        continue;
      }
      if (zone === "dedicace" || zone === "remerciements") { R[zone].push({ t: "p", runs: b.runs }); continue; }
      if (zone === "biblio" && b.gras && b.texte.length < 90 && !/[.;]$/.test(b.texte)) { R.blocs.push({ t: "h", niv: 2, rub: 1, runs: b.runs, texte: b.texte, id: "t" + ++n }); continue; }
      if (zone === "biblio") { R.rapport.biblio++; R.blocs.push({ t: "bib", runs: nettoyerRuns([{ x: (b.runs[0] && b.runs[0].x != null ? "" : "") }, ...b.runs.map((r, k) => k === 0 && r.x != null ? { ...r, x: r.x.replace(/^\s*[-–—•·]\s*/, "") } : r)]) }); continue; }
      let cit = !!b.cit, runs = b.runs;
      if (!cit && b.texte.length > 280 && /^«/.test(b.texte) && /»\s*[.,;:]?\s*(\(.{0,40}\))?\s*$/.test(b.texte)) cit = true;
      if (cit) {
        R.rapport.cit++;
        runs = runs.map((r, k) => r.x != null && k === 0 ? { ...r, x: r.x.replace(/^«\s*/, "") } : r);
        const d = runs.length - 1 - [...runs].reverse().findIndex((r) => r.x != null && r.x.includes("»"));
        if (d >= 0 && d < runs.length) runs = runs.map((r, k) => k === d ? { ...r, x: r.x.replace(/\s*»(?!.*»)/, "") } : r);
      }
      R.blocs.push({ t: cit ? "cit" : "p", runs, puce: b.puce });
    }
    // statistiques
    const tout = [...R.blocs, ...R.dedicace, ...R.remerciements];
    tout.forEach((b) => (b.runs || []).forEach((r) => { if (r.note) R.rapport.notes++; }));
    R.rapport.mots = tout.reduce((s, b) => s + (b.runs ? texteDe(b.runs).split(/\s+/).filter(Boolean).length : 0), 0);
    R.rapport.img = R.blocs.filter((b) => b.t === "img").length; R.rapport.tab = R.blocs.filter((b) => b.t === "table").length;
    // sigles employés
    const plein = tout.map((b) => b.runs ? texteDe(b.runs.flatMap((r) => r.note ? [{ x: " " }, ...r.note, { x: " " }] : [r])) : "").join("\n");
    const sig = { ...R.siglesEtu };
    for (const [s, v] of Object.entries(SIGLES_CONNUS)) if (!sig[s] && new RegExp(`(^|[\\s(\\[;,])${s}\\.?\\s*\\d`).test(plein)) sig[s] = v;
    for (const [s, v, re] of ABREV_CONNUES) if (!sig[s] && re.test(plein)) sig[s] = v;
    R.sigles = Object.keys(sig).sort((a, b) => sansAcc(a).localeCompare(sansAcc(b), "fr", { sensitivity: "base" })).map((s) => [s, sig[s]]);
    R.rapport.sigles = R.sigles.length; R.rapport.siglesEtu = Object.keys(R.siglesEtu).length;
    return R;
  }

  /* --- 3. HTML pour Paged.js (PDF A4) --- */
  const runsHtml = (runs) => runs.map((r) => {
    if (r.note) return `<span class="fn">${runsHtml(r.note)}</span>`;
    let h = esc(r.x);
    if (r.pc) h = `<span class="pc">${h}</span>`;
    if (r.sup) h = `<sup>${h}</sup>`; if (r.sub) h = `<sub>${h}</sub>`;
    if (r.i) h = `<i>${h}</i>`; if (r.b) h = `<b>${h}</b>`;
    return h;
  }).join("");
  const moisAnnee = () => new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  function gardeInfos(m) {
    return { titre: (m.titre || "Titre du mémoire").toUpperCase(), nature: `Mémoire de Master II en ${m.specialite || "théologie"}`,
      annee: m.annee ? "Année académique " + m.annee.replace("-", "–") : "", candidat: nomComplet(m), directeur: m.directeur || "", date: "Faliarivo, " + moisAnnee() };
  }
  function htmlNormes(R, m, logo) {
    const g = gardeInfos(m);
    const heads = R.blocs.filter((b) => b.t === "h" && !b.rub);
    const ligne = (b, cls) => `<a href="#${b.id}" data-cible="${b.id}" class="${cls}"><span class="t">${runsHtml(b.runs.filter((r) => !r.note))}</span><span class="ld"></span><span class="pg"></span></a>`;
    const corps = []; let prec = null;
    for (const b of R.blocs) {
      if (b.t === "h") {
        const cl = b.rub ? "rub" : b.niv === 0 ? "partie" : b.niv === 1 ? "chap" + (prec && prec.t === "h" && prec.niv === 0 ? " suite" : "") + (b.sp ? " sp" : "") : "n" + b.niv;
        corps.push(`<h${Math.min(6, b.niv + 1)} id="${b.id}" class="${cl}">${runsHtml(b.runs)}</h${Math.min(6, b.niv + 1)}>`);
      } else if (b.t === "p") corps.push(`<p>${b.puce ? `<span class="puce">${esc(b.puce)}</span> ` : ""}${runsHtml(b.runs)}</p>`);
      else if (b.t === "cit") corps.push(`<p class="cit">${runsHtml(b.runs)}</p>`);
      else if (b.t === "bib") corps.push(`<p class="bib">– ${runsHtml(b.runs)}</p>`);
      else if (b.t === "img") corps.push(`<p class="fig"><img src="${b.src}" alt=""></p>`);
      else if (b.t === "table") corps.push(`<table class="tab">${b.rows.map((r) => `<tr>${r.map((c) => `<td>${runsHtml(c)}</td>`).join("")}</tr>`).join("")}</table>`);
      prec = b;
    }
    const lim = (id, titre, contenu) => `<section class="lim" id="${id}"><h1 class="hlim">${titre}</h1>${contenu}</section>`;
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(m.titre || "Mémoire")} – aux normes du GSTF</title>
<style>
@page { size: 210mm 297mm; margin: 25mm 25mm 20mm 35mm; @footnote { border-top: .5pt solid #000; padding-top: 1.5mm; margin-top: 4mm; } }
html { font: 12pt/1.5 'Times New Roman', 'Liberation Serif', Tinos, Times, serif; color: #000; }
body { margin: 0; }
p { margin: 0; text-align: justify; text-indent: 1.25cm; hyphens: auto; orphans: 2; widows: 2; }
p:has(.fn), .cit:has(.fn) { break-inside: avoid; } /* Paged.js 0.4.3 répète parfois un morceau de paragraphe coupé qui porte une note */
.fn { float: footnote; font-size: 10pt; line-height: 1.15; text-indent: 0; text-align: justify; font-weight: normal; font-style: normal; }
::footnote-call { content: counter(footnote); vertical-align: super; font-size: 65%; line-height: 0; }
.pc { font-variant: small-caps; }
h1, h2, h3, h4, h5 { font-size: 12pt; line-height: 1.3; break-after: avoid; hyphens: none; text-indent: 0; }
h1.partie { break-before: page; text-align: center; text-transform: uppercase; font-size: 14pt; margin: 70mm 0 0; }
h2.chap { break-before: page; text-align: center; text-transform: uppercase; font-size: 13pt; margin: 0 0 9mm; }
h2.chap.suite { break-before: auto; margin-top: 18mm; }
.n2 { font-weight: bold; margin: 7mm 0 3mm; } .n3 { font-weight: bold; font-style: italic; margin: 5mm 0 2mm; } .n4, .n5 { font-style: italic; font-weight: normal; margin: 4mm 0 2mm; }
.rub { font-weight: bold; font-variant: small-caps; margin: 6mm 0 3mm; }
.cit { margin: 3mm 0 3mm 1.5cm; font-size: 11pt; line-height: 1.15; text-indent: 0; }
.bib { padding-left: 1cm; text-indent: -1cm; line-height: 1.15; margin: 0 0 2.5mm; text-align: left; }
.fig { text-align: center; text-indent: 0; margin: 4mm 0; break-inside: avoid; } .fig img { max-width: 100%; max-height: 150mm; }
table.tab { border-collapse: collapse; width: 100%; font-size: 10.5pt; line-height: 1.2; margin: 3mm 0; } .tab td { border: .5pt solid #444; padding: 1mm 1.5mm; vertical-align: top; } .tab td p { text-indent: 0; }
.puce { display: inline-block; min-width: 5mm; }
.garde { break-after: page; height: 250mm; position: relative; text-align: center; }
.garde .inst { display: flex; align-items: center; gap: 6mm; justify-content: center; font-size: 12pt; font-weight: bold; line-height: 1.35; text-transform: uppercase; }
.garde .inst img { width: 24mm; height: 24mm; object-fit: contain; }
.garde .filet { width: 60mm; margin: 6mm auto 0; border-top: .8pt solid #000; }
.garde .titre { margin: 50mm 8mm 0; font-size: 17pt; font-weight: bold; line-height: 1.35; }
.garde .nature { margin-top: 14mm; font-style: italic; font-size: 13pt; }
.garde .annee { margin-top: 4mm; }
.garde .personnes { position: absolute; left: 0; right: 0; bottom: 34mm; display: flex; justify-content: space-between; text-align: left; font-size: 12pt; line-height: 1.4; }
.garde .personnes div:last-child { text-align: right; }
.garde .date { position: absolute; left: 0; right: 0; bottom: 6mm; }
.lim, .sommaire, .tdm { break-before: page; }
.hlim { text-align: center; text-transform: uppercase; font-size: 13pt; margin: 0 0 9mm; }
#dedicace p { text-align: right; font-style: italic; text-indent: 0; margin-top: 100mm; }
.sig { display: flex; gap: 4mm; text-indent: 0; margin: 0 0 1.5mm; line-height: 1.3; } .sig b { flex: 0 0 22mm; } .sig span { font-style: italic; }
.sigle-note { text-indent: 0; font-size: 11pt; margin-top: 6mm; line-height: 1.3; }
nav a { display: flex; align-items: baseline; color: #000; text-decoration: none; line-height: 1.35; margin: 0 0 1.6mm; }
nav a .t { flex: 0 1 auto; } nav a .ld { flex: 1 1 6mm; border-bottom: .8pt dotted #000; margin: 0 1.5mm; min-width: 6mm; } nav a .pg { flex: 0 0 auto; min-width: 8mm; text-align: right; }
nav a.n0 { font-weight: bold; text-transform: uppercase; margin-top: 4mm; } nav a.n1 { font-weight: bold; padding-left: 0; } nav a.n2 { padding-left: 7mm; } nav a.n3 { padding-left: 14mm; font-size: 11.5pt; } nav a.n4 { padding-left: 21mm; font-size: 11pt; font-style: italic; }
.pagedjs_page { position: relative; } .pnum { position: absolute; right: 25mm; bottom: 9mm; font: 11pt 'Times New Roman', 'Liberation Serif', Times, serif; }
#gstf-barre { position: fixed; top: 0; left: 0; right: 0; z-index: 9; background: #1d4fb8; color: #fff; font: 600 14px system-ui, sans-serif; padding: 10px 14px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
#gstf-barre button { font: 600 14px system-ui, sans-serif; padding: 6px 12px; border-radius: 8px; border: 0; cursor: pointer; }
@media screen { body { background: #e9edf3; padding-top: 50px; } .pagedjs_page { background: #fff; margin: 0 auto 8mm; box-shadow: 0 2px 8px #0003; } }
@media print { #gstf-barre, #gstf-attente { display: none !important; } }
</style></head><body>
<section class="garde">
  <div class="inst">${logo ? `<img src="${logo}" alt="">` : ""}<div>Université Catholique de Madagascar<br>Grand Séminaire de Théologie<br>Sainte Thérèse de l’Enfant-Jésus – Faliarivo</div></div>
  <div class="filet"></div>
  <div class="titre">${esc(g.titre)}</div>
  <div class="nature">${esc(g.nature)}</div>
  <div class="annee">${esc(g.annee)}</div>
  <div class="personnes"><div>Candidat :<br><b>${esc(g.candidat)}</b></div><div>Directeur :<br><b>${esc(g.directeur)}</b></div></div>
  <div class="date">${esc(g.date)}</div>
</section>
${R.dedicace.length ? lim("dedicace", "", R.dedicace.map((b) => `<p>${runsHtml(b.runs)}</p>`).join("")).replace('<h1 class="hlim"></h1>', "") : ""}
${R.remerciements.length ? lim("remerciements", "Remerciements", R.remerciements.map((b) => `<p>${runsHtml(b.runs)}</p>`).join("")) : ""}
${R.sigles.length ? lim("sigles", "Sigles et abréviations", R.sigles.map(([s, v]) => `<p class="sig"><b>${esc(s)}</b><span>${esc(v)}</span></p>`).join("") + '<p class="sigle-note">Les références de l’Écriture sainte sont données dans le texte, selon les abréviations de la Bible de Jérusalem ; les documents du Magistère par leur sigle et leur numéro.</p>') : ""}
<section class="sommaire"><h1 class="hlim">Sommaire</h1><nav>${heads.filter((b) => b.niv <= 1).map((b) => ligne(b, "n" + b.niv)).join("")}<a href="#tdm" data-cible="tdm" class="n1"><span class="t">Table des matières</span><span class="ld"></span><span class="pg"></span></a></nav></section>
<main>${corps.join("\n")}</main>
<section class="tdm" id="tdm"><h1 class="hlim">Table des matières</h1><nav>${heads.map((b) => ligne(b, "n" + Math.min(4, b.niv))).join("")}</nav></section>
<div id="gstf-barre"><span>⏳ Mise en page aux normes du GSTF… (jusqu’à une minute)</span></div>
<script>
const mots = (t) => String(t || '').replace(/\\s+/g, '').length; /* signes, sans les espaces */
window.GSTF_MOTS0 = mots(document.querySelector('main').textContent);
window.apresMiseEnPage = function () {
  const pages = [...document.querySelectorAll('.pagedjs_page')];
  pages.forEach((p, i) => { if (i > 0) { const d = document.createElement('div'); d.className = 'pnum'; d.textContent = i + 1; p.appendChild(d); } });
  document.querySelectorAll('nav a[data-cible]').forEach((a) => {
    const c = document.querySelector('.pagedjs_pages #' + a.dataset.cible); const p = c && c.closest('.pagedjs_page');
    if (p) a.querySelector('.pg').textContent = pages.indexOf(p) + 1;
  });
  const b = document.getElementById('gstf-barre');
  b.innerHTML = '<span>✅ Aux normes du GSTF : ' + pages.length + ' pages A4. Pour le PDF : « Imprimer » puis « Enregistrer au format PDF ».</span>';
  const k = document.createElement('button'); k.textContent = '🖨 Imprimer / Enregistrer en PDF'; k.onclick = () => window.print(); b.appendChild(k);
  /* contrôle : rien de perdu ni de répété pendant la mise en page */
  const m1 = mots([...document.querySelectorAll('.pagedjs_pages main')].map((x) => x.textContent).join(' ')) + mots([...document.querySelectorAll('.pagedjs_footnote_area')].map((x) => x.textContent).join(' '));
  window.GSTF_MOTS1 = m1;
  if (Math.abs(m1 - window.GSTF_MOTS0) > 3) { b.style.background = '#b00020'; b.firstChild.textContent = '⚠️ Contrôle : ' + Math.abs(m1 - window.GSTF_MOTS0) + ' signe(s) ' + (m1 > window.GSTF_MOTS0 ? 'en trop' : 'en moins') + ' après la mise en page. N’imprimez pas ce PDF : prenez le Word aux normes, ou prévenez le Préfet des études.'; }
  window.GSTF_PAGES = pages.length; try { window.opener && window.opener.postMessage({ gstfMemoirePages: pages.length }, '*'); } catch (e) {}
};
setTimeout(() => { if (!window.GSTF_PAGES && !document.querySelector('.pagedjs_page')) { const b = document.getElementById('gstf-barre'); b.style.background = '#b00020'; b.firstChild.textContent = '⚠️ La mise en page n’a pas pu se faire (connexion lente ?). Rechargez la page (F5).'; } }, 120000);
<\/script><script src="${PAGED_JS}" integrity="${SRI[PAGED_JS]}" crossorigin="anonymous"><\/script><script>
(function () { let fait = false, n = -1, stable = 0; const fin = () => { if (fait) return; fait = true; window.apresMiseEnPage(); };
  try { window.PagedPolyfill && window.PagedPolyfill.on && window.PagedPolyfill.on('rendered', () => setTimeout(fin, 50)); } catch (e) {}
  const t = setInterval(() => { const k = document.querySelectorAll('.pagedjs_page').length; if (k && k === n) { if (++stable >= 3) { clearInterval(t); fin(); } } else { stable = 0; n = k; } }, 700);
})();
<\/script></body></html>`;
  }

  /* --- 4. Word (.docx) aux normes --- */
  async function logoPng() {
    try {
      const im = new Image(); im.src = "/logo-144.webp"; await im.decode();
      const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
      return { dataUrl: c.toDataURL("image/png"), buf: await (await fetch(c.toDataURL("image/png"))).arrayBuffer() };
    } catch { return null; }
  }
  async function wordNormes(R, m, logo) {
    await chargerScript(LIB_DOCX);
    const D = window.docx, g = gardeInfos(m), FN = {}; let nf = 0;
    const runs = (rr, extra = {}) => rr.flatMap((r) => {
      if (r.note) { FN[++nf] = { children: [new D.Paragraph({ style: "FootnoteText", alignment: D.AlignmentType.JUSTIFIED, spacing: { line: 240, after: 0 }, indent: { firstLine: 0 }, children: runs(r.note, { size: 20 }) })] }; return [new D.FootnoteReferenceRun(nf)]; }
      const f = { text: r.x }; if (r.b) f.bold = true; if (r.i) f.italics = true; if (r.pc) f.smallCaps = true; if (r.sup) f.superScript = true; if (r.sub) f.subScript = true;
      return [new D.TextRun({ ...f, ...extra })]; /* rien de « faux » écrit : le style du titre s’applique */
    });
    const P = (o) => new D.Paragraph(o);
    const centre = (texte, o = {}, r = {}) => P({ alignment: D.AlignmentType.CENTER, indent: { firstLine: 0 }, ...o, children: [new D.TextRun({ text: texte, ...r })] });
    const lim = (titre) => P({ style: "TitreLiminaire", pageBreakBefore: true, children: [new D.TextRun(titre)] });
    const enfants = [];
    // page de titre
    const inst = ["UNIVERSITÉ CATHOLIQUE DE MADAGASCAR", "GRAND SÉMINAIRE DE THÉOLOGIE", "SAINTE THÉRÈSE DE L’ENFANT-JÉSUS – FALIARIVO"];
    if (logo) enfants.push(P({ alignment: D.AlignmentType.CENTER, indent: { firstLine: 0 }, children: [new D.ImageRun({ data: logo.buf, transformation: { width: 90, height: 90 } })] }));
    inst.forEach((t) => enfants.push(centre(t, { spacing: { after: 0, line: 300 } }, { bold: true })));
    enfants.push(centre("", { spacing: { after: 2400 } }));
    enfants.push(centre(g.titre, { spacing: { after: 600, line: 360 } }, { bold: true, size: 34 }));
    enfants.push(centre(g.nature, { spacing: { after: 120 } }, { italics: true, size: 26 }));
    if (g.annee) enfants.push(centre(g.annee, { spacing: { after: 2200 } }));
    const cell = (a, b, al) => new D.TableCell({ borders: { top: { style: D.BorderStyle.NONE }, bottom: { style: D.BorderStyle.NONE }, left: { style: D.BorderStyle.NONE }, right: { style: D.BorderStyle.NONE } },
      children: [P({ alignment: al, indent: { firstLine: 0 }, spacing: { line: 300 }, children: [new D.TextRun(a)] }), P({ alignment: al, indent: { firstLine: 0 }, spacing: { line: 300 }, children: [new D.TextRun({ text: b, bold: true })] })] });
    enfants.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, columnWidths: [4800, 4800], borders: { top: { style: D.BorderStyle.NONE }, bottom: { style: D.BorderStyle.NONE }, left: { style: D.BorderStyle.NONE }, right: { style: D.BorderStyle.NONE }, insideHorizontal: { style: D.BorderStyle.NONE }, insideVertical: { style: D.BorderStyle.NONE } },
      rows: [new D.TableRow({ children: [cell("Candidat :", g.candidat, D.AlignmentType.LEFT), cell("Directeur :", g.directeur, D.AlignmentType.RIGHT)] })] }));
    enfants.push(P({ spacing: { after: 1400 }, children: [] }));
    enfants.push(centre(g.date));
    if (R.dedicace.length) { enfants.push(P({ pageBreakBefore: true, spacing: { before: 5600 }, indent: { firstLine: 0 }, alignment: D.AlignmentType.RIGHT, children: runs(R.dedicace.flatMap((b, k) => k ? [{ x: " " }, ...b.runs] : b.runs), { italics: true }) })); }
    if (R.remerciements.length) { enfants.push(lim("REMERCIEMENTS")); R.remerciements.forEach((b) => enfants.push(P({ children: runs(b.runs) }))); }
    if (R.sigles.length) {
      enfants.push(lim("SIGLES ET ABRÉVIATIONS"));
      R.sigles.forEach(([s, v]) => enfants.push(P({ indent: { firstLine: 0, left: 1247, hanging: 1247 }, spacing: { line: 300, after: 60 }, tabStops: [{ type: D.TabStopType.LEFT, position: 1247 }], alignment: D.AlignmentType.LEFT, children: [new D.TextRun({ text: s, bold: true }), new D.TextRun({ text: "\t" + v, italics: true })] })));
    }
    enfants.push(lim("SOMMAIRE"));
    enfants.push(new D.TableOfContents("Sommaire", { hyperlink: true, headingStyleRange: "1-2" }));
    const aide = () => P({ indent: { firstLine: 0 }, children: [new D.TextRun({ text: "(Si cette table est vide – Word : clic droit dessus › « Mettre à jour les champs » ; LibreOffice : Outils › Mettre à jour › Tout mettre à jour.)", italics: true, size: 18, color: "888888" })] });
    enfants.push(aide());
    // corps
    const HN = [D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3, D.HeadingLevel.HEADING_4, D.HeadingLevel.HEADING_5];
    let prec = null;
    for (const b of R.blocs) {
      if (b.t === "h") enfants.push(P({ heading: b.rub ? HN[2] : HN[Math.min(4, b.niv)], pageBreakBefore: b.niv <= 1 && !b.rub && !(b.niv === 1 && prec && prec.t === "h" && prec.niv === 0), children: runs(b.runs) }));
      else if (b.t === "p") enfants.push(P({ children: runs(b.puce ? [{ x: b.puce + " " }, ...b.runs] : b.runs) }));
      else if (b.t === "cit") enfants.push(P({ indent: { left: 851, firstLine: 0 }, spacing: { line: 276, before: 120, after: 120 }, children: runs(b.runs, { size: 22 }) }));
      else if (b.t === "bib") enfants.push(P({ indent: { left: 567, hanging: 567 }, spacing: { line: 276, after: 100 }, alignment: D.AlignmentType.LEFT, children: runs([{ x: "– " }, ...b.runs]) }));
      else if (b.t === "img") {
        try { const im = new Image(); im.src = b.src; await im.decode(); const w = Math.min(560, im.naturalWidth), h = Math.round(w * im.naturalHeight / Math.max(1, im.naturalWidth));
          enfants.push(P({ alignment: D.AlignmentType.CENTER, indent: { firstLine: 0 }, children: [new D.ImageRun({ data: await (await fetch(b.src)).arrayBuffer(), transformation: { width: w, height: h } })] })); } catch {}
      } else if (b.t === "table") enfants.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.rows.map((r) => new D.TableRow({ children: r.map((c) => new D.TableCell({ children: [P({ indent: { firstLine: 0 }, spacing: { line: 240 }, alignment: D.AlignmentType.LEFT, children: runs(c, { size: 21 }) })] })) })) }));
      prec = b;
    }
    enfants.push(lim("TABLE DES MATIÈRES"));
    enfants.push(new D.TableOfContents("Table des matières", { hyperlink: true, headingStyleRange: "1-5" }));
    enfants.push(aide());
    const h = (run, para) => ({ run: { font: "Times New Roman", size: 24, color: "000000", ...run }, paragraph: { keepNext: true, indent: { firstLine: 0 }, ...para } });
    const docu = new D.Document({
      creator: "Grand Séminaire de Faliarivo", title: m.titre || "Mémoire", features: { updateFields: true }, footnotes: FN,
      styles: {
        default: {
          document: { run: { font: "Times New Roman", size: 24 }, paragraph: { spacing: { line: 360, after: 0 }, alignment: D.AlignmentType.JUSTIFIED, indent: { firstLine: 709 } } },
          heading1: h({ size: 28, bold: true, allCaps: true }, { alignment: D.AlignmentType.CENTER, spacing: { before: 3600, after: 480 } }),
          heading2: h({ size: 26, bold: true, allCaps: true }, { alignment: D.AlignmentType.CENTER, spacing: { before: 240, after: 480 } }),
          heading3: h({ bold: true }, { alignment: D.AlignmentType.LEFT, spacing: { before: 360, after: 160 } }),
          heading4: h({ bold: true, italics: true }, { alignment: D.AlignmentType.LEFT, spacing: { before: 280, after: 120 } }),
          heading5: h({ italics: true }, { alignment: D.AlignmentType.LEFT, spacing: { before: 240, after: 100 } }),
        },
        paragraphStyles: [
          { id: "TitreLiminaire", name: "Titre liminaire", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: "Times New Roman", size: 26, bold: true }, paragraph: { alignment: D.AlignmentType.CENTER, spacing: { after: 480 }, indent: { firstLine: 0 } } },
          { id: "FootnoteText", name: "footnote text", basedOn: "Normal", run: { font: "Times New Roman", size: 20 }, paragraph: { spacing: { line: 240, after: 0 }, indent: { firstLine: 0 } } },
        ],
      },
      sections: [{
        properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 1417, bottom: 1134, left: 1984, right: 1417, footer: 567 } } },
        footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.RIGHT, indent: { firstLine: 0 }, children: [new D.TextRun({ children: [D.PageNumber.CURRENT] })] })] }), first: new D.Footer({ children: [new D.Paragraph({ children: [] })] }) },
        children: enfants,
      }],
    });
    return D.Packer.toBlob(docu);
  }

  /* --- 5. branchements : télécharger le dépôt, rapport, boutons --- */
  const CACHE = {};
  const estWord = (d) => /\.docx$/i.test(d.nom_fichier || d.chemin || "");
  async function preparer(dep) {
    if (CACHE[dep.id]) return CACHE[dep.id];
    const { data, error } = await sb.storage.from("memoires").download(dep.chemin);
    if (error || !data) throw new Error("Fichier introuvable : " + errText(error));
    const R = analyser(await lireWord(await data.arrayBuffer()));
    return (CACHE[dep.id] = R);
  }
  function rapportHtml(R) {
    const r = R.rapport, t = r.titres;
    const li = (ic, txt, cls = "") => `<li style="flex-wrap:nowrap"><span style="width:20px;flex:none;text-align:center">${ic}</span><span style="flex:1 1 0;min-width:0${cls ? ";color:" + cls : ""}">${txt}</span></li>`;
    return `<ul class="liste">
      ${li("📄", `Word lu : <b>${r.mots.toLocaleString("fr-FR")} mots</b>, <b>${r.notes}</b> note(s) de bas de page${r.img ? `, ${r.img} image(s)` : ""}${r.tab ? `, ${r.tab} tableau(x)` : ""}`)}
      ${li("📑", r.sansTitre ? "<b>Aucun titre reconnu</b> : demandez à l’étudiant d’utiliser les styles « Titre 1, Titre 2… » de Word, ou d’écrire « CHAPITRE I », « 1.1 »…" : `Titres reconnus : ${t[0] ? t[0] + " partie(s), " : ""}${t[1]} chapitre(s) ou grande(s) section(s), ${t[2] + t[3] + t[4]} sous-titre(s) → sommaire au début, table des matières à la fin`, r.sansTitre ? "#8a5208" : "")}
      ${li("📏", "Mis aux normes : A4, Times New Roman 12, interligne 1,5, justifié, alinéa ; notes en 10 pt interligne simple, numérotées de suite ; marges 3,5 / 2,5 / 2,5 / 2 cm ; numéro de page en bas à droite, pas sur la page de titre")}
      ${li("🎓", `Page de titre faite par le site${r.ancienneGarde ? " (celle du fichier est remplacée)" : ""}`)}
      ${li("🔤", r.sigles ? `Sigles et abréviations : <b>${r.sigles}</b>${r.siglesEtu ? ` (dont ${r.siglesEtu} de la liste de l’étudiant)` : " trouvés dans le texte"}` : "Aucun sigle trouvé")}
      ${r.ancienTdm ? li("🗑", "L’ancien sommaire du fichier est retiré : le site refait le sommaire et la table des matières avec les vraies pages") : ""}
      ${r.cit ? li("❝", `${r.cit} citation(s) longue(s) mise(s) en retrait, sans guillemets, en 11 pt`) : ""}
      ${r.biblio ? li("📚", `Bibliographie : ${r.biblio} référence(s), tiret, deuxième ligne en retrait, interligne simple`) : li("📚", "Pas de bibliographie reconnue (titre « BIBLIOGRAPHIE » attendu)", "#8a5208")}
    </ul><p class="tm" style="margin:6px 0 0">La vérification des références, des sigles et de la langue viendra dans la version suivante.</p>`;
  }
  async function ouvrirPdfNormes(dep, m) {
    const w = window.open("", "_blank");
    if (w) w.document.write('<p style="font:16px system-ui;padding:20px">⏳ Lecture du Word et mise aux normes…</p>');
    try {
      const R = await preparer(dep), logo = await logoPng();
      const u = URL.createObjectURL(new Blob([htmlNormes(R, m, logo && logo.dataUrl)], { type: "text/html;charset=utf-8" }));
      if (w) w.location.href = u; else location.href = u;
      setTimeout(() => URL.revokeObjectURL(u), 120000);
      return R;
    } catch (e) { w && w.close(); toast("Mise aux normes impossible", errText(e), "bad"); return null; }
  }
  async function telechargerWordNormes(dep, m) {
    toast("Préparation du Word aux normes…", "Quelques secondes.");
    try {
      const R = await preparer(dep), logo = await logoPng(), b = await wordNormes(R, m, logo);
      const nom = `Memoire_${sansAcc(m.nom || "").replace(/[^\w]+/g, "_")}_aux_normes_v${dep.version}.docx`;
      telecharger(nom, b);
      toast("Word aux normes prêt", "À l’ouverture, Word demande de mettre à jour les champs : répondez « Oui » (sommaire et table des matières).");
      return R;
    } catch (e) { toast("Word impossible", errText(e), "bad"); return null; }
  }
  function boiteNormes(deps, m, pourEtudiant) {
    const w = deps.find(estWord);
    if (!deps.length) return "";
    if (!w) return `<div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">📏 Mise aux normes</p><p class="tm" style="margin:4px 0 0">La mise aux normes se fait à partir d’un fichier <b>Word (.docx)</b>. ${pourEtudiant ? "Déposez votre travail en Word (dans Word ou LibreOffice : « Enregistrer sous » › .docx)." : "Le dernier dépôt n’est pas un Word : demandez la version .docx à l’étudiant."}</p></div>`;
    return `<div class="carte" style="margin-bottom:12px" id="m2Normes" data-dep="${esc(w.id)}"><p style="margin:0;font-weight:700">📏 ${pourEtudiant ? "Mon mémoire aux normes" : "Mise aux normes"} <span class="tm" style="font-weight:400">· d’après le Word v${w.version}${w !== deps[0] ? " (le dernier dépôt n’est pas un Word)" : ""}</span></p>
      <div class="ligne" style="margin-top:8px"><button type="button" class="btn btn-sm" data-n="pdf">📄 PDF A4 aux normes</button><button type="button" class="btn btn-ghost btn-sm" data-n="word">📝 Word aux normes</button><button type="button" class="btn btn-ghost btn-sm" data-n="rapport">🔎 Ce que le site fait</button></div>
      <div data-n-rapport class="tm" style="margin-top:6px">${pourEtudiant ? "Le site refait votre page de titre, la liste des sigles, le sommaire, la table des matières et toute la mise en page. Gardez votre fichier : le Word aux normes est une copie que vous pouvez continuer à corriger." : ""}</div></div>`;
  }
  function brancherNormes(box, deps, m) {
    const z = box.querySelector("#m2Normes"); if (!z) return;
    const dep = deps.find((d) => d.id === z.dataset.dep), r = z.querySelector("[data-n-rapport]");
    const montrer = (R) => { if (R) r.innerHTML = rapportHtml(R); };
    z.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        if (b.dataset.n === "pdf") montrer(await ouvrirPdfNormes(dep, m));
        else if (b.dataset.n === "word") montrer(await telechargerWordNormes(dep, m));
        else { r.innerHTML = "⏳ Lecture du Word…"; montrer(await preparer(dep)); }
      } catch (e) { r.textContent = errText(e); }
      b.disabled = false;
    }));
  }
  window.m2NormesTest = { analyser, htmlNormes, wordNormes, lireWord, rapportHtml };

  window.__M_master = 1;
})();
