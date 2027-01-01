/* GSTF · C2 : mode exercice (« 🎓 Me former » › « Passer en mode exercice »).
   Chargé seulement quand sessionStorage « gstf-exercice » vaut 1 (voir index.html). Remplace la base par une base
   d’exercice tenue en mémoire, avec des personnes visiblement inventées : rien n’est lu ni écrit dans la vraie base,
   aucun email, aucune notification, aucun message Facebook n’est envoyé. Tout disparaît en quittant le mode exercice.
   Les documents imprimés portent « EXERCICE · sans valeur » en filigrane. */
(() => {
  /* v1158 : « Essayer sans compte » (écran de connexion, ou adresse ?essai=1) : compte d’un étudiant inventé ; sinon le secrétariat, comme avant */
  const DEMO = (() => { try { return sessionStorage.getItem("gstf-exercice-qui") === "etudiant"; } catch { return false; } })();
  if (/[?&]essai=1\b/.test(location.search)) try { history.replaceState(null, "", location.pathname + location.hash); } catch {}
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
  const ENVOIS = [], JOURNAL = [];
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
      if (st.op !== "select") JOURNAL.push({ table, op: st.op, n, champs: st.rows && !Array.isArray(st.rows) ? Object.keys(st.rows) : [], t: Date.now() });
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
  const PROFIL = DEMO ? { type: "etudiant", role: "etudiant", id: 9001, nom: "EXEMPLE", prenoms: "Jean-Baptiste", annee: 1, numero: 1, origine: "Diocèse d’Exemple", actif: true, matricule: "EXO-2026-001", email: "exercice@exemple.invalid" } : { type: "enseignant", role: "secretariat", id: 0, nom: "EXERCICE", prenoms: "Secrétaire", email: "exercice@exemple.invalid" };
  const RPC = {
    mon_profil: () => PROFIL, mes_roles: () => [], est_prefet: () => false, mon_email_perso: () => "exercice@exemple.invalid",
    tableau_de_bord: () => ({}), aide_a_faire: () => DEMO ? [] : [{ genre: "demandes", titre: "demande(s) en attente (exercice)", nombre: 3, urgence: "haute", rubrique: "demandes" }],
    aide_progression_lire: () => [], mes_accords: () => []
  };

  /* ───── v1158 : Serasera d’exercice : huit personnes inventées, tout en mémoire. Les réponses automatiques se disent automatiques. ───── */
  const MOI = "exercice", ilya = min => new Date(Date.now() - min * 6e4).toISOString();
  const GENS = [[MOI, DEMO ? "EXEMPLE Jean-Baptiste" : "EXERCICE Secrétaire", DEMO ? "etudiant" : "secretariat", DEMO ? "etudiant" : "enseignant", DEMO ? 1 : null],
    ["exo-paul", "ESSAI Paul", "etudiant", "etudiant", 2], ["exo-pierre", "FICTIF Pierre", "etudiant", "etudiant", 1], ["exo-luc", "MODÈLE Luc", "etudiant", "etudiant", 1],
    ["exo-marc", "PRATIQUE Marc", "etudiant", "etudiant", 3], ["exo-prof", "P. DÉMO André", "enseignant", "enseignant", null], ["exo-prefet", "P. IMAGINAIRE, Préfet", "prefet", "enseignant", null],
    ["exo-educ", "P. INVENTÉ, Éducateur", "educateur", "enseignant", null]];
  const msg = (id, salon_id, user_id, texte, min, plus) => Object.assign({ id, salon_id, user_id, texte, fichier: null, repond_a: null, supprime: false, urgent: false, sondage: null, modifie_le: null, cle: "exo" + id, cree_le: ilya(min) }, plus);
  Object.assign(DB, {
    msg_salons: [["exo-s-ann", "annonces", "Annonces", "salon", null], ["exo-s-gen", "general", "Salon général", "salon", null], ["exo-s-cho", null, "Chorale d’exercice", "groupe", "exo-marc"], ["exo-s-paul", null, "", "prive", null], ["exo-s-prof", null, "", "prive", null]]
      .map(([id, cle, nom, kind, cree_par], i) => ({ id, cle, nom, kind, cree_par, epingle: null, photo: null, ecriture_admin: cle === "annonces", cree_le: ilya(9e4 - i) })),
    msg_membres: [["exo-s-cho", MOI], ["exo-s-cho", "exo-marc"], ["exo-s-cho", "exo-pierre"], ["exo-s-cho", "exo-luc"], ["exo-s-paul", MOI], ["exo-s-paul", "exo-paul"], ["exo-s-prof", MOI], ["exo-s-prof", "exo-prof"]].map(([salon_id, user_id]) => ({ salon_id, user_id })),
    msg_messages: [msg(1, "exo-s-ann", "exo-prefet", "Annonce d’exercice : la conférence de jeudi commence à 16 h, grande salle.", 2900), msg(2, "exo-s-gen", "exo-luc", "Bonjour à tous ! Ceci est un salon d’exercice, avec des personnes inventées.", 2000),
      msg(3, "exo-s-gen", "exo-educ", "Merci de ranger la salle commune après usage.", 1500), msg(4, "exo-s-cho", "exo-marc", "Répétition ce soir à 17 h. Qui peut venir ?", 320), msg(5, "exo-s-cho", "exo-pierre", "Je serai là.", 300),
      msg(6, "exo-s-prof", MOI, "Bonjour Père, puis-je rendre le devoir vendredi ?", 1700), msg(7, "exo-s-prof", "exo-prof", "Oui, vendredi avant midi.", 1650),
      msg(8, "exo-s-paul", MOI, "Salut Paul, as-tu le plan du cours ?", 95), msg(9, "exo-s-paul", "exo-paul", "Oui, je te l’apporte tout à l’heure.", 90), msg(10, "exo-s-paul", "exo-paul", "Écris-moi : une réponse automatique d’exercice arrive.", 12)],
    msg_reactions: [{ message_id: 4, user_id: "exo-luc", emoji: "👍" }], msg_lus: [{ user_id: MOI, salon_id: "exo-s-ann", lu_jusque: ilya(1) }, { user_id: MOI, salon_id: "exo-s-gen", lu_jusque: ilya(1) }, { user_id: MOI, salon_id: "exo-s-prof", lu_jusque: ilya(1) }, { user_id: MOI, salon_id: "exo-s-cho", lu_jusque: ilya(310) }, { user_id: MOI, salon_id: "exo-s-paul", lu_jusque: ilya(91) }],
    msg_votes: [], msg_rangement: [], msg_sourdine: [], msg_importants: [], msg_bloques: [], msg_suivis: [], msg_profils: [], msg_programmes: [], msg_listes: [], exo_vus: {}, exo_signales: []
  });
  const CLES = { msg_profils: "user_id", msg_rangement: "user_id,salon_id", msg_sourdine: "user_id,salon_id", msg_lus: "user_id,salon_id", msg_suivis: "user_id,salon_id", msg_importants: "user_id,message_id", msg_reactions: "message_id,user_id", msg_votes: "message_id,user_id", msg_messages: "cle", msg_listes: "user_id,nom" };
  const direct = [], memeSalon = id => DB.msg_messages.filter(m => m.salon_id === id), nom = u => (GENS.find(g => g[0] === u) || [])[1] || "Membre";
  const dire = (eventType, m) => setTimeout(() => direct.forEach(f => { try { f({ eventType, new: { ...m } }); } catch {} }), 0);
  const membres = id => { const s = DB.msg_salons.find(x => x.id === id); return s && s.kind === "salon" ? GENS.map(g => g[0]) : DB.msg_membres.filter(x => x.salon_id === id).map(x => x.user_id); };
  const autre = id => membres(id).find(u => u !== MOI), bloque = u => DB.msg_bloques.some(x => x.bloque === u);
  function poserMessage(r) {
    const m = { ...msg(++seq, r.salon_id, MOI, "", 0), ...r, cree_le: new Date().toISOString() };
    DB.msg_messages.push(m); dire("INSERT", m); if (m.user_id === MOI) repondre(m); return m;
  }
  /* L’autre personne « lit », puis répond une fois ; rien dans Annonces ni dans les salons */
  function repondre(m) {
    const s = DB.msg_salons.find(x => x.id === m.salon_id); if (!s || s.kind === "salon") return;
    const u = autre(s.id); if (!u || bloque(u)) return;
    setTimeout(() => { DB.exo_vus[s.id] = new Date().toISOString(); }, 900);
    setTimeout(() => { if (!bloque(u) && DB.msg_salons.includes(s)) poserMessage({ salon_id: s.id, user_id: u, texte: m.fichier ? "Bien reçu, merci pour le fichier. (réponse automatique d’exercice)" : "Bien reçu, merci ! (réponse automatique d’exercice)" }); }, 2500);
  }
  function qMsg(table) {
    const st = { op: "select", rows: null, o: {}, filt: [], tri: null, max: 0, un: false }, L = () => (DB[table] = DB[table] || []);
    const f = t => { st.filt.push(t); return b; }, quand = v => typeof v === "string" && /^\d{4}-/.test(v) ? +new Date(v) : v, comp = t => (k, v) => f(r => r[k] != null && t(quand(r[k]), quand(v)));
    const res = () => {
      let d = L().filter(r => st.filt.every(t => t(r)));
      if (st.op === "insert" || st.op === "upsert") {
        const cles = st.op === "upsert" ? String(st.o.onConflict || CLES[table] || "id").split(",") : [];
        d = [].concat(st.rows).map(r => {
          const n = CLES[table] && /user_id/.test(CLES[table]) ? { user_id: MOI, ...r } : { ...r }, vieux = cles.length && L().find(x => cles.every(k => n[k] != null && x[k] === n[k]));
          if (vieux) return st.o.ignoreDuplicates ? null : Object.assign(vieux, n);
          if (table === "msg_messages") return poserMessage(n);
          const x = { id: table === "msg_salons" ? "exo-s-" + (++seq) : ++seq, cree_le: new Date().toISOString(), ...n };
          if (table === "msg_salons") { Object.assign(x, { cle: null, cree_par: MOI, epingle: null, photo: null }); DB.msg_membres.push({ salon_id: x.id, user_id: MOI }); }
          L().push(x); return x;
        }).filter(Boolean);
      } else if (st.op === "update") d.forEach(r => { Object.assign(r, st.rows); if (table === "msg_messages") { if (st.rows.texte != null) r.modifie_le = new Date().toISOString(); if (r.supprime) Object.assign(r, { texte: "", fichier: null }); dire("UPDATE", r); } });
      else if (st.op === "delete") DB[table] = L().filter(r => !d.includes(r));
      if (st.op !== "select") JOURNAL.push({ table, op: st.op, n: d.length, champs: [], t: Date.now() });
      if (st.tri) d = d.slice().sort((x, y) => { const u = quand(x[st.tri[0]]), v = quand(y[st.tri[0]]); return (u > v ? 1 : u < v ? -1 : 0) * (st.tri[1] ? 1 : -1); });
      if (st.max) d = d.slice(0, st.max);
      d = d.map(r => ({ ...r }));
      return { data: st.un ? d[0] || null : d, error: null, count: d.length };
    };
    const b = {
      select() { return b; }, eq: (k, v) => f(r => String(r[k]) === String(v)), neq: (k, v) => f(r => String(r[k]) !== String(v)), is: (k, v) => f(r => (r[k] ?? null) === v), in: (k, v) => f(r => (v || []).map(String).includes(String(r[k]))),
      not: (k, o, v) => f(r => o === "is" ? (r[k] ?? null) !== v : true), ilike: (k, v) => { const t = String(v).replace(/\\(.)/g, "$1").replace(/^%|%$/g, "").toLowerCase(); return f(r => String(r[k] || "").toLowerCase().includes(t)); },
      gt: comp((x, y) => x > y), gte: comp((x, y) => x >= y), lt: comp((x, y) => x < y), lte: comp((x, y) => x <= y), or: () => b, range: () => b,
      order(k, o) { if (!st.tri) st.tri = [k, !o || o.ascending !== false]; return b; }, limit(n) { st.max = n; return b; },
      insert(r) { st.op = "insert"; st.rows = r; return b; }, upsert(r, o) { st.op = "upsert"; st.rows = r; st.o = o || {}; return b; }, update(r) { st.op = "update"; st.rows = r; return b; }, delete() { st.op = "delete"; return b; },
      single() { st.un = true; return b; }, maybeSingle() { st.un = true; return b; }, then(ok, ko) { return new Promise(x => x(res())).then(ok, ko); }
    };
    return b;
  }
  const marque = id => (DB.msg_lus.find(x => x.salon_id === id) || {}).lu_jusque || "";
  const visibles = id => { const e = (DB.msg_rangement.find(x => x.salon_id === id) || {}).efface_le; return memeSalon(id).filter(m => !e || m.cree_le > e); };
  function ouvrirPrive(u) {
    const s = DB.msg_salons.find(x => x.kind === "prive" && autre(x.id) === u); if (s) return s.id;
    const id = "exo-s-" + (++seq); DB.msg_salons.push({ id, cle: null, nom: "", kind: "prive", cree_par: null, epingle: null, cree_le: new Date().toISOString() });
    DB.msg_membres.push({ salon_id: id, user_id: MOI }, { salon_id: id, user_id: u }); return id;
  }
  Object.assign(RPC, {
    msg_annuaire: () => GENS.map(([user_id, n, role, type, annee]) => ({ user_id, nom: n, role, type, annee })),
    msg_non_lus: () => DB.msg_salons.map(s => { const l = memeSalon(s.id); return { salon_id: s.id, non_lus: visibles(s.id).filter(m => m.user_id !== MOI && !m.supprime && m.cree_le > marque(s.id)).length, dernier: l.length ? { ...l[l.length - 1] } : null }; }),
    msg_photos: () => [], msg_apercus_lire: () => [], msg_permissions: () => [], vie_etat: () => null,
    msg_annonces_publiques: () => memeSalon("exo-s-ann").map(m => ({ texte: m.texte, cree_le: m.cree_le })),
    msg_vu: a => DB.exo_vus[a.p_salon] || (memeSalon(a.p_salon).filter(m => m.user_id !== MOI).pop() || {}).cree_le || null,
    msg_lus_compte: a => [{ total: membres(a.p_salon).length - 1, lus: membres(a.p_salon).filter(u => u !== MOI).slice(0, DB.exo_vus[a.p_salon] ? 2 : 0).map(() => DB.exo_vus[a.p_salon]) }],
    msg_lecteurs: a => { const m = DB.msg_messages.find(x => x.id === a.p_message); return m ? membres(m.salon_id).filter(u => u !== m.user_id).map((u, i) => ({ user_id: u, nom: nom(u), telephone: null, lu: i < 2 && (DB.exo_vus[m.salon_id] || "") >= m.cree_le })) : []; },
    msg_epingler: a => { const s = DB.msg_salons.find(x => x.id === a.p_salon); if (s) s.epingle = a.p_message; return null; },
    msg_effacer: a => { const t = new Date().toISOString(); let x = DB.msg_rangement.find(y => y.salon_id === a.p_salon); if (!x) DB.msg_rangement.push(x = { user_id: MOI, salon_id: a.p_salon }); Object.assign(x, { efface_le: t, epingle: false, archive: false, non_lu: false }); return t; },
    msg_chercher: a => { const t = String(a.p_q || "").toLowerCase(); return DB.msg_messages.filter(m => !m.supprime && m.texte.toLowerCase().includes(t)).reverse().slice(0, 40).map(m => ({ ...m })); },
    msg_ouvrir_prive: a => ouvrirPrive(a.autre),
    msg_bloquer: a => { DB.msg_bloques = DB.msg_bloques.filter(x => x.bloque !== a.p_autre); if (a.p_oui) DB.msg_bloques.push({ user_id: MOI, bloque: a.p_autre }); return true; },
    msg_signaler: a => { DB.exo_signales.push(a); return null; }, msg_signalements_liste: () => [], msg_signalement_traite: () => true,
    msg_importants_liste: () => DB.msg_importants.map(x => DB.msg_messages.find(m => m.id === x.message_id)).filter(Boolean).map(m => ({ ...m })),
    msg_programmer: a => { const id = ++seq; DB.msg_programmes.push({ id, salon_id: a.p_salon, texte: a.p_texte, partir_le: a.p_le, etat: "attente", raison: null });
      setTimeout(() => { const x = DB.msg_programmes.find(y => y.id === id); if (x) { x.etat = "parti"; poserMessage({ salon_id: a.p_salon, texte: a.p_texte }); } }, Math.min(2147483000, Math.max(0, new Date(a.p_le) - Date.now()))); return id; },
    msg_programme_annuler: a => { const n = DB.msg_programmes.length; DB.msg_programmes = DB.msg_programmes.filter(x => x.id !== a.p_id); return DB.msg_programmes.length < n; },
    msg_diffuser: a => a.p_membres.map(u => ({ user_id: u, message_id: poserMessage({ salon_id: ouvrirPrive(u), texte: a.p_texte }).id })),
    msg_photo_groupe: a => { const s = DB.msg_salons.find(x => x.id === a.p_salon), v = s && s.photo; if (s) s.photo = a.p_photo; return v || null; }
  });
  /* Photos, documents et vocaux : gardés en mémoire seulement */
  const FICHIERS = new Map(), adresse = c => { const f = FICHIERS.get(c); return f ? (f.u = f.u || URL.createObjectURL(f.b)) : "about:blank"; };
  const rangement = { upload: async (c, b) => { FICHIERS.set(c, { b }); return { data: { path: c }, error: null }; }, remove: async l => { l.forEach(c => FICHIERS.delete(c)); return { data: [], error: null }; },
    createSignedUrl: async c => ({ data: { signedUrl: adresse(c) }, error: null }), createSignedUrls: async l => ({ data: l.map(c => ({ path: c, signedUrl: adresse(c) })), error: null }), list: async () => ({ data: [], error: null }) };
  function canal(nomCanal) {
    return { on(t, o, f) { if (nomCanal === "msg-direct" && o && o.table === "msg_messages") direct.push(f); return this; }, subscribe(f) { if (nomCanal === "msg-direct" && f) setTimeout(() => f("SUBSCRIBED"), 0); return this; }, unsubscribe() {} };
  }
  /* Ce que Serasera garde d’habitude sur le téléphone (messages lus hors ligne, file d’attente, nom pour les notifications, fichiers en attente)
     reste à part : le compte réel du même téléphone n’est ni lu ni changé. */
  const PART = /^gstf-(msg-(attente|cache|photos|liens|discret|caches?.*)|appels-.*|partage|vie-resume)$/, MEM = {}, P = Storage.prototype, lire = P.getItem, ecrire = P.setItem, oter = P.removeItem;
  const part = (s, k) => s === window.localStorage && PART.test(String(k));
  P.getItem = function (k) { if (DEMO && this === window.localStorage && /^gstf-visite-/.test(String(k))) return "1"; return part(this, k) ? (k in MEM ? MEM[k] : null) : lire.call(this, k); };
  P.setItem = function (k, v) { if (part(this, k)) MEM[k] = String(v); else ecrire.call(this, k, v); };
  P.removeItem = function (k) { if (part(this, k)) delete MEM[k]; else oter.call(this, k); };
  if (window.caches) { const CO = caches.open.bind(caches); try { caches.open = n => CO(n === "gstf-vie" ? "gstf-vie-exercice" : n); } catch {} }
  if (window.indexedDB) { const IO = indexedDB.open.bind(indexedDB); try { indexedDB.open = (n, v) => IO(n === "gstf-msg-fichiers" ? "gstf-msg-fichiers-exercice" : n, v); } catch {} }
  const client = {
    from: t => /^msg_/.test(t) ? qMsg(t) : q(t),
    rpc: async (n, a) => {
      if (/(^|_)(envoyer|notifier|publier_facebook)(_|$)|^push_envoyer$|^email_/.test(n)) simule("L’envoi « " + n + " »");
      return { data: RPC[n] ? RPC[n](a || {}) : null, error: null };
    },
    functions: { invoke: async (n, o) => { if (/^(msg_|appel_|etat$)/.test((o && o.body && o.body.action) || "")) return { data: { ok: true, simule: true }, error: null }; simule("L’envoi par la fonction « " + n + " »"); return { data: { simule: true }, error: null }; } },
    storage: { from: t => t === "messagerie" ? rangement : ({ upload: async () => ({ data: { path: "exercice" }, error: null }), remove: async () => ({ error: null }),
      createSignedUrl: async () => ({ data: { signedUrl: "about:blank" } }), createSignedUrls: async l => ({ data: (l || []).map(path => ({ path, signedUrl: "" })), error: null }), getPublicUrl: () => ({ data: { publicUrl: "about:blank" } }),
      list: async () => ({ data: [], error: null }) }) },
    channel: canal, removeChannel() {},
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
  function quitter() {
    try { ["gstf-exercice", "gstf-exercice-qui"].forEach(k => sessionStorage.removeItem(k)); } catch {}
    try { indexedDB.deleteDatabase("gstf-msg-fichiers-exercice"); caches.delete("gstf-vie-exercice").catch(() => {}); } catch {}
    location.reload();
  }
  window.GSTF_EXERCICE = client;
  window.GSTF_EXERCICE_ENVOIS = ENVOIS;
  window.GSTF_EXERCICE_JOURNAL = JOURNAL;
  /* Partie K (v881) : gestes vérifiés. Une mission est faite quand la base d’exercice a reçu le bon enregistrement
     (rien d’autre n’est regardé : ni ce qui est tapé, ni les noms). Le résultat est gardé sur l’appareil, puis noté dans
     la progression au retour dans le vrai site (« Me former »). */
  const MISSIONS = {
    ins: ["Inscrire un nouveau séminariste (un nom inventé) : Administration, rubrique Nouvelle inscription.", J => J.some(x => x.table === "etudiants" && x.op === "insert" && x.n)],
    dem: ["Traiter la demande d’inscription de CANDIDAT Fictif (l’accepter ou la refuser) : rubrique Demandes d’inscription.", J => J.some(x => x.table === "demandes_inscription" && x.op !== "insert" && x.n)],
    msg: ["Répondre au message de la famille EXEMPLE, ou le marquer traité : rubrique Messages reçus.", J => J.some(x => x.table === "messages_contact" && x.op === "update" && x.n)],
    att: ["Traiter la demande d’attestation en attente : rubrique Lettres et attestations.", J => J.some(x => x.table === "attestation_demandes" && x.op === "update" && x.n)],
    ann: ["Publier une annonce pour la 1re année : rubrique Annonces.", J => J.some(x => x.table === "annonces" && x.op === "insert" && x.n)],
    agd: ["Ajouter un événement à l’agenda de la communauté : onglet Agenda.", J => J.some(x => x.table === "agenda" && x.op === "insert" && x.n)],
    cor: ["Corriger le prénom ou le diocèse d’un séminariste : rubrique Étudiants.", J => J.some(x => x.table === "etudiants" && x.op === "update" && x.n && x.champs.some(c => /nom|prenom|origine|diocese/.test(c)))]
  };
  window.GSTF_EXERCICE_MISSIONS = Object.fromEntries(Object.entries(MISSIONS).map(([k, [t]]) => [k, t]));
  function missionsLire() { try { return JSON.parse(sessionStorage.getItem("gstf-exo-missions") || "null"); } catch { return null; } }
  function missionsFin(m, faits) {
    try { localStorage.setItem("gstf-exo-resultat", JSON.stringify({ but: m.but, ids: m.ids, faits, sec: Math.round((Date.now() - m.t0) / 1000), d: new Date().toISOString().slice(0, 10) })); sessionStorage.removeItem("gstf-exo-missions"); } catch {}
    quitter();
  }
  function missionsPanneau() {
    const m = missionsLire(); if (!m || !Array.isArray(m.ids)) return;
    if (!m.t0) { m.t0 = Date.now(); try { sessionStorage.setItem("gstf-exo-missions", JSON.stringify(m)); } catch {} }
    document.body.insertAdjacentHTML("beforeend", '<div id="exoMissions" role="region" aria-label="Missions de l’exercice"></div>');
    const z = document.getElementById("exoMissions");
    const maj = () => {
      const faits = m.ids.filter(k => MISSIONS[k] && MISSIONS[k][1](JOURNAL)), min = Math.floor((Date.now() - m.t0) / 60000);
      z.innerHTML = `<p style="margin:0 0 4px;font-weight:700">🧪 ${m.but === "k0" ? "Bilan de départ" : "Épreuve"} : ${faits.length} / ${m.ids.length} gestes · ${min} min</p><ol style="margin:0 0 6px;padding-left:18px">${m.ids.map(k => `<li data-exo-m="${k}">${faits.includes(k) ? "✅ " : ""}${String(MISSIONS[k] ? MISSIONS[k][0] : k).replace(/[<>&]/g, "")}</li>`).join("")}</ol><button type="button" data-exo-fin>${faits.length === m.ids.length ? "✅ Terminer" : "Terminer maintenant"}</button><button type="button" data-exo-pli>${z.classList.contains("replie") ? "Voir les gestes" : "Réduire"}</button>`;
      z.querySelector("[data-exo-fin]").addEventListener("click", () => missionsFin(m, faits));
      z.querySelector("[data-exo-pli]").addEventListener("click", () => { z.classList.toggle("replie"); maj(); });
    };
    maj(); setInterval(maj, 1500);
  }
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
    document.head.insertAdjacentHTML("beforeend", "<style>@media (max-width:760px){body.exercice #msgWrap.msg-wrap:not(.ouvert){top:var(--exo,0)}body.exercice .msg-wrap.ouvert{top:var(--exo,0);height:calc(100vh - var(--exo,0px));height:calc(100dvh - var(--exo,0px))}}@media print{body.exercice::after{content:'EXERCICE · sans valeur';position:fixed;top:42%;left:4%;font:700 64px sans-serif;color:rgba(200,0,0,.2);transform:rotate(-28deg)}}#exoBandeau{position:fixed;top:0;left:0;right:0;z-index:2147483646;background:#e8710a;color:#fff;font:600 14px system-ui;padding:6px 10px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}#exoMissions{position:fixed;right:8px;bottom:8px;z-index:2147483645;max-width:340px;background:#fff7ef;color:#3a2200;border:2px solid #e8710a;border-radius:10px;padding:8px 10px;font:13px/1.35 system-ui;box-shadow:0 6px 20px #0003}@media (max-width:700px){#exoMissions{left:8px;right:8px;bottom:70px;max-width:none}}#exoMissions.replie ol{display:none}#exoMissions [data-exo-pli]{background:transparent;color:#a04b00;border:1px solid #e8710a;margin-left:6px}#exoMissions button{background:#e8710a;color:#fff;border:0;border-radius:6px;padding:3px 10px;font:600 13px system-ui}#exoBandeau button{background:#fff;color:#a04b00;border:0;border-radius:6px;padding:2px 10px;font:600 13px system-ui}</style>");
    document.body.insertAdjacentHTML("afterbegin", '<div id="exoBandeau" role="status">🟧 EXERCICE · rien n’est enregistré <button type="button" id="exoQuitter">Quitter le mode exercice</button></div>');
    document.getElementById("exoQuitter").addEventListener("click", quitter);
    const caler = () => { const n = document.getElementById("exoBandeau").offsetHeight + "px"; document.body.style.paddingTop = n; document.documentElement.style.setProperty("--exo", n); };
    caler(); addEventListener("resize", caler);
    missionsPanneau();
    if (DEMO) { let n = 0; const t = setInterval(() => { if (++n > 40) clearInterval(t); try { if (state.profil && typeof showTab === "function") { clearInterval(t); showTab("messagerie"); } } catch {} }, 250); }
  });
})();
