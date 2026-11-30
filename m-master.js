/* GSTF : morceau « master », chargé à la demande (v673).
   Mémoires de Master II, première version :
   - Administration › Notes et documents › Master II : demandes de compte, mémoires, comptes, dépôts, étapes ;
     la validation « prêt à imprimer » est réservée au Préfet des études (contrôlée aussi par la base).
   - Portail Étudiant › Mon mémoire (compte Master II) : déposer son travail (Word, PDF, OpenDocument, photos),
     suivre les étapes, lire les remarques.
   - Formulaire public « Demander un compte Master II ».
   Base : 202_memoires_master.sql ; comptes : fonction « master2 ».
   La mise aux normes (page de titre, tables, PDF A4, Word) viendra dans une version suivante. */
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
      <p style="margin:0;color:var(--muted);max-width:62rem">Les mémoires de Master II. <b style="color:var(--ink)">L’étudiant dépose son travail</b> (Word, PDF ou photos) depuis « Mon mémoire » ; vous suivez chaque mémoire jusqu’à l’archivage. <b style="color:var(--ink)">La validation « prêt à imprimer » est réservée au Préfet des études.</b> La mise aux normes automatique (page de titre, tables, PDF A4, Word) arrive dans la prochaine version.</p>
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
      <div class="carte" style="margin-bottom:12px"><p style="margin:0 0 6px;font-weight:700">Où en est mon mémoire</p><ol class="etu-etapes">
        ${ordre.map((k, x) => `<li class="${x < pos ? "ok" : x === pos ? "ici" : ""}"><b class="r">${x < pos ? "✓" : x + 1}</b>${esc(x === pos ? ETAPES_ETU[me.etape] : ETAPES_ETU[k].split(" :")[0])}</li>`).join("")}</ol></div>
      ${remarques.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">Remarques du Séminaire</p>${remarques.slice(0, 8).map((x) => `<div class="remarque"><span class="tm">${esc((ETAPES_ETU[x.etape] || x.etape).split(" :")[0])} · ${esc(quand(x.le))}</span><br>${esc(x.remarque)}</div>`).join("")}</div>` : ""}
      ${deps.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0 0 4px;font-weight:700">Mes dépôts</p><ul class="liste">${deps.map((x) => `<li><b>v${x.version}</b><span style="flex:1 1 180px">${esc(x.nom_fichier)} <span class="tm">· ${esc(taille(x.taille))} · ${esc(quand(x.depose_le))}</span></span><button type="button" class="linkbtn text-sm" data-ouvrir="${esc(x.chemin)}">Ouvrir</button></li>`).join("")}</ul></div>` : ""}
      <p class="tm">Les normes : <a href="/preparer-son-memoire.html" target="_blank" rel="noopener">🎓 Préparer son mémoire</a> · <button type="button" class="linkbtn" id="m2Pw">🔑 Changer mon mot de passe</button></p>`;
    box.querySelectorAll("[data-ouvrir]").forEach((b) => b.addEventListener("click", () => ouvrirFichier(b.dataset.ouvrir)));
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

  window.__M_master = 1;
})();
