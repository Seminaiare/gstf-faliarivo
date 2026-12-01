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
  const M2 = { cpt: null, tri: "risque", mem: [], dem: [], dep: [], jour: [], sel: null, filtre: "cours", q: "", prefet: null, comm: [], reg: null, notesAdm: {}, appl: {}, rem: {}, langue: {}, pagesVues: {}, pdfPour: null, onglet: "suivi", comm203: null, reg203: null };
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
.m2 .cpt{flex:1 1 120px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;text-align:left;font:inherit;color:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}
.m2 .cpt:hover{border-color:color-mix(in srgb,var(--accent) 45%,var(--line))}
.m2 .cpt[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 14%,transparent)}
.m2 .cpt b{display:block;font-size:22px;line-height:1.2;color:var(--accent);font-family:var(--font-body,inherit);font-weight:700;font-variant-numeric:lining-nums tabular-nums;font-feature-settings:"lnum" 1,"tnum" 1}
.m2 .cpt.rouge b{color:#b42318}.m2 .cpt.zero b{color:var(--muted)}
.m2 .cpt span{font-size:12.5px;color:var(--muted)}
.m2 .met{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;line-height:1.3}
.m2 .met i{width:11px;height:11px;border-radius:50%;flex:none;display:inline-block}
.m2 .met-0 i{background:#2f9e5a}.m2 .met-1 i{background:#e9a10a}.m2 .met-2 i{background:#d92d20}.m2 .met-x i{background:#c3c8d2}
.m2 .meteo-carte{border-left:4px solid #c3c8d2;padding:8px 12px;border-radius:8px;background:color-mix(in srgb,var(--line) 25%,var(--surface));margin:10px 0 4px;font-size:13.5px}
.m2 .meteo-carte.m-1{border-color:#e9a10a;background:#fff8e8}.m2 .meteo-carte.m-2{border-color:#d92d20;background:#fdf1f0}.m2 .meteo-carte.m-0{border-color:#2f9e5a;background:#eef8f1}
.m2 .meteo-carte ul{margin:4px 0 0;padding-left:18px}
.m2 .imp-apercu{max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:8px;margin-top:8px}
.m2 .imp-apercu td,.m2 .imp-apercu th{padding:4px 6px;font-size:12.5px}
.m2 .imp-apercu tr.dbl td{color:var(--muted);text-decoration:line-through}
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
.m2 .seul-tel{display:none}
@media (max-width:760px){.m2 .g2,.m2 .gf{grid-template-columns:1fr}.m2 .cache-tel{display:none}.m2 .seul-tel{display:block}.m2 .frise div{font-size:9.5px}}
.m2 .m2-ong{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--line);margin:4px 0 14px}
.m2 .m2-ong button{background:none;border:0;border-bottom:3px solid transparent;padding:8px 12px;font-weight:600;font-size:13.5px;color:var(--muted);white-space:nowrap;cursor:pointer}
.m2 .m2-ong button[aria-selected=true]{color:var(--accent);border-color:var(--accent)}
.m2 .h4m{margin:0 0 6px;font-size:14.5px}
.m2 .m2-diff{max-height:420px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:13px;margin-top:6px}
.m2 .m2-diff p{margin:0 0 6px;padding:4px 6px;border-radius:4px}.m2 .m2-diff .da{background:#e8f6ec}.m2 .m2-diff .dr{background:#fdecec;text-decoration:line-through;color:#7a1f24}.m2 .m2-diff .dm{background:#f4f6fa}
.m2 .m2-diff ins{background:#c9ecd4;text-decoration:none}.m2 .m2-diff del{background:#f7cfcf;color:#7a1f24}
.m2 .m2-jury{display:grid;grid-template-columns:.8fr 1.6fr;gap:4px;padding:6px;border:1px solid var(--line);border-radius:8px;margin-bottom:6px}
.m2 table.m2-notes td{padding:5px 4px;border-bottom:1px solid var(--line);font-size:13.5px}.m2 table.m2-notes td+td{white-space:nowrap}.m2 table.m2-notes input{width:80px;display:inline-block}

#m2Dlg.large{max-width:min(860px,calc(100vw - 24px))}
#m2Dlg{max-width:min(600px,calc(100vw - 24px));width:100%;border:1px solid var(--line);border-radius:12px;padding:20px;background:var(--surface);color:var(--ink)}
#m2Dlg::backdrop{background:#0006}
</style>`);
  }
  function dialogue(html, large) {
    styleUneFois();
    let d = document.getElementById("m2Dlg");
    if (!d) { document.body.insertAdjacentHTML("beforeend", '<dialog id="m2Dlg" class="m2"></dialog>'); d = document.getElementById("m2Dlg"); }
    d.classList.toggle("large", !!large);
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
    /* v675 : commentaires, réglages, notes de l’administration (203_master_parcours.sql) */
    const [c, r, na] = await Promise.all([
      sb.from("m2_commentaires").select("*").order("le", { ascending: false }).then((x) => x, (x) => ({ error: x })),
      sb.from("m2_reglages").select("valeur").eq("cle", "master2").maybeSingle().then((x) => x, (x) => ({ error: x })),
      sb.from("m2_notes_admin").select("*").then((x) => x, (x) => ({ error: x })),
    ]);
    M2.comm203 = !c.error; M2.reg203 = !r.error;
    M2.comm = c.data || []; M2.reg = (r.data && r.data.valeur) || null;
    M2.notesAdm = {}; (na.data || []).forEach((x) => { M2.notesAdm[x.memoire_id] = x.texte; });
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
    const MT = {}; M2.mem.forEach((m) => { MT[m.id] = meteo(m); });
    const risque = encours.filter((m) => MT[m.id].niv >= 1), rouges = risque.filter((m) => MT[m.id].niv === 2).length;
    const sansCompte = encours.filter((m) => !m.user_id);
    let liste = M2.filtre === "cours" ? encours : M2.filtre === "fini" ? M2.mem.filter((m) => ["soutenu", "archive"].includes(m.etape)) : M2.mem;
    if (M2.cpt === "risque") liste = risque;
    else if (M2.cpt && M2.cpt !== "cours") liste = M2.mem.filter((m) => m.etape === M2.cpt);
    if (q) liste = liste.filter((m) => [m.prenoms, m.nom, m.titre, m.directeur, m.diocese].join(" ").toLowerCase().includes(q));
    const tri = M2.tri || "risque";
    liste = liste.slice().sort(tri === "nom" ? (a, b) => (a.nom || "").localeCompare(b.nom || "", "fr") || (a.prenoms || "").localeCompare(b.prenoms || "", "fr")
      : tri === "recent" ? (a, b) => String(b.maj_le || "").localeCompare(String(a.maj_le || ""))
      : (a, b) => MT[b.id].niv - MT[a.id].niv || String(b.maj_le || "").localeCompare(String(a.maj_le || "")));
    const dernier = (id) => M2.dep.find((x) => x.memoire_id === id);
    const cpt = (k, v, lbl, cls = "") => `<button type="button" class="cpt ${v ? cls : "zero"}" data-cpt="${k}" aria-pressed="${M2.cpt === k}"><b>${v}</b><span>${lbl}</span></button>`;
    el.innerHTML = `<div class="m2" style="display:flex;flex-direction:column;gap:14px">
      <p style="margin:0;color:var(--muted);max-width:62rem">Les mémoires de Master II. <b style="color:var(--ink)">L’étudiant dépose son travail</b> (Word, PDF ou photos) depuis « Mon mémoire » ; vous suivez chaque mémoire jusqu’à l’archivage. <b style="color:var(--ink)">La validation « prêt à imprimer » est réservée au Préfet des études.</b> La mise aux normes (page de titre, sigles, sommaire, table des matières, PDF A4 et Word) se fait d’un clic à partir du dernier Word déposé.</p>
      ${vueEnsemble()}
      <div class="ligne" style="align-items:stretch">
        ${cpt("cours", encours.length, "mémoire(s) en cours")}
        ${cpt("risque", risque.length, rouges ? `à surveiller (${rouges} en difficulté)` : "à surveiller", rouges ? "rouge" : "")}
        ${cpt("depose", n("depose"), "dépôt(s) à lire")}
        ${cpt("a_valider", n("a_valider"), "à valider")}
        ${cpt("pret", n("pret"), "prêt(s) à imprimer")}
        ${cpt("dem", M2.dem.length, "demande(s) de compte")}
      </div>
      <div class="ligne">
        <button type="button" class="btn" id="m2Nouveau">＋ Nouveau mémoire</button>
        <button type="button" class="btn btn-ghost" id="m2Import">📥 Importer une liste</button>
        ${sansCompte.length ? `<button type="button" class="btn btn-ghost" id="m2Comptes">🔑 Créer les comptes manquants (${sansCompte.length})</button>` : ""}
        <a class="btn btn-ghost" href="/preparer-son-memoire.html" target="_blank" rel="noopener">📏 Normes du mémoire</a>
      </div>
      <div class="ligne">
        <div class="seg" role="group" style="display:inline-flex;gap:4px">${[["cours", "En cours"], ["fini", "Soutenus et archivés"], ["tous", "Tous"]].map(([k, l]) => `<button type="button" class="btn btn-ghost btn-sm" data-f="${k}" aria-pressed="${!M2.cpt && M2.filtre === k}">${l}</button>`).join("")}</div>
        <input class="field" id="m2Q" style="flex:1 1 220px;max-width:320px" placeholder="🔎 Étudiant, titre, directeur…" value="${esc(M2.q)}">
        <label class="tm" style="display:inline-flex;gap:6px;align-items:center">Trier <select class="field" id="m2Tri" style="width:auto;padding-top:4px;padding-bottom:4px">${[["risque", "à surveiller d’abord"], ["recent", "les plus récents"], ["nom", "par nom"]].map(([k, l]) => `<option value="${k}" ${tri === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        ${M2.cpt ? `<button type="button" class="linkbtn text-sm" id="m2CptX">✕ Enlever le filtre</button>` : ""}
      </div>
      ${M2.dem.length ? `<div class="carte" id="m2Dem"><h3 class="h2" style="font-size:17px;margin:0 0 6px">Demandes de compte (${M2.dem.length})</h3><ul class="liste">${M2.dem.map((x) => `<li><span style="flex:1 1 260px"><b>${esc([x.titre_rel, x.prenoms, x.nom].filter(Boolean).join(" "))}</b> <span class="tm">· ${esc(x.diocese || "—")} · ${esc(x.telephone || x.email_perso)}</span><br><span class="tm">${esc(x.titre || "titre non donné")}${x.directeur ? " · directeur : " + esc(x.directeur) : ""} · ${esc(quand(x.cree_le))}</span>${x.message ? `<br><span class="tm">« ${esc(x.message)} »</span>` : ""}</span><span class="ligne"><button type="button" class="btn btn-sm" data-acc="${x.id}">✓ Accepter et créer le compte</button><button type="button" class="btn btn-ghost btn-sm" data-ref="${x.id}">Refuser</button></span></li>`).join("")}</ul></div>` : ""}
      <div class="carte" style="padding:6px 10px 2px">${liste.length ? `<table><thead><tr><th>Étudiant</th><th>Titre du mémoire</th><th class="cache-tel">Directeur</th><th>Étape</th><th class="cache-tel">Météo</th><th class="cache-tel">Dernier dépôt · échéance</th></tr></thead><tbody>${liste.map((m) => { const dd = dernier(m.id); return `<tr data-m="${m.id}" class="${M2.sel === m.id ? "sel" : ""}"><td><b>${esc(nomComplet(m))}</b><div class="tm">${esc(m.diocese)}</div></td><td>${esc(m.titre || "—")}<div class="tm">${esc(m.specialite)}</div></td><td class="cache-tel">${esc(m.directeur || "—")}</td><td><span class="pill ${PILL[m.etape] || "p-gris"}">${esc(lblEtape(m.etape))}</span><div class="seul-tel" style="margin-top:6px">${metPastille(MT[m.id])}</div></td><td class="cache-tel" style="min-width:150px">${metPastille(MT[m.id])}</td><td class="cache-tel">${dd ? `v${dd.version} · ${esc(fmtDate(dd.depose_le.slice(0, 10), { day: "numeric", month: "short" }))}` : "—"}${prochaine(m) ? `<div class="tm">${prochaineTxt(m)}</div>` : ""}</td></tr>`; }).join("")}</tbody></table>` : `<p class="tm" style="padding:10px">${M2.mem.length ? "Aucun mémoire dans cette liste." : "Aucun mémoire pour l’instant."}</p>${M2.mem.length ? "" : `<div style="padding:0 10px 12px"><p style="font-weight:600;margin:0 0 6px">Pour commencer</p><ol style="margin:0;padding-left:22px;font-size:13.5px;line-height:1.8;list-style:decimal">
          <li>${reg().echeances.depot ? "✓ Échéances réglées" : `<button type="button" class="linkbtn" data-dem="cal">📅 Régler les échéances de l’année</button> (un calendrier vous est proposé)`}</li>
          <li><button type="button" class="linkbtn" data-dem="imp">📥 Importer la liste des étudiants de Master II</button> (copier-coller depuis Excel), ou « ＋ Nouveau mémoire » un par un</li>
          <li>Créer leurs comptes en une fois, puis leur envoyer l’identifiant par WhatsApp</li>
          <li>Les étudiants peuvent aussi demander un compte eux-mêmes : Mon espace › Étudiant</li></ol></div>`}`}</div>
      <div id="m2Fiche"></div></div>`;
    el.querySelector("#m2Nouveau").addEventListener("click", () => formulaireMemoire(null));
    el.querySelector("#m2Import").addEventListener("click", dialogueImport);
    const bc = el.querySelector("#m2Comptes"); bc && bc.addEventListener("click", () => creerComptes(sansCompte));
    el.querySelectorAll("[data-dem]").forEach((b) => b.addEventListener("click", () => (b.dataset.dem === "cal" ? dialogueReglages(true) : dialogueImport())));
    brancherVue(el);
    el.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { M2.filtre = b.dataset.f; M2.cpt = null; dessinerAdmin(el); }));
    el.querySelectorAll("[data-cpt]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.cpt;
      if (k === "dem") { const c = el.querySelector("#m2Dem"); c ? c.scrollIntoView({ behavior: "smooth", block: "start" }) : toast("Aucune demande de compte", ""); return; }
      M2.cpt = M2.cpt === k || k === "cours" ? null : k; if (k === "cours") M2.filtre = "cours";
      dessinerAdmin(el);
    }));
    const cx = el.querySelector("#m2CptX"); cx && cx.addEventListener("click", () => { M2.cpt = null; dessinerAdmin(el); });
    el.querySelector("#m2Tri").addEventListener("change", (ev) => { M2.tri = ev.target.value; dessinerAdmin(el); });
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
      ${m ? `<label class="ch" style="margin-top:10px"><span>Note de l’administration (l’étudiant ne la voit pas)</span><textarea class="field" data-k="note_admin" rows="2">${esc(M2.notesAdm[m.id] || m.note_admin || "")}</textarea></label>` : ""}
      <div class="flex flex-wrap gap-2 mt-4"><button class="btn" type="submit">💾 Enregistrer</button><button class="btn btn-ghost" type="button" data-fermer>Annuler</button></div></form>`);
    d.querySelector("#m2MemForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const p = lireChamps(d);
      if (p.prenoms.length < 2 || p.nom.length < 2) { toast("Nom incomplet", "Écrivez le prénom et le nom.", "warn"); return; }
      p.maj_le = new Date().toISOString();
      const noteAdm = p.note_admin; delete p.note_admin;
      if (m && noteAdm !== undefined) { const na = await sb.from("m2_notes_admin").upsert({ memoire_id: m.id, texte: noteAdm, maj_le: p.maj_le }); if (na.error) { if (deps203(na.error)) p.note_admin = noteAdm; else { toast("Note non enregistrée", errText(na.error), "bad"); return; } } }
      const r = m ? await sb.from("m2_memoires").update(p).eq("id", m.id).select("id").single() : await sb.from("m2_memoires").insert(p).select("id").single();
      if (r.error) { toast("Non enregistré", errText(r.error), "bad"); return; }
      d.close(); M2.sel = r.data.id; toast("Enregistré", m ? "" : "Créez maintenant son compte avec « 🔑 Créer le compte »."); renderAdminMaster2(true);
    });
  }

  /* ---------- import d'une liste (v681) : copier-coller depuis Excel ---------- */
  const sansAccent = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const TITRES_REL = ["Fr.", "Abbé", "P.", "Sr", "M.", "Mme"];
  function specialiteDe(t) {
    const x = sansAccent(t); if (!x) return "autre";
    const cles = [["ecriture", "Écriture sainte"], ["bibl", "Écriture sainte"], ["exeg", "Écriture sainte"], ["dogm", "théologie dogmatique"], ["moral", "théologie morale"], ["pastor", "théologie pastorale"], ["litur", "liturgie"], ["canon", "droit canonique"], ["droit", "droit canonique"], ["hist", "histoire de l’Église"], ["spiri", "théologie spirituelle"]];
    const k = cles.find(([c]) => x.includes(c)); return k ? k[1] : "autre";
  }
  function lireListe(texte) {
    const lignes = String(texte || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const sep = lignes.some((l) => l.includes("\t")) ? "\t" : ";";
    const deja = new Set(M2.mem.map((m) => sansAccent(m.nom + " " + m.prenoms)));
    const out = [];
    lignes.forEach((l, k) => {
      const c = l.split(sep).map((x) => x.trim());
      if (k === 0 && /nom/i.test(c[0] || "") && /pr[eé]nom/i.test(c[1] || "")) return; // ligne d'en-tête
      let [nom = "", prenoms = "", diocese = "", titre = "", spec = "", directeur = "", telephone = "", email = ""] = c;
      let titre_rel = "Fr.";
      for (const t of TITRES_REL) { const re = new RegExp("^" + t.replace(".", "\\.") + "\\s+", "i"); if (re.test(prenoms)) { titre_rel = t; prenoms = prenoms.replace(re, ""); } else if (re.test(nom)) { titre_rel = t; nom = nom.replace(re, ""); } }
      if (!prenoms && nom.includes(" ")) { const p = nom.split(" "); nom = p.shift(); prenoms = p.join(" "); }
      const cle = sansAccent(nom + " " + prenoms);
      const r = { titre_rel, nom: nom.toUpperCase() === nom ? nom : nom.toUpperCase(), prenoms, diocese, titre, specialite: specialiteDe(spec), directeur, telephone, email_perso: isEmail(email) ? email : "", annee: typeof ANNEE !== "undefined" ? ANNEE : "" };
      r._pb = nom.length < 2 || prenoms.length < 2 ? "nom ou prénom manquant" : deja.has(cle) ? "déjà dans la liste" : "";
      deja.add(cle); out.push(r);
    });
    return out;
  }
  function dialogueImport() {
    const d = dialogue(`<h2 class="h2 mb-2">Importer les étudiants de Master II</h2>
      <p class="tm" style="margin:0 0 8px">Copiez les lignes depuis Excel (ou écrivez-les en séparant par des « ; »), dans cet ordre&nbsp;:<br><b>Nom · Prénom(s) · Diocèse ou congrégation · Titre du mémoire · Spécialité · Directeur · Téléphone · Email</b><br>Seuls le nom et le prénom sont obligatoires. « Fr. », « Abbé », « Sr »… devant le prénom sont reconnus.</p>
      <textarea class="field" id="m2ImpT" rows="7" placeholder="RAKOTO;Jean de Dieu;Antsirabe;La miséricorde chez Luc;Écriture sainte;P. Solo;034 12 345 67"></textarea>
      <div id="m2ImpA"></div>
      <div class="flex flex-wrap gap-2 mt-4"><button class="btn" type="button" id="m2ImpOk" disabled>Créer les mémoires</button><button class="btn btn-ghost" type="button" data-fermer>Annuler</button></div>`, true);
    const t = d.querySelector("#m2ImpT"), a = d.querySelector("#m2ImpA"), ok = d.querySelector("#m2ImpOk");
    let L = [];
    const voir = () => {
      L = lireListe(t.value); const bons = L.filter((r) => !r._pb);
      ok.disabled = !bons.length; ok.textContent = bons.length ? `Créer ${bons.length} mémoire(s)` : "Créer les mémoires";
      a.innerHTML = L.length ? `<div class="imp-apercu"><table><thead><tr><th></th><th>Étudiant</th><th>Diocèse</th><th>Titre</th><th>Spécialité</th><th>Directeur</th><th>Contact</th></tr></thead><tbody>${L.map((r) => `<tr class="${r._pb ? "dbl" : ""}"><td>${r._pb ? `<span title="${esc(r._pb)}">⚠️</span>` : "✓"}</td><td><b>${esc(r.titre_rel + " " + r.prenoms + " " + r.nom)}</b>${r._pb ? `<div class="tm" style="text-decoration:none">${esc(r._pb)}</div>` : ""}</td><td>${esc(r.diocese || "—")}</td><td>${esc(r.titre || "—")}</td><td>${esc(r.specialite)}</td><td>${esc(r.directeur || "—")}</td><td>${esc(r.telephone || r.email_perso || "—")}</td></tr>`).join("")}</tbody></table></div><p class="tm" style="margin:6px 0 0">${bons.length} à créer${L.length - bons.length ? ` · ${L.length - bons.length} ignorée(s)` : ""}. Vérifiez les spécialités : « autre » quand elle n’est pas reconnue.</p>` : "";
    };
    t.addEventListener("input", () => { clearTimeout(t._t); t._t = setTimeout(voir, 200); });
    ok.addEventListener("click", async () => {
      const lignes = L.filter((r) => !r._pb).map(({ _pb, ...r }) => ({ ...r, maj_le: new Date().toISOString() }));
      if (!lignes.length) return;
      ok.disabled = true; ok.textContent = "⏳ Création…";
      const { data, error } = await sb.from("m2_memoires").insert(lignes).select("*");
      if (error) { ok.disabled = false; voir(); toast("Import impossible", errText(error), "bad"); return; }
      const crees = data || [];
      await renderAdminMaster2(true);
      d.innerHTML = `<h2 class="h2 mb-2">${crees.length} mémoire(s) créé(s) ✓</h2><p>Il reste à créer leurs comptes de connexion. Le site prépare tous les identifiants et mots de passe en une fois ; vous les envoyez ensuite par WhatsApp.</p>
        <div class="flex flex-wrap gap-2 mt-4"><button class="btn" type="button" id="m2ImpC">🔑 Créer les ${crees.length} comptes maintenant</button><button class="btn btn-ghost" type="button" data-fermer>Plus tard</button></div>`;
      d.querySelector("[data-fermer]").addEventListener("click", () => d.close());
      d.querySelector("#m2ImpC").addEventListener("click", () => creerComptes(crees));
    });
  }
  /* comptes en série : un appel à la fonction master2 par étudiant, puis la liste des accès à envoyer */
  async function creerComptes(liste) {
    liste = liste.filter((m) => !m.user_id);
    if (!liste.length) { toast("Rien à faire", "Tous ont déjà un compte."); return; }
    const d = dialogue(`<h2 class="h2 mb-2">Création des comptes</h2><p id="m2CcEtat">⏳ 0 / ${liste.length}…</p>`, true);
    const res = [];
    for (const m of liste) {
      try { const r = await appelFonction({ action: "creer_compte", memoire_id: m.id }); res.push({ m, r }); }
      catch (e) { res.push({ m, err: errText(e) }); if (/Installez d’abord/.test(errText(e))) break; }
      const et = d.querySelector("#m2CcEtat"); if (et) et.textContent = `⏳ ${res.length} / ${liste.length}…`;
    }
    const ok = res.filter((x) => x.r), ko = res.filter((x) => x.err);
    const msg = (m, r) => `Bonjour ${[m.titre_rel, m.prenoms].filter(Boolean).join(" ")},\nvotre compte du site du Grand Séminaire de Faliarivo est prêt pour votre mémoire de Master II.\n\nSite : https://gstf-faliarivo.ovh\nMon espace › Étudiant\nIdentifiant : ${r.identifiant}\nMot de passe : ${r.mot_de_passe}\n\nDéposez votre travail dans « Mon mémoire ». Après la première connexion, changez votre mot de passe.`;
    const tout = ok.map(({ m, r }) => `${nomComplet(m)}\t${r.identifiant}\t${r.mot_de_passe}`).join("\n");
    d.innerHTML = `<h2 class="h2 mb-2">${ok.length} compte(s) créé(s)${ko.length ? ` · ${ko.length} échec(s)` : ""}</h2>
      <p class="remarque" style="margin:0 0 10px">⚠️ Ces mots de passe ne sont montrés <b>qu’une fois</b>. Envoyez-les maintenant, ou copiez la liste dans un endroit sûr. Vous pourrez toujours en créer un nouveau depuis la fiche du mémoire.</p>
      <div class="imp-apercu" style="max-height:380px"><table><thead><tr><th>Étudiant</th><th>Identifiant</th><th>Mot de passe</th><th></th></tr></thead><tbody>
      ${ok.map(({ m, r }) => `<tr><td>${esc(nomComplet(m))}</td><td style="font-family:ui-monospace,monospace">${esc(r.identifiant)}</td><td style="font-family:ui-monospace,monospace"><b>${esc(r.mot_de_passe)}</b></td><td>${m.telephone ? `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(waLien(m.telephone) + "?text=" + encodeURIComponent(msg(m, r)))}">📲</a>` : ""}${m.email_perso ? `<a class="btn btn-ghost btn-sm" href="${esc("mailto:" + m.email_perso + "?subject=" + encodeURIComponent("Votre compte Master II – GSTF Faliarivo") + "&body=" + encodeURIComponent(msg(m, r)))}">✉️</a>` : ""}</td></tr>`).join("")}
      ${ko.map(({ m, err }) => `<tr><td>${esc(nomComplet(m))}</td><td colspan="3" style="color:var(--bad)">${esc(err)}</td></tr>`).join("")}</tbody></table></div>
      <div class="flex flex-wrap gap-2 mt-4">${ok.length ? '<button class="btn btn-ghost" type="button" id="m2CcCop">📋 Copier la liste</button>' : ""}<button class="btn" type="button" data-fermer>Fermer</button></div>`;
    d.querySelector("[data-fermer]").addEventListener("click", () => d.close());
    const cc = d.querySelector("#m2CcCop"); cc && cc.addEventListener("click", async () => { try { await navigator.clipboard.writeText(tout); toast("Liste copiée", "Collez-la dans Excel ou dans une note."); } catch { toast("Copie impossible", "", "warn"); } });
    renderAdminMaster2(true);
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
      ${carteMeteo(m)}
      ${boiteNormes(deps, m, false)}
      ${barreOnglets()}
      <div data-pan="suivi"><div class="g2"><div>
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
        ${M2.notesAdm[m.id] || m.note_admin ? `<div class="remarque" style="border-color:var(--gold)"><b class="tm">Note de l’administration</b><br>${esc(M2.notesAdm[m.id] || m.note_admin)}</div>` : ""}
        <p class="ligne" style="margin:14px 0 0"><button type="button" class="btn btn-ghost btn-sm" id="m2Modif">✏️ Modifier les informations</button></p>
      </div></div></div>
      ${ONGLETS.slice(1).map(([k]) => `<div data-pan="${k}" hidden></div>`).join("")}</div>`;
    box.querySelectorAll("[data-ouvrir]").forEach((b) => b.addEventListener("click", () => ouvrirFichier(b.dataset.ouvrir)));
    brancherNormes(box, deps, m);
    brancherOnglets(box, m, deps);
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
    const cartes = await cartesEtudiant(me, deps).catch(() => "");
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
      ${cartes}
      <div class="carte" style="margin-bottom:12px"><p style="margin:0 0 6px;font-weight:700">Où en est mon mémoire</p><ol class="etu-etapes">
        ${ordre.map((k, x) => `<li class="${x < pos ? "ok" : x === pos ? "ici" : ""}"><b class="r">${x < pos ? "✓" : x + 1}</b>${esc(x === pos ? ETAPES_ETU[me.etape] : ETAPES_ETU[k].split(" :")[0])}</li>`).join("")}</ol></div>
      ${remarques.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">Remarques du Séminaire</p>${remarques.slice(0, 8).map((x) => `<div class="remarque"><span class="tm">${esc((ETAPES_ETU[x.etape] || x.etape).split(" :")[0])} · ${esc(quand(x.le))}</span><br>${esc(x.remarque)}</div>`).join("")}</div>` : ""}
      ${deps.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0 0 4px;font-weight:700">Mes dépôts</p><ul class="liste">${deps.map((x) => `<li><b>v${x.version}</b><span style="flex:1 1 180px">${esc(x.nom_fichier)} <span class="tm">· ${esc(taille(x.taille))} · ${esc(quand(x.depose_le))}</span></span><button type="button" class="linkbtn text-sm" data-ouvrir="${esc(x.chemin)}">Ouvrir</button></li>`).join("")}</ul></div>` : ""}
      <p class="tm">Les normes : <a href="/preparer-son-memoire.html" target="_blank" rel="noopener">🎓 Préparer son mémoire</a> · <button type="button" class="linkbtn" id="m2Pw">🔑 Changer mon mot de passe</button></p>`;
    box.querySelectorAll("[data-ouvrir]").forEach((b) => b.addEventListener("click", () => ouvrirFichier(b.dataset.ouvrir)));
    brancherNormes(box, deps, me);
    brancherEtudiant(box, me, deps);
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
  async function preparer(dep, appliquer) {
    /* v688 : la Méthodologie du GSTF s'applique d'office au PDF et au Word aux normes (case décochable) : typographie, puis notes et bibliographie */
    if (CACHE[dep.id]) { if (!(appliquer && M2.appl[dep.id] !== false)) return CACHE[dep.id]; const A = appliquerNormes(CACHE[dep.id], remarquesNormes(CACHE[dep.id])); return (await chargerMorceau("references")) && window.GSTF_REF ? GSTF_REF.appliquer(A).R : A; }
    const { data, error } = await sb.storage.from("memoires").download(dep.chemin);
    if (error || !data) throw new Error("Fichier introuvable : " + errText(error));
    CACHE[dep.id] = analyser(await lireWord(await data.arrayBuffer()));
    return preparer(dep, appliquer);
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
      const R = await preparer(dep, true), logo = await logoPng(); M2.pdfPour = m.id;
      const u = URL.createObjectURL(new Blob([htmlNormes(R, m, logo && logo.dataUrl)], { type: "text/html;charset=utf-8" }));
      if (w) w.location.href = u; else location.href = u;
      setTimeout(() => URL.revokeObjectURL(u), 120000);
      return R;
    } catch (e) { w && w.close(); toast("Mise aux normes impossible", errText(e), "bad"); return null; }
  }
  async function telechargerWordNormes(dep, m) {
    toast("Préparation du Word aux normes…", "Quelques secondes.");
    try {
      const R = await preparer(dep, true), logo = await logoPng(), b = await wordNormes(R, m, logo);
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

  /* =====================================================================
     v675 : TOUT LE PARCOURS (203_master_parcours.sql)
     c. rédaction : remarques de normes, langue (Grammalecte), commentaires, comparaison
     d. validation et plagiat, bon à tirer
     e. soutenance : jury, convocations, annonce, grille, notes, procès-verbal, attestation
     f. impression : résumés, pages, dos, devis, couverture
     g. archives, liste publique, vue d'ensemble, échéances, statistiques
     ===================================================================== */
  const REG_DEF = {
    echeances: { projet: "", depot: "", soutenance_debut: "", soutenance_fin: "" },
    seuil_plagiat: 15,
    grille: [["Fond : problématique, maîtrise des sources, argumentation", 10], ["Forme : méthodologie et normes du GSTF", 5], ["Exposé et réponses au jury", 5]],
    impression: { prix_face: 100, prix_reliure: 6000, grammage: 80 },
  };
  const reg = () => ({ ...REG_DEF, ...(M2.reg || {}), echeances: { ...REG_DEF.echeances, ...((M2.reg || {}).echeances || {}) }, impression: { ...REG_DEF.impression, ...((M2.reg || {}).impression || {}) } });
  const MENTIONS = [[16, "Très bien"], [14, "Bien"], [12, "Assez bien"], [10, "Passable"], [0, "Ajourné"]];
  const mentionDe = (n) => (n == null || isNaN(n) ? "" : MENTIONS.find(([s]) => n >= s)[1]);
  const n2 = (x) => (x == null || x === "" || isNaN(x) ? "" : (Math.round(Number(x) * 100) / 100).toLocaleString("fr-FR"));
  const dateLongue = (d) => { try { return new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); } catch { return ""; } };
  const heure = (d) => { try { return new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h "); } catch { return ""; } };
  const joursAvant = (iso) => Math.ceil((new Date(iso + "T23:59:59") - Date.now()) / 864e5);
  const deps203 = (e) => /m2_commentaires|m2_reglages|m2_notes_admin|resume_fr|schema cache|does not exist|column/i.test((e && e.message) || "");
  const MSG_203 = '<p class="tm">Exécutez d’abord <b>203_master_parcours.sql</b> dans Supabase (SQL Editor).</p>';

  /* --- outils d'impression (documents A4 avec signature et cachet) --- */
  async function signatureHtml(largeur = 42) {
    try { if (typeof chargerSignatures === "function") await chargerSignatures(); const s = typeof maSignature === "function" ? maSignature() : null; return s ? sigHtml(s, largeur) : ""; } catch { return ""; }
  }
  function imprimerDoc(titre, corps, css = "", format = "210mm 297mm", marges = "20mm 20mm 18mm 25mm") {
    const w = window.open("", "_blank");
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(titre)}</title><style>
@page { size: ${format}; margin: ${marges}; }
html { font: 12pt/1.45 'Times New Roman', 'Liberation Serif', Tinos, Times, serif; color: #000; } body { margin: 0; }
h1 { font-size: 15pt; text-align: center; text-transform: uppercase; margin: 5mm 0 6mm; letter-spacing: .03em; }
.entete { display: flex; align-items: center; gap: 5mm; border-bottom: .8pt solid #000; padding-bottom: 3mm; font-weight: bold; font-size: 10.5pt; text-transform: uppercase; line-height: 1.3; }
.entete img { width: 18mm; height: 18mm; object-fit: contain; }
table.t { border-collapse: collapse; width: 100%; margin: 3mm 0; } .t td, .t th { border: .6pt solid #333; padding: 1.2mm 2mm; vertical-align: top; text-align: left; } .t th { background: #eee; }
.sig-z { position: relative; display: inline-block; vertical-align: middle; } .sig-z .sig-img { display: block; width: 100%; height: auto; position: relative; }
.sig-z .sig-cachet { position: absolute; left: 50%; top: 50%; opacity: .88; mix-blend-mode: multiply; max-width: none; }
.signatures { display: flex; justify-content: space-between; gap: 8mm; margin-top: 7mm; break-inside: avoid; } .signatures > div { flex: 1; text-align: center; min-height: 24mm; }
.droite { text-align: right; } .centre { text-align: center; } .petit { font-size: 10pt; } .muet { color: #555; }
#barre { position: fixed; top: 0; left: 0; right: 0; background: #1d4fb8; color: #fff; font: 600 14px system-ui, sans-serif; padding: 9px 14px; display: flex; gap: 10px; align-items: center; }
#barre button { font: 600 14px system-ui, sans-serif; padding: 5px 12px; border: 0; border-radius: 8px; cursor: pointer; }
@media screen { body { background: #e9edf3; padding: 56px 0 20px; } .feuille { background: #fff; margin: 0 auto; box-shadow: 0 2px 8px #0003; padding: 20mm 20mm 18mm 25mm; box-sizing: border-box; } }
@media print { #barre { display: none; } .feuille { padding: 0; } }
${css}
</style></head><body><div id="barre"><span>${esc(titre)}</span><button onclick="window.print()">🖨 Imprimer / Enregistrer en PDF</button></div><div class="feuille">${corps}</div></body></html>`;
    const u = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    if (w) w.location.href = u; else location.href = u;
    setTimeout(() => URL.revokeObjectURL(u), 120000);
  }
  const entete = () => `<div class="entete"><img src="${location.origin}/logo-144.webp" alt=""><div>Université Catholique de Madagascar<br>Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus – Faliarivo</div></div>`;

  /* --- texte du Word (pour la langue, le plagiat, la comparaison) --- */
  const texteRuns = (rr) => rr.map((r) => (r.note ? "" : r.x || "")).join("").replace(/\s+/g, " ").trim();
  function paragraphes(R) { return R.blocs.filter((b) => b.runs).map((b) => texteRuns(b.runs)).filter(Boolean); }
  function notesDe(R) { const n = []; R.blocs.forEach((b) => (b.runs || []).forEach((r) => { if (r.note) n.push(texteRuns(r.note)); })); return n; }
  const texteComplet = (R) => [...paragraphes(R), ...notesDe(R)].join("\n");

  /* --- c1. remarques de normes (sur le Word) --- */
  function remarquesNormes(R) {
    const out = [], vus = new Set();
    const add = (avant, apres, pourquoi, ctx) => { const k = avant + "→" + apres; if (vus.has(k)) return; vus.add(k); out.push({ avant, apres, pourquoi, ctx }); };
    const tous = [...R.blocs.filter((b) => b.runs && b.t !== "h").map((b) => b.runs), ...R.blocs.flatMap((b) => (b.runs || []).filter((r) => r.note).map((r) => r.note))];
    for (const runs of tous) {
      const t = texteRuns(runs);
      const MOIS = /^\s*(1er\s+)?(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\b/i;
      if (typeof acteNormesTexte === "function") acteNormesTexte(t).forEach(([a, b, c]) => { const i = t.indexOf(a); if (i >= 0 && MOIS.test(t.slice(i + a.length))) return; /* « Lumen gentium, 21 novembre 1964 » est une date, pas un numéro */ add(a, b, c, t); });
      // appel de note après la ponctuation
      runs.forEach((r, k) => { if (r.note && k > 0 && runs[k - 1].x != null && /[.,;:!?]$/.test(runs[k - 1].x.trimEnd()) && !/\.\.\.$|…$/.test(runs[k - 1].x)) { const fin = runs[k - 1].x.trimEnd(); add(fin.slice(-25) + "¹", fin.slice(-25, -1) + "¹" + fin.slice(-1), "l’appel de note se place avant la ponctuation", t); } });
      // espace avant ; ? !
      for (const m of t.matchAll(/([A-Za-zÀ-ÿ»)])([;?!])(?=\s|$)/g)) add(m[0], m[1] + " " + m[2], "typographie française : une espace avant ; ? !", t);
      // n° devant un numéro de paragraphe
      for (const m of t.matchAll(/\b(n°|N°)\s?(\d{1,4})/g)) if (/\b(LG|GS|DV|SC|CEC|PO|OT|PDV|EG)\b\s*$/.test(t.slice(0, m.index))) add(m[0], m[2], "document du Magistère : sigle et numéro, sans « n° »", t);
    }
    return out;
  }
  function appliquerNormes(R, rem) {
    if (!rem.length) return R;
    const remplace = (x) => { let s = x; rem.forEach((c) => { if (!c.avant.includes("¹")) s = s.split(c.avant).join(c.apres); }); return s; };
    const fixe = (runs) => {
      const r = runs.map((y) => (y.note ? { note: fixe(y.note) } : { ...y, x: remplace(y.x) }));
      for (let k = 1; k < r.length; k++) if (r[k].note && r[k - 1].x != null) { const m = r[k - 1].x.match(/^([\s\S]*?)([.,;:!?])(\s*)$/); if (m && !/\.\.$/.test(m[1])) { r[k - 1] = { ...r[k - 1], x: m[1] }; r.splice(k + 1, 0, { x: m[2] + m[3] }); } }
      return r;
    };
    return { ...R, blocs: R.blocs.map((b) => (b.runs ? { ...b, runs: fixe(b.runs) } : b)), dedicace: R.dedicace.map((b) => ({ ...b, runs: fixe(b.runs) })), remerciements: R.remerciements.map((b) => ({ ...b, runs: fixe(b.runs) })) };
  }
  const remHtml = (rem, max = 60) => rem.length ? `<ul class="liste">${rem.slice(0, max).map((c) => `<li><span style="flex:1 1 0;min-width:0"><s style="color:#a1262b">${esc(c.avant)}</s> → <b>${esc(c.apres)}</b> <span class="tm">· ${esc(c.pourquoi)}</span></span></li>`).join("")}</ul>${rem.length > max ? `<p class="tm">… et ${rem.length - max} autre(s).</p>` : ""}` : '<p class="tm">✓ Rien à signaler : références bibliques, sigles, guillemets, appels de note et ponctuation sont aux normes.</p>';

  /* --- c2. comparaison de deux dépôts Word --- */
  function lcs(a, b, egal) {
    const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = egal(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) { if (egal(a[i], b[j])) { out.push(["=", a[i], b[j]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(["-", a[i++]]); else out.push(["+", b[j++]]); }
    while (i < n) out.push(["-", a[i++]]); while (j < m) out.push(["+", b[j++]]);
    return out;
  }
  function diffMots(a, b) {
    const A = a.split(/\s+/), B = b.split(/\s+/);
    if (A.length * B.length > 250000) return `<del>${esc(a)}</del> <ins>${esc(b)}</ins>`;
    return lcs(A, B, (x, y) => x === y).map(([o, x, y]) => (o === "=" ? esc(x) : o === "-" ? `<del>${esc(x)}</del>` : `<ins>${esc(x)}</ins>`)).join(" ");
  }
  function comparer(Ra, Rb) {
    const a = paragraphes(Ra), b = paragraphes(Rb);
    const d = a.length * b.length > 4e6 ? null : lcs(a, b, (x, y) => x === y);
    if (!d) return { trop: 1 };
    // rapprocher un « - » suivi d'un « + » proche : paragraphe modifié
    const res = []; let aj = 0, re = 0, mo = 0;
    for (let k = 0; k < d.length; k++) {
      if (d[k][0] === "-" && d[k + 1] && d[k + 1][0] === "+") { const x = d[k][1], y = d[k + 1][1]; const comm = lcs(x.split(" "), y.split(" "), (p, q) => p === q).filter((z) => z[0] === "=").length; if (comm > Math.min(x.split(" ").length, y.split(" ").length) * 0.4) { res.push(["~", diffMots(x, y)]); mo++; k++; continue; } }
      if (d[k][0] === "-") { res.push(["-", esc(d[k][1])]); re++; } else if (d[k][0] === "+") { res.push(["+", esc(d[k][1])]); aj++; }
    }
    return { res, aj, re, mo, motsA: a.join(" ").split(/\s+/).length, motsB: b.join(" ").split(/\s+/).length };
  }

  /* --- onglets de la fiche (administration) --- */
  const ONGLETS = [["suivi", "Suivi"], ["redaction", "2 · Rédaction"], ["validation", "4 · Validation"], ["soutenance", "5 · Soutenance"], ["impression", "6 · Impression"], ["archives", "7 · Archives"]];
  function barreOnglets() { return `<div class="m2-ong" role="tablist">${ONGLETS.map(([k, l]) => `<button type="button" role="tab" data-ong="${k}" aria-selected="${(M2.onglet || "suivi") === k}">${l}</button>`).join("")}</div>`; }
  function brancherOnglets(box, m, deps) {
    const montrer = (k) => {
      M2.onglet = k;
      box.querySelectorAll("[data-ong]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.ong === k)));
      box.querySelectorAll("[data-pan]").forEach((p) => { p.hidden = p.dataset.pan !== k; });
      const p = box.querySelector(`[data-pan="${k}"]`);
      if (k !== "suivi" && p && !p.dataset.fait) { p.dataset.fait = 1; (PANNEAUX[k] || (() => {}))(p, m, deps); }
    };
    box.querySelectorAll("[data-ong]").forEach((b) => b.addEventListener("click", () => montrer(b.dataset.ong)));
    montrer(M2.onglet || "suivi");
  }
  const dernierWord = (deps) => deps.find((d) => /\.docx$/i.test(d.nom_fichier || d.chemin || ""));
  const sansWord = (pourEtu) => `<p class="tm">Il faut un dépôt en <b>Word (.docx)</b>${pourEtu ? "" : " : demandez-le à l’étudiant"}.</p>`;

  const PANNEAUX = {
    /* c. Rédaction */
    async redaction(p, m, deps) {
      const w = dernierWord(deps), comms = M2.comm.filter((c) => c.memoire_id === m.id);
      const words = deps.filter((d) => /\.docx$/i.test(d.nom_fichier || ""));
      p.innerHTML = `<div class="g2"><div>
        <h4 class="h4m">✍️ Remarques de normes ${w ? `<span class="tm">· Word v${w.version}</span>` : ""}</h4><div data-r="normes">${w ? "<p class='tm'>⏳ Lecture du Word…</p>" : sansWord()}</div>
        <h4 class="h4m" style="margin-top:16px">📚 Références : notes, bibliographie, Bible, sigles</h4><div data-r="refs">${w ? "<p class='tm'>⏳ …</p>" : sansWord()}</div>
        <h4 class="h4m" style="margin-top:16px">🔤 Langue (Grammalecte, sur cet appareil)</h4>
        <div data-r="langue">${w ? '<button type="button" class="btn btn-ghost btn-sm" data-act="langue">✓ Relire la langue</button><span class="tm"> La première fois, le correcteur (9 Mo) se télécharge.</span>' : sansWord()}</div>
        <h4 class="h4m" style="margin-top:16px">⚖ Comparer deux dépôts</h4>
        ${words.length > 1 ? `<div class="ligne"><select class="field" data-cmp="a" style="max-width:150px">${words.map((d, k) => `<option value="${d.id}" ${k === 1 ? "selected" : ""}>Word v${d.version}</option>`).join("")}</select> avec <select class="field" data-cmp="b" style="max-width:150px">${words.map((d, k) => `<option value="${d.id}" ${k === 0 ? "selected" : ""}>Word v${d.version}</option>`).join("")}</select><button type="button" class="btn btn-ghost btn-sm" data-act="comparer">Comparer</button></div><div data-r="cmp"></div>` : '<p class="tm">Il faut au moins deux dépôts Word.</p>'}
      </div><div>
        <h4 class="h4m">💬 Commentaires pour l’étudiant (${comms.length})</h4>
        ${M2.comm203 === false ? MSG_203 : `<label class="ch"><span>Passage visé (facultatif)</span><input class="field" data-c="extrait" maxlength="400" placeholder="Ex. : chapitre III, 3.2, 2e paragraphe"></label>
        <label class="ch" style="margin-top:6px"><span>Commentaire</span><textarea class="field" data-c="texte" rows="3" maxlength="3000" placeholder="Ex. : développer le lien avec Redemptor hominis 9."></textarea></label>
        <p class="ligne" style="margin:6px 0 10px"><button type="button" class="btn btn-sm" data-act="commenter">💬 Ajouter le commentaire</button><span class="tm">L’étudiant le lit dans « Mon mémoire ».</span></p>
        ${comms.length ? `<ul class="liste">${comms.map((c) => `<li><span style="flex:1 1 0;min-width:0">${c.fait ? "✅" : "⬜"} ${c.extrait ? `<i class="tm">${esc(c.extrait)}</i><br>` : ""}${esc(c.texte)}<br><span class="tm">${esc(quand(c.le))}${c.depot_version ? " · Word v" + c.depot_version : ""}${c.fait ? " · fait le " + esc(quand(c.fait_le)) : ""}</span></span><button type="button" class="linkbtn text-sm" data-supp="${c.id}">Retirer</button></li>`).join("")}</ul>` : ""}`}
      </div></div>`;
      const act = (k, f) => { const b = p.querySelector(`[data-act="${k}"]`); b && b.addEventListener("click", () => f(b)); };
      if (w) preparer(w).then(async (R) => { try { const z = p.querySelector('[data-r="refs"]'); if (await chargerMorceau("references")) { const rp = GSTF_REF.rapport(R), ap = GSTF_REF.appliquer(appliquerNormes(R, remarquesNormes(R))).changes; z.innerHTML = rp.html + `<p style="font-weight:600;margin:10px 0 4px">🛠 Mis aux normes d’office dans le PDF et le Word aux normes (${ap.length})</p>${ap.length ? `<ul class="liste">${ap.slice(0, 40).map((c) => `<li><span style="flex:1 1 0;min-width:0"><span class="tm">${esc(c.ou)}</span><br><s style="color:#a1262b">${esc(c.avant)}</s><br><b>${esc(c.apres)}</b></span></li>`).join("")}</ul>${ap.length > 40 ? `<p class="tm">… et ${ap.length - 40} autre(s).</p>` : ""}<p class="tm">Seules les références complètes et entièrement comprises sont réécrites ; les autres restent telles quelles et sont signalées plus haut.</p>` : '<p class="tm">Rien à réécrire.</p>'}` + `<p class="ligne" style="margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" data-act="envoyer-refs">✉️ Envoyer ce rapport à l’étudiant (commentaire)</button></p>`; const b = z.querySelector('[data-act="envoyer-refs"]'); b && b.addEventListener("click", () => { const tmp = document.createElement("div"); tmp.innerHTML = rp.html; commenter(m, w, "Références (notes, bibliographie, Bible, sigles) :\n" + tmp.innerText.replace(/\n{2,}/g, "\n").slice(0, 2900), "Rapport des références"); }); } else z.innerHTML = '<p class="tm">Module des références indisponible : rechargez la page.</p>'; } catch (e) { const z = p.querySelector('[data-r="refs"]'); z && (z.innerHTML = `<p class="tm">${esc(errText(e))}</p>`); }
        const rem = remarquesNormes(R); M2.rem[w.id] = rem; p.querySelector('[data-r="normes"]').innerHTML = `${remHtml(rem)}${rem.length ? `<label class="tm" style="display:flex;gap:6px;margin-top:6px"><input type="checkbox" data-appl ${M2.appl[w.id] !== false ? "checked" : ""}> Appliquer ces corrections, et celles des références ci-dessous, au PDF et au Word aux normes (Méthodologie du GSTF)</label><p class="ligne" style="margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" data-act="envoyer-normes">✉️ Envoyer la liste à l’étudiant (commentaire)</button></p>` : ""}`;
        const c = p.querySelector("[data-appl]"); c && c.addEventListener("change", () => { M2.appl[w.id] = c.checked; toast(c.checked ? "Corrections appliquées" : "Corrections retirées", "Pour le PDF et le Word aux normes."); });
        act("envoyer-normes", () => commenter(m, w, `Normes du GSTF : ${rem.length} point(s) à corriger dans votre Word.\n` + rem.slice(0, 40).map((c) => `– « ${c.avant} » → « ${c.apres} » (${c.pourquoi})`).join("\n"), "Remarques de normes"));
      }).catch((e) => { p.querySelector('[data-r="normes"]').innerHTML = `<p class="tm">${esc(errText(e))}</p>`; });
      act("langue", async (b) => {
        if (typeof acteRelireTexte !== "function") { toast("Correcteur indisponible", "Rechargez la page de l’administration.", "warn"); return; }
        b.disabled = true; const z = p.querySelector('[data-r="langue"]'); z.innerHTML = "<p class='tm'>⏳ Relecture en cours… (jusqu’à une minute la première fois)</p>";
        try {
          const R = await preparer(w), t = paragraphes(R).concat(notesDe(R)).join("\n");
          const L = (await acteRelireTexte(t, { ignorer: [m.nom, m.prenoms, ...String(m.directeur || "").split(/\s+/)] })).filter((x) => x.ligne >= 0);
          const lignes = t.split("\n"), niv = { corriger: "🔴", regarder: "🟠", conseil: "🔵" };
          M2.langue[m.id] = L.map((x) => ({ ...x, ctx: lignes[x.ligne] }));
          z.innerHTML = `<p class="tm" style="margin:0 0 4px"><b>${L.length}</b> remarque(s).</p>${L.length ? `<ul class="liste">${L.slice(0, 80).map((x) => `<li><span style="flex:1 1 0;min-width:0">${niv[x.niveau] || "•"} …${esc(lignes[x.ligne].slice(Math.max(0, x.d - 30), x.d))}<mark>${esc(lignes[x.ligne].slice(x.d, x.f))}</mark>${esc(lignes[x.ligne].slice(x.f, x.f + 30))}… <span class="tm">${esc(x.msg || "")}${x.apres ? " → « " + esc(x.apres) + " »" : ""}</span></span></li>`).join("")}</ul>${L.length > 80 ? `<p class="tm">… et ${L.length - 80} autre(s).</p>` : ""}<p class="ligne" style="margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" data-act="envoyer-langue">✉️ Envoyer à l’étudiant (commentaire)</button></p>` : ""}`;
          act("envoyer-langue", () => commenter(m, w, `Langue (Grammalecte) : ${L.length} remarque(s).\n` + L.slice(0, 40).map((x) => `– « ${lignes[x.ligne].slice(x.d, x.f)} » : ${x.msg || ""}${x.apres ? " → « " + x.apres + " »" : ""}`).join("\n"), "Relecture de la langue"));
        } catch (e) { z.innerHTML = `<p class="tm">Relecture impossible : ${esc(errText(e))}</p>`; }
      });
      act("comparer", async (b) => {
        const A = words.find((d) => d.id === p.querySelector('[data-cmp="a"]').value), B = words.find((d) => d.id === p.querySelector('[data-cmp="b"]').value), z = p.querySelector('[data-r="cmp"]');
        if (A === B) { z.innerHTML = '<p class="tm">Choisissez deux versions différentes.</p>'; return; }
        b.disabled = true; z.innerHTML = "<p class='tm'>⏳ Lecture des deux Word…</p>";
        try {
          const c = comparer(await preparer(A), await preparer(B));
          z.innerHTML = c.trop ? '<p class="tm">Textes trop longs pour la comparaison sur cet appareil.</p>' : `<p style="margin:6px 0"><b>Word v${A.version} → v${B.version}</b> : ${c.motsA.toLocaleString("fr-FR")} → ${c.motsB.toLocaleString("fr-FR")} mots · <span style="color:#1f6b3a">${c.aj} paragraphe(s) ajouté(s)</span> · <span style="color:#a1262b">${c.re} retiré(s)</span> · ${c.mo} modifié(s)</p>
            <div class="m2-diff">${c.res.slice(0, 120).map(([o, h]) => `<p class="d${o === "+" ? "a" : o === "-" ? "r" : "m"}">${o === "+" ? "＋ " : o === "-" ? "－ " : "✎ "}${h}</p>`).join("") || '<p class="tm">Aucune différence dans le texte.</p>'}</div>`;
        } catch (e) { z.innerHTML = `<p class="tm">${esc(errText(e))}</p>`; }
        b.disabled = false;
      });
      act("commenter", async (b) => {
        const t = p.querySelector('[data-c="texte"]').value.trim(), x = p.querySelector('[data-c="extrait"]').value.trim();
        if (!t) { toast("Commentaire vide", "", "warn"); return; }
        b.disabled = true; await commenter(m, w, t, x); b.disabled = false;
      });
      p.querySelectorAll("[data-supp]").forEach((b) => b.addEventListener("click", async () => {
        if (!(await confirmer("Retirer ce commentaire ?", "<p>L’étudiant ne le verra plus.</p>", "Retirer", true))) return;
        const { error } = await sb.from("m2_commentaires").delete().eq("id", b.dataset.supp);
        error ? toast("Impossible", errText(error), "bad") : renderAdminMaster2(true);
      }));
    },

    /* d. Validation et plagiat */
    async validation(p, m, deps) {
      const w = dernierWord(deps), R0 = reg(), seuil = Number(R0.seuil_plagiat) || 15;
      const t = m.plagiat_taux;
      p.innerHTML = `<div class="g2"><div>
        <h4 class="h4m">🔍 Plagiat</h4>
        ${m.plagiat_le ? `<p style="margin:0 0 6px">Dernier contrôle : <b style="color:${t >= seuil ? "#a1262b" : "#1f6b3a"}">${n2(t)} %</b> le ${esc(quand(m.plagiat_le))} <span class="tm">(seuil : ${seuil} %)</span></p>` : '<p class="tm" style="margin:0 0 6px">Pas encore contrôlé.</p>'}
        ${w ? `<p class="ligne"><button type="button" class="btn btn-sm" data-act="plagiat">🔍 Vérifier le Word v${w.version}</button></p>
        <p class="tm">Le rapport s’ouvre (base du Séminaire, anciens mémoires, articles, actes, internet). Notez ensuite le taux retenu :</p>
        <p class="ligne"><input class="field" type="number" min="0" max="100" step="0.1" data-taux style="max-width:120px" value="${t ?? ""}" placeholder="%"><button type="button" class="btn btn-ghost btn-sm" data-act="taux">💾 Enregistrer le taux</button></p>` : sansWord()}
      </div><div>
        <h4 class="h4m">✅ Validation</h4>
        <p style="margin:0 0 6px">Étape : <span class="pill ${PILL[m.etape] || "p-gris"}">${esc(lblEtape(m.etape))}</span>${m.valide_le ? ` · validé le ${esc(quand(m.valide_le))}` : ""}</p>
        <ul class="liste">
          <li>${w ? "✅" : "⬜"} Un Word déposé (pour la mise aux normes)</li>
          <li>${m.plagiat_le ? (t < seuil ? "✅" : "⚠️") : "⬜"} Plagiat contrôlé ${m.plagiat_le ? `(${n2(t)} %)` : ""}</li>
          <li>${M2.comm.filter((c) => c.memoire_id === m.id && !c.fait).length ? "⬜ " + M2.comm.filter((c) => c.memoire_id === m.id && !c.fait).length + " commentaire(s) pas encore marqué(s) « fait »" : "✅ Commentaires traités"}</li>
          <li>${m.resume_fr ? "✅" : "⬜"} Résumé pour la 4e de couverture</li>
        </ul>
        <p class="ligne" style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" data-act="bat">🖨 Bon à tirer à signer</button>
        <button type="button" class="btn btn-sm" data-act="valider" ${M2.prefet ? 'style="background:#2f7a4a;border-color:#2f7a4a"' : 'disabled title="Réservé au Préfet des études"'}>✅ Valider : prêt à imprimer</button></p>
      </div></div>`;
      const act = (k, f) => { const b = p.querySelector(`[data-act="${k}"]`); b && b.addEventListener("click", () => f(b)); };
      act("plagiat", async (b) => {
        if (typeof rapportPlagiat !== "function") { toast("Plagiat indisponible", "Rechargez la page de l’administration.", "warn"); return; }
        b.disabled = true;
        try { const R = await preparer(w); rapportPlagiat({ texte: texteComplet(R), titre: m.titre || "Mémoire", auteur: nomComplet(m), exclure: (g) => sansAcc(String(g.titre || "")).toLowerCase() === sansAcc(String(m.titre || "")).toLowerCase() }); }
        catch (e) { toast("Plagiat impossible", errText(e), "bad"); }
        b.disabled = false;
      });
      act("taux", async () => {
        const v = parseFloat(String(p.querySelector("[data-taux]").value).replace(",", "."));
        if (isNaN(v) || v < 0 || v > 100) { toast("Taux invalide", "Entre 0 et 100.", "warn"); return; }
        const { error } = await sb.from("m2_memoires").update({ plagiat_taux: v, plagiat_le: new Date().toISOString() }).eq("id", m.id);
        error ? toast("Non enregistré", deps203(error) ? "Exécutez 203_master_parcours.sql." : errText(error), "bad") : (toast("Taux enregistré", v + " %"), renderAdminMaster2(true));
      });
      act("bat", async () => {
        const sig = await signatureHtml(44);
        imprimerDoc("Bon à tirer – " + (m.titre || ""), `${entete()}<h1>Bon à tirer</h1>
          <table class="t"><tr><th style="width:38%">Mémoire</th><td><b>${esc(m.titre || "")}</b><br>Mémoire de Master II en ${esc(m.specialite || "")}</td></tr>
          <tr><th>Candidat</th><td>${esc(nomComplet(m))}${m.diocese ? " (" + esc(m.diocese) + ")" : ""}</td></tr><tr><th>Directeur</th><td>${esc(m.directeur || "")}</td></tr>
          <tr><th>Année académique</th><td>${esc(m.annee || "")}</td></tr><tr><th>Version validée</th><td>${w ? `Word v${w.version} déposé le ${esc(quand(w.depose_le))}` : "—"}</td></tr>
          <tr><th>Nombre de pages (A4)</th><td>${m.pages || "……"}</td></tr><tr><th>Contrôle du plagiat</th><td>${m.plagiat_le ? `${n2(m.plagiat_taux)} % le ${esc(quand(m.plagiat_le))}` : "……"}</td></tr>
          <tr><th>Mise aux normes du GSTF</th><td>Page de titre, sigles, sommaire, table des matières, mise en page A4 faites par le site</td></tr></table>
          <p style="margin-top:8mm">Le mémoire ci-dessus est <b>bon pour l’impression</b> en <b>${m.exemplaires || 3}</b> exemplaire(s) relié(s).</p>
          <div class="signatures"><div>L’étudiant<br><span class="petit muet">(lu et approuvé)</span></div><div>Faliarivo, le ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}<br>Le Préfet des études<br>${sig}</div></div>`);
      });
      act("valider", async (b) => {
        if (!(await confirmer("Valider ce mémoire ?", `<p>« ${esc(m.titre || "")} » passe à <b>prêt à imprimer</b>. L’étudiant ne pourra plus déposer de nouvelle version.</p>`, "Valider"))) return;
        b.disabled = true; const { error } = await sb.rpc("m2_etape", { p_memoire: m.id, p_etape: "pret", p_remarque: "Mémoire validé : prêt à imprimer." });
        error ? (b.disabled = false, toast("Non validé", errMsg(error), "bad")) : (toast("Mémoire validé", "Prêt à imprimer."), renderAdminMaster2(true));
      });
    },

    /* e. Soutenance */
    async soutenance(p, m) {
      const G = reg().grille, jury = (m.jury && m.jury.length ? m.jury : [{ role: "Président", nom: "" }, { role: "Directeur", nom: m.directeur || "" }, { role: "Lecteur", nom: "" }]);
      const nj = m.notes_jury || {}, dt = m.soutenance_le ? new Date(m.soutenance_le) : null;
      const loc = dt ? new Date(dt.getTime() - dt.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "";
      const ligneJury = (j, k) => `<div class="m2-jury" data-j="${k}"><input class="field" data-jk="role" value="${esc(j.role || "")}" placeholder="Rôle"><input class="field" data-jk="nom" value="${esc(j.nom || "")}" placeholder="Nom"><input class="field" data-jk="tel" value="${esc(j.tel || "")}" placeholder="Téléphone"><input class="field" data-jk="email" value="${esc(j.email || "")}" placeholder="Email"><label class="tm" style="display:flex;gap:4px;align-items:center;white-space:nowrap"><input type="checkbox" data-jk="confirme" ${j.confirme ? "checked" : ""}> a confirmé</label></div>`;
      p.innerHTML = `<div class="g2"><div>
        <h4 class="h4m">🗓 Organiser</h4>
        <div class="gf"><label class="ch"><span>Date et heure</span><input class="field" type="datetime-local" data-s="quand" value="${loc}"></label><label class="ch"><span>Lieu</span><input class="field" data-s="lieu" value="${esc(m.soutenance_lieu || "Salle des conférences du Grand Séminaire")}"></label></div>
        <p style="margin:10px 0 4px;font-weight:600;font-size:13px">Jury</p><div data-jurys>${jury.map(ligneJury).join("")}</div>
        <p class="ligne" style="margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" data-act="ajout-jury">＋ Membre</button><button type="button" class="btn btn-sm" data-act="enreg">💾 Enregistrer</button></p>
        <h4 class="h4m" style="margin-top:14px">📨 Prévenir</h4>
        <div data-conv>${dt ? "" : '<p class="tm">Enregistrez d’abord la date.</p>'}</div>
      </div><div>
        <h4 class="h4m">📝 Notes du jury <span class="tm">(grille à confirmer selon l’UCM : ⚙ Réglages)</span></h4>
        <table class="m2-notes"><tbody>${G.map(([c, mx], k) => `<tr><td>${esc(c)}</td><td><input class="field" type="number" step="0.25" min="0" max="${mx}" data-n="${k}" value="${nj[k] ?? ""}"> / ${mx}</td></tr>`).join("")}
        <tr><td><b>Note finale</b></td><td><b data-total>${n2(m.note_finale)}</b> / 20 · <span data-mention>${esc(m.mention || "")}</span></td></tr></tbody></table>
        <p class="ligne" style="margin-top:6px"><button type="button" class="btn btn-sm" data-act="notes">💾 Enregistrer les notes</button>${m.etape !== "soutenu" && m.etape !== "archive" ? '<button type="button" class="btn btn-ghost btn-sm" data-act="soutenu">🎓 Marquer « soutenu »</button>' : ""}</p>
        <h4 class="h4m" style="margin-top:14px">🖨 Documents</h4>
        <p class="ligne"><button type="button" class="btn btn-ghost btn-sm" data-act="grille">Grille du jury</button><button type="button" class="btn btn-ghost btn-sm" data-act="pv">Procès-verbal</button><button type="button" class="btn btn-ghost btn-sm" data-act="attestation">Attestation de soutenance</button></p>
      </div></div>`;
      const act = (k, f) => { const b = p.querySelector(`[data-act="${k}"]`); b && b.addEventListener("click", () => f(b)); };
      const lireJury = () => [...p.querySelectorAll("[data-j]")].map((r) => { const o = {}; r.querySelectorAll("[data-jk]").forEach((i) => { o[i.dataset.jk] = i.type === "checkbox" ? i.checked : i.value.trim(); }); return o; }).filter((j) => j.nom || j.role);
      act("ajout-jury", () => { const z = p.querySelector("[data-jurys]"); z.insertAdjacentHTML("beforeend", ligneJury({ role: "Membre", nom: "" }, z.children.length)); });
      act("enreg", async () => {
        const q = p.querySelector('[data-s="quand"]').value;
        const { error } = await sb.from("m2_memoires").update({ soutenance_le: q ? new Date(q).toISOString() : null, soutenance_lieu: p.querySelector('[data-s="lieu"]').value.trim(), jury: lireJury() }).eq("id", m.id);
        error ? toast("Non enregistré", deps203(error) ? "Exécutez 203_master_parcours.sql." : errText(error), "bad") : (toast("Soutenance enregistrée", ""), renderAdminMaster2(true));
      });
      const calc = () => { let s = 0, mx = 0, plein = true; G.forEach(([, x], k) => { const v = parseFloat(String(p.querySelector(`[data-n="${k}"]`).value).replace(",", ".")); mx += x; if (isNaN(v)) plein = false; else s += Math.min(v, x); }); const f = plein && mx ? Math.round(s / mx * 20 * 100) / 100 : null; p.querySelector("[data-total]").textContent = f == null ? "…" : n2(f); p.querySelector("[data-mention]").textContent = mentionDe(f); return f; };
      p.querySelectorAll("[data-n]").forEach((i) => i.addEventListener("input", calc));
      act("notes", async () => {
        const f = calc(), o = {}; G.forEach((_, k) => { const v = p.querySelector(`[data-n="${k}"]`).value; if (v !== "") o[k] = parseFloat(v.replace(",", ".")); });
        const { error } = await sb.from("m2_memoires").update({ notes_jury: o, note_finale: f, mention: mentionDe(f) }).eq("id", m.id);
        error ? toast("Non enregistré", errText(error), "bad") : (toast("Notes enregistrées", f == null ? "Notes incomplètes" : n2(f) + " / 20 · " + mentionDe(f)), renderAdminMaster2(true));
      });
      act("soutenu", async () => { const { error } = await sb.rpc("m2_etape", { p_memoire: m.id, p_etape: "soutenu", p_remarque: m.note_finale != null ? `Soutenu : ${n2(m.note_finale)}/20, mention ${m.mention}.` : "Soutenu." }); error ? toast("Impossible", errMsg(error), "bad") : (toast("Mémoire soutenu", ""), renderAdminMaster2(true)); });
      // convocations
      if (dt) {
        const quandTxt = `${dateLongue(dt)} à ${heure(dt)}`, lieu = m.soutenance_lieu || "Grand Séminaire de Faliarivo";
        const msg = (j) => `Bonjour${j && j.nom ? " " + j.nom : ""},\n${j ? `vous êtes ${String(j.role || "membre").toLowerCase()} du jury de la` : "votre"} soutenance du mémoire de Master II${j ? " de " + nomComplet(m) : ""} :\n« ${m.titre || ""} »\nLe ${quandTxt}, ${lieu}.\nGrand Séminaire de Théologie de Faliarivo – le Préfet des études.`;
        const lien = (tel, email, txt, nom) => `${tel ? `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(waLien(tel) + "?text=" + encodeURIComponent(txt))}">📲 ${esc(nom)}</a>` : ""}${email ? `<a class="btn btn-ghost btn-sm" href="${esc("mailto:" + email + "?subject=" + encodeURIComponent("Soutenance de mémoire – GSTF Faliarivo") + "&body=" + encodeURIComponent(txt))}">✉️ ${esc(nom)}</a>` : ""}`;
        const annonce = `Soutenance de mémoire de Master II\n${nomComplet(m)} soutiendra son mémoire de Master II en ${m.specialite} :\n« ${m.titre || ""} »\nle ${quandTxt}, ${lieu}.\nJury : ${(m.jury || []).filter((j) => j.nom).map((j) => `${j.nom} (${String(j.role || "").toLowerCase()})`).join(", ")}.\nLa soutenance est publique.`;
        p.querySelector("[data-conv]").innerHTML = `<p class="ligne">${(m.jury || []).map((j) => lien(j.tel, j.email, msg(j), j.nom || j.role)).join("")}${lien(m.telephone, m.email_perso, msg(null), "Étudiant")}</p>
          <label class="ch" style="margin-top:8px"><span>Annonce publique (à copier dans Annonces, Actualités ou l’Agenda)</span><textarea class="field" rows="5" readonly data-annonce>${esc(annonce)}</textarea></label><p class="ligne"><button type="button" class="btn btn-ghost btn-sm" data-act="copier-annonce">📋 Copier l’annonce</button><button type="button" class="btn btn-ghost btn-sm" data-act="agenda">📅 Publier dans l’Agenda du site</button></p>`;
        act("agenda", async () => {
          const titre = `Soutenance de mémoire : ${nomComplet(m)}`, jour = dt.toLocaleDateString("sv-SE");
          if (!(await confirmer("Publier dans l’Agenda ?", `<p>« ${esc(titre)} », ${esc(dateLongue(dt))} à ${esc(heure(dt))}, ${esc(lieu)}.</p><p class="tm">Public : tout le monde le voit dans l’Agenda du site. Vous pourrez le modifier ou le retirer depuis l’Agenda.</p>`, "Publier"))) return;
          const dej = await sb.from("agenda").select("id").eq("titre", titre).eq("debut", jour).then((x) => x, () => ({ data: [] }));
          if (dej.data && dej.data.length) { toast("Déjà dans l’Agenda", "Cette soutenance y est déjà, à cette date."); return; }
          const T = { titre, categorie: "autre", heure: heure(dt).replace(" h ", "h"), debut: jour, fin: null, lieu, description: annonce, public: true, pour: "tous" };
          let { error } = await sb.from("agenda").insert(T);
          if (error && /pour|rappel|categorie|column|schema cache/i.test(error.message || "") && !/agenda"? does not exist/i.test(error.message || "")) { delete T.pour; delete T.categorie; ({ error } = await sb.from("agenda").insert(T)); }
          error ? toast("Non publié", errText(error), "bad") : toast("Publié dans l’Agenda", "Visible par tous dans l’Agenda du site.");
        });
        act("copier-annonce", async () => { try { await navigator.clipboard.writeText(annonce); toast("Annonce copiée", ""); } catch { toast("Copie impossible", "", "warn"); } });
      }
      const docSout = (titre, corps) => imprimerDoc(titre + " – " + nomComplet(m), `${entete()}<h1>${titre}</h1>${corps}`);
      const tete = () => `<table class="t"><tr><th style="width:32%">Candidat</th><td>${esc(nomComplet(m))}${m.diocese ? " (" + esc(m.diocese) + ")" : ""}</td></tr><tr><th>Mémoire</th><td><b>${esc(m.titre || "")}</b><br>Master II en ${esc(m.specialite || "")} · ${esc(m.annee || "")}</td></tr><tr><th>Date et lieu</th><td>${m.soutenance_le ? esc(dateLongue(m.soutenance_le) + ", " + heure(m.soutenance_le)) : "……"} · ${esc(m.soutenance_lieu || "")}</td></tr></table>`;
      act("grille", () => docSout("Grille d’évaluation du jury", `${tete()}<table class="t"><tr><th>Critère</th><th style="width:16%">Barème</th>${(m.jury || []).filter((j) => j.nom).map((j) => `<th style="width:14%">${esc(j.nom)}</th>`).join("") || "<th>Note</th>"}</tr>${G.map(([c, mx]) => `<tr><td>${esc(c)}</td><td>/ ${mx}</td>${(m.jury || []).filter((j) => j.nom).map(() => "<td></td>").join("") || "<td></td>"}</tr>`).join("")}<tr><th>Total</th><th>/ ${G.reduce((s, [, x]) => s + x, 0)}</th>${(m.jury || []).filter((j) => j.nom).map(() => "<td></td>").join("") || "<td></td>"}</tr></table><p class="petit muet">Note finale sur 20 = total ÷ ${G.reduce((s, [, x]) => s + x, 0)} × 20. Mentions : 10 Passable, 12 Assez bien, 14 Bien, 16 Très bien.</p><p>Observations du jury :</p><div style="border:.6pt solid #333;height:45mm"></div>`));
      act("pv", async () => { const sig = await signatureHtml(44); docSout("Procès-verbal de soutenance", `${tete()}<p>Le jury, composé de :</p><ul>${(m.jury || []).filter((j) => j.nom).map((j) => `<li>${esc(j.nom)}, ${esc(String(j.role || "").toLowerCase())}</li>`).join("")}</ul>
        <p>après avoir entendu l’exposé du candidat et ses réponses aux questions, lui attribue :</p>
        <table class="t">${G.map(([c, mx], k) => `<tr><td>${esc(c)}</td><td style="width:22%">${nj[k] != null ? n2(nj[k]) : "……"} / ${mx}</td></tr>`).join("")}<tr><th>Note finale</th><th>${m.note_finale != null ? n2(m.note_finale) : "……"} / 20</th></tr><tr><th>Mention</th><th>${esc(m.mention || "……")}</th></tr></table>
        <p>Décision : <b>${m.note_finale == null ? "……" : m.note_finale >= 10 ? "ADMIS" : "AJOURNÉ"}</b>.</p>
        <div class="signatures">${(m.jury || []).filter((j) => j.nom).map((j) => `<div>${esc(j.role || "")}<br><span class="petit">${esc(j.nom)}</span></div>`).join("")}</div>
        <div class="signatures"><div></div><div>Faliarivo, le ${m.soutenance_le ? new Date(m.soutenance_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "……"}<br>Le Préfet des études<br>${sig}</div></div>`); });
      act("attestation", async () => { const sig = await signatureHtml(44); docSout("Attestation de soutenance", `<p style="margin-top:12mm;text-align:justify">Le Préfet des études du Grand Séminaire de Théologie Sainte Thérèse de l’Enfant-Jésus de Faliarivo, studium affilié à l’Université Catholique de Madagascar, atteste que <b>${esc(nomComplet(m))}</b>${m.diocese ? ", du " + esc(m.diocese) : ""}, a soutenu publiquement, le ${m.soutenance_le ? esc(dateLongue(m.soutenance_le)) : "……"}, son mémoire de Master II en ${esc(m.specialite || "")} intitulé :</p><p class="centre" style="margin:6mm 10mm"><b>« ${esc(m.titre || "")} »</b></p><p>sous la direction de ${esc(m.directeur || "……")}, et a obtenu la note de <b>${m.note_finale != null ? n2(m.note_finale) : "……"}/20</b>, mention <b>${esc(m.mention || "……")}</b>.</p><p>En foi de quoi, la présente attestation lui est délivrée pour servir et valoir ce que de droit. Le diplôme est délivré par l’Université Catholique de Madagascar.</p><div class="signatures"><div></div><div>Faliarivo, le ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}<br>Le Préfet des études<br>${sig}</div></div>`); });
    },

    /* f. Impression */
    async impression(p, m) {
      const I = reg().impression;
      p.innerHTML = `<div class="g2"><div>
        <h4 class="h4m">📄 Résumés pour la 4e de couverture</h4>
        <label class="ch"><span>Résumé en français (150 à 250 mots)</span><textarea class="field" rows="5" data-f="resume_fr" maxlength="4000">${esc(m.resume_fr || "")}</textarea></label>
        <label class="ch" style="margin-top:6px"><span>Résumé en anglais (Abstract)</span><textarea class="field" rows="4" data-f="resume_en" maxlength="4000">${esc(m.resume_en || "")}</textarea></label>
        <label class="ch" style="margin-top:6px"><span>Mots-clés (3 à 5, séparés par des virgules)</span><input class="field" data-f="mots_cles" maxlength="300" value="${esc(m.mots_cles || "")}"></label>
        <p class="ligne" style="margin-top:6px"><button type="button" class="btn btn-sm" data-act="enreg">💾 Enregistrer</button><span class="tm">L’étudiant peut aussi les écrire dans « Mon mémoire ».</span></p>
      </div><div>
        <h4 class="h4m">🧮 Pages, dos et devis</h4>
        <div class="gf"><label class="ch"><span>Pages A4 (du PDF aux normes)</span><input class="field" type="number" min="1" data-f="pages" value="${m.pages || M2.pagesVues[m.id] || ""}"></label><label class="ch"><span>Exemplaires</span><input class="field" type="number" min="1" data-f="exemplaires" value="${m.exemplaires || 3}"></label></div>
        <div data-calc class="remarque"></div>
        <p class="ligne" style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" data-act="enreg2">💾 Enregistrer</button><select class="field" data-couv style="max-width:170px"><option value="bleu">Couverture bleue</option><option value="sobre">Couverture sobre (blanche)</option></select><button type="button" class="btn btn-sm" data-act="couv">🖼 PDF de la couverture</button></p>
      </div></div>`;
      const v = (k) => p.querySelector(`[data-f="${k}"]`).value;
      const calc = () => {
        const pg = parseInt(v("pages")) || 0, ex = parseInt(v("exemplaires")) || 1, f = Math.ceil(pg / 2), ep = (Number(I.grammage) || 80) / 800; // ≈ 0,1 mm la feuille de 80 g
        const dos = Math.max(3, Math.round((f * ep + 1) * 10) / 10), prix = ex * (pg * (Number(I.prix_face) || 0) + (Number(I.prix_reliure) || 0));
        p.querySelector("[data-calc]").innerHTML = pg ? `${pg} pages recto verso = <b>${f} feuilles</b> A4 ${I.grammage} g · dos d’environ <b>${String(dos).replace(".", ",")} mm</b> · ${pg > 80 ? "<b>reliure collée (thermocollée)</b> conseillée" : "reliure agrafée ou spirale possible"}.<br>Devis estimé : ${ex} × (${pg} × ${I.prix_face} Ar + ${I.prix_reliure} Ar de reliure) = <b>${prix.toLocaleString("fr-FR")} Ar</b> <span class="tm">(prix à régler dans ⚙ Réglages ; à confirmer avec l’imprimeur)</span>` : '<span class="tm">Ouvrez le « PDF A4 aux normes » : le nombre de pages se remplit tout seul.</span>';
        return { pg, dos };
      };
      p.querySelectorAll("[data-f]").forEach((i) => i.addEventListener("input", calc)); calc();
      const enreg = async (champs) => { const o = {}; champs.forEach((k) => { o[k] = ["pages", "exemplaires"].includes(k) ? (parseInt(v(k)) || null) : v(k).trim(); }); const { error } = await sb.from("m2_memoires").update(o).eq("id", m.id); error ? toast("Non enregistré", deps203(error) ? "Exécutez 203_master_parcours.sql." : errText(error), "bad") : (toast("Enregistré", ""), renderAdminMaster2(true)); };
      p.querySelector('[data-act="enreg"]').addEventListener("click", () => enreg(["resume_fr", "resume_en", "mots_cles"]));
      p.querySelector('[data-act="enreg2"]').addEventListener("click", () => enreg(["pages", "exemplaires"]));
      p.querySelector('[data-act="couv"]').addEventListener("click", () => { const { pg, dos } = calc(); if (!pg) { toast("Nombre de pages manquant", "Ouvrez d’abord le PDF aux normes.", "warn"); return; } couverture({ ...m, resume_fr: v("resume_fr"), resume_en: v("resume_en"), mots_cles: v("mots_cles") }, dos, p.querySelector("[data-couv]").value); });
    },

    /* g. Archives */
    async archives(p, m, deps) {
      const w = dernierWord(deps), an = String(m.annee || new Date().getFullYear()).slice(-4);
      const n = M2.mem.filter((x) => x.cote && x.cote.includes(an)).length + 1, cote = m.cote || `MÉM-M2 ${an}/${String(n).padStart(2, "0")}`;
      p.innerHTML = `<div class="g2"><div>
        <h4 class="h4m">🗄 Archiver</h4>
        <ul class="liste">
          <li>${["soutenu", "archive"].includes(m.etape) ? "✅" : "⬜"} Mémoire soutenu${m.soutenu_le ? " le " + esc(new Date(m.soutenu_le).toLocaleDateString("fr-FR")) : ""}</li>
          <li>${m.accord_public ? "✅ L’auteur accepte que le titre paraisse dans la liste publique des mémoires soutenus" : "⬜ Pas d’accord pour la liste publique (l’étudiant le donne dans « Mon mémoire »)"}</li>
          <li>${m.etape === "archive" ? "✅ Archivé le " + esc(quand(m.archive_le)) : "⬜ Pas encore archivé"}</li>
        </ul>
        <label class="ch" style="margin-top:8px"><span>Cote à la bibliothèque</span><input class="field" data-cote value="${esc(cote)}" maxlength="40"></label>
        <p class="ligne" style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" data-act="cote">💾 Enregistrer la cote</button><button type="button" class="btn btn-ghost btn-sm" data-act="fiche">🖨 Fiche de catalogue</button></p>
        <p class="ligne"><button type="button" class="btn btn-ghost btn-sm" data-act="base" ${w ? "" : "disabled"}>➕ Ajouter à la base de plagiat</button>${m.etape !== "archive" ? `<button type="button" class="btn btn-sm" data-act="archiver" ${["soutenu"].includes(m.etape) ? "" : 'disabled title="Après la soutenance"'}>🗄 Archiver</button>` : ""}</p>
        <p class="tm">La base de plagiat ne garde que des empreintes, jamais le texte lisible.</p>
      </div><div>
        <h4 class="h4m">🌍 Liste publique</h4>
        <p class="tm" style="margin:0 0 6px">Elle paraît dans Études › Assistant de mémoire, pour que les futurs étudiants évitent les sujets déjà traités. Seulement le titre, l’auteur, l’année, le directeur et la spécialité, et seulement avec l’accord de l’auteur.</p>
        <label class="tm" style="display:flex;gap:6px"><input type="checkbox" data-accord ${m.accord_public ? "checked" : ""}> L’auteur a donné son accord écrit</label>
      </div></div>`;
      const act = (k, f) => { const b = p.querySelector(`[data-act="${k}"]`); b && b.addEventListener("click", () => f(b)); };
      act("cote", async () => { const { error } = await sb.from("m2_memoires").update({ cote: p.querySelector("[data-cote]").value.trim() }).eq("id", m.id); error ? toast("Non enregistré", errText(error), "bad") : (toast("Cote enregistrée", ""), renderAdminMaster2(true)); });
      p.querySelector("[data-accord]").addEventListener("change", async (e) => { const { error } = await sb.from("m2_memoires").update({ accord_public: e.target.checked, accord_le: e.target.checked ? new Date().toISOString() : null }).eq("id", m.id); error ? toast("Non enregistré", errText(error), "bad") : toast(e.target.checked ? "Accord noté" : "Accord retiré", ""); });
      act("fiche", () => imprimerDoc("Fiche de catalogue – " + (m.titre || ""), `${entete()}<h1>Fiche de catalogue</h1><table class="t">
        <tr><th style="width:30%">Cote</th><td><b>${esc(p.querySelector("[data-cote]").value)}</b></td></tr><tr><th>Titre</th><td><b>${esc(m.titre || "")}</b></td></tr>
        <tr><th>Auteur</th><td>${esc(nomComplet(m))}${m.diocese ? " (" + esc(m.diocese) + ")" : ""}</td></tr><tr><th>Directeur</th><td>${esc(m.directeur || "")}</td></tr>
        <tr><th>Type</th><td>Mémoire de Master II en ${esc(m.specialite || "")}, Université Catholique de Madagascar – Grand Séminaire de Faliarivo</td></tr>
        <tr><th>Année</th><td>${esc(m.annee || "")}${m.soutenu_le ? " · soutenu le " + esc(new Date(m.soutenu_le).toLocaleDateString("fr-FR")) : ""}</td></tr>
        <tr><th>Description</th><td>${m.pages ? m.pages + " p." : "…… p."} ; 30 cm</td></tr><tr><th>Mots-clés</th><td>${esc(m.mots_cles || "")}</td></tr>
        <tr><th>Résumé</th><td style="text-align:justify">${esc(m.resume_fr || "")}</td></tr></table>`));
      act("base", async (b) => {
        if (typeof plagAjouterTexte !== "function") { toast("Indisponible", "Rechargez la page de l’administration.", "warn"); return; }
        b.disabled = true;
        try { const R = await preparer(w); const ok = await plagAjouterTexte(`memoire_m2:${m.id}`, "import", nomComplet(m), m.titre || "", m.annee || "", texteComplet(R)); toast(ok ? "Ajouté à la base de plagiat" : "Texte trop court", ok ? "Empreintes seulement." : "", ok ? "ok" : "warn"); }
        catch (e) { toast("Impossible", errText(e), "bad"); }
        b.disabled = false;
      });
      act("archiver", async () => { if (!(await confirmer("Archiver ce mémoire ?", "<p>Il passe dans « Soutenus et archivés ». Pensez à la cote et à la base de plagiat.</p>", "Archiver"))) return; const { error } = await sb.rpc("m2_etape", { p_memoire: m.id, p_etape: "archive", p_remarque: "Mémoire archivé." }); error ? toast("Impossible", errMsg(error), "bad") : (toast("Archivé", ""), renderAdminMaster2(true)); });
    },
  };

  async function commenter(m, w, texte, extrait) {
    const { error } = await sb.from("m2_commentaires").insert({ memoire_id: m.id, depot_version: w ? w.version : null, texte: String(texte).slice(0, 3000), extrait: String(extrait || "").slice(0, 400) });
    if (error) { toast("Non envoyé", deps203(error) ? "Exécutez 203_master_parcours.sql." : errText(error), "bad"); return false; }
    toast("Commentaire envoyé", "L’étudiant le lit dans « Mon mémoire »."); renderAdminMaster2(true); return true;
  }

  /* --- f. couverture : 4e | dos | 1re, sur une seule feuille --- */
  function couverture(m, dos, style) {
    const bleu = style !== "sobre", g = gardeInfos(m), L = 2 * 210 + dos;
    const fond = bleu ? "background:linear-gradient(180deg,#1d3f8f,#2366e0);color:#fff" : "background:#fff;color:#000";
    const or = bleu ? "#f0c64e" : "#000";
    imprimerDoc("Couverture – " + (m.titre || ""), `<div class="couv" style="width:${L}mm;height:297mm;${fond}">
      <div class="q4"><div class="bloc"><p class="h">Résumé</p><p>${esc(m.resume_fr || "")}</p>${m.resume_en ? `<p class="h">Abstract</p><p>${esc(m.resume_en)}</p>` : ""}${m.mots_cles ? `<p><b>Mots-clés :</b> ${esc(m.mots_cles)}</p>` : ""}</div><p class="pied" style="color:${or}">Grand Séminaire de Théologie de Faliarivo · Université Catholique de Madagascar · ${esc(String(m.annee || "").replace("-", "–"))}</p></div>
      <div class="dos" style="width:${dos}mm;${bleu ? "background:#183677;color:#f0c64e" : "border-left:.4pt solid #999;border-right:.4pt solid #999"}"><span style="font-size:${Math.min(11, Math.max(5, dos * 1.1)).toFixed(1)}pt">${esc((m.nom || "").toUpperCase())} · ${esc((m.titre || "").length > 70 ? (m.titre || "").slice(0, 68) + "…" : m.titre || "")} · ${esc(String(m.annee || "").slice(-4))}</span></div>
      <div class="q1"><div class="inst"><img src="${location.origin}/logo-144.webp" alt=""><div>Université Catholique de Madagascar<br>Grand Séminaire de Théologie<br>Sainte Thérèse de l’Enfant-Jésus – Faliarivo</div></div>
        <div class="titre">${esc(g.titre)}</div><div class="nature" style="color:${or}">${esc(g.nature)}</div>
        <div class="noms">${esc(g.candidat)}<br><span class="petit">Sous la direction de ${esc(g.directeur)}</span></div><div class="an">${esc(g.annee)}</div></div>
    </div>`, `.feuille { padding: 0 !important; width: max-content; } .couv { display: flex; font-family: 'Times New Roman', 'Liberation Serif', serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .q4, .q1 { width: 210mm; box-sizing: border-box; padding: 22mm 20mm; position: relative; } .q4 .bloc { font-size: 10.5pt; line-height: 1.4; text-align: justify; } .q4 .h { font-weight: bold; text-transform: uppercase; letter-spacing: .05em; margin: 0 0 2mm; } .q4 p { margin: 0 0 4mm; }
      .pied { position: absolute; left: 20mm; right: 20mm; bottom: 14mm; text-align: center; font-size: 9pt; }
      .dos { display: flex; align-items: center; justify-content: center; } .dos span { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; letter-spacing: .05em; font-weight: bold; }
      .q1 { text-align: center; } .inst { display: flex; gap: 5mm; align-items: center; justify-content: center; font-weight: bold; font-size: 10.5pt; text-transform: uppercase; line-height: 1.35; } .inst img { width: 20mm; height: 20mm; object-fit: contain; background: #fff; border-radius: 50%; }
      .titre { margin: 62mm 4mm 0; font-size: 19pt; font-weight: bold; line-height: 1.3; } .nature { margin-top: 10mm; font-style: italic; font-size: 13pt; } .noms { position: absolute; left: 0; right: 0; bottom: 40mm; font-size: 13pt; font-weight: bold; } .noms .petit { font-weight: normal; font-size: 11pt; } .an { position: absolute; left: 0; right: 0; bottom: 20mm; }`, `${L}mm 297mm`, "0");
  }

  /* --- g0. météo de chaque mémoire (v681) : vert, orange, rouge, avec les raisons --- */
  const ECH_LBL = [["projet", "Remise du projet"], ["depot", "Dépôt complet"], ["soutenance_debut", "Début des soutenances"], ["soutenance_fin", "Fin des soutenances"]];
  const joursDepuis = (iso) => (iso ? Math.floor((Date.now() - new Date(iso)) / 864e5) : null);
  const dateCourte = (iso) => { try { return new Date(String(iso).length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); } catch { return ""; } };
  const FINI = ["soutenu", "archive"];
  function meteo(m) {
    if (FINI.includes(m.etape)) return { niv: -1, raisons: [] };
    const R0 = reg(), E = R0.echeances, seuil = Number(R0.seuil_plagiat) || 15;
    const deps = M2.dep.filter((x) => x.memoire_id === m.id), d = deps[0];
    const r2 = [], r1 = [];
    const silence = joursDepuis((d && d.depose_le) || m.cree_le || m.maj_le);
    if (m.plagiat_le && m.plagiat_taux >= seuil) r2.push(`plagiat ${n2(m.plagiat_taux)} % (seuil ${seuil} %)`);
    if (["inscrit", "a_corriger"].includes(m.etape) && silence != null) {
      if (silence >= 60) r2.push(`aucun dépôt depuis ${silence} jours`);
      else if (silence >= 30) r1.push(`aucun dépôt depuis ${silence} jours`);
    }
    if (m.etape === "depose" && d) {
      const att = joursDepuis(d.depose_le);
      if (att >= 21) r2.push(`le dépôt v${d.version} attend une lecture depuis ${att} jours`);
      else if (att >= 10) r1.push(`le dépôt v${d.version} attend une lecture depuis ${att} jours`);
    }
    if (m.etape === "a_valider") { const att = joursDepuis(m.maj_le); if (att >= 14) r1.push(`attend votre validation depuis ${att} jours`); }
    if (m.etape === "a_corriger") { const nf = M2.comm.filter((c) => c.memoire_id === m.id && !c.fait).length; if (nf && silence >= 21) r1.push(`${nf} commentaire(s) pas encore traité(s)`); }
    if (E.projet && !deps.length && joursAvant(E.projet) < 0) r2.push(`projet non remis (échéance du ${dateCourte(E.projet)})`);
    if (E.depot && ["inscrit", "depose", "a_corriger"].includes(m.etape)) {
      const j = joursAvant(E.depot);
      if (j < 0) r2.push(`dépôt complet en retard (échéance du ${dateCourte(E.depot)})`);
      else if (j <= 21 && m.etape !== "depose") r1.push(`dépôt complet dans ${j} jour(s)`);
    }
    if (m.etape === "pret" && !m.soutenance_le && E.soutenance_fin) { const j = joursAvant(E.soutenance_fin); if (j < 0) r2.push("soutenance non organisée, période passée"); else if (j <= 30) r1.push("soutenance à organiser"); }
    if (m.soutenance_le && !FINI.includes(m.etape)) { const j = Math.ceil((new Date(m.soutenance_le) - Date.now()) / 864e5); if (j >= 0 && j <= 10 && (m.jury || []).some((x) => x.nom && !x.confirme)) r1.push(`soutenance dans ${j} jour(s), jury pas entièrement confirmé`); }
    if (!m.user_id) r1.push("pas encore de compte");
    if (!m.titre) r1.push("titre à préciser");
    if (!m.directeur) r1.push("pas de directeur");
    return { niv: r2.length ? 2 : r1.length ? 1 : 0, raisons: [...r2, ...r1] };
  }
  const MET_LBL = { "-1": "Terminé", 0: "Tout va bien", 1: "À surveiller", 2: "En difficulté" };
  const metPastille = (mt, court) => `<span class="met met-${mt.niv < 0 ? "x" : mt.niv}" title="${esc(mt.raisons.join(" · ") || MET_LBL[mt.niv])}"><i></i>${court ? "" : `<span>${esc(mt.raisons[0] ? mt.raisons[0].charAt(0).toUpperCase() + mt.raisons[0].slice(1) : MET_LBL[mt.niv])}${mt.raisons.length > 1 ? ` <span class="tm">+${mt.raisons.length - 1}</span>` : ""}</span>`}</span>`;
  function prochaine(m) {
    if (FINI.includes(m.etape)) return null;
    if (m.soutenance_le) { const d = new Date(m.soutenance_le).toLocaleDateString("sv-SE"); return joursAvant(d) >= 0 ? ["Soutenance", d] : ["Soutenance passée", d]; }
    const E = reg().echeances, aDepose = M2.dep.some((x) => x.memoire_id === m.id);
    const cles = m.etape === "pret" ? ["soutenance_debut", "soutenance_fin"] : aDepose ? ["depot"] : ["projet", "depot"];
    for (const k of cles) if (E[k] && joursAvant(E[k]) >= 0) return [ECH_LBL.find((x) => x[0] === k)[1], E[k]];
    return null;
  }
  const prochaineTxt = (m) => { const p = prochaine(m); if (!p) return ""; const j = joursAvant(p[1]); return `${esc(p[0])} · ${esc(dateCourte(p[1]))} <span class="tm">(${j > 0 ? "dans " + j + " j" : j === 0 ? "aujourd’hui" : "passée"})</span>`; };
  function carteMeteo(m) {
    const mt = meteo(m); if (mt.niv < 0) return "";
    return `<div class="meteo-carte m-${mt.niv}"><b>${metPastille(mt, true)} ${MET_LBL[mt.niv]}</b>${mt.raisons.length ? `<ul>${mt.raisons.map((r) => `<li>${esc(r.charAt(0).toUpperCase() + r.slice(1))}</li>`).join("")}</ul>` : ""}${prochaine(m) ? `<div class="tm" style="margin-top:4px">Prochaine échéance : ${prochaineTxt(m)}</div>` : ""}</div>`;
  }

  /* --- g1. calendrier proposé (v681) : à vérifier par le Préfet avant d'enregistrer --- */
  function calendrierPropose() {
    const an = String((typeof ANNEE !== "undefined" && ANNEE) || "");
    const mm = an.match(/(\d{4})\D+(\d{4})/);
    const y2 = mm ? Number(mm[2]) : new Date().getMonth() >= 7 ? new Date().getFullYear() + 1 : new Date().getFullYear();
    let fin = `${y2}-06-05`;
    try {
      const ex = (CALENDRIER[2].items || []).find((x) => /examens/i.test(x[1]) && String(x[0]).startsWith(String(y2)));
      if (ex) { const d = new Date(ex[0] + "T12:00:00"); d.setDate(d.getDate() - 2); fin = d.toISOString().slice(0, 10); }
    } catch {}
    return { projet: `${y2}-01-15`, depot: `${y2}-04-30`, soutenance_debut: `${y2}-05-18`, soutenance_fin: fin };
  }

  /* --- g. vue d'ensemble, échéances, statistiques --- */
  function vueEnsemble() {
    const R0 = reg(), seuil = Number(R0.seuil_plagiat) || 15, al = [];
    const dernierDep = (id) => M2.dep.find((x) => x.memoire_id === id);
    M2.mem.forEach((m) => {
      if (m.etape === "depose") { const d = dernierDep(m.id); al.push([0, "📥", `${esc(nomComplet(m))} : dépôt à lire${d ? ` (v${d.version}, ${esc(quand(d.depose_le))})` : ""}`, m.id]); }
      if (m.plagiat_le && m.plagiat_taux >= seuil) al.push([0, "⚠️", `${esc(nomComplet(m))} : plagiat ${n2(m.plagiat_taux)} % (seuil ${seuil} %)`, m.id]);
      if (["inscrit", "a_corriger"].includes(m.etape)) { const d = dernierDep(m.id), der = new Date((d && d.depose_le) || m.maj_le || m.cree_le), j = Math.floor((Date.now() - der) / 864e5); if (j >= 45) al.push([1, "🔕", `${esc(nomComplet(m))} : aucun dépôt depuis ${j} jours${m.telephone ? ` · <a target="_blank" rel="noopener" href="${esc(waLien(m.telephone) + "?text=" + encodeURIComponent(`Bonjour ${m.titre_rel || ""} ${m.prenoms}, où en est votre mémoire de Master II ? Pensez à déposer votre travail dans « Mon mémoire » sur le site du Séminaire.`))}">📲 rappel</a>` : ""}`, m.id]); }
      if (m.etape === "pret" && !m.soutenance_le) al.push([1, "🎓", `${esc(nomComplet(m))} : validé, soutenance à organiser`, m.id]);
      if (m.soutenance_le && m.etape === "pret") { const j = Math.ceil((new Date(m.soutenance_le) - Date.now()) / 864e5); if (j >= 0 && j <= 30) al.push([1, "🗓", `${esc(nomComplet(m))} : soutenance ${j ? "dans " + j + " jour(s)" : "aujourd’hui"} (${esc(dateLongue(m.soutenance_le))})${(m.jury || []).some((x) => x.nom && !x.confirme) ? " · jury pas encore confirmé" : ""}`, m.id]); }
    });
    const E = R0.echeances, ech = [["projet", "Remise des projets de mémoire"], ["depot", "Dépôt complet"], ["soutenance_debut", "Début des soutenances"], ["soutenance_fin", "Fin des soutenances"]].filter(([k]) => E[k]).map(([k, l]) => [l, E[k], joursAvant(E[k])]).filter((x) => x[2] >= -1);
    al.sort((a, b) => a[0] - b[0]);
    return `<div class="carte"><div class="ligne" style="justify-content:space-between"><h3 class="h2" style="font-size:17px;margin:0">Vue d’ensemble</h3><span class="ligne"><button type="button" class="btn btn-ghost btn-sm" id="m2Reglages">⚙ Échéances et réglages</button><button type="button" class="btn btn-ghost btn-sm" id="m2Stats">📊 Statistiques</button></span></div>
      ${M2.reg203 === false ? MSG_203 : ""}
      ${al.length ? `<ul class="liste">${al.slice(0, 15).map(([, ic, t, id]) => `<li style="flex-wrap:nowrap"><span style="width:20px;flex:none">${ic}</span><span style="flex:1 1 0;min-width:0">${t}</span><button type="button" class="linkbtn text-sm" data-voir="${id}">Voir</button></li>`).join("")}</ul>` : '<p class="tm" style="margin:6px 0 0">✓ Rien d’urgent.</p>'}
      ${ech.length ? `<p class="tm" style="margin:8px 0 0">${ech.map(([l, d, j]) => `${esc(l)} : <b>${esc(new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }))}</b> (${j > 0 ? "dans " + j + " j" : j === 0 ? "aujourd’hui" : "passée"})`).join(" · ")}</p>` : `<p class="tm" style="margin:8px 0 0">Aucune échéance réglée pour l’année. <button type="button" class="linkbtn text-sm" id="m2CalProp">📅 Voir le calendrier proposé</button></p>`}</div>`;
  }
  function brancherVue(el) {
    el.querySelectorAll("[data-voir]").forEach((b) => b.addEventListener("click", () => { M2.sel = b.dataset.voir; M2.filtre = "tous"; renderAdminMaster2(true).then(() => { const f = $("#m2Fiche"); f && f.scrollIntoView({ behavior: "smooth" }); }); }));
    const r = el.querySelector("#m2Reglages"), s = el.querySelector("#m2Stats");
    r && r.addEventListener("click", () => dialogueReglages(false));
    const cp = el.querySelector("#m2CalProp"); cp && cp.addEventListener("click", () => dialogueReglages(true));
    s && s.addEventListener("click", dialogueStats);
  }
  function dialogueReglages(proposer) {
    const R0 = reg(), I = R0.impression, P = calendrierPropose();
    const vide = !Object.values(R0.echeances).some(Boolean);
    const E = proposer && vide ? { ...R0.echeances, ...P } : R0.echeances;
    const d = dialogue(`<h2 class="h2 mb-2">Master II · échéances et réglages</h2><form id="m2RegF">
      <p style="font-weight:600;margin:6px 0 4px">Échéances de l’année (rappelées aux étudiants dans « Mon mémoire »)</p>
      ${proposer && vide ? `<p class="remarque" style="margin:0 0 8px">📅 <b>Calendrier proposé</b>, à vérifier : projet une semaine après la reprise de janvier, dépôt complet fin avril, soutenances de la mi-mai jusqu’avant les examens de juin. Rien n’est enregistré tant que vous ne cliquez pas « Enregistrer ».</p>` : `<p style="margin:0 0 6px"><button type="button" class="linkbtn text-sm" id="m2Prop">📅 Remplir avec le calendrier proposé</button></p>`}
      <div class="gf"><label class="ch"><span>Projets de mémoire</span><input class="field" type="date" data-e="projet" value="${esc(E.projet)}"></label><label class="ch"><span>Dépôt complet</span><input class="field" type="date" data-e="depot" value="${esc(E.depot)}"></label>
      <label class="ch"><span>Début des soutenances</span><input class="field" type="date" data-e="soutenance_debut" value="${esc(E.soutenance_debut)}"></label><label class="ch"><span>Fin des soutenances</span><input class="field" type="date" data-e="soutenance_fin" value="${esc(E.soutenance_fin)}"></label></div>
      <p style="font-weight:600;margin:12px 0 4px">Plagiat</p><label class="ch"><span>Seuil d’alerte (%)</span><input class="field" type="number" min="1" max="100" data-x="seuil" value="${R0.seuil_plagiat}" style="max-width:120px"></label>
      <p style="font-weight:600;margin:12px 0 4px">Grille du jury <span class="tm">(une ligne par critère : critère | barème)</span></p>
      <textarea class="field" rows="4" data-x="grille">${esc(R0.grille.map(([c, x]) => c + " | " + x).join("\n"))}</textarea>
      <p style="font-weight:600;margin:12px 0 4px">Impression</p><div class="gf"><label class="ch"><span>Prix d’une face A4 (Ar)</span><input class="field" type="number" min="0" data-i="prix_face" value="${I.prix_face}"></label><label class="ch"><span>Prix de la reliure (Ar)</span><input class="field" type="number" min="0" data-i="prix_reliure" value="${I.prix_reliure}"></label><label class="ch"><span>Papier (g/m²)</span><input class="field" type="number" min="60" max="120" data-i="grammage" value="${I.grammage}"></label></div>
      <div class="flex flex-wrap gap-2 mt-4"><button class="btn" type="submit">💾 Enregistrer</button><button class="btn btn-ghost" type="button" data-fermer>Annuler</button></div></form>`);
    const pr = d.querySelector("#m2Prop"); pr && pr.addEventListener("click", () => { d.querySelectorAll("[data-e]").forEach((i) => { if (!i.value) i.value = P[i.dataset.e] || ""; }); toast("Calendrier proposé", "Seules les dates vides ont été remplies. Vérifiez, puis enregistrez."); });
    d.querySelector("#m2RegF").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const e = {}; d.querySelectorAll("[data-e]").forEach((i) => { e[i.dataset.e] = i.value; });
      const ordre = ["projet", "depot", "soutenance_debut", "soutenance_fin"].map((k) => e[k]).filter(Boolean);
      if (ordre.some((x, k) => k && x < ordre[k - 1])) { toast("Dates dans le désordre", "Projet, puis dépôt complet, puis début et fin des soutenances.", "warn"); return; }
      const i = {}; d.querySelectorAll("[data-i]").forEach((x) => { i[x.dataset.i] = Number(x.value) || 0; });
      const grille = d.querySelector('[data-x="grille"]').value.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0] && Number(x[1]) > 0).map(([c, x]) => [c, Number(x)]);
      const valeur = { echeances: e, seuil_plagiat: Number(d.querySelector('[data-x="seuil"]').value) || 15, grille: grille.length ? grille : REG_DEF.grille, impression: i };
      const { error } = await sb.from("m2_reglages").upsert({ cle: "master2", valeur, modifie_le: new Date().toISOString() });
      if (error) { toast("Non enregistré", deps203(error) ? "Exécutez 203_master_parcours.sql." : errText(error), "bad"); return; }
      d.close(); toast("Réglages enregistrés", ""); renderAdminMaster2(true);
    });
  }
  function dialogueStats() {
    const par = (f) => { const o = {}; M2.mem.forEach((m) => { const k = f(m) || "—"; o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const sout = M2.mem.filter((m) => ["soutenu", "archive"].includes(m.etape)), notes = sout.map((m) => m.note_finale).filter((x) => x != null);
    const tab = (t, rows) => `<p style="font-weight:600;margin:12px 0 4px">${t}</p><table style="width:100%;font-size:13.5px">${rows.map(([k, v]) => `<tr><td style="padding:3px 0">${esc(k)}</td><td style="text-align:right"><b>${v}</b></td></tr>`).join("")}</table>`;
    dialogue(`<h2 class="h2 mb-2">Master II · statistiques</h2><p>${M2.mem.length} mémoire(s) en tout · ${sout.length} soutenu(s)${notes.length ? ` · moyenne ${n2(notes.reduce((s, x) => s + x, 0) / notes.length)}/20` : ""}</p>
      ${tab("Par année", par((m) => m.annee))}${tab("Par spécialité", par((m) => m.specialite))}${tab("Par directeur", par((m) => m.directeur))}${tab("Par étape", par((m) => lblEtape(m.etape)))}
      <div class="mt-4"><button class="btn btn-ghost" type="button" data-fermer>Fermer</button></div>`);
  }

  /* --- page de l'étudiant : cartes en plus --- */
  async function cartesEtudiant(me, deps) {
    const [c, r] = await Promise.all([
      sb.from("m2_commentaires").select("*").eq("memoire_id", me.id).order("le", { ascending: false }).then((x) => x, () => ({ data: [] })),
      sb.from("m2_reglages").select("valeur").eq("cle", "master2").maybeSingle().then((x) => x, () => ({ data: null })),
    ]);
    const comms = c.data || [], E = { ...REG_DEF.echeances, ...((r.data && r.data.valeur && r.data.valeur.echeances) || {}) };
    const ech = [["projet", "Remise du projet de mémoire"], ["depot", "Dépôt complet"], ["soutenance_debut", "Début des soutenances"], ["soutenance_fin", "Fin des soutenances"]].filter(([k]) => E[k] && joursAvant(E[k]) >= 0);
    const ferme = ["soutenu", "archive"].includes(me.etape);
    return `${me.soutenance_le ? `<div class="carte" style="margin-bottom:12px;border-color:#2f7a4a"><p style="margin:0;font-weight:700">🎓 Ma soutenance</p><p style="margin:4px 0 0">${esc(dateLongue(me.soutenance_le))} à ${esc(heure(me.soutenance_le))} · ${esc(me.soutenance_lieu || "")}</p>${(me.jury || []).filter((j) => j.nom).length ? `<p class="tm" style="margin:4px 0 0">Jury : ${(me.jury || []).filter((j) => j.nom).map((j) => `${esc(j.nom)} (${esc(String(j.role || "").toLowerCase())})`).join(", ")}</p>` : ""}${me.note_finale != null && ferme ? `<p style="margin:6px 0 0"><b>${n2(me.note_finale)}/20 · mention ${esc(me.mention)}</b></p>` : ""}</div>` : ""}
      ${ech.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0 0 4px;font-weight:700">📅 Échéances</p>${ech.map(([k, l]) => `<p style="margin:2px 0">${esc(l)} : <b>${esc(new Date(E[k]).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}</b> <span class="tm">(dans ${joursAvant(E[k])} jour(s))</span></p>`).join("")}</div>` : ""}
      ${comms.length ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">💬 Commentaires du Préfet des études (${comms.filter((x) => !x.fait).length} à faire)</p>${comms.map((x) => `<div class="remarque"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-fait="${x.id}" ${x.fait ? "checked" : ""} style="margin-top:4px"><span style="flex:1;min-width:0;white-space:pre-line">${x.extrait ? `<i class="tm">${esc(x.extrait)}</i>\n` : ""}${esc(x.texte)}<br><span class="tm">${esc(quand(x.le))}${x.depot_version ? " · sur le Word v" + x.depot_version : ""}${x.fait ? " · fait ✓" : ""}</span></span></label></div>`).join("")}</div>` : ""}
      ${dernierWord(deps) ? `<div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">✍️ Vérifier mon texte</p><p class="tm" style="margin:4px 0 6px">Références bibliques, sigles du Magistère, guillemets, appels de note, ponctuation ; et vos notes de bas de page, la bibliographie et la liste des sigles. Corrigez dans votre Word, puis déposez-le de nouveau.</p><button type="button" class="btn btn-ghost btn-sm" id="m2Verif">✍️ Vérifier le Word v${dernierWord(deps).version}</button><div id="m2VerifR"></div></div>` : ""}
      <div class="carte" style="margin-bottom:12px"><p style="margin:0;font-weight:700">📄 Résumé et mots-clés <span class="tm" style="font-weight:400">(4e de couverture)</span></p>
        <label class="ch" style="margin-top:6px"><span>Résumé en français (150 à 250 mots)</span><textarea class="field" rows="5" id="m2RFr" maxlength="4000" ${ferme ? "disabled" : ""}>${esc(me.resume_fr || "")}</textarea></label>
        <label class="ch" style="margin-top:6px"><span>Résumé en anglais (Abstract)</span><textarea class="field" rows="4" id="m2REn" maxlength="4000" ${ferme ? "disabled" : ""}>${esc(me.resume_en || "")}</textarea></label>
        <label class="ch" style="margin-top:6px"><span>Mots-clés (3 à 5)</span><input class="field" id="m2RMc" maxlength="300" value="${esc(me.mots_cles || "")}" ${ferme ? "disabled" : ""}></label>
        ${ferme ? "" : '<p style="margin:8px 0 0"><button type="button" class="btn btn-sm" id="m2RSave">💾 Enregistrer</button></p>'}
        <label style="display:flex;gap:8px;margin-top:12px;font-size:13.5px"><input type="checkbox" id="m2Accord" ${me.accord_public ? "checked" : ""}> <span>J’accepte que le <b>titre</b> de mon mémoire, mon nom, l’année, le directeur et la spécialité paraissent dans la liste publique des mémoires soutenus au Séminaire (pas le texte).</span></label></div>`;
  }
  function brancherEtudiant(box, me, deps) {
    box.querySelectorAll("[data-fait]").forEach((c) => c.addEventListener("change", async () => { const { error } = await sb.rpc("m2_commentaire_fait", { p_id: c.dataset.fait, p_fait: c.checked }); error ? (c.checked = !c.checked, toast("Impossible", errText(error), "bad")) : toast(c.checked ? "Marqué « fait »" : "Remis à faire", ""); }));
    const v = box.querySelector("#m2Verif"); v && v.addEventListener("click", async () => { v.disabled = true; const z = box.querySelector("#m2VerifR"); z.innerHTML = '<p class="tm">⏳ Lecture du Word…</p>'; try { const R = await preparer(dernierWord(deps)); z.innerHTML = remHtml(remarquesNormes(R), 80); if (await chargerMorceau("references")) z.insertAdjacentHTML("beforeend", `<div style="margin-top:10px;border-top:1px dashed var(--line);padding-top:6px">${GSTF_REF.rapport(R).html}</div>`); } catch (e) { z.innerHTML = `<p class="tm">${esc(errText(e))}</p>`; } v.disabled = false; });
    const s = box.querySelector("#m2RSave"); s && s.addEventListener("click", async () => { const { error } = await sb.rpc("m2_mon_resume", { p_fr: box.querySelector("#m2RFr").value.trim(), p_en: box.querySelector("#m2REn").value.trim(), p_mots: box.querySelector("#m2RMc").value.trim() }); error ? toast("Non enregistré", errMsg(error), "bad") : toast("Résumé enregistré", "Il ira sur la 4e de couverture."); });
    const a = box.querySelector("#m2Accord"); a && a.addEventListener("change", async () => { const { error } = await sb.rpc("m2_mon_accord", { p_oui: a.checked }); error ? (a.checked = !a.checked, toast("Impossible", errText(error), "bad")) : toast(a.checked ? "Merci : accord enregistré" : "Accord retiré", ""); });
  }

  /* pages du PDF aux normes : la fenêtre les renvoie ici */
  addEventListener("message", (e) => {
    if (e.origin !== location.origin && e.origin !== "null") return;
    const n = e.data && e.data.gstfMemoirePages; if (!n || !M2.pdfPour) return;
    M2.pagesVues[M2.pdfPour] = n;
    const m = M2.mem.find((x) => x.id === M2.pdfPour);
    if (m && isAdmin() && m.pages !== n) sb.from("m2_memoires").update({ pages: n }).eq("id", m.id).then(({ error }) => { if (!error) { m.pages = n; toast("Nombre de pages noté", n + " pages A4"); } }, () => {});
  });

  window.m2NormesTest = { analyser, htmlNormes, wordNormes, lireWord, rapportHtml };

  window.__M_master = 1;
})();
