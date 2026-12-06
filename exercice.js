/* GSTF · C2 : mode exercice (« 🎓 Me former » › « Passer en mode exercice »).
   Chargé seulement quand sessionStorage « gstf-exercice » vaut 1 (voir index.html). Remplace la base par une base
   d’exercice tenue en mémoire, avec des personnes visiblement inventées : rien n’est lu ni écrit dans la vraie base,
   aucun email, aucune notification, aucun message Facebook n’est envoyé. Tout disparaît en quittant le mode exercice.
   Les documents imprimés portent « EXERCICE · sans valeur » en filigrane. */
(() => {
  const J = d => new Date(Date.now() - d * 864e5).toISOString();
  const NOMS = [["EXEMPLE", "Jean-Baptiste"], ["ESSAI", "Paul"], ["FICTIF", "Pierre"], ["MODÈLE", "Luc"], ["EXERCICE", "Marc"], ["PRATIQUE", "Thomas"],
    ["ENTRAÎNEMENT", "Jacques"], ["DÉMO", "André"], ["SIMULÉ", "Philippe"], ["IMAGINAIRE", "Matthieu"], ["INVENTÉ", "Simon"], ["FAUX", "Jude"]];
  const DB = {
    etudiants: NOMS.map(([nom, prenoms], i) => ({ id: 9001 + i, nom, prenoms, annee: 1 + (i % 3), numero: i + 1, actif: true,
      origine: ["Diocèse d’Exemple", "Congrégation Fictive"][i % 2], email: i % 4 ? `exo${i}@exemple.invalid` : null,
      email_perso: i % 5 ? `perso${i}@exemple.invalid` : null, photo: null, carte_imprimee_le: null, matricule: `EXO-2026-${String(i + 1).padStart(3, "0")}` })),
    cours: [["EXO1", "Cours d’exercice A", 1], ["EXO2", "Cours d’exercice B", 2], ["EXO3", "Cours d’exercice C", 3]]
      .map(([id, nom, annee]) => ({ id, nom, annee, semestre: 1, actif: true, prof: "P. EXEMPLE", heures: 30 })),
    notes: [], presences: [], annonces: [], articles: [], agenda: [],
    demandes_inscription: [{ id: 1, nom: "CANDIDAT", prenoms: "Fictif", statut: "en_attente", recu_le: J(4), email: "candidat@exemple.invalid" }],
    releve_demandes: [{ id: 1, etudiant_id: 9002, statut: "en_attente", demande_le: J(2) }],
    attestation_demandes: [{ id: 1, etudiant_id: 9003, statut: "en_attente", cree_le: J(5), motif: "Exercice" }],
    messages_contact: [{ id: 1, nom: "Famille EXEMPLE", email: "famille@exemple.invalid", message: "Message d’exercice.", recu_le: J(3), traite: false, repondu_le: null }],
    corrections_identite: [], entretien_rdv: [], prets: [], echeances: [], reglages: []
  };
  const ENVOIS = [];
  const simule = quoi => { ENVOIS.push(quoi); try { toast("Exercice : rien n’est envoyé", quoi + " aurait été envoyé.", "warn"); } catch {} };
  let seq = 100000;
  function q(table) {
    const st = { op: "select", rows: null, single: false, maybe: false, filt: [], count: null, head: false };
    const res = () => {
      let d = (DB[table] = DB[table] || []).slice();
      st.filt.forEach(f => { d = d.filter(f); });
      if (st.op === "insert" || st.op === "upsert") {
        const arr = [].concat(st.rows).map(r => ({ id: ++seq, cree_le: new Date().toISOString(), ...r }));
        DB[table].unshift(...arr); d = arr;
      } else if (st.op === "update") {
        d.forEach(r => Object.assign(r, st.rows));
      } else if (st.op === "delete") {
        DB[table] = DB[table].filter(r => !d.includes(r));
      }
      const n = d.length;
      if (st.single || st.maybe) d = d[0] || null;
      return { data: st.head ? null : d, error: null, count: st.count ? n : null };
    };
    const b = {
      select(c, o) { if (o && o.count) st.count = o.count; if (o && o.head) st.head = true; return b; },
      eq(k, v) { st.filt.push(r => String(r[k]) === String(v)); return b; },
      neq(k, v) { st.filt.push(r => String(r[k]) !== String(v)); return b; },
      is(k, v) { st.filt.push(r => (r[k] ?? null) === v); return b; },
      in(k, v) { st.filt.push(r => (v || []).map(String).includes(String(r[k]))); return b; },
      order() { return b; }, limit() { return b; }, range() { return b; }, lte() { return b; }, gte() { return b; }, lt() { return b; },
      gt() { return b; }, or() { return b; }, not() { return b; }, ilike() { return b; }, like() { return b; }, match() { return b; },
      contains() { return b; }, filter() { return b; }, textSearch() { return b; },
      insert(r) { st.op = "insert"; st.rows = r; return b; }, upsert(r) { st.op = "upsert"; st.rows = r; return b; },
      update(r) { st.op = "update"; st.rows = r; return b; }, delete() { st.op = "delete"; return b; },
      single() { st.single = true; return b; }, maybeSingle() { st.maybe = true; return b; },
      then(ok, ko) { return Promise.resolve(res()).then(ok, ko); }
    };
    return b;
  }
  const PROFIL = { type: "enseignant", role: "secretariat", id: 0, nom: "EXERCICE", prenoms: "Secrétaire", email: "exercice@exemple.invalid" };
  const RPC = {
    mon_profil: () => PROFIL, mes_roles: () => [], est_prefet: () => false, mon_email_perso: () => "exercice@exemple.invalid",
    tableau_de_bord: () => ({}), aide_a_faire: () => [{ genre: "demandes", titre: "demande(s) en attente (exercice)", nombre: 3, urgence: "haute", rubrique: "demandes" }],
    aide_progression_lire: () => [], mes_accords: () => []
  };
  const client = {
    from: q,
    rpc: async (n, a) => {
      if (/(^|_)(envoyer|notifier|publier_facebook)(_|$)|^push_envoyer$|^email_/.test(n)) simule("L’envoi « " + n + " »");
      return { data: RPC[n] ? RPC[n](a) : null, error: null };
    },
    functions: { invoke: async (n, o) => { simule("L’envoi par la fonction « " + n + " »"); return { data: { simule: true }, error: null }; } },
    storage: { from: () => ({ upload: async () => ({ data: { path: "exercice" }, error: null }), remove: async () => ({ error: null }),
      createSignedUrl: async () => ({ data: { signedUrl: "about:blank" } }), getPublicUrl: () => ({ data: { publicUrl: "about:blank" } }),
      list: async () => ({ data: [], error: null }) }) },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      getSession: async () => ({ data: { session: { user: { id: "exercice", email: PROFIL.email }, access_token: "exercice" } } }),
      getUser: async () => ({ data: { user: { id: "exercice", email: PROFIL.email } } }),
      signOut: async () => { quitter(); return { error: null }; },
      signInWithPassword: async () => ({ data: {}, error: { message: "Mode exercice : la connexion est simulée." } }),
      updateUser: async () => { simule("Le changement de mot de passe"); return { data: {}, error: null }; },
      resetPasswordForEmail: async () => { simule("L’email de mot de passe oublié"); return { data: {}, error: null }; },
      mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: "aal2", nextLevel: "aal2" } }), listFactors: async () => ({ data: { totp: [], all: [] } }) }
    }
  };
  function quitter() { try { sessionStorage.removeItem("gstf-exercice"); } catch {} location.reload(); }
  window.GSTF_EXERCICE = client;
  window.GSTF_EXERCICE_ENVOIS = ENVOIS;
  window.quitterExercice = quitter;
  /* filigrane sur la page imprimée et sur chaque document ouvert pour l’impression */
  const FILIGRANE = "<style>body::after{content:'EXERCICE · sans valeur';position:fixed;top:42%;left:4%;font:700 64px sans-serif;color:rgba(200,0,0,.2);transform:rotate(-28deg);pointer-events:none;z-index:2147483647}</style>";
  const ouvrir = window.open;
  window.open = function (...a) {
    const w = ouvrir.apply(this, a);
    try { if (w && w.document) { const d = w.document, ecrire = d.write.bind(d); d.write = h => ecrire(String(h) + FILIGRANE); } } catch {}
    return w;
  };
  document.addEventListener("DOMContentLoaded", () => {
    document.body.classList.add("exercice");
    document.head.insertAdjacentHTML("beforeend", "<style>@media print{body.exercice::after{content:'EXERCICE · sans valeur';position:fixed;top:42%;left:4%;font:700 64px sans-serif;color:rgba(200,0,0,.2);transform:rotate(-28deg)}}#exoBandeau{position:fixed;top:0;left:0;right:0;z-index:2147483646;background:#e8710a;color:#fff;font:600 14px system-ui;padding:6px 10px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}#exoBandeau button{background:#fff;color:#a04b00;border:0;border-radius:6px;padding:2px 10px;font:600 13px system-ui}</style>");
    document.body.insertAdjacentHTML("afterbegin", '<div id="exoBandeau" role="status">🟧 EXERCICE · rien n’est enregistré <button type="button" id="exoQuitter">Quitter le mode exercice</button></div>');
    document.getElementById("exoQuitter").addEventListener("click", quitter);
    const caler = () => { document.body.style.paddingTop = document.getElementById("exoBandeau").offsetHeight + "px"; };
    caler(); addEventListener("resize", caler);
  });
})();
