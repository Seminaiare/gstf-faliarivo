/* GSTF : morceau « messagerie » (SQL 345, site v1064 « Fondations » ; v1065 : notifications, SQL 346), chargé à la demande par l’onglet « Serasera ».
   Salons (Général, Enseignants, Étudiants, Annonces), groupes, discussions privées, réponses, suppression,
   photos (réduites sur le téléphone, avec vignette), documents (PDF, Word) et messages vocaux de 2 minutes
   (5 Mo par fichier, 250 Mo en tout), messages non lus calculés par la base, annuaire de tous les comptes,
   envoi sans réseau (le message attend sur l’appareil et part au retour, sans doublon grâce à sa clé),
   mise à jour en direct (Supabase Realtime).
   v1065 : après chaque envoi, le téléphone demande à « inviter » (action msg_push) de prévenir les destinataires
   (discussions privées, groupes, Annonces) ; 🔔/🔕 met une discussion en sourdine (msg_sourdine).
   v1066 (SQL 347) : modifier son message (15 min), réactions, transférer, chercher dans les messages, « vu » en privé,
   sondages, message épinglé.
   v1069 (SQL 348, « inviter » v92) : appels vocaux et vidéo à deux, dans les discussions privées (WebRTC, d’un téléphone
   à l’autre ; signalisation par canaux privés Supabase « appel:<discussion> » et « appels:<personne> » ; sonnerie par
   notification ; relais Cloudflare si ses clés sont réglées dans « inviter »).
   v1070 (SQL 349) : 🚨 message « Urgent » (administration, enseignants et éducateurs) : prévient tout le monde, même en
   sourdine et la nuit, y compris dans les salons ; « 👁 Qui a lu ? » (urgences et Annonces) : liste de ceux qui n’ont pas
   encore lu, avec leur téléphone pour les biper, et un SMS tout prêt (envoyé par le téléphone de l’auteur, s’il le veut).
   v1071 (SQL 350) : 📝 demande de permission d’un étudiant à un enseignant ou un éducateur, en discussion privée ;
   réponse « Accorder » ou « Refuser » une seule fois ; 📋 historique des demandes (90 jours).
   v1072 : lecture sans connexion : la liste et les dernières discussions ouvertes restent sur le téléphone (pas sur un
   appareil prêté ; effacées à la déconnexion) ; on les relit et on écrit sans réseau, tout part au retour.
   v1071 (SQL 351) : ⛪ silence pendant les offices, 🧹 tours de service, 🌙 résumé du soir (voir en fin de fichier).
   v1072 : appels en réseau faible : toutes les 4 s, le téléphone mesure le débit et les pertes ; l’image se réduit
   (250 kbit/s, demi-taille, 15 images/s), puis la vidéo se coupe pour garder la voix, et revient quand le réseau va mieux.
   v1072 : le téléphone écoute les appels dès qu’on est connecté, quel que soit l’onglet ouvert (MESSAGERIE.veiller,
   appelé par app.js) ; le créateur d’un groupe ajoute des membres (👤+ en haut du groupe).
   v1073 : ⚙ Gérer le groupe : liste des membres ; le créateur retire un membre et renomme le groupe ; chacun peut
   quitter un groupe (règles du SQL 345, sans nouveau SQL).
   v1074 : l’écran d’appel dit à l’appelant si la personne a été prévenue sur son téléphone (notification envoyée,
   ou notifications non activées chez elle).
   v1114 : « vu » seulement si la discussion est affichée ; messages manqués pendant une coupure ; anciens messages et recherche
   qui mène au message ; vocal non interrompu par un redessin (essai_messagerie_fiable.py).
   v1117 : présentation proche des messageries courantes : une seule liste (la plus récente en haut, Annonces d’abord), filtres,
   menu ⋮, « Nouvelle discussion » ; menu d’un message en panneau ; brouillons, vocal réécouté avant l’envoi, vitesse d’écoute,
   photo dans la page, glisser un message pour répondre. Aucun SQL.
   v1118 à v1120 (SQL 360) : épingler ou archiver une discussion, messages importants ⭐, @mentions, « en ligne » et « écrit… »
   (canal privé « ici:<discussion> », seulement discussion ouverte), photo de la carte, signaler (Père Préfet seul), bloquer un étudiant.
   Tant que le SQL 360 n’est pas exécuté (S.plus = false), ces fonctions restent cachées et le reste marche.
   v1121 : sur téléphone, « Serasera » est dans la barre du bas avec le nombre de non lus (la bulle 💬 ne sert plus que sur ordinateur) ;
   repère « messages non lus » à l’ouverture ; fenêtre plus haute sur ordinateur ; signalements comptés avec les non lus (Père Préfet).
   v1121 : appel : « Ça sonne » seulement quand l’autre téléphone l’a dit (canal « ici: ») ; sinon « ne semble pas en ligne »,
   avec de quoi laisser un vocal ou un message.
   v1122 : un menu ouvert se ferme en touchant ailleurs ; ⋮ d’une discussion : chercher dans la discussion, photos et documents, infos ;
   ✓ « envoyé » aussi dans les groupes et les salons.
   v1123 (SQL 361) : « Lu par 4 sur 7 » dans les groupes et les salons ; alerte au téléphone du Père Préfet pour un signalement ;
   notification quand on est cité avec @ (dans la base : msg_push_cible) ; photos et vocaux gardés sur le téléphone sans réseau (IndexedDB).
   v1124 (SQL 362) : bandeau « ce téléphone ne vous prévient pas » ; signalements comptés à part des messages ; salons : « Me prévenir (sans son) ».
   v1125 : « Appels » : la liste de tous mes appels, avec de quoi rappeler. Pas d'« Actus » (choix du 27/12 : données, surveillance, double emploi avec les Annonces).
   - Sans compte : seules les annonces sont visibles (fonction msg_annonces_publiques), en lecture.
   - Avec un compte reconnu : tout le reste, selon les règles de sécurité du SQL 345 (rien n’est filtré ici seulement).
   - Si le SQL 345 n’est pas encore exécuté, un message l’indique. */
(function () {
  "use strict";
  const EMOJIS = ["👍", "❤️", "🙏", "😂", "😮", "😢"], MODIF_MIN = 15;
  const MAX = 5 * 1024 * 1024, VOIX_S = 120, PHOTO_PX = 1600, VIGN_PX = 320, ATTENTE = "gstf-msg-attente", CACHE = "gstf-msg-cache";
  const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg"];
  const ROLES = { prefet: "Préfet des études", recteur: "Recteur", secretariat: "Secrétariat", etudiant: "Étudiant", enseignant: "Enseignant", educateur: "Éducateur", foyer: "Responsable de foyer", vicerecteur: "Vice-recteur", ceremoniaire: "Maître des cérémonies", master: "Étudiant Master II" };
  const ADMIN = ["prefet", "recteur", "secretariat"];
  const S = { apercus: {}, apercusVus: new Set(), moi: null, salons: [], membres: [], profils: {}, statuts: {}, nl: {}, dernier: {}, sourdine: new Set(), reac: {}, votes: {}, vu: null, edit: null, cur: null, msgs: [], rep: null, canal: null, rec: null, urls: {}, filtre: "", tri: "", nouveau: false, menu: false, brouillons: {}, vitesse: 1, fich: [], lus: null, plus: false, v374: false, eff: null, finSourd: {}, rang: {}, imp: new Set(), bloq: new Set(), photos: {}, photoUrl: {}, signal: 0, urg: false, horsLigne: 0 };
  const fr = t => new Date(t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const hm = t => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const err = e => (typeof errText === "function" ? errText(e) : String((e && e.message) || e));
  const bad = (t, e) => { try { toast(t, err(e), "bad"); } catch { } };

  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (k === "class") e.className = v; else if (k.startsWith("on")) e[k] = v;
      else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  }

  /* v1127 : sur téléphone, la liste occupe l'écran jusqu'à la barre du bas (--msgbas = sa hauteur). Un geste vers le bas dans une discussion,
     ou dans une liste déjà descendue, ne doit pas arriver au « tirer pour actualiser » du site (app.js, écouté sur window). */
  const mesurerBas = () => { const b = document.getElementById("barreBas"), W = document.getElementById("msgWrap"); if (W) W.style.setProperty("--msgbas", (b ? b.offsetHeight : 0) + "px"); };
  addEventListener("resize", mesurerBas);
  function cadre() {
    const L = h("div", { class: "msg-list", id: "msgList" }), W = h("div", { class: "msg-wrap", id: "msgWrap" }, L, h("div", { class: "msg-chat", id: "msgChat" }));
    W.addEventListener("touchstart", e => { if (W.classList.contains("ouvert") || L.scrollTop > 0) e.stopPropagation(); }, { passive: true });
    setTimeout(mesurerBas, 0);
    return W;
  }
  function css() {
    if (document.getElementById("msgCss")) return;
    document.head.append(h("style", { id: "msgCss" }, `
body.avec-bulle footer.gutter{padding-bottom:5.5rem}
.msg-bulle{position:fixed;right:76px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:40;width:48px;height:48px;border-radius:999px;border:0;background:var(--accent);color:var(--accent-ink,#fff);font-size:22px;display:grid;place-items:center;box-shadow:0 4px 14px #0003;cursor:pointer}
.msg-bulle[hidden]{display:none!important}.msg-bulle .n{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--bad,#c62828);color:#fff;font:700 12px/20px system-ui,sans-serif}
@media (min-width:768px){.msg-bulle{right:16px;bottom:128px}}
.msg-wrap{display:grid;grid-template-columns:320px 1fr;border:1px solid var(--line);border-radius:12px;overflow:hidden;min-height:60vh;height:calc(100vh - 230px);max-height:760px}
.msg-list{border-right:1px solid var(--line);overflow-y:auto}
.msg-sec{padding:.6rem 1rem .2rem;font-size:.72rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);display:flex;justify-content:space-between;align-items:center}
.msg-it{display:flex;gap:.7rem;align-items:center;width:100%;padding:.6rem 1rem;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);text-align:left;cursor:pointer;font:inherit}
.msg-it:hover,.msg-it.on{background:var(--accent-soft)}
.msg-av{width:38px;height:38px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-weight:700;flex:none}
.msg-it small{display:block;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
.msg-n{margin-left:auto;background:var(--gold);color:#1a2440;border-radius:11px;padding:0 7px;font-size:.75rem;font-weight:700;min-width:22px;text-align:center}
.msg-chat{display:flex;flex-direction:column;min-width:0;min-height:0}
.msg-head{display:flex;gap:.6rem;align-items:center;padding:.6rem 1rem;border-bottom:1px solid var(--line)}
.msg-head>div:nth-child(3){flex:1;min-width:0}.msg-head>div:nth-child(3) b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}.msg-head .btn,.msg-head .msg-av{flex:none}
.msg-flux{flex:1;min-height:0;overflow-y:auto;padding:.8rem;display:flex;flex-direction:column;gap:.3rem}
.msg-b{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;max-width:80%;padding:.35rem .65rem;border-radius:10px;border:1px solid var(--line);overflow-wrap:anywhere;align-self:flex-start}
.msg-b.moi{background:var(--accent-soft);align-self:flex-end}
.msg-b .nm{font-size:.78rem;font-weight:700;color:var(--accent)}
.msg-b .h{font-size:.7rem;color:var(--muted);text-align:right}
.msg-b .tx{white-space:pre-wrap}.msg-b .tx.s{font-style:italic;color:var(--muted)}
.msg-b img{max-width:100%;max-height:260px;border-radius:8px;display:block;margin:.2rem 0}
.msg-b audio{max-width:100%}
.msg-q{border-left:3px solid var(--gold);padding:.1rem .5rem;margin-bottom:.2rem;font-size:.85rem;color:var(--muted)}
.msg-flux{overflow-anchor:none}.msg-jour.msg-anciens{border:0;background:none;font:inherit;font-size:.85rem;color:var(--accent);cursor:pointer;min-height:44px;flex:none}
.msg-ici{outline:3px solid var(--gold);outline-offset:2px}
.msg-jour{text-align:center;font-size:.75rem;color:var(--muted);padding:.4rem}
.msg-bar{display:flex;gap:.4rem;align-items:center;padding:.4rem .8rem;border-top:1px solid var(--line);font-size:.85rem}
.msg-bar span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted)}
.msg-form{display:flex;gap:.4rem;padding:.5rem;border-top:1px solid var(--line);align-items:flex-end}
.msg-form textarea{flex:1;resize:none;max-height:120px;border:1px solid var(--line);border-radius:18px;padding:.5rem .8rem;font:inherit;background:transparent;color:var(--ink)}
.msg-vide{padding:2rem 1rem;text-align:center;color:var(--muted)}
.msg-retour{display:none}
.msg-b.attente{opacity:.65}.msg-b .vign{cursor:zoom-in}
.msg-cherche{margin:.3rem 1rem .4rem;width:calc(100% - 2rem);border:1px solid var(--line);border-radius:14px;padding:.3rem .7rem;font:inherit;background:transparent;color:var(--ink)}
.msg-hl{padding:.3rem 1rem;font-size:.8rem;background:var(--accent-soft);color:var(--ink)}
.msg-partage{display:grid;gap:.25rem;margin:.5rem .75rem;padding:.6rem .8rem;border:1px solid var(--accent);border-radius:12px;background:var(--accent-soft);color:var(--ink)}.msg-partage small{overflow-wrap:anywhere;opacity:.85}.msg-partage .btn{justify-self:start}
.vie-bandeau{display:block;width:100%;text-align:left;margin:.3rem 0;padding:.45rem 1rem;font-size:.85rem;background:var(--accent-soft);color:var(--ink);border:0;border-left:3px solid var(--gold)}
.vie-boutons{display:flex;flex-wrap:nowrap;gap:.25rem;padding:.3rem 1rem 0}.vie-boutons .btn{flex:1 1 0;min-width:0;padding:.25rem .3rem;font-size:.78rem;white-space:nowrap;justify-content:center}
.vie{padding:.8rem 1rem;display:flex;flex-direction:column;gap:.6rem}
.vie-off{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;padding:.4rem 0;border-bottom:1px solid var(--line)}
.vie-off .vie-nom{flex:1 1 8rem;min-width:7rem}.vie-jours{display:flex;gap:.25rem;font-size:.8rem}.vie-jours label{display:flex;flex-direction:column;align-items:center}
.vie-sem{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.vie-moi{font-weight:600}
.vie-serv{border:1px solid var(--line);border-radius:.5rem;padding:.5rem .7rem}.vie-qui{display:flex;flex-wrap:wrap;gap:.3rem;margin:.3rem 0}
.vie-pers{background:var(--accent-soft);border-radius:999px;padding:.1rem .55rem;font-size:.85rem}.vie-pers.moi{background:var(--gold);color:#fff}.vie-pers button{border:0;background:none;margin-left:.2rem;cursor:pointer;color:inherit}
.vie-ajout{width:100%;max-width:18rem}.vie-bloc{border-bottom:1px solid var(--line);padding-bottom:.5rem}
.msg-b.urg{border:2px solid #dc2626;background:#fef2f2;color:#111}
.msg-urg{font-size:.7rem;font-weight:800;letter-spacing:.06em;color:#b91c1c}
#msgUrg.msg-on{background:#dc2626;color:#fff}
.msg-lus{display:block;margin-top:.25rem;font-size:.72rem;text-decoration:underline;background:none;border:0;padding:0;color:inherit;cursor:pointer}
.msg-lect{flex-basis:100%;max-height:38vh;overflow:auto;font-size:.85rem}
.msg-lutous{flex-basis:100%;font-size:.85rem;columns:13rem 3}.msg-lutous>div{break-inside:avoid;overflow-wrap:anywhere}
.msg-bar:has(.msg-lutous){flex:0 1 auto;min-height:0;max-height:65vh;overflow-y:auto}.msg-bar:has(.msg-lutous)>[aria-label="Fermer"]{position:sticky;bottom:0;background:var(--surface,#fff)}
.msg-dem{border:1px dashed var(--line);border-radius:8px;padding:.35rem .5rem;margin-top:.2rem}
.msg-dem .et{font-weight:700;font-size:.8rem;margin-top:.15rem}
.msg-dem.accorde .et{color:#15803d}.msg-dem.refuse .et{color:#b91c1c}
.msg-dem-b{display:flex;gap:.3rem;margin-top:.3rem}
.msg-pin{display:flex;gap:.5rem;align-items:center;padding:.35rem 1rem;border-bottom:1px solid var(--line);font-size:.85rem;background:var(--accent-soft)}
.msg-pin span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg-reac{display:flex;gap:.25rem;flex-wrap:wrap;margin-top:.15rem}.msg-reac button{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--line);border-radius:10px;padding:0 .35rem;font-size:.8rem;background:var(--surface,transparent)}
.msg-reac button.moi{border-color:var(--accent)}
.msg-sond{border:1px solid var(--line);border-radius:8px;padding:.4rem .5rem;margin:.2rem 0;min-width:220px}
.msg-sond button{display:flex;justify-content:space-between;gap:.5rem;width:100%;text-align:left;border:1px solid var(--line);border-radius:6px;padding:.25rem .5rem;margin-top:.25rem;background:none;color:var(--ink);font:inherit;cursor:pointer}
.msg-sond button.moi{border-color:var(--accent);font-weight:600}
.msg-emo{font-size:1.15rem;background:none;border:0;cursor:pointer;padding:0 .15rem}
.msg-tr{font-size:.72rem;color:var(--muted);font-style:italic}
.msg-it small.msg-abs{color:#c5221f;font-weight:700}
.msg-appel{position:fixed;inset:0;z-index:9999;background:#0b1530;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;padding:1rem}
.msg-appel video.loin{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}
@media (orientation:landscape){.msg-appel video.loin{object-fit:contain}}
.msg-appel video.moi{position:absolute;right:1rem;top:1rem;width:28vw;max-width:160px;border-radius:10px;border:2px solid #fff;background:#000;z-index:2}
.msg-appel .qui{z-index:2;text-align:center;text-shadow:0 1px 3px #000}.msg-appel .qui b{display:block;font-size:1.4rem}
.msg-appel .av{width:96px;height:96px;border-radius:50%;background:#2366e0;display:flex;align-items:center;justify-content:center;font-size:2.4rem;font-weight:700;z-index:2}
.msg-appel .bts{position:absolute;bottom:2rem;display:flex;gap:clamp(.4rem,3vw,1rem);max-width:100%;padding:0 .5rem;box-sizing:border-box;z-index:2}
.msg-appel .bts button{width:min(60px,15vw);height:min(60px,15vw);flex:none;padding:0;border-radius:50%;border:0;font-size:1.5rem;cursor:pointer;background:#ffffff33;color:#fff}
.msg-appel .bts button.rouge{background:#d93025}.msg-appel .bts button.vert{background:#1e8e3e}.msg-appel .bts button.off{background:#fff;color:#0b1530}
.msg-appel .voile{position:absolute;inset:0;z-index:5;background:#000;color:#8a8f9c;display:flex;align-items:center;justify-content:center;text-align:center;padding:2rem;font-size:1rem;user-select:none}
.msg-appel.plein .qui,.msg-appel.plein .av{display:none}
.msg-appel .bts,.msg-appel .infos{transition:opacity .3s}
.msg-appel.plein.calme .bts{opacity:0;pointer-events:none}
.msg-appel .pause{position:absolute;left:1rem;right:1rem;bottom:calc(2rem + 84px);z-index:3;background:#0b1530e6;color:#fff;border:1px solid #ffffff55;border-radius:14px;padding:.8rem 1rem;text-align:center;font-size:1rem;line-height:1.4}
.msg-appel .pause[hidden],.msg-appel .abs[hidden]{display:none}.msg-appel .abs{margin:.8rem auto 0;max-width:320px;font-size:1rem;line-height:1.4}.msg-appel .abs button{margin:.7rem .25rem 0;padding:.6rem 1rem;min-height:44px;border:0;border-radius:22px;background:#fff;color:#0b1530;font:inherit;font-weight:700;cursor:pointer}
.msg-appel .pause button{margin:.6rem .3rem 0;padding:.6rem 1rem;min-height:44px;border:0;border-radius:10px;background:#fff;color:#0b1530;font-weight:700;cursor:pointer}
.msg-appel.figee video.loin{filter:blur(12px) brightness(.5)}
.msg-appel .infos{position:absolute;top:1rem;left:1rem;right:calc(28vw + 2rem);z-index:2;text-shadow:0 1px 3px #000;display:none}
.msg-appel.plein:not(.calme) .infos{display:block}
.msg-bar[hidden],.msg-hl[hidden],.msg-pin[hidden]{display:none!important}.msg-list{position:relative;background:var(--surface,#fff);display:flex;flex-direction:column}.msg-list>*{flex:none}.msg-tete{display:flex;align-items:center;gap:.3rem;padding:.5rem .6rem .2rem 1rem;position:relative}.msg-tete>b{flex:1;font-size:1.35rem;color:var(--accent)}
.msg-ic,.msg-menu summary{width:44px;height:44px;display:grid;place-items:center;border:0;background:none;color:var(--ink);font-size:1.2rem;cursor:pointer;border-radius:50%;list-style:none}.msg-menu summary{font-size:1.5rem;font-weight:700}.msg-menu summary::-webkit-details-marker{display:none}
.msg-menu>div{position:absolute;right:.6rem;top:3.2rem;z-index:5;min-width:240px;background:var(--surface,#fff);border:1px solid var(--line);border-radius:14px;box-shadow:0 8px 24px #0003;padding:.4rem 0}.msg-menu>div button{display:block;width:100%;min-height:44px;padding:.5rem 1rem;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.msg-list .msg-cherche{border:0;background:var(--accent-soft);border-radius:24px;padding:.65rem 1.1rem;min-height:44px}
.msg-filtres{display:flex;gap:.3rem;padding:.2rem .7rem .5rem;overflow-x:auto}.msg-filtres button{flex:none;min-height:36px;padding:.2rem .6rem;border:1px solid var(--line);border-radius:18px;background:none;color:var(--muted);font:inherit;font-size:.88rem;cursor:pointer}.msg-filtres [aria-pressed=true]{background:var(--accent-soft);border-color:transparent;color:var(--accent);font-weight:700}
.msg-list .msg-it{border-bottom:0;min-height:68px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.msg-feuille{border:0;border-radius:18px;padding:.8rem;width:min(22rem,calc(100vw - 24px));background:var(--surface,#fff);color:var(--ink);box-shadow:0 12px 40px #0005}.msg-feuille::backdrop{background:#0006}.msg-feuille>b{display:block;padding:.3rem .6rem .5rem;overflow-wrap:anywhere}.msg-feuille>p{padding:0 .6rem .4rem;font-size:.88rem;color:var(--muted)}.msg-feuille .msg-choix{width:100%}.msg-feuille .msg-choix>span{display:inline-block;width:1.7rem;text-align:center}.msg-feuille .rouge{color:var(--bad,#b3261e)}.msg-list .msg-av{width:46px;height:46px}.msg-mi{flex:1;min-width:0}.msg-mi b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.msg-it .msg-mi small{max-width:none;font-size:.88rem}
.msg-dr{display:flex;flex-direction:column;align-items:flex-end;gap:.25rem;flex:none;font-size:.75rem;color:var(--muted);min-height:2.4rem}.msg-dr.neuf time{color:var(--accent);font-weight:700}.msg-dr .msg-n{display:inline-block;margin-left:.3rem;background:var(--accent);color:var(--accent-ink,#fff)}
.msg-fab{order:2;margin-top:auto;position:sticky;bottom:1rem;height:0;display:flex;justify-content:flex-end;align-items:flex-end;padding-right:1rem;z-index:4}.msg-fab button{width:56px;height:56px;border:0;border-radius:17px;background:var(--accent);color:var(--accent-ink,#fff);font-size:1.5rem;box-shadow:0 4px 12px #0004;cursor:pointer;flex:none}.msg-list::after{content:"";order:1;flex:none;height:5rem}
.msg-chat{position:relative}.msg-flux,.msg-form{background:color-mix(in srgb,var(--gold) 11%,var(--surface,#fff))}.msg-head{background:var(--surface,#fff)}
.msg-b{border:0;border-radius:4px 16px 16px 16px;background:var(--surface,#fff);box-shadow:0 1px 1px #0002;padding:.42rem .7rem;transition:transform .12s}.msg-b.moi{border-radius:16px 4px 16px 16px;background:color-mix(in srgb,var(--accent) 16%,var(--surface,#fff))}.msg-b .tx{display:inline}.msg-b .h{float:right;margin:.4rem 0 0 .7rem}.msg-b .msg-lus{clear:both}.msg-b.urg{border:2px solid #dc2626;background:#fef2f2}
.msg-flux>.msg-jour:not(.msg-anciens){align-self:center;background:var(--surface,#fff);border-radius:8px;padding:.25rem .8rem;margin:.3rem 0}.msg-vit{min-width:44px;min-height:32px;border:0;border-radius:16px;background:var(--accent-soft);color:var(--accent);font:700 .8rem system-ui,sans-serif;cursor:pointer}
.msg-form{border-top:0;flex-wrap:wrap;align-items:center}.msg-form textarea{border:0;border-radius:24px;padding:.7rem 1rem;min-height:46px;height:46px;field-sizing:content;line-height:1.5;min-width:0;background:var(--surface,#fff)}.msg-form .btn{min-width:42px;min-height:44px;justify-content:center;border-radius:22px}
.msg-champ{flex:1 1 0;min-width:0;display:flex;align-items:flex-end;padding:0 .3rem;border-radius:24px;background:var(--surface,#fff)}.msg-champ:focus-within{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}.msg-form .msg-champ textarea{padding:.7rem .2rem;border-radius:0;background:none;outline:0;box-shadow:none}.msg-champ .msg-ic{flex:none;width:40px;height:46px;color:var(--muted)}
.msg-envois,.msg-emos{display:none;flex:1 1 100%;border-radius:18px;background:var(--surface,#fff);padding:.5rem}.msg-form.plus .msg-envois{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.2rem}.msg-form.emos .msg-emos{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));max-height:min(220px,36vh);overflow-y:auto;overscroll-behavior:contain}.msg-emos button{height:44px;padding:0;border:0;background:none;font-size:1.6rem;line-height:1;cursor:pointer}
.msg-choix{display:flex;align-items:center;gap:.6rem;min-height:50px;padding:.3rem .6rem;border:0;border-radius:12px;background:none;color:var(--ink);font:inherit;font-size:.98rem;text-align:left;cursor:pointer}.msg-choix span{font-size:1.4rem}.msg-choix.msg-on{background:#dc2626;color:#fff}
.msg-form .msg-rond{width:46px;height:46px;padding:0;border-radius:50%;border:0;background:var(--accent);color:var(--accent-ink,#fff);font-size:1.1rem}.msg-form:has(textarea:placeholder-shown) [type=submit]{display:none}.msg-form:has(textarea:not(:placeholder-shown)) #msgMic{display:none}
.msg-bar:has(.msg-emo){position:absolute;left:1rem;right:1rem;bottom:4.6rem;z-index:6;max-width:340px;margin-left:auto;max-height:calc(100% - 6rem);overflow-y:auto;gap:0;padding:.5rem 0;border:0;border-radius:18px;background:var(--surface,#fff);box-shadow:0 0 0 200vmax #0006}
.msg-bar:has(.msg-emo) .btn{flex:1 1 100%;justify-content:flex-start;min-height:44px;padding:.4rem 1.2rem;border:0;border-radius:0;background:none;color:var(--ink);font-size:1rem;font-weight:400}.msg-bar:has(.msg-emo) .rouge{color:var(--bad,#b3261e)}.msg-bar:has(.msg-emo)>span{flex:1 1 100%;padding:.2rem 1.2rem .4rem}.msg-bar:has(.msg-emo)>div{order:-1;justify-content:space-around;padding:.1rem .8rem .3rem}.msg-bar:has(.msg-emo) .btn,.msg-head .msg-retour,.msg-form .btn:not(.msg-rond):not(.msg-on){background:none!important;border:0!important;box-shadow:none!important;color:var(--ink)!important;text-shadow:none}.msg-bar:has(.msg-emo) .btn.rouge{color:var(--bad,#b3261e)!important}.msg-head .msg-retour{min-width:44px;min-height:44px;font-size:1.25rem}.msg-form .btn:not(.msg-rond){font-size:1.2rem;padding:0}
.msg-wrap .msg-head{gap:.3rem;padding:.4rem .4rem}.msg-head .msg-av{width:42px;height:42px}.msg-head>div:nth-child(3){padding-left:.35rem}.msg-head>div:nth-child(3) b{display:block;white-space:nowrap;text-overflow:ellipsis}.msg-head>.btn:not(.msg-retour){background:none!important;border:0!important;box-shadow:none!important;color:var(--ink)!important;min-width:42px;min-height:44px;padding:0;justify-content:center;font-size:1.15rem}
.msg-flux>.msg-repere{align-self:stretch!important;background:var(--accent-soft)!important;color:var(--accent);font-weight:700}
@media (min-width:761px){#panel-messagerie:has(.msg-wrap)>div:first-child{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}   /* v1140 : personne connectée : « Serasera » une seule fois, dans le cadre ; le titre de la page reste pour les lecteurs d’écran et les visiteurs */
@media (min-width:761px){.msg-wrap{height:calc(100vh - 130px);min-height:460px;max-height:900px;scroll-margin:110px 0 12px}}
@media (max-width:760px){.msg-head:has(#msgMenuD summary) #msgCloche{display:none}}
.msg-av{position:relative;overflow:hidden}.msg-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.msg-head{position:relative}.msg-at{color:var(--accent)}.msg-at.moi{background:var(--gold);color:#1a2440;border-radius:6px;padding:0 .25rem}
.msg-form textarea{scrollbar-width:none}.msg-form textarea::-webkit-scrollbar{display:none}.msg-chercheici{display:flex;align-items:center;gap:.1rem;padding:.3rem .5rem;background:var(--surface,#fff);border-bottom:1px solid var(--line)}.msg-chercheici input{flex:1;min-width:0;min-height:42px;border:0;border-radius:21px;padding:.3rem 1rem;background:var(--accent-soft);color:var(--ink);font:inherit}.msg-chercheici span{font-size:.8rem;color:var(--muted);padding:0 .3rem}.msg-chercheici .msg-ic{width:38px}
.msg-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:4px;padding:.5rem}.msg-grille button{padding:0;border:0;aspect-ratio:1;overflow:hidden;border-radius:8px;cursor:pointer;background:var(--accent-soft)}.msg-grille img{width:100%;height:100%;object-fit:cover}
.msg-lupar{border:0;background:none;padding:.1rem .1rem .1rem .45rem;min-height:28px;color:var(--accent);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.msg-prevenir{margin:.4rem .8rem;padding:.7rem .9rem;border-radius:14px;border:1px solid var(--gold);background:color-mix(in srgb,var(--gold) 14%,var(--surface,#fff));color:var(--ink);font:inherit;font-size:.92rem;line-height:1.4;text-align:left}.msg-prevenir>div{display:flex;align-items:center;gap:.8rem;margin-top:.5rem}.msg-prevenir .btn{min-height:44px}.msg-prevenir.signal{font-weight:700;cursor:pointer;min-height:44px}
.msg-appelit{padding-right:.4rem}.msg-appelit .ouvre{display:flex;align-items:center;gap:.7rem;flex:1;min-width:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0}.msg-mi b.manque{color:var(--bad,#b3261e)}
.msg-props{display:flex;gap:.4rem;overflow-x:auto;padding:.4rem .6rem;background:var(--surface,#fff);border-top:1px solid var(--line)}.msg-props[hidden]{display:none}.msg-props button{flex:none;min-height:40px;padding:.3rem .8rem;border:0;border-radius:20px;background:var(--accent-soft);color:var(--ink);font:inherit;font-size:.9rem;cursor:pointer}
.msg-bar .msg-emo{font-size:1.6rem;min-width:44px;min-height:44px}
.msg-cam{position:fixed;inset:0;z-index:9000;background:#000;color:#fff;display:flex;flex-direction:column;outline:0}.msg-cam .vue{flex:1;min-height:0;display:grid;place-items:center}.msg-cam video,.msg-cam img{grid-area:1/1;width:100%;height:100%;min-height:0;object-fit:contain}.msg-cam .miroir{transform:scaleX(-1)}.msg-cam [hidden]{display:none!important}.msg-cam p{grid-area:1/1;z-index:1;max-width:320px;padding:1rem;text-align:center;line-height:1.5}
.msg-cam button{border:0;cursor:pointer;color:#fff;font:inherit}.msg-cam .fermer{position:absolute;z-index:2;top:calc(.7rem + env(safe-area-inset-top));left:.7rem;width:46px;height:46px;border-radius:50%;background:#0009;font-size:1.3rem}.msg-cam .bas{display:flex;align-items:center;justify-content:space-around;gap:.6rem;min-height:104px;padding:.7rem .8rem calc(.7rem + env(safe-area-inset-bottom))}.msg-cam .bas>span{width:52px}.msg-cam .declic{width:74px;height:74px;border-radius:50%;background:#fff;border:5px solid #000;box-shadow:0 0 0 4px #fff}.msg-cam .rond{flex:none;width:52px;height:52px;border-radius:50%;background:#fff3;font-size:1.4rem}.msg-cam .envoi{background:#2366e0}.msg-cam .texte{min-height:46px;padding:.5rem 1rem;border-radius:23px;background:#fff3}.msg-cam .bas input{flex:1;min-width:0;min-height:48px;padding:.4rem 1.1rem;border:0;border-radius:24px;background:#fff;color:#111;font:inherit}.msg-cam button:focus-visible{outline:3px solid #f3d77a;outline-offset:3px}
.msg-form:has(textarea:not(:placeholder-shown)) #msgCam{display:none}
.msg-photo{position:fixed;inset:0;z-index:9000;background:#000e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;padding:.6rem}.msg-photo img{max-width:100%;max-height:82vh;object-fit:contain}.msg-photo button{align-self:flex-end;width:44px;height:44px;border:0;border-radius:50%;background:#fff3;color:#fff;font-size:1.2rem}.msg-photo a{color:#fff;text-decoration:underline;padding:.5rem}
@media (max-width:760px){.msg-wrap{grid-template-columns:1fr;height:calc(100vh - 190px)}.msg-chat{display:none}.msg-wrap.ouvert .msg-list{display:none}.msg-wrap.ouvert .msg-chat{display:flex}.msg-retour{display:inline-flex}.msg-wrap.ouvert{grid-template-rows:minmax(0,1fr);position:fixed;inset:0;z-index:70;height:100vh;height:100dvh;min-height:0;max-height:none;border:0;border-radius:0;background:var(--surface,#fff);padding-bottom:env(safe-area-inset-bottom)}}
@media (max-width:760px){html:has(#panel-messagerie:not([hidden]) .msg-wrap){overflow:hidden}.msg-wrap:not(.ouvert){grid-template-rows:minmax(0,1fr);position:fixed;inset:0 0 var(--msgbas,69px);z-index:50;height:auto;min-height:0;max-height:none;border:0;border-radius:0;background:var(--surface,#fff)}.msg-wrap:not(.ouvert) .msg-list{border:0;overscroll-behavior:contain}
.msg-wrap:not(.ouvert) .msg-tete{position:sticky;top:0;z-index:5;padding:calc(.25rem + env(safe-area-inset-top)) .4rem .25rem 1rem;margin-bottom:.5rem;background:linear-gradient(180deg,#13295c,#1d4e9e);border-bottom:2px solid var(--gold)}.msg-wrap:not(.ouvert) .msg-tete>b,.msg-wrap:not(.ouvert) .msg-tete>.msg-ic,.msg-wrap:not(.ouvert) .msg-tete summary{color:#fff}.msg-list .msg-cherche{margin-left:.8rem;margin-right:.8rem;width:auto}.msg-list .msg-menu>div{max-height:calc(100dvh - var(--msgbas,69px) - 4.5rem);overflow-y:auto}}
.msg-haut{position:sticky;top:-132px;z-index:6;height:192px;color:#fff;background:linear-gradient(180deg,#0e204e calc(60px + env(safe-area-inset-top)),#0e204ebf calc(104px + env(safe-area-inset-top)),#0e204e00 calc(146px + env(safe-area-inset-top))),#0e204e url(serasera-entete.webp) center top/cover no-repeat}
.msg-haut::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:24px;background:var(--surface,#fff);border-radius:24px 24px 0 0}
.msg-wrap .msg-haut .msg-tete{position:sticky;top:0;z-index:2;height:60px;box-sizing:border-box;margin:0;padding:.3rem .4rem .1rem 1.1rem;border:0;background:#0e204e}
.msg-haut .msg-tete>b{font-family:"Cormorant Garamond",Georgia,serif;font-size:2.2rem;line-height:1;font-weight:700;color:#fff}.msg-haut .msg-tete .msg-ic,.msg-haut .msg-tete summary{color:#fff}.msg-haut .msg-menu>div{color:var(--ink)}
.msg-devise{position:relative;padding:.4rem 1.1rem 0;text-shadow:0 1px 3px #0e204e}.msg-devise i{display:block;font:italic 600 1.35rem/1.2 "Cormorant Garamond",Georgia,serif}.msg-devise span{display:block;font-size:.98rem;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.mar-sombre .msg-haut::before{content:"";position:absolute;inset:0;background:#08102a80}
@media (prefers-color-scheme:dark){html:not(.mar-sombre) body:not(.th-marial) .msg-haut::before{content:"";position:absolute;inset:0;background:#08102a80}}
.msg-svg{display:grid;place-items:center}.msg-chl{display:flex;align-items:center;gap:.2rem;padding:0 .5rem 0 .9rem}.msg-list .msg-chl .msg-cherche{flex:1;min-width:0;width:auto;margin:.1rem 0 .5rem}
.msg-list .msg-filtres{gap:.45rem;padding:.1rem .9rem .6rem;scrollbar-width:none}.msg-filtres::-webkit-scrollbar{display:none}
.msg-list .msg-filtres button{min-height:42px;padding:.2rem .9rem;border:0;border-radius:21px;background:var(--accent-soft);color:var(--ink);font-size:.98rem;font-weight:600}.msg-list .msg-filtres [aria-pressed=true]{background:var(--accent);color:var(--accent-ink,#fff);font-weight:700}.msg-filtres .nb{font-weight:700}
.msg-list .msg-it{padding:.55rem 1.1rem;gap:.85rem}.msg-list .msg-av{width:52px;height:52px;font-size:1.12rem}.msg-list .msg-mi b{font-size:1.04rem}.msg-list .msg-it .msg-mi small{font-size:.96rem}
.msg-list .msg-it.neuf .msg-mi b{font-weight:700}.msg-list .msg-it.neuf .msg-mi small:not(.msg-abs){color:var(--ink)}
.msg-list .msg-it.ann{width:auto;margin:0 .9rem .4rem;padding:.7rem .85rem;border-radius:18px;background:color-mix(in srgb,#e3b341 34%,var(--surface,#fff))}.msg-list .msg-it.ann .msg-mi b{font-weight:700}.msg-list .msg-it.ann small,.msg-list .msg-it.ann time{color:var(--ink)}.msg-it.ann .msg-av{width:46px;height:46px}
.msg-list .msg-fab button{width:58px;height:58px;border-radius:50%;display:grid;place-items:center}
.msg-flux,.msg-form{background:color-mix(in srgb,var(--accent) 9%,var(--surface,#fff))}
.msg-wrap .msg-head{background:#13295c;color:#fff;border:0}.msg-wrap .msg-head .text-muted{color:#d3def5}.msg-wrap .msg-head>.btn,.msg-wrap .msg-head .msg-retour,.msg-wrap .msg-head>.msg-menu summary{color:#fff!important}.msg-head .msg-menu>div{color:var(--ink)}
.msg-b{border-radius:18px 18px 18px 5px;padding:.5rem .8rem}.msg-b.moi{border-radius:18px 18px 5px 18px}.msg-b img{border-radius:13px}
.msg-b.urg{--ink:#1b2438;--muted:#5b6275}.msg-menu .notif-zone{padding:.4rem 1rem}.msg-menu .notif-zone:empty{display:none}.msg-b.moi:not(.urg){--ink:#fff;--muted:#dbe6fb;--accent:#fff;--accent-ink:#1d4e9e;--accent-soft:#3365b5;--surface:#2a5cab;--line:#7ea2dd;--gold:#f3d77a;background:#1d4e9e;color:#fff}
@media (max-width:760px){.msg-chl:not(.vu){display:none}.msg-haut{height:calc(192px + env(safe-area-inset-top))}.msg-wrap:not(.ouvert) .msg-haut .msg-tete{height:calc(60px + env(safe-area-inset-top));padding-top:calc(.3rem + env(safe-area-inset-top));margin:0;background:#0e204e;border:0}}
@media (min-width:761px){#msgLoupe{display:none}}
@media (max-height:560px){.msg-haut{height:140px;top:-80px}}
@media (min-width:761px){.msg-haut{height:150px;top:-90px;background:linear-gradient(180deg,#0e204e 56px,#0e204ecc 94px,#0e204e00 128px),#0e204e url(serasera-entete.webp) center -26px/cover no-repeat}.msg-haut .msg-devise{padding-top:0}.msg-haut .msg-devise i{font-size:1.15rem}.msg-haut .msg-devise span{font-size:.88rem;line-height:1.2}.msg-wrap{min-height:560px}.msg-list .msg-it{min-height:60px;padding:.4rem 1rem}.msg-list .msg-av{width:46px;height:46px}.msg-list::after{height:1rem}.msg-chl .msg-neuve{flex:none;width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;background:var(--accent);color:var(--accent-ink,#fff);cursor:pointer}}   /* v1139 : plus de discussions visibles ; ✎ près de la recherche, il ne cache plus rien */
.msg-ciel{position:absolute;inset:0;overflow:hidden;pointer-events:none;transition:opacity 1.800s}.msg-ciel.fin{opacity:0}.msg-ciel i{position:absolute;top:0;animation:msgneige 9s linear infinite}
.msg-list{isolation:isolate}.msg-ciel.neige{inset:auto;position:sticky;top:0;height:0;overflow:visible;z-index:-1}   /* v1139 : la neige passe derrière les textes, les boutons et les photos */
.msg-haut .msg-ciel.neige{position:absolute;inset:0;height:auto;overflow:hidden;z-index:0}.msg-haut .msg-ciel.neige .tas{display:none}.msg-haut .msg-devise{z-index:1}.msg-haut.libre .msg-ciel.neige~.msg-tete{background:none!important}
.msg-ciel.neige>div{position:absolute;top:0;left:0;right:0;height:var(--H,100vh);overflow:hidden}.msg-ciel.neige i{width:var(--t);height:calc(var(--t)*.72);border-radius:62% 38% 55% 45%/50% 60% 40% 50%;background:#a5c5ea;animation-name:msgflocon}
.msg-list:not(:has(.msg-menu[open])) .msg-fab{z-index:8}.msg-ciel .tas{position:absolute;left:0;right:0;bottom:-1px;height:30px;transform-origin:bottom;animation:msgtas 18s ease-out both}.msg-ciel .tas path{fill:#e6f0fc}.msg-ciel .tas .f{fill:#c3daf5}html.mar-sombre .msg-ciel .tas{opacity:.55}@media (prefers-color-scheme:dark){html:not(.mar-sombre) body:not(.th-marial) .msg-ciel .tas{opacity:.55}}
@keyframes msgflocon{from{transform:translate(0,-12px) rotate(var(--r))}50%{transform:translate(var(--v),calc(var(--H,100vh)/2)) rotate(calc(var(--r) + 60deg))}to{transform:translate(0,var(--H,100vh)) rotate(calc(var(--r) + 140deg))}}@keyframes msgtas{from{transform:scaleY(0)}}
.msg-ciel.petales i{width:calc(var(--t) + 5px);height:calc(var(--t) + 1px);border-radius:70% 20%;background:#c9a8ef;animation-name:msgpetale}.msg-ciel.pluie i{width:1.500px;height:15px;border-radius:2px;background:#dceaffbf;animation-name:msgpluie}
@keyframes msgneige{from{transform:translate(0,-20px)}50%{transform:translate(12px,115px)}to{transform:translate(-4px,250px)}}@keyframes msgpetale{from{transform:translate(0,-20px)}50%{transform:translate(22px,115px) rotate(200deg)}to{transform:translate(4px,250px) rotate(420deg)}}@keyframes msgpluie{from{transform:translate(18px,-20px) rotate(8deg)}to{transform:translate(-16px,250px) rotate(8deg)}}
/* v1135 */
.msg-wrap[data-teinte] .msg-head{background:var(--t-tete)}.msg-wrap[data-teinte] .msg-flux,.msg-wrap[data-teinte] .msg-form{background:color-mix(in srgb,var(--t-tete) 8%,var(--surface,#fff))}
.msg-wrap[data-teinte],.msg-ech{--t-m:var(--t-mc);--t-i:var(--t-mct)}html.mar-sombre .msg-wrap[data-teinte],html.mar-sombre .msg-ech{--t-m:var(--t-ms);--t-i:var(--t-mst)}@media (prefers-color-scheme:dark){html:not(.mar-sombre) body:not(.th-marial) .msg-wrap[data-teinte],html:not(.mar-sombre) body:not(.th-marial) .msg-ech{--t-m:var(--t-ms);--t-i:var(--t-mst)}}
.msg-wrap[data-teinte] .msg-b.moi:not(.urg){--ink:var(--t-i);--muted:color-mix(in srgb,var(--t-i) 80%,var(--t-m));--accent:var(--t-i);--accent-ink:var(--t-m);--accent-soft:color-mix(in srgb,var(--t-i) 13%,var(--t-m));--surface:color-mix(in srgb,var(--t-i) 9%,var(--t-m));--line:color-mix(in srgb,var(--t-i) 38%,var(--t-m));background:var(--t-m);color:var(--t-i)}
.msg-wrap[data-teinte] .msg-form .msg-rond{background:var(--t-tete)!important;color:#fff!important;border:0!important}.msg-ech{flex:none;padding:.5rem .8rem;border-radius:16px 16px 4px 16px;background:var(--t-m);color:var(--t-i);border-bottom:3px solid var(--t-tete)}
.msg-b .tx a{color:inherit;text-decoration:underline;overflow-wrap:anywhere}.msg-b:not(.moi) .tx a{color:var(--accent)}.msg-lien{display:block;clear:both;margin:.45rem 0 .15rem;padding:.5rem .7rem;border-left:3px solid var(--gold);border-radius:8px;background:var(--accent-soft);color:var(--ink);text-decoration:none;max-width:320px}.msg-lien b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.95rem;line-height:1.35}.msg-lien small{color:var(--muted);font-size:.82rem}
.msg-apphoto .msg-av{width:84px;height:84px;font-size:1.6rem}.msg-difp{display:flex;flex-direction:column;gap:.6rem;padding:.8rem 1rem 1.5rem}.msg-difp .msg-cherche{width:100%;margin:0;background:var(--surface,#fff)}.msg-dif{max-height:38vh;overflow-y:auto;border-radius:14px;background:var(--surface,#fff);padding:.3rem .8rem}.msg-dif label{display:flex;align-items:center;gap:.7rem;min-height:46px;cursor:pointer}.msg-dif input{width:20px;height:20px;flex:none}.msg-dif small{display:block;color:var(--muted)}
.msg-difl{display:flex;flex-wrap:wrap;gap:.4rem}.msg-difl span{display:inline-flex;border-radius:20px;background:var(--surface,#fff);overflow:hidden}.msg-difl button{min-height:40px;border:0;background:none;color:var(--ink);font:inherit;font-size:.92rem;padding:.3rem .3rem .3rem .9rem;cursor:pointer}.msg-difl button+button{padding:.3rem .8rem;color:var(--muted)}
/* v1130 : au doigt, la dernière ligne touchée ne reste pas colorée */
@media (hover:none){.msg-it:hover:not(.on):not(.ann){background:none}.msg-it:active:not(.ann){background:var(--accent-soft)}}
`));
  }

  /* ───── Entrée ───── */
  async function rendre() {
    css();
    const racine = document.getElementById("msgApp");
    if (!racine) return;
    racine.replaceChildren(h("p", { class: "text-sm text-muted" }, "Chargement…"));
    try {
      if (typeof sb === "undefined" || !sb) { racine.replaceChildren(h("p", { class: "msg-vide" }, "La messagerie n’est pas disponible pour le moment.")); return; }
      const { data: { session } } = await sb.auth.getSession();
      const p = typeof state !== "undefined" ? state.profil : null;
      if (!session || !p || p.type === "inconnu") return vuePublique(racine);
      S.moi = session.user.id;
      await demarrer(racine, p);
    } catch (e) { racine.replaceChildren(h("p", { class: "msg-vide" }, "Erreur : " + err(e))); }
  }

  async function vuePublique(racine) {
    const { data, error } = await sb.rpc("msg_annonces_publiques");
    const liste = h("div", { class: "msg-flux" });
    if (error) liste.append(h("p", { class: "msg-vide" }, "Les annonces ne sont pas disponibles pour le moment."));
    else if (!data || !data.length) liste.append(h("p", { class: "msg-vide" }, "Aucune annonce pour l’instant."));
    else data.forEach(a => liste.append(h("div", { class: "msg-b" }, h("div", { class: "tx" }, a.texte), h("div", { class: "h" }, fr(a.cree_le)))));
    remplir(racine,
      h("div", { class: "bg-surface border border-line rounded-lg p-4 mb-4" },
        h("p", { class: "font-semibold" }, "📢 Annonces du Séminaire"),
        h("p", { class: "text-sm text-muted mb-2" }, "Pour écrire et lire les autres discussions, connectez-vous avec votre compte (étudiant, professeur, éducateur ou administration)."),
        h("button", { type: "button", class: "btn btn-sm", onclick: () => { if (typeof showTab === "function") showTab("portails"); } }, "Se connecter")),
      h("div", { class: "border border-line rounded-lg", style: "max-height:60vh;overflow:auto" }, liste));
  }

  /* ───── Démarrage connecté ───── */
  async function demarrer(racine, p) {
    /* v1104 : la liste gardée sur le téléphone s’affiche tout de suite ; la base la met à jour ensuite */
    const vite = depuisCache(racine, p, true); if (vite) allerSalon();
    const nom = [p.prenoms, p.nom].filter(Boolean).join(" ").trim() || "Membre du GSTF";
    const role = ROLES[p.role] || ROLES[p.type] || "";
    const up = await sb.from("msg_profils").upsert({ user_id: S.moi, nom: nom.slice(0, 80), role, maj: new Date().toISOString() });
    const nl = up.error ? up : await sb.rpc("msg_non_lus");
    if (up.error || nl.error) {
      const e = up.error || nl.error;
      if (coupure(e)) { if (vite) { S.horsLigne = 1; dessinerListe(); ecoutes(); majReseau(); return; } if (depuisCache(racine, p)) return; }
      const absent = /msg_profils|msg_non_lus|relation|does not exist|schema cache|Could not find the function/i.test(String(e.message || ""));
      racine.replaceChildren(h("p", { class: "msg-vide" }, absent ? "La messagerie n’est pas encore activée sur le site (SQL 345 à exécuter)." : "Erreur : " + err(e)));
      return;
    }
    reglerRoles(p); S.horsLigne = 0;
    if (!vite) racine.replaceChildren(cadre());
    await charger();
    dessinerListe(); if (!S.cur) chatVide(); allerSalon(); verifierNotif(); direMoi(); abonner(); viderAttente().then(viderFichiers, () => { }); ecouterAppels(); ecoutes(); bulle();
    chargerPlus().catch(() => { }); chargerVie().then(majBandeau, () => { }); if (!S.vieMinute) S.vieMinute = setInterval(majBandeau, 60000);   /* v1071 */
    majReseau();
  }
  /* v1118 : ce qui vient du SQL 360 ; une base sans lui ne change rien au reste */
  async function chargerPlus() {
    const vide = () => ({ error: 1 }), q = x => x.then(y => y, vide);
    const [a, b, c, d, f] = await Promise.all([q(sb.from("msg_rangement").select("*")), q(sb.from("msg_importants").select("message_id")), q(sb.from("msg_bloques").select("bloque")), q(sb.rpc("msg_photos")), q(sb.from("msg_sourdine").select("salon_id,jusqu_a"))]);
    q(sb.from("msg_suivis").select("salon_id")).then(x => { S.suivis = !x.error && Array.isArray(x.data) ? new Set(x.data.map(y => y.salon_id)) : null; if (S.cur && S.cur.kind === "salon") menuTete(S.cur); });
    if (a.error || !Array.isArray(a.data)) return;
    S.plus = true; S.rang = {}; a.data.forEach(x => { S.rang[x.salon_id] = x; });
    S.v374 = !f.error && Array.isArray(f.data);   /* v1157 : sans le SQL 374, ni durée, ni « non lu », ni « Supprimer pour moi » */
    if (S.v374) { S.finSourd = {}; f.data.forEach(x => { if (x.jusqu_a) S.finSourd[x.salon_id] = x.jusqu_a; });
      S.eff = {}; a.data.forEach(x => { if (x.efface_le) S.eff[x.salon_id] = x.efface_le; }); garderCache({ eff: S.eff });
      if (S.cur && effaceLe(S.cur)) { S.msgs = S.msgs.filter(m => visible(S.cur, m)); dessinerFlux(false); } }
    S.imp = new Set((b.data || []).map(x => x.message_id)); S.bloq = new Set((c.data || []).map(x => x.bloque));
    S.photos = {}; (Array.isArray(d.data) ? d.data : []).forEach(x => { S.photos[x.user_id] = x.photo; });
    dessinerListe(); if (S.cur && S.cur.kind === "prive") { sIci(S.cur); photoTete(S.cur); }
    chargerPhotos();
    compterSignaux();
  }
  function compterSignaux() { if (S.plus && S.juge) sb.rpc("msg_signalements_liste").then(x => { if (x.error) return; S.signal = (x.data || []).filter(y => !y.traite_le).length; dessinerListe(); }, () => { }); }
  /* Photos : seulement celles des discussions privées. L’adresse signée sert 6 jours, pour que le téléphone garde l’image au lieu de la redemander. */
  async function chargerPhotos() {
    let garde = {}; if (!prete()) try { garde = JSON.parse(localStorage.getItem("gstf-msg-photos") || "{}") || {}; } catch { }
    const l = [...new Set(S.salons.filter(s => s.kind === "prive").map(s => S.photos[autrePrive(s)]).filter(Boolean))], manque = [];
    l.forEach(c => { const g = garde[c]; if (g && g.x > Date.now()) S.photoUrl[c] = g.u; else if (!S.photoUrl[c]) manque.push(c); });
    const deGroupe = S.salons.map(s => s.photo).filter(Boolean), manqueG = [];   /* v1135 : photos des groupes et des salons */
    deGroupe.forEach(c => { const g = garde[c]; if (g && g.x > Date.now()) S.photoUrl[c] = g.u; else if (!S.photoUrl[c]) manqueG.push(c); });
    if (manque.length || manqueG.length) try {
      const signer = async (ou, x) => x.length ? (await sb.storage.from(ou).createSignedUrls(x, 604800)).data || [] : [];
      (await Promise.all([signer("photos", manque), signer("messagerie", manqueG)])).flat().forEach(x => { if (x.signedUrl) { S.photoUrl[x.path] = x.signedUrl; garde[x.path] = { u: x.signedUrl, x: Date.now() + 5184e5 }; } });
      if (!prete()) localStorage.setItem("gstf-msg-photos", JSON.stringify(garde));
    } catch { }
    if (l.length || deGroupe.length) { dessinerListe(); if (S.cur) photoTete(S.cur); }
  }
  /* v1135 (SQL 364) : le créateur choisit la photo de son groupe, l’administration celle d’un salon ; carré de 256 points, environ 15 Ko */
  const peutPhoto = s => "photo" in s && (s.kind === "groupe" ? s.cree_par === S.moi : s.kind === "salon" && S.admin);
  function formPhoto(s) {
    const B = document.getElementById("msgBar"); if (!B) return;
    let image = null, url = "";
    const vue = h("div", { class: "msg-apphoto" }, rondDe(s)), dire = h("div", { role: "status", style: "flex:1;min-width:0;white-space:normal;font-size:.92rem" }, "Choisissez une image : elle sera coupée en rond.");
    const fi = h("input", { type: "file", hidden: true, accept: "image/jpeg,image/png,image/webp", id: "msgPhotoFi", onchange: async e => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      try { image = await carre(f, 256); } catch { return bad("Image illisible", "Choisissez une autre photo."); }
      if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(image);
      vue.replaceChildren(h("div", { class: "msg-av" }, h("img", { src: url, alt: "Aperçu de la nouvelle photo" }))); garder.hidden = false; dire.textContent = "Touchez « Garder cette photo » pour l’enregistrer.";
    } });
    const poserPhoto = async chemin => {
      const x = await sb.rpc("msg_photo_groupe", { p_salon: s.id, p_photo: chemin }); if (x.error) return x.error;
      if (x.data && x.data !== chemin) try { await sb.storage.from("messagerie").remove([x.data]); } catch { }   /* l’ancienne ; sinon le ménage de la nuit s’en charge */
      s.photo = chemin; const y = S.salons.find(z => z.id === s.id); if (y) y.photo = chemin; return null;
    };
    const fini = (t, d) => { annuler(); dessinerListe(); photoTete(s); try { toast(t, d); } catch { } };
    const garder = h("button", { type: "button", class: "btn btn-sm", id: "msgPhotoOk", hidden: true, onclick: async () => {
      if (!image) return; garder.disabled = true;
      const chemin = s.id + "/photo-" + Date.now() + (image.type === "image/webp" ? ".webp" : ".jpg");
      let e; try { e = (await sb.storage.from("messagerie").upload(chemin, image, { contentType: image.type, cacheControl: "31536000" })).error || await poserPhoto(chemin); } catch (x) { e = x; }
      garder.disabled = false; if (e) return bad("Photo non enregistrée", e);
      S.photoUrl[chemin] = url; fini("Photo enregistrée", "Les autres la verront en rouvrant Serasera.");
    } }, "Garder cette photo");
    B.hidden = false; B.style.flexWrap = "wrap";
    remplir(B, h("b", { style: "flex-basis:100%" }, "Photo de « " + s.nom + " »"), vue, dire, fi,
      h("button", { type: "button", class: "btn btn-sm", id: "msgPhotoChoisir", onclick: () => fi.click() }, "Choisir une image"), garder,
      s.photo ? h("button", { type: "button", class: "btn btn-sm", id: "msgPhotoNon", onclick: async () => { if (!confirm("Retirer la photo de « " + s.nom + " » ?")) return; const e = await poserPhoto(null); if (e) return bad("Photo non retirée", e); fini("Photo retirée", "Le rond de couleur est revenu."); } }, "Retirer la photo") : null,
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler }, "Annuler"));
  }
  async function carre(f, px) {
    const u = URL.createObjectURL(f);
    try {
      const i = await new Promise((ok, ko) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ko; x.src = u; }), n = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement("canvas");
      c.width = c.height = px; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, px, px); x.imageSmoothingQuality = "high";
      x.drawImage(i, (i.naturalWidth - n) / 2, (i.naturalHeight - n) / 2, n, n, 0, 0, px, px);
      const w = await new Promise(ok => c.toBlob(ok, "image/webp", .82)); return w && w.type === "image/webp" ? w : await new Promise(ok => c.toBlob(ok, "image/jpeg", .85));
    } finally { URL.revokeObjectURL(u); }
  }
  function photoTete(s) { const a = document.querySelector(".msg-head .msg-av"); if (a) a.replaceWith(rondDe(s)); }
  /* « En ligne » : l’autre a cette discussion ouverte sous les yeux. Rien n’est enregistré ; qui se cache ne voit pas non plus les autres. */
  const discret = () => { try { return localStorage.getItem("gstf-msg-discret") === "1"; } catch { return false; } };
  function sIci(s) {
    finIci(); if (!S.plus || s.kind !== "prive" || discret() || S.bloq.has(autrePrive(s))) return;
    const c = sb.channel("ici:" + s.id, { config: { private: true, broadcast: { self: false } } }); if (!c || !c.send) return;
    const I = S.ici = { c, vu: 0, ecrit: 0, dit: 0 }, dire = (t, rep) => { try { c.send({ type: "broadcast", event: "ici", payload: { t, rep: !!rep } }); } catch { } };
    I.dire = dire;
    c.on("broadcast", { event: "ici" }, ({ payload: x }) => {
      if (!x) return; if (x.t === "sonne") return caSonne(x.id); if (x.t === "occupe") return estOccupe(x.id); if (x.t === "parti") I.vu = I.ecrit = 0; else { I.vu = Date.now(); I.ecrit = x.t === "ecrit" ? Date.now() : 0; }
      if (x.rep && sousLesYeux()) dire("ici"); montrerIci();
    }).subscribe(st => { if (st === "SUBSCRIBED" && sousLesYeux()) dire("ici", true); });
    let n = 0; I.h = setInterval(() => { if (++n % 6 === 0 && sousLesYeux()) dire("ici"); montrerIci(); }, 5000);
  }
  function finIci() { const I = S.ici; if (!I) return; S.ici = null; clearInterval(I.h); I.dire("parti"); setTimeout(() => { try { sb.removeChannel(I.c); } catch { } }, 400); }
  function montrerIci() { const x = document.getElementById("msgSous"), I = S.ici; if (x && I) x.textContent = Date.now() - I.ecrit < 6000 ? "écrit…" : Date.now() - I.vu < 45000 ? "en ligne" : ""; }
  document.addEventListener("visibilitychange", () => { if (S.ici) S.ici.dire(document.hidden ? "parti" : "ici", !document.hidden); });

  /* ───── v1157 (SQL 374) : appui long sur une discussion ; « Supprimer pour moi », « Marquer comme non lu », sourdine avec une durée ───── */
  const effaceLe = s => { if (!S.eff) S.eff = (lireCache() || {}).eff || {}; return S.eff[s.id] || ""; };
  const visible = (s, m) => { const e = effaceLe(s); return !e || !m || !m.cree_le || new Date(m.cree_le) > new Date(e); };
  const depuis = (q, s) => effaceLe(s) ? q.gt("cree_le", effaceLe(s)) : q;
  const cachee = s => { const m = S.dernier[s.id]; return s.kind === "prive" && !!effaceLe(s) && !(m && m.cree_le && visible(s, m)); };   /* elle revient au premier nouveau message */
  function sourdinesFinies() { Object.keys(S.finSourd).forEach(id => { if (new Date(S.finSourd[id]) <= new Date()) { S.sourdine.delete(id); delete S.finSourd[id]; } }); }
  async function noterRang(s, maj) {
    const x = Object.assign({ epingle: false, archive: false }, S.rang[s.id], maj), n = { user_id: S.moi, salon_id: s.id, epingle: !!x.epingle, archive: !!x.archive };
    if (S.v374) n.non_lu = !!x.non_lu;
    const q = await sb.from("msg_rangement").upsert(n); if (q.error) { bad("Réglage non enregistré", q.error); return false; }
    S.rang[s.id] = Object.assign({}, S.rang[s.id], n); return true;
  }
  function quitterVue(s) { if (!S.cur || S.cur.id !== s.id) return; retour(); finIci(); S.cur = null; chatVide(); }
  async function marquerNonLu(s, oui) {
    if (!oui) {
      const m = S.dernier[s.id], q = m && m.cree_le && S.nl[s.id] ? await sb.from("msg_lus").upsert({ user_id: S.moi, salon_id: s.id, lu_jusque: m.cree_le }) : {};
      if (q.error) return bad("Réglage non enregistré", q.error);
      S.nl[s.id] = 0; effacerSignal(s.id);
    }
    if (!!(S.rang[s.id] || {}).non_lu !== oui && !(await noterRang(s, { non_lu: oui }))) return;
    if (oui) quitterVue(s);
    dessinerListe();
  }
  async function supprimerPourMoi(s) {
    if (!confirm("Supprimer votre discussion avec " + titreDe(s) + " ?\n\nLes messages disparaissent de vos appareils et vous ne pourrez pas les retrouver. L’autre personne garde les siens. Si l’un de vous écrit de nouveau, la discussion revient, sans les anciens messages.")) return;
    const { data, error } = await sb.rpc("msg_effacer", { p_salon: s.id });
    if (error || !data) return bad("Discussion non supprimée", error || "Réessayez.");
    effaceLe(s); S.eff[s.id] = data; S.rang[s.id] = Object.assign({}, S.rang[s.id], { epingle: false, archive: false, non_lu: false, efface_le: data });
    quitterVue(s); delete S.brouillons[s.id]; S.nl[s.id] = 0; S.appels = null; effacerSignal(s.id);
    { const c = lireCache(); if (c) { const m = Object.assign({}, c.msgs); delete m[s.id]; garderCache({ msgs: m, ordre: (c.ordre || []).filter(x => x !== s.id), eff: S.eff }); } }
    dessinerListe(); if (S.tri === "appels") chargerAppels();
    try { toast("🗑 Discussion supprimée pour vous", "L’autre personne garde ses messages."); } catch { }
  }
  function feuille(titre, choix) {
    const d = h("dialog", { class: "msg-feuille", "aria-label": titre }), fermer = () => { try { d.close(); } catch { } d.remove(); };
    d.append(h("b", {}, titre), ...choix.filter(Boolean).map(([i, t, f, rouge]) => h("button", { type: "button", class: "msg-choix" + (rouge ? " rouge" : ""), onclick: () => { fermer(); f(); } }, h("span", { "aria-hidden": "true" }, i), t)), h("button", { type: "button", class: "msg-choix", onclick: fermer }, h("span", { "aria-hidden": "true" }, "✕"), "Annuler"));
    let pret = false; setTimeout(() => { pret = true; }, 350);   /* le doigt qui se lève après l’appui long ne choisit rien */
    d.addEventListener("click", e => { if (!pret) { e.stopPropagation(); e.preventDefault(); } else if (e.target === d) fermer(); }, true);
    d.addEventListener("cancel", e => { e.preventDefault(); fermer(); });
    document.body.append(d); d.showModal();
  }
  function choixSourdine(s) {
    const dans = n => new Date(Date.now() + n * 36e5).toISOString(), f = j => () => basculerSourdine(s, j).then(() => { menuTete(s); dessinerListe(); });
    feuille("Mettre en sourdine : " + titreDe(s), [["🕗", "Pendant 8 heures", f(dans(8))], ["📅", "Pendant 1 semaine", f(dans(168))], ["🔕", "Toujours", f(null)]]);
    if (s.kind === "prive") { const b = document.querySelector(".msg-feuille b"); if (b) b.after(h("p", {}, "Ses appels ne sonneront pas non plus.")); }
  }
  function menuDiscussion(s) {
    if (S.horsLigne || !S.plus) { try { toast("Pas de réseau", "Ces réglages demandent une connexion.", "warn"); } catch { } return; }
    const x = S.rang[s.id] || {}, ann = s.cle === "annonces", n = nonLus(s) || x.non_lu;
    feuille(titreDe(s), [
      ann ? null : ["📌", x.epingle ? "Ne plus épingler" : "Épingler", () => ranger(s, "epingle")],
      S.v374 ? n ? ["✅", "Marquer comme lu", () => marquerNonLu(s, false)] : ["✉️", "Marquer comme non lu", () => marquerNonLu(s, true)] : null,
      sonne(s) ? S.sourdine.has(s.id) ? ["🔔", "Rétablir les notifications", () => basculerSourdine(s).then(() => { menuTete(s); dessinerListe(); })] : ["🔕", "Mettre en sourdine", () => S.v374 ? choixSourdine(s) : basculerSourdine(s).then(dessinerListe)] : null,
      ann ? null : ["📦", x.archive ? "Sortir des archives" : "Archiver", () => ranger(s, "archive")],
      S.v374 && s.kind === "prive" ? ["🗑", "Supprimer pour moi", () => supprimerPourMoi(s), true] : null]);
  }
  /* Appui long : « contextmenu » sur Android et ordinateur (clic droit) ; minuterie sur iPhone, qui ne l’envoie pas */
  function appuiLong(b, f) {
    let t = 0, x = 0, y = 0, fait = 0; const stop = () => { clearTimeout(t); t = 0; };
    b.addEventListener("contextmenu", e => { e.preventDefault(); stop(); if (Date.now() - fait > 900) { fait = Date.now(); f(); } });
    b.addEventListener("touchstart", e => { const p = e.touches[0]; x = p.clientX; y = p.clientY; stop(); t = setTimeout(() => { if (Date.now() - fait > 900) { fait = Date.now(); f(); } }, 600); }, { passive: true });
    b.addEventListener("touchmove", e => { const p = e.touches[0]; if (Math.abs(p.clientX - x) + Math.abs(p.clientY - y) > 12) stop(); }, { passive: true });
    ["touchend", "touchcancel"].forEach(k => b.addEventListener(k, stop));
    b.addEventListener("click", e => { if (Date.now() - fait < 900) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    return b;
  }

  async function ranger(s, quoi) {
    const x = S.rang[s.id] || {}, n = { epingle: quoi === "epingle" ? !x.epingle : false, archive: quoi === "archive" ? !x.archive : false };
    if (!(await noterRang(s, n))) return;
    dessinerListe(); menuTete(s);
    try { toast(quoi === "epingle" ? (n.epingle ? "📌 Discussion épinglée" : "Discussion détachée") : (n.archive ? "📦 Discussion archivée" : "Discussion remise dans la liste"), n.archive ? "Elle reste dans « Archivées »." : ""); } catch { }
  }
  /* v1124 : prévenir pour un salon, sans son (sw.js, salonCalme) */
  async function suivre(s) {
    const oui = !S.suivis.has(s.id), t = sb.from("msg_suivis"), q = oui ? await t.insert({ user_id: S.moi, salon_id: s.id }) : await t.delete().eq("user_id", S.moi).eq("salon_id", s.id);
    if (q.error && !/duplicate/i.test(q.error.message || "")) return bad("Réglage non enregistré", q.error);
    oui ? S.suivis.add(s.id) : S.suivis.delete(s.id); menuTete(s);
    try { toast(oui ? "🔔 Vous serez prévenu, sans son" : "Vous ne serez plus prévenu", oui ? "Pour chaque message de « " + s.nom + " »." : "Sauf urgence, ou si l’on vous cite avec @."); } catch { }
  }
  async function important(m) {
    annuler(); const oui = !S.imp.has(m.id), t = sb.from("msg_importants");
    const q = oui ? await t.insert({ user_id: S.moi, message_id: m.id }) : await t.delete().eq("user_id", S.moi).eq("message_id", m.id);
    if (q.error) return bad("Réglage non enregistré", q.error);
    oui ? S.imp.add(m.id) : S.imp.delete(m.id); dessinerFlux(false);
  }
  async function bloquer(s) {
    const u = autrePrive(s), oui = !S.bloq.has(u);
    if (oui && !confirm("Bloquer " + nomDe(u) + " ? Plus de message ni d’appel entre vous, jusqu’à ce que vous débloquiez.")) return;
    const q = await sb.rpc("msg_bloquer", { p_autre: u, p_oui: oui }); if (q.error) return bad(oui ? "Non bloqué" : "Non débloqué", q.error);
    oui ? S.bloq.add(u) : S.bloq.delete(u); ouvrirSalon(s);
  }
  const SIGNAL_NUM = 9000000000000000, SIGNAL_LIEN = "00000000-0000-0000-0000-000000000361";   /* SQL 361 : même chemin que les messages, sans confusion possible */
  function signaler(m) {
    const B = document.getElementById("msgBar"), i = h("input", { id: "msgMotif", maxlength: "500", placeholder: "Pourquoi ? (facultatif)", "aria-label": "Motif du signalement", style: "flex:1 1 100%;min-height:44px;padding:.4rem .8rem;border:1px solid var(--line);border-radius:12px;background:var(--surface,#fff);color:var(--ink);font:inherit" });
    B.hidden = false; B.style.flexWrap = "wrap";
    B.replaceChildren(h("b", { style: "flex:1 1 100%" }, "🚩 Signaler ce message"), h("span", { style: "flex:1 1 100%;white-space:normal" }, "Seul ce message est transmis au Père Préfet, avec votre nom. La personne signalée n’en est pas prévenue."), i,
      h("button", { type: "button", class: "btn btn-sm", id: "msgSignalOk", onclick: async () => { const q = await sb.rpc("msg_signaler", { p_message: m.id, p_motif: i.value }); if (q.error) return bad("Signalement non envoyé", q.error); if (q.data) annoncer({ id: SIGNAL_NUM + Number(q.data) }); annuler(); try { toast("🚩 Message signalé", "Merci. Il est transmis."); } catch { } } }, "Envoyer le signalement"),
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler }, "Annuler"));
  }
  /* v1122 : toucher ailleurs ferme le menu ⋮ ou le panneau d’un message ; ce toucher-là ne fait rien d’autre */
  let avaler = 0;
  document.addEventListener("pointerdown", e => {
    const B = document.getElementById("msgBar"), m = document.querySelector(".msg-menu[open]"), dehors = x => x && !x.contains(e.target);
    const panneau = B && !B.hidden && B.querySelector(".msg-emo") ? B : null;
    if (!dehors(m) && !dehors(panneau)) return;
    if (dehors(m)) { m.open = false; S.menu = false; } if (dehors(panneau)) annuler();
    avaler = Date.now();
  }, true);
  document.addEventListener("click", e => { if (avaler && Date.now() - avaler < 700) { e.stopPropagation(); e.preventDefault(); } avaler = 0; }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") { const m = document.querySelector(".msg-menu[open]"); if (m) { m.open = false; S.menu = false; } } });

  function chercherIci(s) {
    const B = document.getElementById("msgPin"); if (!B) return; let l = [], i = 0, t = 0;
    const n = h("span", { id: "msgIciN", role: "status" }), q = h("input", { type: "search", id: "msgIciQ", placeholder: "Chercher dans cette discussion", "aria-label": "Chercher dans cette discussion" });
    const aller = async k => { if (!l.length) return; i = (k + l.length) % l.length; n.textContent = (i + 1) + "/" + l.length + (l.length === 50 ? "+" : ""); await allerAuMessage(l[i]); };
    q.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
      const v = q.value.trim(); l = []; n.textContent = ""; if (v.length < 2) return;
      const r = await depuis(sb.from("msg_messages").select("id,cree_le").eq("salon_id", s.id).eq("supprime", false), s).ilike("texte", "%" + v.replace(/[\\%_]/g, "\\$&") + "%").order("cree_le", { ascending: false }).limit(50);
      if (S.cur !== s || q.value.trim() !== v) return;
      if (r.error) { n.textContent = coupure(r.error) ? "Pas de réseau" : "Erreur"; return; }
      l = r.data || []; if (l.length) aller(0); else n.textContent = "Aucun";
    }, 400); };
    const b = (x, titre, f) => h("button", { type: "button", class: "msg-ic", title: titre, "aria-label": titre, onclick: f }, x);
    const F = h("div", { class: "msg-chercheici", id: "msgIci" }, q, n, b("↑", "Résultat plus ancien", () => aller(i + 1)), b("↓", "Résultat plus récent", () => aller(i - 1)), b("✕", "Fermer la recherche", () => F.remove()));
    const vieux = document.getElementById("msgIci"); if (vieux) vieux.remove(); B.before(F); q.focus();
  }
  const panneauMedias = s => panneauPlus("🖼 " + titreDe(s), async c => {
    const { data, error } = await depuis(sb.from("msg_messages").select("*").eq("salon_id", s.id).eq("supprime", false), s).not("fichier", "is", null).order("cree_le", { ascending: false }).limit(60); if (error) throw error;
    const l = (data || []).filter(m => m.fichier && m.fichier.chemin), photo = m => /^image\//.test(m.fichier.type || ""); await urlsDe(l);
    if (!l.length) return c.replaceChildren(h("p", { class: "msg-vide" }, "Aucun fichier dans cette discussion. Les fichiers sont effacés après 90 jours."));
    c.replaceChildren(h("div", { class: "msg-grille" }, l.filter(photo).map(m => h("button", { type: "button", "aria-label": "Photo du " + fr(m.cree_le), onclick: () => voirPhoto(m.fichier) }, h("img", { src: S.urls[cheminVu(m.fichier)], alt: "", loading: "lazy" })))),
      ...l.filter(m => !photo(m)).map(m => h("div", { class: "msg-it" }, h("div", { class: "msg-mi" }, h("b", {}, nomDe(m.user_id) + " · " + fr(m.cree_le)), /^audio\//.test(m.fichier.type || "") ? h("audio", { controls: true, preload: "none", src: S.urls[m.fichier.chemin], style: "max-width:100%" }) : h("a", { href: S.urls[m.fichier.chemin], target: "_blank", rel: "noopener", class: "underline" }, "📎 " + m.fichier.nom)))));
  });
  function infos(s) {
    if (s.kind === "groupe") return gererGroupe(s);
    const u = autrePrive(s), x = S.profils[u] || {}, B = document.getElementById("msgBar"); if (!B) return;
    B.hidden = false; B.style.flexWrap = "wrap"; const p = S.photoUrl[S.photos[u]];
    B.replaceChildren(...[p ? h("img", { src: p, alt: "Photo de " + x.nom, style: "width:84px;height:84px;border-radius:50%;object-fit:cover" }) : null, h("div", { style: "flex:1;min-width:0" }, h("b", {}, x.nom || "Membre"), h("p", {}, [x.role, x.annee && x.type === "etudiant" ? x.annee + "e année" : "", S.statuts[u]].filter(Boolean).join(" · "))), h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕")].filter(Boolean));
  }
  /* Panneaux ouverts depuis le menu ⋮ de la liste */
  function panneauPlus(titre, remplirCorps) {
    garderBrouillon(); finIci(); S.cur = null; ouvrirVue(); const corps = h("div", { class: "overflow-auto", style: "flex:1" }, h("p", { class: "msg-vide" }, "Chargement…"));
    document.getElementById("msgChat").replaceChildren(h("div", { class: "msg-head" }, h("button", { type: "button", class: "btn btn-sm msg-retour", onclick: retour, "aria-label": "Retour" }, "←"), h("b", {}, titre)), corps);
    remplirCorps(corps).catch(e => corps.replaceChildren(h("p", { class: "msg-vide" }, "Chargement impossible : " + err(e))));
  }
  const panneauImportants = () => panneauPlus("⭐ Messages importants", async c => {
    const { data, error } = await sb.rpc("msg_importants_liste"); if (error) throw error;
    c.replaceChildren(...((data || []).length ? data.map(x => { const s = S.salons.find(y => y.id === x.salon_id); return h("button", { type: "button", class: "msg-it", onclick: () => { if (s) ouvrirSalon(s, x); } }, h("div", {}, h("b", {}, (s ? titreDe(s) : "Discussion") + " · " + fr(x.cree_le)), h("small", { style: "max-width:none;white-space:normal" }, nomDe(x.user_id) + " : " + (x.texte || "Fichier")))); }) : [h("p", { class: "msg-vide" }, "Touchez un message, puis « ⭐ Important » : il se retrouve ici. Vous seul le voyez.")]));
  });
  const panneauSignalements = () => panneauPlus("🚩 Signalements", async c => {
    const { data, error } = await sb.rpc("msg_signalements_liste"); if (error) throw error;
    c.replaceChildren(...((data || []).length ? data.map(x => h("div", { class: "vie-serv", style: "margin:.6rem 1rem" }, h("b", {}, x.auteur_nom), h("p", { style: "white-space:pre-wrap;overflow-wrap:anywhere" }, "« " + x.texte + " »"), h("small", {}, "Signalé par " + x.signale_par_nom + ", " + fr(x.cree_le) + (x.motif ? " : " + x.motif : "")),
      x.traite_le ? h("p", {}, "✔ Traité le " + fr(x.traite_le)) : h("p", {}, h("button", { type: "button", class: "btn btn-sm", onclick: async () => { const q = await sb.rpc("msg_signalement_traite", { p_id: x.id }); if (q.error) return bad("Non enregistré", q.error); S.signal = Math.max(0, S.signal - 1); dessinerListe(); panneauSignalements(); } }, "Marquer comme traité")))) : [h("p", { class: "msg-vide" }, "Aucun signalement.")]));
  });
  /* v1135 (SQL 364) : messages programmés ; ils partent du serveur, même téléphone éteint, dans les 5 minutes qui suivent l’heure choisie */
  const absent = e => /Could not find|schema cache|does not exist|PGRST202|PGRST205|42P01|42883/i.test(String((e && (e.message || "") + (e.code || "")) || e));
  const pasEncore = () => bad("Pas encore activé", "Cette fonction attend une mise à jour de la base (SQL 364) et de « inviter » (v107).");
  const quandPart = t => new Date(t).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const auSeminaire = t => { const o = { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }, d = new Date(t), a = d.toLocaleString("fr-FR", Object.assign({ timeZone: MADA }, o)); return a === d.toLocaleString("fr-FR", o) ? "" : a; };
  const champDate = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  function formProgramme() {
    const B = document.getElementById("msgBar"), t0 = document.getElementById("msgTxt"), s = S.cur; if (!B || !s) return;
    const a = (j, hh) => { const d = new Date(); d.setDate(d.getDate() + j); d.setHours(hh, 0, 0, 0); return d; };
    const texte = h("textarea", { class: "border border-line rounded px-2 py-1 w-full", id: "msgProgTxt", rows: "3", maxlength: "2000", placeholder: "Message à envoyer plus tard", "aria-label": "Message à envoyer plus tard" }); texte.value = t0 ? t0.value : "";
    const le = h("input", { type: "datetime-local", class: "border border-line rounded px-2 py-1", id: "msgProgLe", "aria-label": "Jour et heure de l’envoi", min: champDate(new Date(Date.now() + 3e5)), max: champDate(new Date(Date.now() + 60 * 864e5)), oninput: () => dire() });
    const info = h("small", { role: "status", id: "msgProgInfo", style: "flex-basis:100%" });
    const dire = () => { const d = le.value && new Date(le.value), m = d && auSeminaire(d); info.textContent = !d || isNaN(d) ? "" : "Départ : " + quandPart(d) + (m ? " (au Séminaire : " + m + ")" : "") + "."; };
    const vite = (n, d) => h("button", { type: "button", class: "btn btn-sm", onclick: () => { le.value = champDate(d); dire(); } }, n);
    le.value = champDate(a(1, 7)); dire();
    B.hidden = false; B.style.flexWrap = "wrap";
    remplir(B, h("b", { style: "flex-basis:100%" }, "⏰ Programmer un message · " + titreDe(s)), texte, new Date().getHours() < 17 ? vite("Ce soir 18 h", a(0, 18)) : null, vite("Demain 7 h", a(1, 7)), vite("Demain 18 h", a(1, 18)), le, info,
      h("button", { type: "button", class: "btn btn-sm", id: "msgProgOk", onclick: async e => {
        const d = new Date(le.value), t = texte.value.trim(); if (!t) { texte.focus(); return; } if (isNaN(d)) { le.focus(); return; }
        const b = e.currentTarget; b.disabled = true; const x = await sb.rpc("msg_programmer", { p_salon: s.id, p_texte: t, p_le: d.toISOString() }).then(y => y, y => ({ error: y })); b.disabled = false;
        if (x.error) return absent(x.error) ? pasEncore() : bad("Message non programmé", x.error);
        if (S.cur === s && t0 && t0.value.trim() === t) t0.value = ""; annuler(); try { toast("⏰ Message programmé", "Départ : " + quandPart(d) + ". Pour l’annuler : ⋮ en haut de la liste, puis « Messages programmés »."); } catch { }
      } }, "Programmer"), h("button", { type: "button", class: "btn btn-sm", onclick: () => panneauProgrammes() }, "Voir les messages programmés"), h("button", { type: "button", class: "btn btn-sm", onclick: annuler }, "Annuler"));
  }
  const panneauProgrammes = () => panneauPlus("⏰ Messages programmés", async c => {
    const { data, error } = await sb.from("msg_programmes").select("id,salon_id,texte,partir_le,etat,raison").order("partir_le").limit(60);
    if (error) { if (absent(error)) return c.replaceChildren(h("p", { class: "msg-vide" }, "Cette fonction n’est pas encore activée.")); throw error; }
    const l = (data || []).filter(x => x.etat !== "parti");
    c.replaceChildren(...(l.length ? l.map(x => { const s = S.salons.find(y => y.id === x.salon_id), m = auSeminaire(x.partir_le); return h("div", { class: "vie-serv msg-prog", style: "margin:.6rem 1rem" }, h("b", {}, s ? titreDe(s) : "Discussion"), h("p", { style: "white-space:pre-wrap;overflow-wrap:anywhere" }, x.texte),
      h("small", {}, x.etat === "refuse" ? "❌ Pas parti. " + (x.raison || "") : "⏰ " + quandPart(x.partir_le) + (m ? " (au Séminaire : " + m + ")" : "")),
      h("p", {}, h("button", { type: "button", class: "btn btn-sm", onclick: async () => { const q = await sb.rpc("msg_programme_annuler", { p_id: x.id }); if (q.error) return bad("Non annulé", q.error); try { q.data ? toast("Message retiré", "Il ne partira pas.") : toast("Trop tard", "Ce message est déjà parti."); } catch { } panneauProgrammes(); } }, x.etat === "refuse" ? "Effacer" : "Annuler l’envoi"))); })
      : [h("p", { class: "msg-vide" }, "Aucun message programmé. Dans une discussion : le trombone, puis « Programmer ».")]));
  });
  /* v1135 (SQL 364) : un même message à plusieurs personnes ; chacune le reçoit dans sa discussion privée et ne voit pas les autres */
  const panneauDiffusion = () => panneauPlus("📣 Liste de diffusion", async c => {
    const q = await sb.from("msg_listes").select("id,nom,membres").order("nom");
    if (q.error) { if (absent(q.error)) return c.replaceChildren(h("p", { class: "msg-vide" }, "Cette fonction n’est pas encore activée.")); throw q.error; }
    const listes = q.data || [], choisis = new Set(), MAXI = 60; let cle = nouvelleCle(), liste = null;
    const gens = Object.values(S.profils).filter(x => x.user_id !== S.moi).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const filtre = h("input", { type: "search", class: "msg-cherche", placeholder: "Chercher (nom, Étudiant, 2e année…)", "aria-label": "Chercher une personne", oninput: () => montrer() });
    const boite = h("div", { class: "msg-dif" }), nb = h("b", { role: "status", id: "msgDifNb" }), mes = h("div", { class: "msg-difl" });
    const quoi = x => [x.role, x.annee && x.role === ROLES.etudiant ? x.annee + "e année" : ""].filter(Boolean).join(" · ");
    const vus = () => { const v = sansAccent(filtre.value.trim()); return gens.filter(x => !v || sansAccent(x.nom + " " + quoi(x)).includes(v)); };
    const compter = () => { nb.textContent = choisis.size + (choisis.size > 1 ? " personnes choisies" : " personne choisie") + (choisis.size > MAXI ? " : " + MAXI + " au plus" : ""); envoi.textContent = choisis.size > 1 ? "Envoyer à " + choisis.size + " personnes" : "Envoyer"; };
    const montrer = () => { boite.replaceChildren(...vus().map(x => h("label", {}, h("input", { type: "checkbox", value: x.user_id, checked: choisis.has(x.user_id), onchange: e => { e.target.checked ? choisis.add(x.user_id) : choisis.delete(x.user_id); compter(); } }), h("span", {}, x.nom, h("small", {}, quoi(x)))))); compter(); };
    const texte = h("textarea", { id: "msgDifTxt", class: "border border-line rounded px-2 py-1 w-full", rows: "4", maxlength: "2000", placeholder: "Votre message", "aria-label": "Votre message", oninput: () => { cle = nouvelleCle(); } });
    const garder = h("button", { type: "button", class: "btn btn-sm", id: "msgDifGarder", onclick: async () => {
      if (!choisis.size || choisis.size > MAXI) return bad("Liste non gardée", "Choisissez de 1 à " + MAXI + " personnes.");
      const nom = (prompt("Nom de la liste (par exemple « Professeurs de 2e année »)", liste ? liste.nom : "") || "").trim().slice(0, 60); if (!nom) return;
      const x = await sb.from("msg_listes").upsert({ nom, membres: [...choisis], user_id: S.moi }, { onConflict: "user_id,nom" }); if (x.error) return bad("Liste non gardée", x.error);
      try { toast("Liste gardée", "« " + nom + " » : " + choisis.size + " personne(s)."); } catch { } panneauDiffusion();
    } }, "Garder cette liste");
    const envoi = h("button", { type: "button", class: "btn", id: "msgDifOk", onclick: async () => {
      const t = texte.value.trim(); if (!t) { texte.focus(); return; } if (!choisis.size || choisis.size > MAXI) return bad("Message non envoyé", "Choisissez de 1 à " + MAXI + " personnes.");
      if (!confirm("Envoyer ce message à " + choisis.size + " personne(s), chacune en privé ?")) return;
      envoi.disabled = true; const x = await sb.rpc("msg_diffuser", { p_membres: [...choisis], p_texte: t, p_cle: cle }).then(y => y, y => ({ error: y })); envoi.disabled = false;
      if (x.error) return absent(x.error) ? pasEncore() : bad("Message non envoyé", coupure(x.error) ? "Pas de réseau. Touchez de nouveau « Envoyer » : personne ne le recevra deux fois." : x.error);
      const l = x.data || [], ok = l.filter(y => y.message_id), non = l.filter(y => !y.message_id);
      (async () => { for (const y of ok) try { await sb.functions.invoke("inviter", { body: { action: "msg_push", id: y.message_id } }); } catch { } })();
      c.replaceChildren(h("p", { class: "msg-vide" }, "✅ Envoyé à " + ok.length + (ok.length > 1 ? " personnes." : " personne.") + " Les réponses arrivent dans vos discussions privées."), non.length ? h("p", { class: "msg-vide" }, "Pas reçu : " + non.map(y => nomDe(y.user_id)).join(", ") + ".") : "", h("p", { class: "msg-vide" }, h("button", { type: "button", class: "btn btn-sm", onclick: () => panneauDiffusion() }, "Autre message")));
      await charger(); dessinerListe();
    } });
    const tous = h("button", { type: "button", class: "btn btn-sm", id: "msgDifTous", onclick: () => { const v = vus(), t = v.every(x => choisis.has(x.user_id)); v.forEach(x => t ? choisis.delete(x.user_id) : choisis.add(x.user_id)); montrer(); } }, "Cocher ou décocher les noms affichés");
    remplir(mes, ...listes.map(x => h("span", {}, h("button", { type: "button", onclick: () => { liste = x; choisis.clear(); x.membres.filter(u => S.profils[u] && u !== S.moi).forEach(u => choisis.add(u)); montrer(); } }, x.nom + " (" + x.membres.length + ")"),
      h("button", { type: "button", "aria-label": "Effacer la liste " + x.nom, onclick: async () => { if (!confirm("Effacer la liste « " + x.nom + " » ? Les messages déjà envoyés restent.")) return; const y = await sb.from("msg_listes").delete().eq("id", x.id); if (y.error) return bad("Liste non effacée", y.error); panneauDiffusion(); } }, "✕"))));
    montrer();
    remplir(c, h("div", { class: "msg-difp" }, h("p", {}, "Chacun reçoit le message dans sa discussion privée avec vous et ne voit pas les autres destinataires."), listes.length ? h("b", {}, "Mes listes") : null, listes.length ? mes : null,
      filtre, boite, h("div", { class: "flex flex-wrap gap-2 items-center" }, tous, garder), nb, texte, envoi));
  });
  function menuTete(s) {
    const v = document.getElementById("msgMenuD"), x = S.rang[s.id] || {}, u = s.kind === "prive" ? autrePrive(s) : null, t = u && S.profils[u] && S.profils[u].type;
    const e = (txt, f) => h("button", { type: "button", onclick: () => { const m = document.getElementById("msgMenuD"); if (m) m.open = false; f(); } }, txt);
    const n = S.plus ? h("details", { class: "msg-menu", id: "msgMenuD" }, h("summary", { "aria-label": "Options de la discussion", title: "Options de la discussion" }, "⋮"), h("div", {},
      e("🔎 Chercher dans la discussion", () => chercherIci(s)), e("🖼 Photos et documents", () => panneauMedias(s)), s.kind === "salon" ? null : e(s.kind === "groupe" ? "👥 Infos du groupe" : "👤 Infos", () => infos(s)), peutPhoto(s) ? e(s.kind === "groupe" ? "📷 Photo du groupe" : "📷 Photo du salon", () => formPhoto(s)) : null,
      s.cle === "annonces" ? null : e(x.epingle ? "📌 Ne plus épingler" : "📌 Épingler la discussion", () => ranger(s, "epingle")), s.cle === "annonces" ? null : e(x.archive ? "📦 Sortir des archives" : "📦 Archiver la discussion", () => ranger(s, "archive")),
      s.kind === "salon" && s.cle !== "annonces" && S.suivis ? e(S.suivis.has(s.id) ? "🔕 Ne plus me prévenir" : "🔔 Me prévenir (sans son)", () => suivre(s)) : null,
      sonne(s) ? e(S.sourdine.has(s.id) ? "🔔 Rétablir les notifications" : "🔕 Mettre en sourdine", () => S.v374 && !S.sourdine.has(s.id) ? choixSourdine(s) : basculerSourdine(s).then(() => menuTete(s))) : null,
      e("⭐ Messages importants", panneauImportants), t === "etudiant" || t === "master" ? e(S.bloq.has(u) ? "Débloquer cette personne" : "🚫 Bloquer cette personne", () => bloquer(s)) : null, S.v374 && u ? e("🗑 Supprimer pour moi", () => supprimerPourMoi(s)) : null)) : h("span", { id: "msgMenuD", hidden: true });
    if (v) v.replaceWith(n); return n;
  }
  /* @mentions : proposer les noms dans les groupes et les salons */
  function mentions(ta) {
    const B = document.getElementById("msgAt"), s = S.cur; if (!B || !s || s.kind === "prive") return;
    const m = /(?:^|\s)@([^\s@]{0,20})$/.exec(ta.value.slice(0, ta.selectionStart)), v = m && sansAccent(m[1]);
    const dans = s.kind === "groupe" ? new Set(S.membres.filter(x => x.salon_id === s.id).map(x => x.user_id)) : null;
    const l = m ? Object.values(S.profils).filter(x => x.user_id !== S.moi && (!dans || dans.has(x.user_id)) && sansAccent(x.nom).split(/\s+/).some(y => y.startsWith(v))).slice(0, 5) : [];
    B.hidden = !l.length;
    B.replaceChildren(...l.map(x => h("button", { type: "button", onclick: () => { const i = ta.selectionStart - m[1].length - 1; ta.setRangeText("@" + x.nom + " ", i, ta.selectionStart, "end"); B.hidden = true; ta.focus(); } }, x.nom)));
  }
  /* v1135 : une adresse web se touche ; son titre, lu une seule fois par « inviter », s’affiche sous le message */
  const LIEN = /\bhttps?:\/\/[^\s<>"«»]+/gi, propre = u => { u = u.replace(/[.,;:!?…'’]+$/, ""); while (/\)$/.test(u) && u.split(")").length > u.split("(").length) u = u.slice(0, -1); return u; };
  const liensDe = t => (String(t || "").match(LIEN) || []).map(propre).filter(u => { try { return !!new URL(u).hostname; } catch { return false; } });
  const lienVers = (u, ...k) => h("a", { href: u, target: "_blank", rel: "noopener noreferrer", onclick: e => e.stopPropagation() }, ...k);
  function avecLiens(t) {
    const l = liensDe(t); if (!l.length) return [t]; const s = []; let i = 0;
    l.forEach(u => { const k = t.indexOf(u, i); if (k < 0) return; if (k > i) s.push(t.slice(i, k)); s.push(lienVers(u, u)); i = k + u.length; });
    if (i < t.length) s.push(t.slice(i)); return s;
  }
  const hoteDe = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
  function blocLien(m) {
    const u = liensDe(m.texte)[0], a = u && S.apercus[u]; if (!a || !a.titre) return null;
    return h("a", { href: u, class: "msg-lien", target: "_blank", rel: "noopener noreferrer", onclick: e => e.stopPropagation() }, h("b", {}, a.titre), h("small", {}, a.site && sansAccent(a.site) !== sansAccent(hoteDe(u)) ? a.site + " · " + hoteDe(u) : hoteDe(u)));
  }
  async function chercherApercus() {
    if (!S.apercus.__lu) { Object.defineProperty(S.apercus, "__lu", { value: 1 }); if (!prete()) try { Object.assign(S.apercus, JSON.parse(localStorage.getItem("gstf-msg-liens") || "{}")); } catch { } }
    if (navigator.onLine === false || S.sansApercus || S.apercusEn) return;
    const l = [], s = S.cur; S.msgs.forEach(m => { const u = !m.supprime && m.id && liensDe(m.texte)[0]; if (u && u.length <= 600 && /^https:/i.test(u) && !S.apercus[u] && !S.apercusVus.has(u) && !l.some(x => x.u === u)) l.push({ u, m }); });
    if (!l.length) return;
    S.apercusEn = 1; let neuf = 0; const lot = l.slice(-40);
    try {
      const x = await sb.rpc("msg_apercus_lire", { p_urls: lot.map(y => y.u) });
      if (x.error || !Array.isArray(x.data)) { if (x.error && !coupure(x.error)) S.sansApercus = 1; return; }
      x.data.forEach(y => { S.apercus[y.url] = { titre: y.titre, site: y.site }; neuf++; });
      for (const y of lot.filter(z => !S.apercus[z.u])) {
        S.apercusVus.add(y.u);
        if (y.m.user_id === S.moi && Date.now() - new Date(y.m.cree_le) < 6e5) {   /* l’auteur fait lire la page ; les autres relisent la réponse */
          const q = await sb.functions.invoke("inviter", { body: { action: "msg_apercu", url: y.u } }).catch(() => null);
          if (q && q.data && q.data.titre) { S.apercus[y.u] = { titre: String(q.data.titre), site: String(q.data.site || "") }; neuf++; }
        } else if (Date.now() - new Date(y.m.cree_le) < 6e4) setTimeout(() => { S.apercusVus.delete(y.u); if (S.cur === s) chercherApercus(); }, 9000);
      }
      if (neuf && !prete()) try { localStorage.setItem("gstf-msg-liens", JSON.stringify(Object.fromEntries(Object.entries(S.apercus).slice(-150)))); } catch { }
    } catch { } finally { S.apercusEn = 0; if (neuf && S.cur === s) dessinerFlux(false); }
  }
  function avecMentions(t) {
    if (!t.includes("@") || !S.cur || S.cur.kind === "prive") return avecLiens(t);
    const noms = Object.values(S.profils).filter(x => t.includes("@" + x.nom)).sort((a, b) => b.nom.length - a.nom.length); if (!noms.length) return avecLiens(t);
    const re = new RegExp("(@(?:" + noms.map(x => x.nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + "))"), moi = "@" + nomDe(S.moi);
    return t.split(new RegExp(re.source, "g")).flatMap(x => x[0] === "@" && noms.some(y => "@" + y.nom === x) ? h("b", { class: "msg-at" + (x === moi ? " moi" : "") }, x) : avecLiens(x));
  }
  function reglerRoles(p) {
    S.juge = ["prefet", "recteur"].some(r => r === p.role || (Array.isArray(p.roles) && p.roles.includes(r)));
    S.admin = ADMIN.some(r => r === p.role || (Array.isArray(p.roles) && p.roles.includes(r)));
    S.ens = p.type === "enseignant"; S.etu = p.type === "etudiant" || p.type === "master";
    S.peutUrgent = S.admin || S.ens;
    S.gere = S.admin || p.role === "educateur" || (Array.isArray(p.roles) && p.roles.includes("educateur"));   /* v1071 : offices et tours de service */
  }
  function ecoutes() {
    if (S.ecoute) return; S.ecoute = 1;
    addEventListener("online", () => { if (S.horsLigne) { S.horsLigne = 0; rendre(); return; } viderAttente().then(viderFichiers, () => { }); majReseau(); rattraper(); });
    let cacheLe = 0;
    document.addEventListener("visibilitychange", () => {   /* v1114 : écran rallumé : on marque lu ce qui est affiché, et on rattrape après une vraie absence */
      if (document.hidden) { cacheLe = Date.now(); return; }
      if (sousLesYeux()) { marquerLu(); dessinerListe(); }
      if (cacheLe && Date.now() - cacheLe > 20000) rattraper();
    });
    addEventListener("offline", majReseau);
  }

  /* v1072 : copie de la messagerie sur le téléphone, pour la relire sans réseau (jamais sur un appareil prêté). */
  const prete = () => { try { return typeof PAS_A_MOI === "function" && !!PAS_A_MOI(); } catch { return false; } };
  function lireCache() { try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); return c && c.u === S.moi ? c : null; } catch { return null; } }
  function garderCache(maj) {
    if (prete() || !S.moi) return;
    const c = Object.assign(lireCache() || { u: S.moi, msgs: {}, ordre: [] }, maj, { u: S.moi, t: Date.now() });
    try { localStorage.setItem(CACHE, JSON.stringify(c)); }
    catch { try { c.msgs = {}; c.ordre = []; localStorage.setItem(CACHE, JSON.stringify(c)); } catch { } }
  }
  function garderMsgs(id, msgs) {
    const c = lireCache(); if (!c) return;
    c.ordre = [id].concat((c.ordre || []).filter(x => x !== id)).slice(0, 12);
    const m = {}; c.ordre.forEach(x => { if (x === id) m[x] = msgs.slice(-40); else if (c.msgs && c.msgs[x]) m[x] = c.msgs[x]; });
    garderCache({ msgs: m, ordre: c.ordre });
  }
  /* v1104 : une notification touchée ouvre la bonne discussion (#messagerie=<discussion>) */
  function allerSalon(id) {
    if (id) window.GSTF_SALON = id;
    const v = window.GSTF_SALON; if (!v || !document.getElementById("msgChat")) return false;
    if (String(v) === SIGNAL_LIEN) { window.GSTF_SALON = null; if (S.juge) panneauSignalements(); return true; }
    const s = S.salons.find(x => String(x.id) === String(v)); if (!s) return false;
    window.GSTF_SALON = null; if (!S.cur || S.cur.id !== s.id) ouvrirSalon(s); return true;
  }
  function depuisCache(racine, p, vite) {
    const c = lireCache(); if (!c || !c.base) return false;
    reglerRoles(p); S.horsLigne = vite ? 0 : 1; S.cur = null; poserBase(c.base);
    racine.replaceChildren(cadre());
    dessinerListe(); chatVide(); if (!vite) { ecoutes(); majReseau(); }
    return true;
  }
  try { if (typeof sb !== "undefined" && sb) sb.auth.onAuthStateChange(e => { if (e === "SIGNED_OUT") try { localStorage.removeItem(CACHE); localStorage.removeItem("gstf-msg-photos"); S.fich = []; try { caches.open("gstf-vie").then(c => c.delete("/__moi.json")).catch(() => { }); } catch { } if (window.indexedDB) indexedDB.deleteDatabase("gstf-msg-fichiers"); } catch { } }); } catch { }

  /* Annuaire (msg_annuaire : tous les comptes reconnus), statuts (msg_profils), non lus et dernier message (msg_non_lus). */
  async function charger() {
    const [a, b, c, d, e, f] = await Promise.all([
      sb.from("msg_salons").select("*").order("cree_le"),
      sb.from("msg_membres").select("salon_id,user_id"),
      sb.rpc("msg_annuaire"),
      sb.from("msg_profils").select("user_id,statut"),
      sb.rpc("msg_non_lus"),
      sb.from("msg_sourdine").select("salon_id").then(x => x, () => ({ data: [] }))]);
    const ko = [a, b, c, d, e].find(x => x.error);
    if (ko) { if (coupure(ko.error) && S.salons.length) return; bad("Serasera", ko.error); }
    const base = { salons: a.data || [], membres: b.data || [], annuaire: c.data || [], statuts: d.data || [], nonlus: e.data || [],
      sourdine: ((f && !f.error && f.data) || []).map(x => x.salon_id) };
    poserBase(base);
    if (!ko) garderCache({ base });
  }
  function poserBase(x) {
    S.sourdine = new Set(x.sourdine || []);
    try { const an = (x.salons || []).filter(s => s.cle === "annonces").map(s => String(s.id)); if (window.caches && an.length) caches.open("gstf-vie").then(c => c.put("/__annonces.json", new Response(JSON.stringify(an), { headers: { "content-type": "application/json" } }))).catch(() => { }); } catch { }   /* v1113 : sw.js : une annonce sonne aussi la nuit */
    S.salons = x.salons || []; S.membres = x.membres || [];
    S.profils = {}; (x.annuaire || []).forEach(y => S.profils[y.user_id] = { user_id: y.user_id, nom: y.nom || "Membre", role: ROLES[y.role] || ROLES[y.type] || "", annee: y.annee, type: y.type });
    S.statuts = {}; (x.statuts || []).forEach(y => { if (y.statut) S.statuts[y.user_id] = y.statut; });
    S.nl = {}; S.dernier = {}; (x.nonlus || []).forEach(y => { S.nl[y.salon_id] = y.non_lus || 0; if (y.dernier) S.dernier[y.salon_id] = y.dernier; });
  }

  /* ───── Liste ───── */
  /* v1108 : replaceChildren écrit « null » pour un bouton absent ; remplir l’ignore */
  const remplir = (el, ...k) => el.replaceChildren(...k.filter(x => x != null));
  const nomDe = id => (S.profils[id] && S.profils[id].nom) || "Membre";
  const initiale = t => (String(t || "?").trim()[0] || "?").toUpperCase();
  function autrePrive(s) { const m = S.membres.find(x => x.salon_id === s.id && x.user_id !== S.moi); return m ? m.user_id : null; }
  const titreDe = s => s.kind === "prive" ? nomDe(autrePrive(s)) : s.nom;
  /* v1114 : une discussion n’est « lue » que si elle est vraiment sous les yeux (écran allumé, GSTF au premier plan, onglet Serasera affiché) */
  const sousLesYeux = () => { const F = document.getElementById("msgFlux"); return !!S.cur && !document.hidden && !!F && F.getClientRects().length > 0; };
  const nonLus = s => (S.cur && S.cur.id === s.id && sousLesYeux()) || cachee(s) ? 0 : (S.nl[s.id] || ((S.rang[s.id] || {}).non_lu ? 1 : 0));   /* v1157 : marquée non lue à la main : 1 */
  const APPEL_MANQUE = /^(📞|🎥) Appel (vidéo|vocal) · sans réponse$/;
  const enAbsence = s => { const m = S.dernier[s.id]; return !!(m && m.user_id !== S.moi && !m.supprime && nonLus(s) && APPEL_MANQUE.test(m.texte || "")); };   /* v1112 */
  function apercu(s) {
    const m = S.dernier[s.id];
    if (enAbsence(s)) return "📵 Appel " + (/vidéo/.test(m.texte) ? "vidéo" : "vocal") + " en absence";
    if (!m) return s.kind === "salon" ? "" : "Aucun message";
    const t = m.supprime ? "🚫 Message supprimé" : m.sondage && !m.texte ? "📊 " + (m.sondage.question || "Sondage") : (m.texte || (m.fichier ? (/^audio/.test(m.fichier.type) ? "🎤 Message vocal" : /^image/.test(m.fichier.type) ? "📷 Photo" : "📎 " + m.fichier.nom) : ""));
    return (m.user_id === S.moi ? "Vous : " : (s.kind === "prive" ? "" : nomDe(m.user_id) + " : ")) + t;
  }
  const COULEURS = [["#e4ecf9", "#1d4e9e"], ["#f7ebcc", "#6d5006"], ["#dff0e6", "#1c613c"], ["#f6e1e4", "#8a2c46"], ["#e9e4f7", "#51408f"]];
  const rond = (cle, texte, photo) => { let n = 0; for (const c of String(cle)) n = (n * 31 + c.charCodeAt(0)) >>> 0; const k = COULEURS[n % COULEURS.length];
    return h("div", { class: "msg-av", style: "background:" + k[0] + ";color:" + k[1] }, texte, photo ? h("img", { src: photo, alt: "", loading: "lazy", onerror: e => e.target.remove() }) : null); };
  const initiales = t => { const m = String(t || "?").trim().split(/\s+/); return (initiale(m[0]) + (m.length > 1 ? initiale(m[m.length - 1]) : "")); };
  /* v1129 : couleur franche, toujours la même, pour chaque groupe et salon ; couleur claire ou photo pour une personne */
  const FORTES = ["#6b3fa0", "#17767a", "#2f7a4a", "#1d4e9e", "#8c2a34", "#9a4f0c", "#0f6a8a", "#7a3b78"];
  const rondDe = s => {
    if (s.kind === "prive") return rond(s.id, initiales(titreDe(s)), S.photoUrl[S.photos[autrePrive(s)]]);
    let n = 0; for (const c of String(s.id)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    const an = /^\s*(\d+(?:re|e|è?me)?)/i.exec(s.nom || "");
    return h("div", { class: "msg-av", style: "color:#fff;background:" + (s.cle === "annonces" ? "#8c6a12" : FORTES[n % FORTES.length]) }, s.cle === "annonces" ? ico("annonce") : s.kind === "salon" ? "#" : an ? an[1] : initiales(s.nom),
      s.photo && S.photoUrl[s.photo] ? h("img", { src: S.photoUrl[s.photo], alt: "", loading: "lazy", onerror: e => e.target.remove() }) : null);
  };
  /* v1129 : petits dessins (texte fixe, jamais une donnée) */
  const DESSINS = { loupe: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', crayon: '<path d="M4 20l1-4.5L16.500 4a2 2 0 0 1 3 3L8 18.800z"/><path d="M14.500 6l3 3"/>',
    annonce: '<path d="M4 10v4h3l9 4.500v-13L7 10z"/><path d="M8 14l1.500 5H12"/><path d="M19 9.500a4 4 0 0 1 0 5"/>',
    /* v1134 : barre d’écriture */
    sourire: '<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500a4.500 4.500 0 0 0 7 0M9 9.500v.01M15 9.500v.01"/>', clavier: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6.500 10v.01M10 10v.01M14 10v.01M17.500 10v.01M8 14.500h8"/>',
    trombone: '<path d="M20 11.500l-8 8a5 5 0 0 1-7-7l8.500-8.500a3.300 3.300 0 0 1 4.700 4.700l-8.400 8.400a1.700 1.700 0 0 1-2.400-2.400l7.600-7.600"/>',
    camera: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 20 19H4a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 4 8z"/><circle cx="12" cy="13" r="3.300"/>',
    telephone: '<path d="M6.500 3.500h3l1.500 4.500-2 1.500a12 12 0 0 0 5.500 5.500l1.500-2 4.500 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>', video: '<rect x="2.500" y="6" width="13" height="12" rx="2.500"/><path d="M15.500 10.500l6-3.500v10l-6-3.500z"/>',
    micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>' };
  const EMOS = "😀 😃 😄 😁 😆 😅 😂 🤣 😊 🙂 😉 😍 🥰 😘 😇 🤗 🤔 😮 😲 😢 😭 🥹 😔 😟 😴 🤒 😷 😎 🥳 😬 😳 😡 👍 👎 👌 👏 🙌 🙏 🤝 💪 👋 ✌️ 👉 👀 ❤️ 💙 💚 💛 🤍 💔 ⭐ ✨ 🔥 🎉 🎂 🎁 ✅ ❌ ❗ ❓ ✝️ ⛪ 🕊️ 📖 🕯️ 🌹 🌸 🌿 ☀️ 🌧️ 🌙 ⏰ 🍚 ☕ ⚽ 🎵 📚 ✏️ 🚌 🏠".split(" ");
  function ico(n) { const e = h("span", { class: "msg-svg", "aria-hidden": "true" }); e.innerHTML = '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + DESSINS[n] + "</svg>"; return e; }
  /* v1129 : haut de la liste : la maison, la devise, un bonjour et le nombre de nouveaux messages */
  function bonjour() {
    const p = (typeof state !== "undefined" && state && state.profil) || {}, nom = S.moi ? String(nomDe(S.moi) || "") : "", prenom = String(p.prenoms || "").trim().split(/\s+/)[0];
    const qui = /^Mgr\b/.test(nom) ? "Monseigneur" : /^P\.?\s/.test(nom) ? "mon Père" : prenom, soir = new Date().getHours(); 
    return (soir >= 18 || soir < 4 ? "Bonsoir" : "Bonjour") + (qui ? ", " + qui : "") + ".";
  }
  const nouveaux = () => S.salons.reduce((t, s) => t + (S.sourdine.has(s.id) || (S.rang[s.id] || {}).archive ? 0 : nonLus(s)), 0);
  /* v1131 : une petite animation dans la photo du haut seulement, au choix de chacun (⋮ › « ✨ Animation du haut ») ; sans choix, selon la saison : neige (Avent et temps de Noël), pluie quand il pleut vraiment au Séminaire (v1132),
     pétales de jacaranda (octobre et novembre) ; jamais pendant le Carême. Rien à télécharger. Elle dure 20 secondes, au plus une fois toutes les 10 minutes.
     Jamais si le téléphone demande moins d’animations ou économise les données. */
  function saison(t) {
    const J = 864e5, n = new Date((t || Date.now()) + 108e5), a = n.getUTCFullYear(), x = Date.UTC(a, n.getUTCMonth(), n.getUTCDate());   // jour à Madagascar
    const q = a % 19, b = Math.floor(a / 100), c = a % 100, d = (19 * q + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, f = Math.floor((q + 11 * d + 22 * e) / 451), k = d + e - 7 * f + 114;
    const paques = Date.UTC(a, Math.floor(k / 31) - 1, k % 31 + 1), dim = y => new Date(y).getUTCDay();
    if (x >= paques - 46 * J && x < paques) return "careme";                                     // des Cendres au Samedi saint
    const noel = Date.UTC(a, 11, 25), avent = noel - ((dim(noel) || 7) + 21) * J;            // quatrième dimanche avant Noël
    const deux = Date.UTC(a, 0, 2), epi = deux + (7 - dim(deux)) % 7 * J, bapteme = epi + (new Date(epi).getUTCDate() > 6 ? 1 : 7) * J;   // Épiphanie : dimanche du 2 au 8
    if (x >= avent || x <= bapteme) return "neige";
    return x >= Date.UTC(a, 9, 1) ? "petales" : "";
  }
  /* v1135 : couleur des discussions, gardée sur ce téléphone. [bandeau, mes messages, leur texte] puis, si le clair est trop vif la nuit, la même chose en mode sombre */
  const TEINTE = "gstf-msg-teinte", TEINTES = { clair: ["#13295c", "#cfe0fa", "#14264d", "#27437c", "#ffffff"], marine: ["#13295c", "#1d4e9e", "#ffffff"], verte: ["#12463a", "#1f6b55", "#ffffff"], bordeaux: ["#54182a", "#842c42", "#ffffff"], violette: ["#352358", "#5b3f90", "#ffffff"],
    rouge: ["#7a1717", "#a32626", "#ffffff"], blanche: ["#7a5a12", "#fbf0cf", "#3d2f0a", "#5e4a1c", "#ffffff"], rose: ["#8a3558", "#f7d3e0", "#4a1a30", "#6e3049", "#ffffff"], vatican: ["#7d5f00", "#ffe07a", "#3a2e00", "#6b5710", "#ffffff"] };
  const CHOIX_T = [["", "Bleu clair", "Reposant pour les yeux", "clair"], ["liturgie", "⛪ Couleur liturgique du jour", "", ""], ["vatican", "Jaune et blanc du Vatican", "", "vatican"], ["marine", "Bleu GSTF", "La couleur d’avant", "marine"], ["verte", "Vert", "", "verte"], ["bordeaux", "Bordeaux", "", "bordeaux"], ["violette", "Violet", "", "violette"]];
  const teinteChoisie = () => { let k = ""; try { k = localStorage.getItem(TEINTE) || ""; } catch { } return CHOIX_T.some(x => x[0] === k) ? k : ""; };
  const jourMg = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10);
  const liturgie = () => { try { const x = typeof liturgieDuJour === "function" ? liturgieDuJour(jourMg()) : null; return x && TEINTES[x.couleur] ? x : null; } catch { return null; } };
  const teinteDe = k => k === "liturgie" ? (liturgie() || { couleur: "clair" }).couleur : k || "clair";
  function teinter(W, k) {
    W = W || document.getElementById("msgWrap"); if (!W) return; const c = teinteDe(k === undefined ? teinteChoisie() : k), t = TEINTES[c]; if (W.dataset.teinte === c) return;
    W.dataset.teinte = c; [["tete", t[0]], ["mc", t[1]], ["mct", t[2]], ["ms", t[3] || t[1]], ["mst", t[4] || t[2]]].forEach(([n, v]) => W.style.setProperty("--t-" + n, v));
  }
  const panneauTeinte = () => panneauPlus("🎨 Couleur des discussions", async c => {
    const L = liturgie(), nom = L ? (L.couleur === "blanche" ? "blanc" : L.couleur === "violette" ? "violet" : L.couleur === "verte" ? "vert" : L.couleur) : "";
    c.replaceChildren(h("p", { class: "msg-vide" }, "Votre choix est gardé sur ce téléphone et ne change rien pour les autres. Les messages urgents restent en rouge."),
      ...CHOIX_T.map(([k, t, d]) => { const e = h("span", { class: "msg-ech" }, "Bonjour"); teinter(e, k);
        return h("button", { type: "button", class: "msg-it" + (k === teinteChoisie() ? " on" : ""), "aria-pressed": String(k === teinteChoisie()), "data-choix": k || "clair", onclick: () => { try { k ? localStorage.setItem(TEINTE, k) : localStorage.removeItem(TEINTE); } catch { } teinter(); panneauTeinte(); } },
          e, h("div", { class: "msg-mi" }, h("b", {}, t), h("small", { style: "white-space:normal" }, k === "liturgie" ? "Elle suit le calendrier de l’Église." + (nom ? " Aujourd’hui : " + nom + "." : "") : d)), k === teinteChoisie() ? h("span", { "aria-hidden": "true" }, "✔") : null); }));
  });
  const CIEL = "gstf-msg-ciel", CIELS = [["", "🗓 Automatique", "Pluie quand il pleut vraiment au Séminaire, neige à Noël, pétales en octobre et novembre, rien pendant le Carême"], ["neige", "❄️ Neige", "Toute l’année"], ["pluie", "🌧 Pluie", "Toute l’année"], ["petales", "🌸 Pétales de jacaranda", "Toute l’année"], ["0", "🚫 Aucune", "La photo seule"]];
  /* v1132 : la vraie pluie au Séminaire. Service gratuit Open-Meteo (usage non commercial, source à citer) : seule la position du Séminaire est envoyée, jamais celle de la personne.
     Au plus une demande par demi-heure et par téléphone, gardée une heure ; sans réponse : pas de pluie, et rien d’autre ne change. */
  const METEO = "gstf-msg-meteo", meteoGardee = () => { try { const m = JSON.parse(localStorage.getItem(METEO)); return m && Math.abs(Date.now() - m.t) < 36e5 ? m : null; } catch { return null; } };
  async function meteo() {
    const m = meteoGardee(); if (m && Date.now() - m.t < 18e5) return m;
    if (navigator.onLine === false || Date.now() - (S.meteoEssai || 0) < 6e5) return m;
    S.meteoEssai = Date.now();
    const stop = new AbortController(), fin = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=-18.92&longitude=47.54&current=precipitation", { credentials: "omit", referrerPolicy: "no-referrer", signal: stop.signal });
      const mm = r.ok ? (await r.json()).current.precipitation : null; if (typeof mm !== "number") return m;
      const n = { t: Date.now(), pluie: mm >= .1 }; try { localStorage.setItem(METEO, JSON.stringify(n)); } catch { }
      return n;
    } catch { return m; } finally { clearTimeout(fin); }
  }
  const cielAuto = () => { const s = saison(), m = meteoGardee(); return s === "careme" ? "" : m && m.pluie ? "pluie" : s; };
  const cielChoisi = () => { try { const v = localStorage.getItem(CIEL) || ""; return CIELS.some(x => x[0] === v) ? v : ""; } catch { return ""; } };
  const panneauCiel = () => panneauPlus("✨ Animation du haut", async c => {
    c.replaceChildren(h("p", { class: "msg-vide" }, "Votre choix est gardé sur ce téléphone et ne change rien pour les autres. L’animation dure 20 secondes."),
      h("p", { class: "msg-vide", id: "msgMeteo" }, "Météo au Séminaire : " + (m => m ? (m.pluie ? "🌧 il pleut" : "pas de pluie") + " (vu à " + new Date(m.t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + ")" : "pas de réponse pour le moment")(await meteo()) + ". Estimation du service Open-Meteo : une petite averse peut lui échapper."),
      ...CIELS.map(([k, t, d]) => h("button", { type: "button", class: "msg-it" + (k === cielChoisi() ? " on" : ""), "aria-pressed": String(k === cielChoisi()), "data-ciel": k || "saison", onclick: () => {
        try { k ? localStorage.setItem(CIEL, k) : localStorage.removeItem(CIEL); } catch { }
        S.cielDebut = 0; const L = document.getElementById("msgList"); if (L) L.scrollTop = 0; dessinerListe(); if (document.querySelector(".msg-retour") && getComputedStyle(document.querySelector("#msgChat .msg-retour")).display !== "none") retour(); else panneauCiel(); } },
        h("div", { class: "msg-mi" }, h("b", {}, t + (k === cielChoisi() ? "  ✓" : "")), h("small", { style: "white-space:normal" }, d)))));
  });
  function ciel() {
    const v = cielChoisi(), k = v === "0" ? "" : v || cielAuto();
    try { if (matchMedia("(prefers-reduced-motion:reduce)").matches || (navigator.connection && navigator.connection.saveData)) return null; } catch { }
    if (!v && saison() !== "careme") meteo().then(() => {   // la réponse arrive après l’affichage : le ciel change tout seul
      if (cielChoisi() || cielAuto() === k || !document.querySelector(".msg-haut")) return;
      S.cielDebut = 0; poserCiel(); });
    if (!k) return null;
    if (!S.cielDebut || Date.now() - S.cielDebut > 6e5) S.cielDebut = Date.now();
    const passe = (Date.now() - S.cielDebut) / 1000; if (passe >= 20) return null;
    const E = h("div", { class: "msg-ciel " + k, "aria-hidden": "true" });
    if (k === "neige") {   /* v1135 : neige fine sur tout l’écran, qui se dépose en bas ; tout est dessiné ici, sans image */
      const n = h("div", {});
      for (let i = 0; i < 34; i++) {
        const g = n => { const x = Math.sin((i + 1) * n) * 43758.5453; return x - Math.floor(x); }, z = (i + g(12.9898)) / 34, d = 11 + 8 * g(78.233);
        n.append(h("i", { style: "left:" + (z * 98).toFixed(1) + "%;--t:" + (4 + i % 4) + "px;--r:" + (i * 47) % 180 + "deg;--v:" + (i % 2 ? 1 : -1) * (8 + i % 5 * 5) + "px;animation-duration:" + d.toFixed(2) + "s;animation-delay:-" + (passe + d * g(39.425)).toFixed(2) + "s" }));
      }
      const tas = h("span", { class: "tas", style: "animation-delay:-" + passe.toFixed(2) + "s" });
      tas.innerHTML = '<svg viewBox="0 0 400 34" preserveAspectRatio="none" width="100%" height="100%"><path class="f" d="M0 34V17C40 6 78 13 122 11S205 3 252 9s98-5 148 4v21z"/><path d="M0 34V25c52-9 96-2 148-5s92-6 142-1 76-4 110 2v13z"/></svg>';
      n.append(tas); E.append(n);
    } else for (let i = 0; i < (k === "petales" ? 16 : 24); i++) {
      const z = (i * .618034) % 1, w = (i * .381966 + .13) % 1, d = k === "pluie" ? .8 + .5 * w : 5.5 + 3.500 * w;
      E.append(h("i", { style: "left:" + (z * 98).toFixed(1) + "%;--t:" + (4 + i % 4) + "px;animation-duration:" + d.toFixed(2) + "s;animation-delay:-" + (passe + d * ((i * .7548777) % 1)).toFixed(2) + "s" }));
    }
    setTimeout(() => E.classList.add("fin"), (20 - passe) * 1000); setTimeout(() => E.remove(), (22 - passe) * 1000);
    return E;
  }
  /* la neige couvre toute la liste ; la pluie et les pétales restent dans la photo */
  function poserCiel() {
    const H = document.querySelector("#msgList .msg-haut") || document.querySelector(".msg-haut"), P = H && H.parentElement; if (!P) return;
    P.querySelectorAll(".msg-ciel").forEach(x => x.remove()); const E = ciel(); if (!E) return;
    if (!E.classList.contains("neige")) return H.prepend(E);
    const mesurer = () => { const v = Math.max(200, Math.min(P.clientHeight || innerHeight, innerHeight)) + "px"; E.style.setProperty("--H", v); D.style.setProperty("--H", v); };
    /* v1139 : les mêmes flocons, une fois derrière la liste et une fois dans la photo, derrière le titre ; en haut de liste, le bandeau du titre les laisse voir */
    const D = E.cloneNode(true), libre = () => H.classList.toggle("libre", P.scrollTop < 8); H.prepend(D); libre();
    if (!P.__libre) { P.__libre = 1; P.addEventListener("scroll", () => { const x = P.querySelector(".msg-haut"); if (x) x.classList.toggle("libre", P.scrollTop < 8); }, { passive: true }); }
    const suivre = setInterval(() => { if (!E.isConnected) { clearInterval(suivre); D.remove(); } else if (E.classList.contains("fin")) D.classList.add("fin"); }, 500);
    mesurer(); P.prepend(E); [100, 500, 1500].forEach(t => setTimeout(mesurer, t));   /* la barre du bas prend sa place un peu après */
  }
  function haut(...boutons) {
    const n = nouveaux(); Promise.resolve().then(poserCiel);
    return h("div", { class: "msg-haut" }, h("div", { class: "msg-tete" }, h("b", {}, "Serasera"), ...boutons),
      h("div", { class: "msg-devise" }, h("i", {}, "« Vous êtes tous frères »"), h("span", {}, bonjour() + (S.horsLigne ? "" : n ? " " + (n > 99 ? "99+" : n) + (n > 1 ? " nouveaux messages." : " nouveau message.") : " Tout est lu."))));
  }
  function heureListe(t) {
    const d = new Date(t), j = x => new Date(x).toDateString(), hier = new Date(); hier.setDate(hier.getDate() - 1);
    return j(d) === j(Date.now()) ? hm(t) : j(d) === j(hier) ? "Hier" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  }
  function ligne(s) {
    const n = nonLus(s), m = S.dernier[s.id], br = !(S.cur && S.cur.id === s.id) && (S.brouillons[s.id] || "").trim();
    return appuiLong(h("button", { type: "button", class: "msg-it" + (S.cur && S.cur.id === s.id ? " on" : "") + (n ? " neuf" : "") + (s.cle === "annonces" ? " ann" : ""), onclick: () => ouvrirSalon(s) }, rondDe(s),
      h("div", { class: "msg-mi" }, h("b", {}, titreDe(s)), h("small", enAbsence(s) ? { class: "msg-abs" } : {}, br ? "✏️ Brouillon : " + br : apercu(s))),
      h("div", { class: "msg-dr" + (n ? " neuf" : "") }, m && m.cree_le ? h("time", {}, heureListe(m.cree_le)) : null,
        h("span", {}, S.sourdine.has(s.id) ? "🔕" : s.cle === "annonces" || (S.rang[s.id] || {}).epingle ? "📌" : "", n ? h("span", { class: "msg-n" }, n > 99 ? "99+" : n) : null))), () => menuDiscussion(s));
  }
  /* v1101 : partage reçu d’une autre application (Facebook, WhatsApp, Chrome…) : on choisit la discussion, le texte y est déjà écrit */
  function partage() { try { const p = JSON.parse(localStorage.getItem("gstf-partage") || "null"); if (p && p.t && Date.now() - p.le < 18e5) return p.t; localStorage.removeItem("gstf-partage"); } catch { } return ""; }
  /* v1124 : dire clairement que les notifications ne sont pas activées. Fermé, le bandeau revient après 7 jours. */
  /* Mon nom, pour que la notification d’un salon ne sonne que si c’est moi qu’on cite (sw.js) */
  function direMoi() { try { if (!prete()) caches.open("gstf-vie").then(c => c.put("/__moi.json", new Response(JSON.stringify({ nom: nomDe(S.moi) })))).catch(() => { }); } catch { } }
  const PLUSTARD = "gstf-notif-plustard";
  const notifRemise = () => { try { return Date.now() - Number(localStorage.getItem(PLUSTARD) || 0) < 6048e5; } catch { return false; } };
  function verifierNotif() {
    if (typeof etatPush !== "function") return;
    etatPush().then(x => { if (x !== S.push) { S.push = x; dessinerListe(); } }, () => { });
  }
  function bandeauNotif() {
    if (S.horsLigne || prete() || notifRemise() || !["inactif", "refuse", "ios"].includes(S.push)) return null;
    const appli = /GSTF|; wv\)/.test(navigator.userAgent) || !!localStorage.getItem("gstf_fcm");
    return h("div", { class: "msg-prevenir", id: "msgPrevenir", role: "region", "aria-label": "Notifications" }, h("b", {}, "🔔 Ce téléphone ne vous prévient pas des nouveaux messages."),
      S.push === "refuse" ? h("p", {}, "Les notifications sont bloquées. Réglages du téléphone › Applications › " + (appli ? "GSTF (puis Chrome)" : "votre navigateur") + " › Notifications › Autoriser. Puis rouvrez GSTF.")
        : S.push === "ios" ? h("p", {}, "Sur iPhone : bouton Partager, puis « Sur l’écran d’accueil ». Ouvrez ensuite GSTF depuis l’écran d’accueil.") : null,
      h("div", {}, S.push === "inactif" ? h("button", { type: "button", class: "btn btn-sm", id: "msgActiver", onclick: async e => { const b = e.currentTarget; b.disabled = true; b.textContent = "Un instant…"; try { await activerNotifications(); } catch { } S.push = null; verifierNotif(); setTimeout(verifierNotif, 3000); } }, "Activer") : null,
        h("button", { type: "button", class: "msg-lupar", onclick: () => { try { localStorage.setItem(PLUSTARD, String(Date.now())); } catch { } dessinerListe(); } }, "Plus tard")));
  }
  /* v1124 : signalements à lire : à part, pour ne pas les confondre avec des messages */
  const bandeauSignal = () => S.juge && S.signal ? h("button", { type: "button", class: "msg-prevenir signal", id: "msgSignalBandeau", onclick: panneauSignalements }, "🚩 " + S.signal + (S.signal > 1 ? " signalements à lire" : " signalement à lire")) : null;
  /* v1125 : mes appels, lus dans les traces des discussions privées (aucune table de plus) */
  const APPEL = /^(📞 Appel vocal|🎥 Appel vidéo) · (.+)$/;
  async function chargerAppels() {
    const r = await sb.from("msg_messages").select("id,salon_id,user_id,texte,cree_le").eq("supprime", false).ilike("texte", "%Appel v%").order("cree_le", { ascending: false }).limit(100).then(x => x, e => ({ error: e }));
    if (S.tri !== "appels") return;
    if (r.error) S.appels = { err: coupure(r.error) ? "Pas de réseau : la liste des appels n’est pas disponible." : "Liste des appels indisponible. Réessayez." };
    else {
      const l = [];
      (r.data || []).sort((a, b) => new Date(b.cree_le) - new Date(a.cree_le)).forEach(m => {
        const x = APPEL.exec(m.texte || ""), s = x && S.salons.find(y => y.id === m.salon_id && y.kind === "prive"); if (!s || !visible(s, m)) return;
        const moi = m.user_id === S.moi, manque = !moi && x[2] === "sans réponse", jour = new Date(m.cree_le).toDateString(), a = l[l.length - 1];
        if (a && a.s === s && a.moi === moi && a.manque === manque && a.jour === jour) a.n++;
        else l.push({ s, moi, manque, jour, n: 1, video: /vidéo/.test(x[1]), detail: x[2], t: m.cree_le });
      });
      S.appels = { l };
    }
    dessinerListe();
  }
  function listeAppels() {
    if (!S.appels) return [h("p", { class: "msg-vide" }, "Chargement…")];
    if (S.appels.err) return [h("p", { class: "msg-vide" }, S.appels.err)];
    if (!S.appels.l.length) return [h("p", { class: "msg-vide" }, "Aucun appel. Pour appeler : ouvrez une discussion privée, puis 📞 ou 🎥.")];
    return S.appels.l.map(a => h("div", { class: "msg-it msg-appelit" },
      h("button", { type: "button", class: "ouvre", "aria-label": "Ouvrir la discussion avec " + titreDe(a.s), onclick: () => ouvrirSalon(a.s) }, rondDe(a.s),
        h("div", { class: "msg-mi" }, h("b", a.manque ? { class: "manque" } : {}, titreDe(a.s) + (a.n > 1 ? " (" + a.n + ")" : "")),
          h("small", {}, (a.moi ? "↗ " : a.manque ? "↙ Manqué · " : "↙ ") + heureListe(a.t) + (heureListe(a.t) === hm(a.t) ? "" : " " + hm(a.t)) + (a.n > 1 || a.manque ? "" : " · " + a.detail)))),
      h("button", { type: "button", class: "msg-ic", title: "Rappeler", "aria-label": (a.video ? "Appel vidéo à " : "Appel vocal à ") + titreDe(a.s), onclick: () => ouvrirSalon(a.s).then(() => { if (S.cur === a.s) appeler(a.s, a.video); }) }, a.video ? "🎥" : "📞")));
  }
  function bandeauPartage() {
    const t = partage(); if (!t) return null;
    return h("div", { class: "msg-partage", id: "msgPartage" }, h("b", {}, "📤 Choisissez la discussion où envoyer :"), h("small", {}, t.length > 140 ? t.slice(0, 140) + "…" : t),
      h("button", { type: "button", class: "btn btn-sm", onclick: () => { try { localStorage.removeItem("gstf-partage"); } catch { } dessinerListe(); } }, "✕ Annuler"));
  }
  const FILTRES = [["", "Toutes"], ["nl", "Non lues"], ["groupe", "Groupes"], ["salon", "Salons"], ["appels", "Appels"]];
  const lignePersonne = x => h("button", { type: "button", class: "msg-it msg-pers", onclick: () => { S.nouveau = false; S.filtre = ""; ecrireA(x.user_id); } },
    rond(x.user_id, initiales(x.nom)), h("div", { class: "msg-mi" }, h("b", {}, x.nom), h("small", {}, [x.role, x.annee && x.role === ROLES.etudiant ? x.annee + "e année" : "", S.statuts[x.user_id]].filter(Boolean).join(" · "))));
  function menuListe() {
    const e = (t, f, p) => h("button", Object.assign({ type: "button", onclick: () => { S.menu = false; const m = document.getElementById("msgMenu"); if (m) m.open = false; f(); } }, p || {}), t);
    return h("details", { class: "msg-menu", id: "msgMenu", open: !!S.menu, ontoggle: ev => { S.menu = ev.target.open; } }, h("summary", { "aria-label": "Autres fonctions", title: "Autres fonctions" }, "⋮"),
      h("div", {}, e("⛪ Offices", panneauOffices), e("🧹 Services", () => panneauServices(0)), e("🌙 Résumé", panneauResume),
        (S.ens || S.admin) ? e("📋 Demandes de permission", panneauPermissions, { "aria-label": "Demandes de permission" }) : null,
        S.ens || S.admin ? e("📣 Liste de diffusion", panneauDiffusion, { id: "msgDif" }) : null, S.horsLigne ? null : e("⏰ Messages programmés", panneauProgrammes, { id: "msgProgs" }),
        S.plus ? e("⭐ Messages importants", panneauImportants) : null, S.plus && S.juge ? e("🚩 Signalements" + (S.signal ? " (" + S.signal + ")" : ""), panneauSignalements, { id: "msgSignaux" }) : null,
        S.plus ? e(discret() ? "👁 Montrer que je suis en ligne" : "👁 Ne plus montrer que je suis en ligne", () => { try { discret() ? localStorage.removeItem("gstf-msg-discret") : localStorage.setItem("gstf-msg-discret", "1"); } catch { } dessinerListe(); if (S.cur) { sIci(S.cur); if (discret()) { const x = document.getElementById("msgSous"); if (x && S.cur.kind === "prive") x.textContent = ""; } } }, { title: "Si vous vous cachez, vous ne voyez pas non plus les autres" }) : null,
        e("🎵 Sonnerie des appels", panneauSonnerie, { id: "msgSon" }), e("🔧 Vérifier ce téléphone", panneauDiagnostic, { id: "msgDiag" }),
        S.admin ? e("🚦 Suspendre ou remettre les appels", basculerAppels, { id: "msgInter", title: "Interrupteur d’urgence : pour tout le monde (administration)" }) : null,
        e("🎨 Couleur des discussions", panneauTeinte, { id: "msgTeinte" }), e("✨ Animation du haut", panneauCiel, { id: "msgCiel" }), S.horsLigne ? null : e("🎂 Ma fête et mon anniversaire", () => { try { chargerMorceau("souhait").then(o => o && SOUHAIT.reglage()); } catch { } }, { id: "msgSouhait" }),
        S.horsLigne ? null : h("div", { class: "notif-zone text-sm" })));
  }
  const LARGE = matchMedia("(min-width:761px)"); try { LARGE.addEventListener("change", () => { if (S.moi && document.querySelector("#msgList .msg-haut")) dessinerListe(); }); } catch { }
  function dessinerListe() {
    const L = document.getElementById("msgList"); if (!L) return; teinter(); sourdinesFinies();
    const y0 = L.scrollTop, cherche = champCherche(dessinerListe);
    const btn = (t, titre, f, id) => h("button", { type: "button", class: "msg-ic", title: titre, "aria-label": titre, onclick: f, id }, t);
    const prevenir = S.horsLigne ? null : bandeauNotif();   /* v1129 : notifications en place : le réglage est dans ⋮ ; le bandeau ne reste que s’il y a quelque chose à activer */
    const large = LARGE.matches, neuve = () => h("button", { type: "button", id: "msgNouveau", class: large ? "msg-neuve" : "", title: "Nouvelle discussion", "aria-label": "Nouvelle discussion", onclick: () => { S.nouveau = true; S.filtre = ""; dessinerListe(); L.scrollTop = 0; } }, ico("crayon"));
    const chercher = h("div", { class: "msg-chl" + (S.loupe || S.filtre ? " vu" : "") }, cherche, btn("💬", "Chercher dans les messages", panneauRecherche), large ? neuve() : null);
    setTimeout(() => { try { if (typeof majBoutonsNotif === "function") majBoutonsNotif(); } catch { } }, 0);
    if (S.nouveau) {   /* « Nouvelle discussion » : créer un groupe ou choisir une personne */
      remplir(L, h("div", { class: "msg-tete" }, btn("←", "Revenir aux discussions", () => { S.nouveau = false; S.filtre = ""; dessinerListe(); }), h("b", {}, "Nouvelle discussion")), cherche,
        h("button", { type: "button", class: "msg-it", onclick: () => { S.nouveau = false; formGroupe(); } }, h("div", { class: "msg-av" }, "👥"), h("div", { class: "msg-mi" }, h("b", {}, "+ Nouveau groupe"))),
        h("div", { class: "msg-sec" }, h("span", {}, "Personnes")), ...personnes().map(lignePersonne));
      return;
    }
    const v = sansAccent(S.filtre.trim()), date = s => { const m = S.dernier[s.id]; return +new Date((m && m.cree_le) || s.cree_le || 0); };
    const vues = S.salons.filter(s => !cachee(s) && (!v || sansAccent(titreDe(s)).includes(v)) && (v || (S.tri === "archive") === !!(S.rang[s.id] || {}).archive) && (v || !S.tri || S.tri === "archive" || (S.tri === "nl" ? nonLus(s) > 0 : s.kind === S.tri)))
      .sort((a, b) => (b.cle === "annonces") - (a.cle === "annonces") || !!(S.rang[b.id] || {}).epingle - !!(S.rang[a.id] || {}).epingle || date(b) - date(a));
    const gens = v ? personnes() : [];
    remplir(L, haut(btn(ico("loupe"), "Rechercher", () => { S.loupe = !S.loupe; if (!S.loupe) S.filtre = ""; dessinerListe(); const c = document.querySelector("#msgList .msg-cherche"); if (S.loupe && c) { L.scrollTop = 0; c.focus(); } }, "msgLoupe"), menuListe()), chercher,
      h("div", { class: "msg-filtres" }, FILTRES.concat(S.tri === "archive" || Object.values(S.rang).some(x => x.archive) ? [["archive", "Archivées"]] : []).map(([k, t]) => h("button", { type: "button", "aria-pressed": String((S.tri || "") === k), onclick: () => { S.tri = k; if (k === "appels") { S.appels = null; chargerAppels(); } dessinerListe(); } }, t, k === "nl" && nouveaux() ? h("span", { class: "nb" }, " " + nouveaux()) : null))),
      S.horsLigne ? h("p", { class: "msg-hl" }, "Hors connexion : discussions gardées sur ce téléphone. Tout se met à jour au retour du réseau.") : prevenir, bandeauSignal(), bandeauPartage(), bandeauVie(),
      ...(S.tri === "appels" && !v ? listeAppels() : vues.map(ligne)), S.tri === "appels" && !v || vues.length || gens.length ? null : h("p", { class: "msg-vide" }, v ? "Personne et aucune discussion à ce nom." : S.tri === "nl" ? "Tout est lu." : "Aucune discussion ici."),
      gens.length ? h("div", { class: "msg-sec" }, h("span", {}, "Personnes")) : null, ...gens.map(lignePersonne),
      large ? null : h("div", { class: "msg-fab" }, neuve()));
    L.scrollTop = y0;
  }
  const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const personnes = () => Object.values(S.profils).filter(x => x.user_id !== S.moi && (!S.filtre || sansAccent(x.nom + " " + x.role).includes(sansAccent(S.filtre)))).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  function champCherche(apres) {
    const c = h("input", { type: "search", class: "msg-cherche", placeholder: "Rechercher", "aria-label": "Rechercher une discussion ou une personne", value: S.filtre });
    c.oninput = () => { S.filtre = c.value; apres(); const n = document.querySelector(".msg-cherche"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    return c;
  }
  function chatVide() { const C = document.getElementById("msgChat"); if (C) C.replaceChildren(h("p", { class: "msg-vide" }, "Choisissez une discussion.")); }

  async function ecrireA(uid) {
    const { data, error } = await sb.rpc("msg_ouvrir_prive", { autre: uid });
    if (error) return bad("Discussion non ouverte", error);
    await charger(); const s = S.salons.find(x => x.id === data); dessinerListe(); if (s) ouvrirSalon(s);
  }

  function formGroupe() {
    const C = document.getElementById("msgChat");
    const nom = h("input", { class: "border border-line rounded px-2 py-1 w-full", maxlength: "60", placeholder: "Nom du groupe (ex. 2e année)" });
    const cases = Object.values(S.profils).filter(x => x.user_id !== S.moi).sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map(x =>
      h("label", { class: "flex gap-2 items-center text-sm", "data-nom": sansAccent(x.nom + " " + x.role) }, h("input", { type: "checkbox", value: x.user_id }), x.nom + (x.role ? " · " + x.role : "")));
    const filtre = h("input", { type: "search", class: "border border-line rounded px-2 py-1 w-full mt-2", placeholder: "Filtrer (nom, Étudiant, Enseignant…)" });
    filtre.oninput = () => { const q = sansAccent(filtre.value); cases.forEach(l => { l.hidden = !!q && !l.dataset.nom.includes(q); }); };
    ouvrirVue();
    C.replaceChildren(h("div", { class: "p-4 overflow-auto" },
      h("button", { type: "button", class: "btn btn-sm msg-retour mb-2", onclick: retour }, "← Retour"),
      h("p", { class: "font-semibold mb-2" }, "Nouveau groupe"), nom,
      h("p", { class: "text-sm text-muted mt-3 mb-1" }, "Membres à ajouter :"), filtre, h("div", { style: "max-height:40vh;overflow:auto" }, cases),
      h("button", { type: "button", class: "btn mt-3", onclick: async () => {
        const n = nom.value.trim(); if (!n) { nom.focus(); return; }
        if (S.salons.some(x => x.kind === "groupe" && sansAccent(x.nom.trim()) === sansAccent(n)) && !confirm("Vous avez déjà un groupe « " + n + " ». En créer un deuxième ?")) return;
        const r = await sb.from("msg_salons").insert({ nom: n, kind: "groupe" }).select().single();
        if (r.error) return bad("Groupe non créé", r.error);
        const ids = [...C.querySelectorAll("input[type=checkbox]:checked")].map(i => ({ salon_id: r.data.id, user_id: i.value }));
        if (ids.length) { const m = await sb.from("msg_membres").insert(ids); if (m.error) bad("Membres non ajoutés", m.error); }
        await charger(); dessinerListe(); const s = S.salons.find(x => x.id === r.data.id); if (s) ouvrirSalon(s);
      } }, "Créer le groupe")));
  }
  /* v1090 : le bouton Retour du téléphone revient d’abord à la liste des discussions (avant : on quittait Serasera) */
  function ouvrirVue() {
    const W = document.getElementById("msgWrap"); if (!W) return;
    W.classList.add("ouvert");
    try { if (!(history.state && history.state.msgOuvert)) { if (typeof pousser === "function") pousser({ msgOuvert: 1 }); else history.pushState({ msgOuvert: 1 }, "", location.hash); } } catch { }
  }
  function fermerVue() { const W = document.getElementById("msgWrap"); if (W) W.classList.remove("ouvert"); garderBrouillon(); finIci(); S.cur = null; dessinerListe(); chatVide(); }
  function retour() { if (history.state && history.state.msgOuvert) history.back(); else fermerVue(); }
  addEventListener("popstate", () => { const W = document.getElementById("msgWrap"); if (W && W.classList.contains("ouvert") && !(history.state && history.state.msgOuvert)) fermerVue(); });

  /* ───── Discussion ───── */
  const PAGE = 100;
  const derniers = s => depuis(sb.from("msg_messages").select("*").eq("salon_id", s.id), s).order("cree_le", { ascending: false }).limit(PAGE);
  /* v1114 : « recents » (du plus récent au plus ancien) rejoint les messages déjà affichés, sans perdre les anciens ni ceux arrivés entre-temps.
     Un message déjà connu garde son objet (ses boutons restent justes). S’il manque des messages entre les deux, on repart des récents. */
  function fusionner(recents) {
    const connus = new Map(S.msgs.map(m => [m.id, m])), neufs = recents.slice().reverse().map(m => connus.has(m.id) ? Object.assign(connus.get(m.id), m) : m);
    if (!neufs.length) return;
    const ids = new Set(neufs.map(m => m.id)), debut = new Date(neufs[0].cree_le), fin = new Date(neufs[neufs.length - 1].cree_le);
    const touche = recents.length < PAGE || connus.has(neufs[0].id);
    const avant = touche ? S.msgs.filter(m => !ids.has(m.id) && new Date(m.cree_le) <= debut) : [];
    const apres = S.msgs.filter(m => !ids.has(m.id) && new Date(m.cree_le) > fin);
    if (!avant.length) S.anciens = recents.length >= PAGE;
    S.msgs = avant.concat(neufs, apres);
  }
  /* v1114 : remonter dans la discussion : 50 messages de plus à chaque fois, sans que la lecture ne saute */
  async function plusAnciens(n) {
    const s = S.cur, F = document.getElementById("msgFlux"); if (!s || !F || !S.anciens || S.chercheAnciens || !S.msgs.length) return false;
    S.chercheAnciens = 1; dessinerFlux(false);
    const nb = n || 50;
    let q; try { q = await depuis(sb.from("msg_messages").select("*").eq("salon_id", s.id), s).lt("cree_le", S.msgs[0].cree_le).order("cree_le", { ascending: false }).limit(nb); } catch (e) { q = { error: e }; }
    S.chercheAnciens = 0;
    if (S.cur !== s) return false;
    if (q.error) { dessinerFlux(false); bad("Anciens messages non chargés", coupure(q.error) ? "Pas de réseau : réessayez plus tard." : q.error); return false; }
    const l = q.data || [], ids = new Set(S.msgs.map(m => m.id));
    S.anciens = l.length >= nb;
    S.msgs = l.filter(m => !ids.has(m.id)).reverse().concat(S.msgs);
    await chargerExtras(); if (S.cur !== s) return false;
    const h0 = F.scrollHeight, y0 = F.scrollTop;
    await dessinerFlux(false); F.scrollTop = y0 + F.scrollHeight - h0;
    return true;
  }
  /* v1114 : la recherche mène au message lui-même (jusqu’à 1 500 messages en arrière) */
  async function allerAuMessage(x) {
    const s = S.cur, la = () => S.msgs.some(m => m.id === x.id);
    for (let i = 0; i < 5 && !la() && S.anciens && S.cur === s; i++) if (!await plusAnciens(300)) break;
    if (S.cur !== s) return;
    const b = document.querySelector('#msgFlux [data-id="' + x.id + '"]');
    if (!b) { if (!la()) try { toast("Message trop ancien", "Il n’a pas pu être affiché. Remontez dans la discussion pour le retrouver."); } catch { } return; }
    document.querySelectorAll(".msg-ici").forEach(x => x.classList.remove("msg-ici")); document.getElementById("msgFlux").__colle = false; b.scrollIntoView({ block: "center" }); b.classList.add("msg-ici"); setTimeout(() => b.classList.remove("msg-ici"), 2500);
  }
  /* v1117 : le texte commencé reste dans sa discussion (en mémoire seulement : rien n’est écrit sur le téléphone) */
  function garderBrouillon() { const t = document.getElementById("msgTxt"); if (t && S.cur) S.brouillons[S.cur.id] = S.edit ? "" : t.value; }
  async function ouvrirSalon(s, vers) {
    garderBrouillon(); finIci(); S.edit = null; S.nouveau = false;
    S.cur = s; S.rep = null; S.msgs = []; S.repere = null; S.anciens = false;
    const neufs = S.nl[s.id] || 0; S.chercheAnciens = 0;
    if ((S.rang[s.id] || {}).non_lu) { S.rang[s.id].non_lu = false; noterRang(s, { non_lu: false }).catch(() => { }); }
    ouvrirVue();
    const C = document.getElementById("msgChat");
    const peutEcrire = !s.ecriture_admin || S.admin;
    remplir(C,
      h("div", { class: "msg-head" }, h("button", { type: "button", class: "btn btn-sm msg-retour", onclick: retour, "aria-label": "Retour" }, "←"),
        rondDe(s),
        h("div", {}, h("b", {}, titreDe(s)), h("div", { class: "text-xs text-muted", id: "msgSous" }, s.kind === "groupe" ? (n => n + (n > 1 ? " membres" : " membre"))(S.membres.filter(x => x.salon_id === s.id).length) : "")),
        s.kind === "prive" ? h("button", { type: "button", class: "btn btn-sm", id: "msgAppelVoix", style: "margin-left:auto", title: "Appel vocal", "aria-label": "Appel vocal", onclick: () => appeler(s, false) }, ico("telephone")) : null,
        s.kind === "prive" ? h("button", { type: "button", class: "btn btn-sm", id: "msgAppelVideo", title: "Appel vidéo", "aria-label": "Appel vidéo", onclick: () => appeler(s, true) }, ico("video")) : null,
        s.kind === "groupe" ? h("button", { type: "button", class: "btn btn-sm", id: "msgGerer", style: "margin-left:auto", title: "Gérer le groupe", "aria-label": "Gérer le groupe", onclick: () => gererGroupe(s) }, "⚙") : null,
        s.kind === "groupe" && s.cree_par === S.moi ? h("button", { type: "button", class: "btn btn-sm", id: "msgAjout", title: "Ajouter des membres", "aria-label": "Ajouter des membres", onclick: () => formAjout(s) }, "👤+") : null,
        sonne(s) ? h("button", { type: "button", class: "btn btn-sm", id: "msgCloche", style: s.kind === "prive" || s.kind === "groupe" ? "" : "margin-left:auto", onclick: () => S.v374 && !S.sourdine.has(s.id) ? choixSourdine(s) : basculerSourdine(s),
          title: S.sourdine.has(s.id) ? "Discussion en sourdine : pas de notification" : "Notifications de cette discussion : activées", "aria-label": "Sourdine" }, S.sourdine.has(s.id) ? "🔕" : "🔔") : null, menuTete(s)),
      h("div", { class: "msg-hl", id: "msgHl", hidden: navigator.onLine !== false }, "Pas de réseau : vos messages et vos fichiers partiront dès le retour de la connexion."),
      h("div", { class: "msg-pin", id: "msgPin", hidden: true }),
      h("div", { class: "msg-flux", id: "msgFlux", onscroll: e => { const F = e.target; if (F.scrollHeight - F.scrollTop - F.clientHeight < 140) F.__colle = true; else if (F.scrollTop < F.__y - 2) F.__colle = false; F.__y = F.scrollTop; if (F.scrollTop < 60) plusAnciens(); } }, h("p", { class: "msg-vide" }, "Chargement…")),
      h("div", { class: "msg-bar", id: "msgBar", hidden: true }), h("div", { class: "msg-props", id: "msgAt", hidden: true }),
      s.kind === "prive" && S.bloq.has(autrePrive(s)) ? h("p", { class: "msg-vide" }, "Vous avez bloqué cette personne. ", h("button", { type: "button", class: "btn btn-sm", onclick: () => bloquer(s) }, "Débloquer")) : peutEcrire ? formulaire() : h("p", { class: "msg-vide" }, "Salon réservé à l’administration."));
    sIci(s);
    { const F = document.getElementById("msgFlux"); if (F) { glisser(F); suivreBas(F); } }
    { const ta = document.getElementById("msgTxt"); if (ta && S.brouillons[s.id]) ta.value = S.brouillons[s.id]; }
    { const t = peutEcrire && partage(), ta = document.getElementById("msgTxt");   // v1101 : texte partagé, prêt à envoyer (on peut le modifier)
      if (t && ta) { ta.value = t; try { localStorage.removeItem("gstf-partage"); } catch { } ta.dispatchEvent(new Event("input")); setTimeout(() => ta.focus(), 50); } }
    { const g = (((lireCache() || {}).msgs || {})[s.id] || []).filter(m => visible(s, m)); if (g && g.length) { S.msgs = g.slice(); S.reac = {}; S.votes = {}; S.vu = null; dessinerFlux(true); } }   /* v1104 : messages déjà connus, tout de suite */
    const { data, error } = await derniers(s);
    if (S.cur !== s) return;   /* une autre discussion a été ouverte entre-temps */
    if (error && !coupure(error)) return bad("Messages non chargés", error);
    if (!error) fusionner(data || []);   /* sans réseau : la copie gardée reste affichée */
    if (!error) garderMsgs(s.id, S.msgs);
    await chargerExtras();
    if (S.cur !== s) return;
    if (neufs && !vers) { const l = S.msgs.filter(m => m.user_id !== S.moi && !m.supprime); S.repere = l.length ? { id: l[Math.max(0, l.length - neufs)].id, n: Math.min(neufs, l.length) } : null; }   /* v1121 */
    await dessinerFlux(true); marquerLu();
    if (S.repere) { const r = document.getElementById("msgRepere"); if (r) { document.getElementById("msgFlux").__colle = false; r.scrollIntoView({ block: "center" }); } }
    if (innerWidth > 760) { const W = document.getElementById("msgWrap"); if (W) W.scrollIntoView({ block: "nearest" }); } dessinerListe();
    if (vers) await allerAuMessage(vers);
  }
  /* v1066 : réactions et votes des messages affichés ; « vu » de l’autre personne (discussions privées) */
  function luPar(m, moi) {
    if (!moi || m.supprime || !m.id || !S.cur || S.cur.kind === "prive" || !S.lus || S.lusDe !== S.cur.id) return null;
    const n = nbLus(m);
    return h("button", { type: "button", class: "msg-lupar", "aria-label": "Lu par " + n + " sur " + S.lus.total + " : voir les noms", onclick: ev => { ev.stopPropagation(); lecteurs(m); } }, n >= S.lus.total ? "✓ Lu par tous" : "Lu par " + n + " sur " + S.lus.total);
  }
  async function chargerExtras() {
    const ids = S.msgs.map(m => m.id), sond = S.msgs.filter(m => m.sondage).map(m => m.id), s = S.cur;
    if (!ids.length || !s) { S.reac = {}; S.votes = {}; S.vu = null; return; }
    const [r, v, u] = await Promise.all([
      /* v1114 : par paquets de 200, pour que l’adresse de la demande reste courte */
      Promise.all(Array.from({ length: Math.ceil(ids.length / 200) }, (_, i) => sb.from("msg_reactions").select("message_id,user_id,emoji").in("message_id", ids.slice(i * 200, i * 200 + 200)).then(x => x, () => ({ data: [] })))).then(l => ({ data: l.flatMap(x => (x && x.data) || []) })),
      sond.length ? sb.from("msg_votes").select("message_id,user_id,choix").in("message_id", sond).then(x => x, () => ({ data: [] })) : Promise.resolve({ data: [] }),
      s.kind === "prive" ? sb.rpc("msg_vu", { p_salon: s.id }).then(x => x, () => ({ data: null })) : Promise.resolve({ data: null })]);
    if (s.kind !== "prive") await chargerLus(s);
    if (S.cur !== s) return;
    S.reac = {}; ((r && r.data) || []).forEach(x => (S.reac[x.message_id] = S.reac[x.message_id] || []).push(x));
    S.votes = {}; ((v && v.data) || []).forEach(x => (S.votes[x.message_id] = S.votes[x.message_id] || []).push(x));
    S.vu = (u && !u.error && u.data) || null;
  }
  let extrasT = 0;
  /* « Lu par » : l’heure de lecture de chacun, sans les noms ; les noms viennent en touchant */
  async function chargerLus(s) {
    if (S.lusDe !== s.id) { S.lusDe = s.id; S.lus = null; }
    if (!S.msgs.some(m => m.user_id === S.moi && !m.supprime)) return;
    const r = await sb.rpc("msg_lus_compte", { p_salon: s.id }).then(x => x, () => null), l = r && !r.error && Array.isArray(r.data) && r.data[0];
    if (l && l.total && S.lusDe === s.id) S.lus = { total: l.total, l: (l.lus || []).map(t => +new Date(t)) };
  }
  const nbLus = m => S.lus && S.lusDe === m.salon_id ? S.lus.l.filter(t => t >= +new Date(m.cree_le)).length : 0;
  setInterval(() => {
    const s = S.cur; if (!s || s.kind === "prive" || !S.lus || !sousLesYeux() || navigator.onLine === false) return;
    const m = S.msgs.filter(x => x.user_id === S.moi && !x.supprime).pop(); if (!m || nbLus(m) >= S.lus.total) return;
    const a = JSON.stringify(S.lus); chargerLus(s).then(() => { if (S.cur === s && JSON.stringify(S.lus) !== a) dessinerFlux(false); });
  }, 60000);
  function rafraichirExtras() { clearTimeout(extrasT); extrasT = setTimeout(async () => { if (!S.cur) return; await chargerExtras(); dessinerFlux(false); }, 300); }
  const peutEpingler = s => !!s && (s.kind === "prive" || (s.kind === "groupe" && s.cree_par === S.moi) || (s.kind === "salon" && S.admin));
  const modifiable = m => m.user_id === S.moi && !m.supprime && !!m.texte && Date.now() - new Date(m.cree_le).getTime() < MODIF_MIN * 6e4;
  function dessinerEpingle() {
    const P = document.getElementById("msgPin"), s = S.cur; if (!P || !s) return;
    const m = s.epingle && S.msgs.find(x => x.id === s.epingle && !x.supprime);
    P.hidden = !m; if (!m) return P.replaceChildren();
    remplir(P, h("b", {}, "📌"), h("span", {}, nomDe(m.user_id) + " : " + resume(m)),
      peutEpingler(s) ? h("button", { type: "button", class: "btn btn-sm", onclick: () => epingler(null) }, "Retirer") : null);
  }
  async function epingler(m) {
    const s = S.cur; if (!s) return; annuler();
    const { error } = await sb.rpc("msg_epingler", { p_salon: s.id, p_message: m ? m.id : null });
    if (error) return bad("Épingle non enregistrée", error);
    s.epingle = m ? m.id : null; dessinerEpingle();
  }

  function formulaire() {
    const ta = h("textarea", { id: "msgTxt", rows: "1", placeholder: "Message", maxlength: "2000", "aria-label": "Message" });
    ta.oninput = () => { mentions(ta); const I = S.ici; if (I && ta.value && Date.now() - I.dit > 3000) { I.dit = Date.now(); I.dire("ecrit"); } };
    ta.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !/Mobi|Android/i.test(navigator.userAgent)) { e.preventDefault(); envoyer(); } };
    const fi = h("input", { type: "file", hidden: true, accept: TYPES.join(","), onchange: e => { const f = e.target.files[0]; e.target.value = ""; if (f) envoyerFichier(f); } });
    const mic = h("button", { type: "button", class: "btn btn-sm msg-rond", id: "msgMic", title: "Message vocal", "aria-label": "Message vocal", onclick: voix }, ico("micro"));
    if (!(navigator.mediaDevices && window.MediaRecorder)) mic.hidden = true;
    /* v1134 : comme sur WhatsApp : émojis, texte, trombone et appareil photo dans un seul champ ; le trombone ouvre les envois, avec leur nom */
    const emo = h("button", { type: "button", class: "msg-ic", id: "msgEmo", title: "Émojis", "aria-label": "Émojis", "aria-expanded": "false", onclick: () => { if (F.classList.contains("emos")) { const p = place; ouvrir(""); ta.focus(); if (p && p.v === ta.value) ta.setSelectionRange(p.a, p.b); } else { ta.blur(); ouvrir("emos"); } } }, ico("sourire"));
    const joindre = h("button", { type: "button", class: "msg-ic", id: "msgJoindre", title: "Joindre", "aria-label": "Joindre", "aria-expanded": "false", onclick: () => ouvrir(F.classList.contains("plus") ? "" : "plus") }, ico("trombone"));
    const ouvrir = q => { F.classList.toggle("plus", q === "plus"); F.classList.toggle("emos", q === "emos"); joindre.setAttribute("aria-expanded", String(q === "plus")); emo.setAttribute("aria-expanded", String(q === "emos")); emo.replaceChildren(ico(q === "emos" ? "clavier" : "sourire")); };
    const choix = (dessin, nom, faire, plus) => h("button", Object.assign({ type: "button", class: "msg-choix", "aria-label": nom, onclick: () => { ouvrir(""); faire(); } }, plus), h("span", { "aria-hidden": "true" }, dessin), nom);
    /* la place du curseur est retenue ici : certains navigateurs l’oublient quand le champ n’est plus actif */
    let place = null; const retenir = () => { place = { v: ta.value, a: ta.selectionStart, b: ta.selectionEnd }; };
    ta.addEventListener("blur", retenir);
    const poser = e => {
      if (ta.value.length + e.length > 2000) return;
      if (document.activeElement === ta) retenir();
      const v = ta.value, p = place && place.v === v ? place : { a: v.length, b: v.length }, n = p.a + e.length;
      ta.value = v.slice(0, p.a) + e + v.slice(p.b); place = { v: ta.value, a: n, b: n }; ta.dispatchEvent(new Event("input"));
    };
    ta.addEventListener("pointerdown", () => ouvrir(""));
    const F = h("form", { class: "msg-form", onkeydown: e => { if (e.key === "Escape") ouvrir(""); }, onsubmit: e => { e.preventDefault(); ouvrir(""); envoyer(); } },
      h("div", { class: "msg-champ" }, emo, ta, joindre, h("button", { type: "button", class: "msg-ic", id: "msgCam", title: "Prendre une photo", "aria-label": "Prendre une photo", onclick: camera }, ico("camera"))), fi, mic,
      h("button", { type: "submit", class: "btn btn-sm msg-rond", "aria-label": "Envoyer" }, "➤"),
      h("div", { class: "msg-envois" }, choix("🖼️", "Photo ou document", () => fi.click()), choix("📊", "Sondage", formSondage), choix("⏰", "Programmer", formProgramme),
        S.etu && S.cur && S.cur.kind === "prive" && autreEstEns(S.cur) ? choix("📝", "Demande de permission", formDemande) : null,
        S.peutUrgent ? choix("🚨", "Message urgent", basculerUrgent, { id: "msgUrg", title: "Prévient tout le monde, même en sourdine et la nuit", "aria-pressed": "false" }) : null),
      h("div", { class: "msg-emos", role: "group", "aria-label": "Émojis" }, EMOS.map(e => h("button", { type: "button", "aria-label": "Ajouter " + e, onclick: () => poser(e) }, e))));
    return F;
  }

  const resume = m => m.supprime ? "🚫 Message supprimé" : m.sondage && !m.texte ? ("📊 " + (m.sondage.question || "Sondage")).slice(0, 80) : (m.texte || (m.fichier ? (/^audio/.test(m.fichier.type) ? "🎤 Message vocal" : /^image/.test(m.fichier.type) ? "📷 Photo" : "📎 " + m.fichier.nom) : "")).slice(0, 80);

  /* Les photos s’affichent par leur vignette (quelques Ko) ; la photo entière n’est chargée que si on la touche. */
  const cheminVu = f => (f && (f.vignette || f.chemin)) || "";
  async function urlsDe(msgs) {
    const chemins = msgs.filter(m => m.fichier && m.fichier.chemin && !m.supprime && !S.urls[cheminVu(m.fichier)]).map(m => cheminVu(m.fichier));
    if (!chemins.length) return false;
    const { data } = await sb.storage.from("messagerie").createSignedUrls(chemins, 3600);
    let n = 0; (data || []).forEach(x => { if (x.signedUrl) { S.urls[x.path] = x.signedUrl; n++; } }); return n > 0;
  }

  /* v1114 : seules les bulles qui ont changé sont remplacées. Avant, tout était effacé puis redessiné à chaque message
     ou réaction : un message vocal en cours d’écoute s’arrêtait. */
  function accorder(F, suite) {
    const avant = F.__bulles || new Map(), apres = new Map();
    suite.forEach(([cle, n]) => {
      const html = n.outerHTML, v = avant.get(cle);
      if (!v || v.n.parentNode !== F) { apres.set(cle, { n, html }); return; }
      if (v.html !== html) {
        const son = [...v.n.children].find(x => x.tagName === "AUDIO"), neuf = [...n.children].find(x => x.tagName === "AUDIO");
        if (son && neuf && son.getAttribute("src") === neuf.getAttribute("src")) {   /* le lecteur reste en place, le reste de la bulle change autour */
          [...v.n.childNodes].forEach(x => { if (x !== son) x.remove(); });
          let passe = false; [...n.childNodes].forEach(x => { if (x === neuf) passe = true; else if (passe) v.n.append(x); else son.before(x); });
          v.n.className = n.className;
        } else { v.n.replaceWith(n); v.n = n; }
      }
      apres.set(cle, { n: v.n, html });
    });
    const garder = new Set([...apres.values()].map(x => x.n));
    [...F.childNodes].forEach(x => { if (!garder.has(x)) x.remove(); });
    let ici = F.firstChild;
    apres.forEach(({ n }) => { if (n === ici) ici = ici.nextSibling; else F.insertBefore(n, ici); });
    F.__bulles = apres;
  }
  /* v1137 : qui lit le dernier message continue de le voir quand une photo finit d’arriver ou quand le clavier réduit la zone.
     Dès qu’on remonte dans la discussion (ou au repère des non lus), plus rien ne bouge. */
  function suivreBas(F) {
    const coller = () => { if (F.__colle && F.isConnected) F.scrollTop = F.scrollHeight; };
    F.__y = 0; F.addEventListener("load", coller, true); F.addEventListener("error", coller, true);
    if (window.ResizeObserver) new ResizeObserver(coller).observe(F);
  }
  async function dessinerFlux(bas) {
    const F = document.getElementById("msgFlux"); if (!F) return;
    /* v1104 : le texte s’affiche tout de suite ; les adresses des photos arrivent ensuite */
    if (!S.urlsEn) { S.urlsEn = 1; urlsDe(S.msgs).catch(() => false).then(ok => { S.urlsEn = 0; if (ok) dessinerFlux(bas && !S.repere); }); }
    const proche = F.scrollHeight - F.scrollTop - F.clientHeight < 140;
    const suite = [], poser = (cle, n) => suite.push([cle, n]);   /* v1114 : voir accorder() */
    if (S.anciens) poser("anciens", h("button", { type: "button", class: "msg-jour msg-anciens", disabled: !!S.chercheAnciens, onclick: () => plusAnciens() }, S.chercheAnciens ? "Chargement…" : "⬆ Messages plus anciens"));
    if (!S.msgs.length) poser("vide", h("p", { class: "msg-vide" }, "Aucun message. Écrivez le premier !"));
    let jour = "";
    /* v1088 : les traces d’appel qui se suivent (même personne, même jour) tiennent sur une seule ligne, à déplier */
    const jourDe = m => new Date(m.cree_le).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const estAppel = m => m && !m.supprime && !m.fichier && !m.sondage && !m.demande && /^(📞 Appel vocal|🎥 Appel vidéo) · /.test(m.texte || "");
    const sauter = new Set(), caches = mesCaches();
    S.msgs.forEach((m, i) => {
      if (sauter.has(i) || caches.has(m.id) || caches.has(m.cle)) return;   /* v1090 */
      const j = jourDe(m);
      if (j !== jour) { jour = j; poser("j" + j, h("div", { class: "msg-jour" }, j)); }
      if (S.repere && m.id === S.repere.id) poser("repere", h("div", { class: "msg-jour msg-repere", id: "msgRepere" }, S.repere.n + (S.repere.n > 1 ? " messages non lus" : " message non lu")));
      if (estAppel(m)) {
        const g = [m];
        for (let k = i + 1; k < S.msgs.length && estAppel(S.msgs[k]) && S.msgs[k].user_id === m.user_id && jourDe(S.msgs[k]) === j; k++) { g.push(S.msgs[k]); sauter.add(k); }
        if (g.length > 1) {
          const moiG = m.user_id === S.moi, nb = f => g.filter(x => f.test(x.texte)).length, n1 = nb(/ · sans réponse$/), n2 = nb(/ · refusé$/), n3 = g.length - n1 - n2, pl = (n, t) => n ? n + " " + t + (n > 1 ? "s" : "") : "";
          const detail = [n1 ? moiG ? n1 + " sans réponse" : pl(n1, "manqué") : "", pl(n2, "refusé"), pl(n3, "abouti")].filter(Boolean).join(", ");   /* v1139 */
          poser("g" + m.id, h("div", { class: "msg-b" + (moiG ? " moi" : "") + " msg-appels" },
            h("details", {}, h("summary", { class: "tx" }, "📞 " + g.length + " appels · " + detail + " · " + hm(g[0].cree_le) + " – " + hm(g[g.length - 1].cree_le)),
              h("div", { class: "text-sm" }, g.map(x => h("div", {}, x.texte + " · " + hm(x.cree_le)))))));
          return;
        }
      }
      const moi = m.user_id === S.moi, kids = [];
      if (!moi && S.cur.kind !== "prive") kids.push(h("div", { class: "nm" }, nomDe(m.user_id)));
      const q = m.repond_a && S.msgs.find(x => x.id === m.repond_a);
      if (q && !m.supprime) kids.push(h("div", { class: "msg-q" }, h("b", {}, nomDe(q.user_id) + " "), resume(q)));
      if (m.fichier && m.fichier.expire && !m.supprime) kids.push(h("div", { class: "tx s" }, "📎 " + (m.fichier.nom || "Fichier") + " : effacé après 90 jours"));
      else if (m.fichier && !m.supprime && S.urls[cheminVu(m.fichier)]) {
        const u = S.urls[cheminVu(m.fichier)], t = m.fichier.type || "";
        if (/^image\//.test(t)) kids.push(h("img", { src: u, alt: m.fichier.nom, class: "vign", loading: "lazy", onclick: ev => { ev.stopPropagation(); voirPhoto(m.fichier); } }));
        else if (/^audio\//.test(t)) kids.push(h("audio", { controls: true, src: u, preload: "none", onplay: ev => { ev.target.playbackRate = S.vitesse; } }), h("button", { type: "button", class: "msg-vit", title: "Vitesse d’écoute", "aria-label": "Vitesse d’écoute", onclick: ev => {
          ev.stopPropagation(); S.vitesse = S.vitesse === 1 ? 1.5 : S.vitesse === 1.5 ? 2 : 1;
          document.querySelectorAll("#msgFlux audio").forEach(x => { x.playbackRate = S.vitesse; }); document.querySelectorAll("#msgFlux .msg-vit").forEach(x => { x.textContent = "×" + String(S.vitesse).replace(".", ","); }); } }, "×" + String(S.vitesse).replace(".", ",")));
        else kids.push(h("a", { href: u, target: "_blank", rel: "noopener", class: "underline" }, "📎 " + m.fichier.nom + " (" + Math.max(1, Math.round((m.fichier.taille || 0) / 1024)) + " Ko)"));
      }
      else if (m.fichier && !m.supprime) kids.push(h("div", { class: "tx s" }, resume({ fichier: m.fichier }) + "…"));
      if (m.transfere && !m.supprime) kids.unshift(h("div", { class: "msg-tr" }, "↪ Transféré"));
      if (m.urgent && !m.supprime) kids.unshift(h("div", { class: "msg-urg" }, "🚨 URGENT"));
      if (m.supprime) kids.push(h("div", { class: "tx s" }, "🚫 Message supprimé"));
      else if (m.demande) kids.push(blocDemande(m));
      else if (m.texte) { kids.push(h("div", { class: "tx" }, avecMentions(m.texte))); const l = blocLien(m); if (l) kids.push(l); }
      if (m.sondage && !m.supprime) kids.push(blocSondage(m));
      const re = !m.supprime && S.reac[m.id];
      if (re && re.length) {
        const n = {}; re.forEach(x => n[x.emoji] = (n[x.emoji] || 0) + 1);
        const mien = (re.find(x => x.user_id === S.moi) || {}).emoji;
        kids.push(h("div", { class: "msg-reac" }, Object.keys(n).map(e => h("button", { type: "button", class: e === mien ? "moi" : "", title: "Voir qui a réagi", "aria-label": e + " " + n[e] + " : voir qui a réagi", onclick: ev => { ev.stopPropagation(); quiReagit(m); } }, e + " " + n[e]))));
      }
      const vu = moi && S.cur.kind === "prive" && !m.supprime ? (S.vu && new Date(S.vu) >= new Date(m.cree_le) ? " ✓✓ Vu" : " ✓") : moi && !m.supprime ? " ✓" : "";
      kids.push(h("div", { class: "h" }, (S.imp.has(m.id) ? "⭐ " : "") + (m.modifie_le && !m.supprime ? "modifié · " : "") + hm(m.cree_le) + vu, luPar(m, moi)));
      if (!m.supprime && m.id && ((moi && m.urgent) || (S.admin && (m.urgent || S.cur.cle === "annonces"))))
        kids.push(h("button", { type: "button", class: "msg-lus", onclick: ev => { ev.stopPropagation(); lecteurs(m); } }, "👁 Qui a lu ?"));
      poser("m" + m.id, h("div", { "data-id": m.id, class: "msg-b" + (moi ? " moi" : "") + (m.urgent && !m.supprime ? " urg" : ""), onclick: () => choisir(m), oncontextmenu: ev => { ev.preventDefault(); choisir(m); } }, kids));   /* v1090 : appui long = menu de GSTF */
    });
    (S.envois || []).filter(x => S.cur && x.salon === S.cur.id).forEach((x, i) =>
      poser("e" + i, h("div", { class: "msg-b moi attente" }, /^image/.test(x.type) ? h("img", { src: x.url, alt: "", class: "vign" }) : h("div", { class: "tx" }, x.voix ? "🎤 Message vocal" : "📎 " + x.nom), h("div", { class: "h" }, "🕓 envoi…"))));
    S.fich.filter(x => S.cur && x.salon === S.cur.id && !S.msgs.some(m => m.cle === x.cle)).forEach(x =>
      poser("f" + x.cle, h("div", { class: "msg-b moi attente" }, /^image/.test(x.type) ? h("img", { src: x.url, alt: "", class: "vign" }) : x.voix ? h("audio", { controls: true, src: x.url, preload: "none" }) : h("div", { class: "tx" }, "📎 " + x.nom), x.texte ? h("div", { class: "tx" }, x.texte) : null,
        h("div", { class: "h" }, "⏳ en attente du réseau ", h("button", { type: "button", class: "msg-lupar", onclick: () => { if (confirm("Ne pas envoyer ce fichier ?")) oublierFichier(x.cle); } }, "Annuler")))));
    attente().filter(x => S.cur && x.salon_id === S.cur.id && !S.msgs.some(m => m.cle && m.cle === x.cle)).forEach(x =>
      poser("a" + x.cle, h("div", { class: "msg-b moi attente" + (x.urgent ? " urg" : "") }, h("div", { class: "tx" }, x.texte), h("div", { class: "h" }, navigator.onLine === false || S.essaisEnvoi ? "⏳ en attente du réseau" : hm(new Date(x.t || Date.now()).toISOString()) + " 🕓"))));
    accorder(F, suite); chercherApercus();
    if (bas || proche) { F.scrollTop = F.scrollHeight; F.__colle = true; }
    dessinerEpingle();
  }
  function blocSondage(m) {
    const vs = S.votes[m.id] || [], tot = vs.length, mien = (vs.find(x => x.user_id === S.moi) || {}).choix;
    return h("div", { class: "msg-sond", onclick: e => e.stopPropagation() }, h("b", {}, "📊 " + (m.sondage.question || "")),
      (m.sondage.options || []).map((o, i) => {
        const n = vs.filter(x => x.choix === i).length;
        return h("button", { type: "button", class: i === mien ? "moi" : "", onclick: () => voter(m, i) }, h("span", {}, (i === mien ? "✔ " : "") + o), h("span", {}, n + (tot ? " · " + Math.round(100 * n / tot) + " %" : "")));
      }),
      h("div", { class: "text-xs text-muted mt-1" }, tot + " vote" + (tot > 1 ? "s" : "") + " · touchez une réponse pour voter ou changer"));
  }
  async function voter(m, i) {
    const r = await sb.from("msg_votes").upsert({ message_id: m.id, user_id: S.moi, choix: i, le: new Date().toISOString() }, { onConflict: "message_id,user_id" });
    if (r.error) return bad("Vote non enregistré", r.error);
    const l = (S.votes[m.id] || []).filter(x => x.user_id !== S.moi); l.push({ message_id: m.id, user_id: S.moi, choix: i }); S.votes[m.id] = l;
    dessinerFlux(false);
  }

  function repondre(m) {
    const B = document.getElementById("msgBar"), t = document.getElementById("msgTxt"); if (!B || !t || m.supprime) return;
    S.rep = m; B.hidden = false; B.style.flexWrap = "";
    B.replaceChildren(h("span", {}, "Réponse à " + nomDe(m.user_id) + " : " + resume(m)), h("button", { type: "button", class: "btn btn-sm", onclick: annuler }, "✕")); t.focus();
  }
  /* v1117 : glisser un message vers la droite pour y répondre (pas depuis le bord : c’est le geste « retour » du téléphone) */
  function glisser(F) {
    let g = null; const fin = ok => { if (!g) return; const x = g; g = null; x.b.style.transform = ""; if (ok && x.dx > 60) { const m = S.msgs.find(y => String(y.id) === x.b.dataset.id); if (m) repondre(m); } };
    F.addEventListener("touchstart", e => { const b = e.target.closest("[data-id]"), t = e.touches[0]; g = b && e.touches.length === 1 && t.clientX > 30 && e.target.tagName !== "AUDIO" ? { b, x: t.clientX, y: t.clientY, dx: 0 } : null; }, { passive: true });
    F.addEventListener("touchmove", e => { if (!g) return; const t = e.touches[0], dx = t.clientX - g.x; if (Math.abs(t.clientY - g.y) > 30 && g.dx < 30) return fin(false); g.dx = dx; g.b.style.transform = dx > 10 ? "translateX(" + Math.min(dx, 80) + "px)" : ""; }, { passive: true });
    F.addEventListener("touchend", () => fin(true)); F.addEventListener("touchcancel", () => fin(false));
  }
  function choisir(m) {
    if (m.supprime) return;
    const B = document.getElementById("msgBar"); if (!B) return;
    const peut = m.user_id === S.moi || S.admin;
    const ecrit = !S.cur.ecriture_admin || S.admin;
    B.hidden = false;
    remplir(B, h("span", {}, nomDe(m.user_id) + " : " + resume(m)),
      ecrit ? h("button", { type: "button", class: "btn btn-sm", onclick: () => repondre(m) }, "Répondre") : null,
      modifiable(m) ? h("button", { type: "button", class: "btn btn-sm", onclick: () => modifier(m) }, "Modifier") : null,
      h("button", { type: "button", class: "btn btn-sm", onclick: () => transferer(m) }, "Transférer"),
      peutEpingler(S.cur) ? h("button", { type: "button", class: "btn btn-sm", onclick: () => epingler(m) }, "Épingler") : null,
      m.texte ? h("button", { type: "button", class: "btn btn-sm", onclick: () => { try { navigator.clipboard.writeText(m.texte); toast("Message copié", ""); } catch { } annuler(); } }, "Copier") : null,
      m.id && m.user_id === S.moi && S.lus && S.cur && S.cur.kind !== "prive" ? h("button", { type: "button", class: "btn btn-sm", onclick: () => lecteurs(m) }, "👁 Qui a lu ?") : null,
      S.plus && m.id ? h("button", { type: "button", class: "btn btn-sm", onclick: () => important(m) }, S.imp.has(m.id) ? "Retirer des importants" : "⭐ Important") : null,
      S.plus && m.id && m.user_id !== S.moi ? h("button", { type: "button", class: "btn btn-sm", onclick: () => signaler(m) }, "🚩 Signaler") : null,
      h("button", { type: "button", class: "btn btn-sm rouge", onclick: () => cacherPourMoi(m) }, "Supprimer pour moi"),
      peut ? h("button", { type: "button", class: "btn btn-sm rouge", onclick: () => supprimer(m) }, "Supprimer pour tout le monde") : null,
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕"));
    B.append(h("div", { style: "flex-basis:100%;display:flex;gap:.2rem" }, EMOJIS.map(e => h("button", { type: "button", class: "msg-emo", title: "Réagir " + e, onclick: () => reagir(m, e) }, e))));
    B.style.flexWrap = "wrap";
  }
  /* v1108 : qui a réagi, emoji par emoji (les noms viennent de l’annuaire déjà chargé) */
  function quiReagit(m) {
    const B = document.getElementById("msgBar"), re = S.reac[m.id] || []; if (!B || !re.length) return;
    annuler(); B.hidden = false; B.style.flexWrap = "wrap";
    const nom = x => x.user_id === S.moi ? "Vous" : nomDe(x.user_id), par = {};
    re.forEach(x => (par[x.emoji] = par[x.emoji] || []).push(nom(x)));
    remplir(B, h("b", { style: "flex:1" }, "Réactions (" + re.length + ")"),
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕"),
      h("div", { class: "msg-lect", id: "msgQuiReagit" }, Object.keys(par).map(e =>
        par[e].sort((a, b) => a.localeCompare(b, "fr")).map(n => h("div", { style: "padding:.15rem 0" }, e + " " + n))).flat()));
  }
  async function reagir(m, e) {
    annuler();
    const mien = (S.reac[m.id] || []).find(x => x.user_id === S.moi);
    const r = mien && mien.emoji === e ? await sb.from("msg_reactions").delete().eq("message_id", m.id).eq("user_id", S.moi)
      : await sb.from("msg_reactions").upsert({ message_id: m.id, user_id: S.moi, emoji: e, le: new Date().toISOString() }, { onConflict: "message_id,user_id" });
    if (r.error) return bad("Réaction non enregistrée", r.error);
    const l = (S.reac[m.id] || []).filter(x => x.user_id !== S.moi); if (!(mien && mien.emoji === e)) l.push({ message_id: m.id, user_id: S.moi, emoji: e }); S.reac[m.id] = l;
    dessinerFlux(false);
  }
  function modifier(m) {
    const B = document.getElementById("msgBar"), t = document.getElementById("msgTxt"); if (!B || !t) return;
    S.edit = m; S.rep = null; t.value = m.texte; t.focus();
    B.hidden = false; B.style.flexWrap = "";
    B.replaceChildren(h("span", {}, "✏️ Modifier votre message (" + MODIF_MIN + " minutes après l’envoi au plus)"), h("button", { type: "button", class: "btn btn-sm", onclick: () => { S.edit = null; t.value = ""; annuler(); } }, "✕"));
  }
  /* Transférer : choisir la discussion ; un fichier est recopié dans la discussion choisie (sinon ses membres ne le verraient pas) */
  function transferer(m) {
    annuler();
    const C = document.getElementById("msgChat"), retourA = S.cur;
    const dest = S.salons.filter(s => s.id !== retourA.id && (!s.ecriture_admin || S.admin));
    const fermer = () => ouvrirSalon(retourA);
    C.replaceChildren(h("div", { class: "p-4 overflow-auto" },
      h("p", { class: "font-semibold mb-1" }, "Transférer vers…"), h("p", { class: "text-sm text-muted mb-2" }, resume(m)),
      dest.map(s => h("button", { type: "button", class: "msg-it", onclick: () => envoyerTransfert(m, s) }, h("div", { class: "msg-av" }, s.kind === "prive" ? initiale(titreDe(s)) : s.kind === "groupe" ? "👥" : "#"), h("div", {}, h("b", {}, titreDe(s))))),
      dest.length ? null : h("p", { class: "msg-vide" }, "Aucune autre discussion. Ouvrez d’abord une discussion avec la personne voulue."),
      h("button", { type: "button", class: "btn btn-sm mt-3", onclick: fermer }, "Annuler")));
  }
  async function envoyerTransfert(m, s) {
    let fichier = null;
    if (m.fichier && m.fichier.chemin) {
      try {
        const { data } = await sb.storage.from("messagerie").createSignedUrl(m.fichier.chemin, 120);
        const blob = await (await fetch(data.signedUrl)).blob();
        const base = s.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8), ext = (m.fichier.chemin.split(".").pop() || "bin").slice(0, 5);
        const up = await sb.storage.from("messagerie").upload(base + "." + ext, blob, { contentType: m.fichier.type });
        if (up.error) throw up.error;
        fichier = { chemin: base + "." + ext, nom: m.fichier.nom, type: m.fichier.type, taille: m.fichier.taille };
        if (m.fichier.vignette) { const v = await sb.storage.from("messagerie").createSignedUrl(m.fichier.vignette, 120); const vb = await (await fetch(v.data.signedUrl)).blob(); const u2 = await sb.storage.from("messagerie").upload(base + "-v.jpg", vb, { contentType: "image/jpeg" }); if (!u2.error) fichier.vignette = base + "-v.jpg"; }
      } catch (e) { return bad("Fichier non transféré", e); }
    }
    if (!m.texte && !fichier) return bad("Rien à transférer", "Un sondage ne se transfère pas.");
    const r = await inserer(Object.assign({ cle: nouvelleCle(), salon_id: s.id, texte: m.texte || "", transfere: true }, fichier ? { fichier } : {}));
    if (r.error) return bad("Message non transféré", r.error);
    if (r.data) { annoncer(r.data); S.dernier[s.id] = r.data; }
    try { toast("↪ Message transféré", "Vers « " + titreDe(s) + " »."); } catch { }
    ouvrirSalon(s);
  }
  /* Chercher dans tous les messages qu’on a le droit de lire (msg_chercher) */
  function panneauRecherche() {
    const C = document.getElementById("msgChat"); S.cur = null;
    ouvrirVue();
    const q = h("input", { type: "search", id: "msgCherche", class: "msg-cherche", placeholder: "Mot à chercher (2 lettres au moins)", "aria-label": "Chercher dans les messages" });
    const res = h("div", { id: "msgRes" });
    let t = 0;
    q.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
      const v = q.value.trim(); if (v.length < 2) return res.replaceChildren();
      const { data: tout, error } = await sb.rpc("msg_chercher", { p_q: v }), data = (tout || []).filter(x => visible({ id: x.salon_id }, x));
      if (error) return res.replaceChildren(h("p", { class: "msg-vide" }, "Recherche impossible : " + err(error)));
      if (!data || !data.length) return res.replaceChildren(h("p", { class: "msg-vide" }, "Aucun message trouvé."));
      res.replaceChildren(...data.map(x => { const s = S.salons.find(y => y.id === x.salon_id);
        return h("button", { type: "button", class: "msg-it", onclick: () => { if (s) ouvrirSalon(s, x); } },
          h("div", {}, h("b", {}, (s ? titreDe(s) : "Discussion") + " · " + fr(x.cree_le)), h("small", { style: "max-width:none;white-space:normal" }, nomDe(x.user_id) + " : " + x.texte))); }));
    }, 300); };
    C.replaceChildren(h("div", { class: "msg-head" }, h("button", { type: "button", class: "btn btn-sm msg-retour", onclick: retour, "aria-label": "Retour" }, "←"), h("b", {}, "🔎 Chercher dans les messages")),
      h("div", { class: "overflow-auto", style: "flex:1" }, q, res));
    q.focus();
  }
  /* Sondage : une question, de 2 à 10 réponses */
  function formSondage() {
    const B = document.getElementById("msgBar"); if (!B || !S.cur) return;
    const q = h("input", { class: "border border-line rounded px-2 py-1 w-full", maxlength: "300", placeholder: "Question du sondage" });
    const opts = h("textarea", { class: "border border-line rounded px-2 py-1 w-full", rows: "3", placeholder: "Une réponse par ligne (2 à 10)" });
    B.hidden = false; B.style.flexWrap = "wrap";
    B.replaceChildren(h("div", { style: "flex-basis:100%" }, h("b", {}, "📊 Nouveau sondage"), q, opts,
      h("div", { class: "flex gap-2 mt-1" }, h("button", { type: "button", class: "btn btn-sm", onclick: async () => {
        const o = opts.value.split("\n").map(x => x.trim()).filter(Boolean).slice(0, 10);
        if (!q.value.trim() || o.length < 2) return bad("Sondage incomplet", "Une question et au moins deux réponses.");
        const r = await inserer({ cle: nouvelleCle(), salon_id: S.cur.id, texte: "", sondage: { question: q.value.trim().slice(0, 300), options: o.map(x => x.slice(0, 100)) } });
        if (r.error) return bad("Sondage non envoyé", r.error);
        annuler(); if (r.data) { ajouter(r.data); annoncer(r.data); }
      } }, "Envoyer le sondage"), h("button", { type: "button", class: "btn btn-sm", onclick: annuler }, "Annuler"))));
    q.focus();
  }
  function annuler() { S.rep = null; const B = document.getElementById("msgBar"); if (B) { B.hidden = true; B.replaceChildren(); B.style.flexWrap = ""; } }

  /* v1090 : « Supprimer pour moi » : le message disparaît de CET appareil seulement (les autres le voient toujours) */
  const CACHES = () => "gstf-msg-caches-" + S.moi;
  function mesCaches() { try { return new Set(JSON.parse(localStorage.getItem(CACHES()) || "[]")); } catch { return new Set(); } }
  function cacherPourMoi(m) {
    if (!confirm("Supprimer ce message pour vous seulement ? Les autres le verront toujours.")) return;
    annuler(); const c = mesCaches(); c.add(m.id || m.cle);
    try { localStorage.setItem(CACHES(), JSON.stringify([...c].slice(-3000))); } catch { }
    dessinerFlux(false);
  }
  async function supprimer(m) {
    if (!confirm("Supprimer ce message pour tout le monde ?")) return;
    annuler();
    const r = await sb.from("msg_messages").update({ supprime: true }).eq("id", m.id);
    if (r.error) return bad("Message non supprimé", r.error);
    if (m.fichier && m.fichier.chemin) { try { await sb.storage.from("messagerie").remove([m.fichier.chemin].concat(m.fichier.vignette ? [m.fichier.vignette] : [])); } catch { } }
  }

  /* Chaque message porte une clé unique (colonne cle) : renvoyé deux fois après une coupure, il n’est enregistré qu’une fois. */
  const nouvelleCle = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
  const coupure = e => navigator.onLine === false || /Failed to fetch|NetworkError|Load failed|network|timeout|aborted/i.test(String((e && (e.message || e.details)) || e));
  async function inserer(ligne) {
    const r = await sb.from("msg_messages").upsert(ligne, { onConflict: "cle", ignoreDuplicates: true }).select();
    if (r.error) return { error: r.error };
    return { data: (r.data && r.data[0]) || null };
  }
  /* v1104 : un message écrit s’affiche à l’instant du toucher (🕓), gardé sur l’appareil, puis part en arrière-plan (avant : il
     n’apparaissait qu’après la réponse de la base, 5 à 6 secondes en 3G). « ou » : discussion et légende notées au départ d’un fichier. */
  async function poster(extra, ou) {
    const t = document.getElementById("msgTxt"), texte = ou ? ou.texte : t ? t.value.trim() : "";
    if (!texte && !extra) return false;
    if (S.edit && !extra) {
      const m = S.edit;
      if (texte === m.texte) { S.edit = null; t.value = ""; annuler(); return true; }
      const r = await sb.from("msg_messages").update({ texte: texte.slice(0, 2000) }).eq("id", m.id).select();
      if (r.error) { bad("Message non modifié", /15 minutes|modifie/i.test(String(r.error.message || "")) ? "Un message se modifie seulement dans les " + MODIF_MIN + " minutes après l’envoi." : r.error); return false; }
      const n = (r.data && r.data[0]) || { texte, modifie_le: new Date().toISOString() };
      Object.assign(m, { texte: n.texte, modifie_le: n.modifie_le }); S.edit = null; t.value = ""; annuler(); dessinerFlux(false); return true;
    }
    const rep = ou ? ou.rep : S.rep, urg = ou ? ou.urg : S.urg;
    const ligne = Object.assign({ cle: (ou && ou.cle) || nouvelleCle(), salon_id: ou ? ou.salon : S.cur.id, texte: texte.slice(0, 2000) }, rep ? { repond_a: rep.id } : {}, extra ? { fichier: extra } : {}, urg ? { urgent: true } : {});
    if (!extra) { mettreEnAttente(ligne); if (t) t.value = ""; annuler(); finUrgent(); dessinerFlux(true); viderAttente(); return true; }
    const r = await inserer(ligne);
    if (r.error) { if (ou && ou.cle && coupure(r.error)) return "coupure"; bad("Message non envoyé", r.error); return false; }
    if (r.data) { ajouter(r.data); annoncer(r.data); } else if (ou && ou.cle) rattraper(); return true;
  }
  /* v1065 : prévenir les destinataires (notification sur leur téléphone) ; sans réponse, rien ne bloque */
  function annoncer(m) {
    try { if (m && m.id && sb.functions) sb.functions.invoke("inviter", { body: { action: "msg_push", id: m.id } }).catch(() => { }); } catch { }
  }
  const sonne = s => !!s && (s.kind !== "salon" || s.cle === "annonces");
  async function basculerSourdine(s, fin) {
    const muet = S.sourdine.has(s.id);
    const r = muet ? await sb.from("msg_sourdine").delete().eq("salon_id", s.id).eq("user_id", S.moi)
      : S.v374 ? await sb.from("msg_sourdine").upsert({ user_id: S.moi, salon_id: s.id, jusqu_a: fin || null }) : await sb.from("msg_sourdine").insert({ user_id: S.moi, salon_id: s.id });
    if (r.error) return bad("Réglage non enregistré", r.error);
    muet ? S.sourdine.delete(s.id) : S.sourdine.add(s.id); delete S.finSourd[s.id]; if (!muet && fin) S.finSourd[s.id] = fin;
    const b = document.getElementById("msgCloche"); if (b) { b.textContent = muet ? "🔔" : "🔕"; b.title = muet ? "Notifications de cette discussion : activées" : "Discussion en sourdine : pas de notification"; }
    try { toast(muet ? "🔔 Notifications rétablies" : "🔕 Discussion en sourdine", muet ? "Vous serez prévenu des nouveaux messages de cette discussion." : (fin ? "Jusqu’au " + fr(fin) + ". " : "") + "Plus de notification pour cette discussion ; le compteur de non lus reste."); } catch { }
  }
  /* File d’attente sans réseau (textes seulement), gardée sur l’appareil jusqu’à l’envoi. */
  function attente() { try { const l = JSON.parse(localStorage.getItem(ATTENTE) || "[]"); return Array.isArray(l) ? l.filter(x => x && x.u === S.moi) : []; } catch { return []; } }
  function ecrireAttente(l) { try { const autres = JSON.parse(localStorage.getItem(ATTENTE) || "[]").filter(x => x && x.u !== S.moi); const t = autres.concat(l); t.length ? localStorage.setItem(ATTENTE, JSON.stringify(t.slice(-100))) : localStorage.removeItem(ATTENTE); } catch { } }
  function mettreEnAttente(ligne) { ecrireAttente(attente().concat([{ u: S.moi, cle: ligne.cle, salon_id: ligne.salon_id, texte: ligne.texte, repond_a: ligne.repond_a || null, urgent: !!ligne.urgent, t: Date.now() }])); }
  const retirerAttente = cle => ecrireAttente(attente().filter(x => x.cle !== cle));
  const auPlus = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(() => ok({ error: { message: "timeout" } }), ms))]);
  async function viderAttente() {
    clearTimeout(S.tVidage);
    if (S.vidage || navigator.onLine === false) return;
    S.vidage = 1; let coupe = false;
    try {
      for (let x; (x = attente()[0]);) {   /* relu à chaque tour : on peut écrire pendant l’envoi ; l’ordre est gardé */
        let r; try { r = await auPlus(inserer(Object.assign({ cle: x.cle, salon_id: x.salon_id, texte: x.texte }, x.repond_a ? { repond_a: x.repond_a } : {}, x.urgent ? { urgent: true } : {})), 25000); } catch (e) { r = { error: e || { message: "network" } }; }
        if (r.error && coupure(r.error)) { coupe = true; break; }   /* gardé, renvoyé plus tard avec la même clé : jamais en double */
        retirerAttente(x.cle);
        if (r.error) {
          bad("Message non envoyé", /row-level security/i.test(String(r.error.message || "")) ? "Vous ne pouvez plus écrire dans cette discussion." : r.error);
          const t = document.getElementById("msgTxt"); if (t && S.cur && S.cur.id === x.salon_id && !t.value.trim()) t.value = x.texte;   /* le texte n’est pas perdu */
        } else {
          let m = r.data;
          if (!m) try { const q = await sb.from("msg_messages").select("*").eq("cle", x.cle).limit(1); m = q && Array.isArray(q.data) && q.data.find(y => y.cle === x.cle); } catch { }
          if (m) { ajouter(m); annoncer(m); }
        }
        if (S.cur && S.cur.id === x.salon_id) dessinerFlux(false);
      }
    } finally { S.vidage = 0; }
    if (coupe) { S.essaisEnvoi = Math.min((S.essaisEnvoi || 0) + 1, 5); S.tVidage = setTimeout(viderAttente, 4000 * S.essaisEnvoi); if (S.cur) dessinerFlux(false); }
    else S.essaisEnvoi = 0;
  }
  function majReseau() { const b = document.getElementById("msgHl"); if (b) b.hidden = navigator.onLine !== false; }
  const envoyer = () => poster(null);

  /* ───── v1073 : gérer un groupe (membres, retirer, renommer, quitter) ───── */
  function gererGroupe(s) {
    const B = document.getElementById("msgBar"); if (!B) return;
    const chef = s.cree_par === S.moi;
    const membres = S.membres.filter(x => x.salon_id === s.id).map(x => x.user_id).sort((a, b) => nomDe(a).localeCompare(nomDe(b), "fr"));
    const nom = chef ? h("input", { type: "text", id: "msgGrpNom", class: "msg-cherche", maxlength: "60", value: s.nom, "aria-label": "Nom du groupe", style: "flex:1" }) : null;
    B.hidden = false; B.style.flexWrap = "wrap";
    remplir(B, h("b", { style: "flex-basis:100%" }, "⚙ " + s.nom + " · " + membres.length + (membres.length > 1 ? " membres" : " membre") + (s.cree_par ? " · créé par " + (s.cree_par === S.moi ? "vous" : nomDe(s.cree_par)) : "")),
      chef ? h("div", { style: "flex-basis:100%;display:flex;gap:.3rem" }, nom, h("button", { type: "button", class: "btn btn-sm", id: "msgGrpRenommer", onclick: () => renommerGroupe(s, nom.value) }, "Renommer")) : null,
      h("div", { class: "msg-lect", id: "msgGrpMembres" }, membres.map(u => h("div", { style: "display:flex;justify-content:space-between;gap:.4rem;padding:.15rem 0" },
        h("span", {}, nomDe(u) + (u === s.cree_par ? " · créateur" : "") + (u === S.moi ? " (vous)" : "")),
        chef && u !== S.moi ? h("button", { type: "button", class: "btn btn-sm", onclick: () => retirerMembre(s, u) }, "Retirer") : null))),
      chef ? h("button", { type: "button", class: "btn btn-sm", onclick: () => formAjout(s) }, "👤+ Ajouter") : h("button", { type: "button", class: "btn btn-sm", id: "msgQuitter", onclick: () => quitterGroupe(s) }, "Quitter le groupe"),
      chef ? h("button", { type: "button", class: "btn btn-sm", id: "msgGrpSuppr", style: "background:var(--bad,#b3261e)!important;color:#fff!important", onclick: () => supprimerGroupe(s, membres.length) }, "Supprimer le groupe") : null,
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕"));
  }
  async function majGroupe(s) {
    await charger(); dessinerListe();
    const n = S.salons.find(x => x.id === s.id); if (n) { Object.assign(s, n); S.cur = s; }
    const x = document.getElementById("msgSous"); if (x) x.textContent = S.membres.filter(y => y.salon_id === s.id).length + " membres";
  }
  async function retirerMembre(s, u) {
    if (!confirm("Retirer " + nomDe(u) + " du groupe « " + s.nom + " » ?")) return;
    const r = await sb.from("msg_membres").delete().eq("salon_id", s.id).eq("user_id", u);
    if (r.error) return bad("Membre non retiré", r.error);
    await majGroupe(s); gererGroupe(s);
    try { toast("Membre retiré", nomDe(u) + " ne fait plus partie du groupe."); } catch { }
  }
  async function renommerGroupe(s, v) {
    v = String(v || "").trim().slice(0, 60);
    if (!v || v === s.nom) return;
    const r = await sb.from("msg_salons").update({ nom: v }).eq("id", s.id);
    if (r.error) return bad("Nom non changé", r.error);
    s.nom = v; await majGroupe(s); s.nom = v;
    const t = document.querySelector("#msgChat .msg-head b"); if (t) t.textContent = v;
    dessinerListe(); gererGroupe(s);
  }
  /* v1122 : le créateur supprime son groupe : la base efface aussi ses messages, pour tout le monde (règle msg_salons_supprimer) */
  async function supprimerGroupe(s, n) {
    if (!confirm("Supprimer le groupe « " + s.nom + " » ? Tous ses messages seront effacés" + (n > 1 ? " pour ses " + n + " membres" : "") + ". On ne peut pas revenir en arrière.")) return;
    if (n > 1 && !confirm("Dernière question : effacer définitivement « " + s.nom + " » et tous ses messages ?")) return;
    let f = []; try { const q = await sb.from("msg_messages").select("fichier").eq("salon_id", s.id).eq("user_id", S.moi).not("fichier", "is", null).limit(500); f = (q.data || []).flatMap(m => m.fichier && m.fichier.chemin ? [m.fichier.chemin, m.fichier.vignette].filter(Boolean) : []); } catch { }
    const r = await sb.from("msg_salons").delete().eq("id", s.id).select("id");
    if (r.error || (Array.isArray(r.data) && !r.data.length)) return bad("Groupe non supprimé", r.error || "Seul le créateur du groupe peut le supprimer.");
    if (f.length) try { await sb.storage.from("messagerie").remove(f); } catch { }
    annuler(); delete S.brouillons[s.id]; await charger(); retour(); dessinerListe();
    try { toast("Groupe supprimé", "« " + s.nom + " » et ses messages sont effacés."); } catch { }
  }
  async function quitterGroupe(s) {
    if (!confirm("Quitter le groupe « " + s.nom + " » ? Vous ne recevrez plus ses messages.")) return;
    const r = await sb.from("msg_membres").delete().eq("salon_id", s.id).eq("user_id", S.moi);
    if (r.error) return bad("Impossible de quitter le groupe", r.error);
    annuler(); await charger(); retour();
    try { toast("Groupe quitté", "Vous ne faites plus partie de « " + s.nom + " »."); } catch { }
  }

  /* ───── v1072 : ajouter des membres à son groupe ───── */
  function formAjout(s) {
    const B = document.getElementById("msgBar"); if (!B) return;
    const deja = new Set(S.membres.filter(x => x.salon_id === s.id).map(x => x.user_id));
    const gens = Object.values(S.profils).filter(x => x.user_id !== S.moi && !deja.has(x.user_id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const q = h("input", { type: "search", class: "msg-cherche", placeholder: "Chercher un nom", "aria-label": "Chercher un nom", style: "flex:1 1 100%" });
    const liste = h("div", { class: "msg-lect", id: "msgAjoutListe" });
    const coches = new Set();
    const dessiner = () => { const v = sansAccent(q.value.trim()); liste.replaceChildren(...gens.filter(x => !v || sansAccent(x.nom).includes(v)).map(x =>
      h("label", { style: "display:flex;gap:.4rem;align-items:center;padding:.15rem 0" }, h("input", { type: "checkbox", value: x.user_id, checked: coches.has(x.user_id), onchange: e => e.target.checked ? coches.add(x.user_id) : coches.delete(x.user_id) }), x.nom + (x.role ? " · " + x.role : "")))); };
    q.oninput = dessiner;
    B.hidden = false; B.style.flexWrap = "wrap";
    B.replaceChildren(h("b", { style: "flex-basis:100%" }, "👤+ Ajouter des membres à « " + s.nom + " »"), q, liste,
      h("button", { type: "button", class: "btn btn-sm", id: "msgAjoutOk", onclick: async () => {
        if (!coches.size) return bad("Aucun membre choisi", "Cochez au moins une personne.");
        const r = await sb.from("msg_membres").insert([...coches].map(u => ({ salon_id: s.id, user_id: u })));
        if (r.error) return bad("Membres non ajoutés", r.error);
        await charger(); annuler(); dessinerListe();
        const x = document.getElementById("msgSous"); if (x) x.textContent = S.membres.filter(y => y.salon_id === s.id).length + " membres";
        try { toast("👤+ Membres ajoutés", coches.size + " personne(s) ajoutée(s) au groupe."); } catch { }
      } }, "Ajouter"),
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕"));
    dessiner(); q.focus();
  }

  /* ───── v1070 : message urgent, « qui a lu ? » ───── */
  function basculerUrgent() {
    S.urg = !S.urg;
    const b = document.getElementById("msgUrg"); if (b) { b.classList.toggle("msg-on", S.urg); b.setAttribute("aria-pressed", String(S.urg)); }
    const t = document.getElementById("msgTxt"); if (t) t.placeholder = S.urg ? "🚨 Message URGENT" : "Message";
    if (S.urg) try { toast("🚨 Message urgent", "Il préviendra tout le monde, même en sourdine et la nuit. Ensuite, « 👁 Qui a lu ? » montre qui ne l’a pas encore lu."); } catch { }
  }
  function finUrgent() { if (S.urg) basculerUrgent(); }
  const telNet = t => String(t || "").replace(/[^\d+]/g, "");
  async function lecteurs(m) {
    const B = document.getElementById("msgBar"); if (!B) return;
    B.hidden = false; B.style.flexWrap = "wrap"; B.replaceChildren(h("span", {}, "Chargement…"));
    const { data, error } = await sb.rpc("msg_lecteurs", { p_message: m.id });
    if (error) { B.hidden = true; return bad("Liste non disponible", /msg_lecteurs|schema cache|Could not find/i.test(String(error.message || "")) ? "Pas encore activé : SQL 349 à exécuter." : error); }
    const l = data || [], lu = l.filter(x => x.lu);
    /* v1149 : seuls ceux qui ont lu, tous visibles ; ceux qui n’ont pas lu restent pour un message urgent et les Annonces (téléphone, SMS) */
    const relance = m.urgent || (S.cur && S.cur.cle === "annonces"), pas = relance ? l.filter(x => !x.lu) : [];
    const tels = [...new Set(pas.map(x => telNet(x.telephone)).filter(Boolean))];
    const corps = ("GSTF" + (m.urgent ? " URGENT" : "") + " : " + (m.texte || "message important") + " (ouvrez la messagerie du site)").slice(0, 300);
    remplir(B,
      h("div", { style: "flex-basis:100%" }, h("b", {}, "👁 Lu par " + lu.length + " sur " + l.length), lu.length < l.length ? (relance ? " · pas encore lu : " + pas.length : "") : " · tout le monde a lu"),
      pas.length && !m.urgent ? h("b", { style: "flex-basis:100%" }, "⏳ N’ont pas encore lu (" + pas.length + ")") : null,
      pas.length ? h("div", { class: "msg-lect", id: "msgPasLu" }, pas.map(x => h("div", {}, "⏳ " + x.nom + " ",
        x.telephone ? h("a", { href: "tel:" + telNet(x.telephone), class: "underline" }, "📞 " + x.telephone) : relance ? h("span", { class: "text-muted" }, "(pas de téléphone enregistré)") : null))) : null,
      !relance ? h("div", { class: "msg-lutous", id: "msgOntLu" }, lu.length ? lu.map(x => h("div", {}, "✓ " + x.nom)) : "Personne ne l’a encore lu.") : lu.length ? h("details", { class: "msg-lect", open: !m.urgent }, h("summary", {}, "✓ Ont lu (" + lu.length + ")"), lu.map(x => h("div", {}, "✓ " + x.nom))) : null,
      tels.length ? h("a", { class: "btn btn-sm", id: "msgSms", href: "sms:" + tels.join(",") + "?body=" + encodeURIComponent(corps), title: "Ouvre les SMS de votre téléphone, message et numéros déjà écrits ; le coût est celui de votre forfait" }, "✉ SMS à ceux qui n’ont pas lu (" + tels.length + ")") : null,
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕"));
  }

  /* ───── v1071 : demandes de permission ───── */
  function autreEstEns(s) { const a = autrePrive(s); return !!a && !!S.profils[a] && S.profils[a].type === "enseignant"; }
  const quand = v => { const d = new Date(v); return !v ? "" : isNaN(d) ? String(v) : d.toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
  function formDemande() {
    const B = document.getElementById("msgBar"); if (!B) return;
    const mo = h("input", { type: "text", id: "msgDemMotif", maxlength: "300", placeholder: "Motif (ex. visite médicale)", "aria-label": "Motif de la demande", class: "msg-cherche", style: "flex:1 1 100%" });
    const du = h("input", { type: "datetime-local", id: "msgDemDu", "aria-label": "Du" }), au = h("input", { type: "datetime-local", id: "msgDemAu", "aria-label": "Au" });
    B.hidden = false; B.style.flexWrap = "wrap";
    B.replaceChildren(h("b", { style: "flex-basis:100%" }, "📝 Demande de permission"), mo, h("label", { class: "text-sm" }, "Du ", du), h("label", { class: "text-sm" }, "Au ", au),
      h("button", { type: "button", class: "btn btn-sm", id: "msgDemEnvoi", onclick: () => envoyerDemande(mo.value, du.value, au.value) }, "Envoyer la demande"),
      h("button", { type: "button", class: "btn btn-sm", onclick: annuler, "aria-label": "Fermer" }, "✕"));
    mo.focus();
  }
  async function envoyerDemande(motif, du, au) {
    motif = String(motif || "").trim();
    if (!motif) return bad("Demande incomplète", "Écrivez le motif de la demande.");
    const texte = "📝 Demande de permission : " + motif + (du ? " · du " + quand(du) : "") + (au ? " au " + quand(au) : "");
    const r = await inserer({ cle: nouvelleCle(), salon_id: S.cur.id, texte: texte.slice(0, 2000), demande: { motif, du, au } });
    if (r.error) return bad("Demande non envoyée", /demande|schema cache/i.test(String(r.error.message || "")) && /column|schema/i.test(String(r.error.message || "")) ? "Pas encore activé : SQL 350 à exécuter." : r.error);
    annuler(); if (r.data) { ajouter(r.data); annoncer(r.data); }
  }
  function blocDemande(m) {
    const d = m.demande || {}, et = d.etat || "attente";
    const peut = et === "attente" && m.user_id !== S.moi && S.ens && !S.horsLigne;
    return h("div", { class: "msg-dem " + et },
      h("div", {}, h("b", {}, "📝 Permission : "), d.motif || ""),
      d.du || d.au ? h("div", { class: "text-xs" }, [d.du ? "du " + quand(d.du) : "", d.au ? "au " + quand(d.au) : ""].filter(Boolean).join(" ")) : null,
      h("div", { class: "et" }, (et === "accorde" ? "✅ Accordée" : et === "refuse" ? "❌ Refusée" : "⏳ En attente de réponse") + (d.le && et !== "attente" ? " · " + fr(d.le) : "")),
      peut ? h("div", { class: "msg-dem-b" },
        h("button", { type: "button", class: "btn btn-sm", onclick: ev => { ev.stopPropagation(); repondreDemande(m, true); } }, "✅ Accorder"),
        h("button", { type: "button", class: "btn btn-sm", onclick: ev => { ev.stopPropagation(); repondreDemande(m, false); } }, "❌ Refuser")) : null);
  }
  async function repondreDemande(m, ok) {
    const { data, error } = await sb.rpc("msg_permission_repondre", { p_message: m.id, p_accord: ok });
    if (error) return bad("Réponse non enregistrée", error);
    m.demande = data || Object.assign({}, m.demande, { etat: ok ? "accorde" : "refuse" });
    const r = await inserer({ cle: nouvelleCle(), salon_id: m.salon_id, repond_a: m.id, texte: (ok ? "✅ Permission accordée : " : "❌ Permission refusée : ") + (m.demande.motif || "") });
    if (r.data) { ajouter(r.data); annoncer(r.data); } else dessinerFlux(false);
  }
  async function panneauPermissions() {
    const C = document.getElementById("msgChat"); if (!C) return; S.cur = null;
    ouvrirVue();
    C.replaceChildren(h("div", { class: "msg-head" }, h("button", { type: "button", class: "btn btn-sm msg-retour", onclick: retour, "aria-label": "Retour" }, "←"),
      h("b", {}, "📋 Demandes de permission (90 derniers jours)")), h("div", { class: "msg-flux", id: "msgPerm" }, h("p", { class: "msg-vide" }, "Chargement…")));
    const { data, error } = await sb.rpc("msg_permissions", { p_jours: 90 });
    const F = document.getElementById("msgPerm"); if (!F) return;
    if (error) return F.replaceChildren(h("p", { class: "msg-vide" }, /msg_permissions|schema cache|Could not find/i.test(String(error.message || "")) ? "Pas encore activé : SQL 350 à exécuter." : "Erreur : " + err(error)));
    F.replaceChildren(...(data && data.length ? data.map(x => h("button", { type: "button", class: "msg-it", onclick: () => { const s = S.salons.find(y => y.id === x.salon_id); if (s) ouvrirSalon(s); } },
      h("div", { class: "msg-av" }, x.etat === "accorde" ? "✅" : x.etat === "refuse" ? "❌" : "⏳"),
      h("div", {}, h("b", {}, x.demandeur_nom + " · " + x.motif),
        h("small", {}, [fr(x.cree_le), x.du ? "du " + quand(x.du) : "", x.au ? "au " + quand(x.au) : "", x.par_nom ? "réponse de " + x.par_nom : ""].filter(Boolean).join(" · ")))))
      : [h("p", { class: "msg-vide" }, "Aucune demande ces 90 derniers jours.")]));
  }

  /* Photo réduite sur le téléphone (1 600 px au plus, JPEG) et vignette de 320 px : moins de données pour tous. */
  async function reduire(f, px, q, webp) {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(f); });
    try {
      const k = Math.min(1, px / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      /* v1098 : WebP quand le téléphone sait le fabriquer (même netteté, fichier plus petit) ; sinon JPEG comme avant */
      if (webp) { const w = await new Promise(ok => c.toBlob(b => ok(b), "image/webp", q - .08)); if (w && w.type === "image/webp") return w; }
      return await new Promise(ok => c.toBlob(b => ok(b), "image/jpeg", q));
    } finally { URL.revokeObjectURL(img.src); }
  }
  /* v1104 : la photo se voit tout de suite (🕓) ; elle reste dans la discussion où on l’a choisie, même si on en ouvre une autre */
  async function envoyerFichier(f, voixFlag) {
    if (!S.cur) return;
    if (TYPES.includes(String(f.type || "").split(";")[0])) {
      const t = document.getElementById("msgTxt"), ou = { cle: nouvelleCle(), salon: S.cur.id, texte: t ? t.value.trim() : "", rep: S.rep, urg: S.urg };
      const e = { salon: ou.salon, nom: f.name || "fichier", type: f.type || "", voix: !!voixFlag, url: URL.createObjectURL(f) };
      if (t) t.value = ""; annuler(); finUrgent();
      (S.envois = S.envois || []).push(e); dessinerFlux(true);
      let ok = false;
      try { ok = await envoyerFichier2(f, voixFlag, ou); } catch (x) { if (coupure(x)) ok = "coupure"; else bad("Fichier non envoyé", x); }
      if (ok === "coupure") ok = await garderFichier(f, voixFlag, ou);
      S.envois = S.envois.filter(x => x !== e); if (S.cur) dessinerFlux(false); setTimeout(() => URL.revokeObjectURL(e.url), 2000);
      if (!ok && ou.texte) { const z = document.getElementById("msgTxt"); if (z && S.cur && S.cur.id === ou.salon && !z.value.trim()) z.value = ou.texte; }
      return;
    }
    return envoyerFichier2(f, voixFlag, { salon: S.cur.id, texte: "", rep: null, urg: false });
  }
  /* v1123 : fichiers en attente du réseau, gardés dans le téléphone (IndexedDB) et renvoyés avec la même clé : jamais en double.
     Jamais sur un appareil prêté ; tout est effacé à la déconnexion ou après 7 jours. */
  const FBASE = "gstf-msg-fichiers", FMAX = 12, FPOIDS = 60 * 1024 * 1024;
  const fbase = (mode, f) => new Promise((ok, ko) => {
    const r = indexedDB.open(FBASE, 1); r.onupgradeneeded = () => r.result.createObjectStore("f", { keyPath: "cle" }); r.onerror = () => ko(r.error);
    r.onsuccess = () => { const d = r.result, t = d.transaction("f", mode), q = f(t.objectStore("f")); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { d.close(); ko(t.error); }; };
  });
  async function garderFichier(f, voixFlag, ou) {
    const x = { cle: ou.cle, u: S.moi, salon: ou.salon, blob: f, nom: f.name || "fichier", type: f.type || "", voix: !!voixFlag, texte: ou.texte || "", rep: ou.rep ? { id: ou.rep.id } : null, urg: !!ou.urg, t: Date.now() };
    if (prete()) return bad("Pas de réseau", "Sur un appareil prêté, GSTF ne garde aucun fichier. Réessayez avec du réseau.");
    if (S.fich.length >= FMAX || S.fich.reduce((n, y) => n + y.blob.size, f.size) > FPOIDS) return bad("Trop de fichiers en attente", "Attendez le réseau avant d’en ajouter d’autres.");
    try { await fbase("readwrite", b => b.put(x)); } catch { return bad("Fichier non gardé", "Ce téléphone n’a plus de place, ou refuse de garder les fichiers. Réessayez avec du réseau."); }
    S.fich.push(Object.assign(x, { url: URL.createObjectURL(f) })); if (S.cur) dessinerFlux(true);
    try { toast("⏳ Gardé sur ce téléphone", "Il partira tout seul au retour du réseau, quand GSTF est ouvert."); } catch { }
    clearTimeout(S.tFich); S.tFich = setTimeout(viderFichiers, 15000); return true;
  }
  async function oublierFichier(cle) {
    const x = S.fich.find(y => y.cle === cle); S.fich = S.fich.filter(y => y !== x); if (x) setTimeout(() => URL.revokeObjectURL(x.url), 2000);
    try { await fbase("readwrite", b => b.delete(cle)); } catch { } if (S.cur) dessinerFlux(false);
  }
  async function chargerFichiers() {
    if (S.fichLus || !window.indexedDB || prete()) return; S.fichLus = 1;
    try {
      const l = (await fbase("readonly", b => b.getAll())) || [], vieux = l.filter(x => Date.now() - x.t > 6048e5);
      vieux.forEach(x => fbase("readwrite", b => b.delete(x.cle)).catch(() => { }));
      S.fich = S.fich.concat(l.filter(x => x.u === S.moi && !vieux.includes(x) && !S.fich.some(y => y.cle === x.cle)).map(x => Object.assign(x, { url: URL.createObjectURL(x.blob) })));
    } catch { }
  }
  async function viderFichiers() {
    clearTimeout(S.tFich); await chargerFichiers();
    if (S.vidageF || !S.fich.length || navigator.onLine === false) return;
    S.vidageF = 1; let coupe = false;
    try {
      for (let x; (x = S.fich.find(y => y.u === S.moi));) {
        let r; try { r = await envoyerFichier2(new File([x.blob], x.nom, { type: x.type }), x.voix, { cle: x.cle, salon: x.salon, texte: x.texte, rep: x.rep, urg: x.urg }); } catch (e) { r = coupure(e) ? "coupure" : false; if (!r) bad("Fichier non envoyé", e); }
        if (r === "coupure") { coupe = true; break; }
        await oublierFichier(x.cle);
      }
    } finally { S.vidageF = 0; }
    if (coupe) S.tFich = setTimeout(viderFichiers, 30000);
  }
  async function envoyerFichier2(f, voixFlag, ou) {
    if (navigator.onLine === false) return "coupure";
    let type = String(f.type || "").split(";")[0], nom = voixFlag ? "Message vocal" : String(f.name || "fichier").slice(0, 80), vign = null;
    if (!TYPES.includes(type)) return bad("Fichier refusé", "Types admis : photos, PDF, Word, sons.");
    const f0 = f;
    if (/^image\/(jpeg|png|webp)$/.test(type)) {
      try { const g = await reduire(f, moiEco() ? 1280 : PHOTO_PX, moiEco() ? .72 : .8, true);   /* v1080 : sur les données mobiles, photo envoyée plus légère (environ 40 % de moins) */ if (g && g.size < f.size) { f = g; type = g.type === "image/webp" ? "image/webp" : "image/jpeg"; nom = nom.replace(/\.[a-z0-9]+$/i, "") + (type === "image/webp" ? ".webp" : ".jpg"); } vign = await reduire(f, VIGN_PX, .6); } catch { vign = null; }
    }
    if (f.size > MAX) return bad("Fichier trop gros", "5 Mo au maximum.");
    const base = ou.salon + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    const ext = type === "image/jpeg" ? "jpg" : type === "image/webp" ? "webp" : (String(f.name || "").split(".").pop() || type.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 5).toLowerCase();
    let chemin = base + "." + ext; const cv = vign ? base + "-v.jpg" : null;
    let up = await auPlus(sb.storage.from("messagerie").upload(chemin, f, { contentType: type }), 180000);
    /* v1098 : si l’espace des fichiers refuse le WebP, la photo repart aussitôt en JPEG */
    if (up.error && type === "image/webp" && f0) { try { const j = await reduire(f0, moiEco() ? 1280 : PHOTO_PX, moiEco() ? .72 : .8); if (j) { f = j; type = "image/jpeg"; chemin = base + ".jpg"; nom = nom.replace(/\.webp$/i, ".jpg"); up = await sb.storage.from("messagerie").upload(chemin, f, { contentType: type }); } } catch {} }
    if (up.error && coupure(up.error)) return "coupure";
    if (up.error) return bad("Fichier non envoyé", /quota|row-level|policy/i.test(String(up.error.message || "")) ? "L’espace des fichiers de la messagerie est plein pour le moment : les messages écrits continuent." : up.error);
    if (cv) { const v = await sb.storage.from("messagerie").upload(cv, vign, { contentType: "image/jpeg" }); if (v.error) vign = null; }
    const ok = await poster(Object.assign({ chemin, nom, type, taille: f.size }, vign ? { vignette: cv } : {}), ou);
    if (ok === "coupure") return ok;   /* le message est peut-être arrivé : on ne retire pas son fichier ; le ménage de la nuit enlève ce qui reste sans message */
    if (!ok) { try { await sb.storage.from("messagerie").remove([chemin].concat(vign ? [cv] : [])); } catch { } }
    return ok;
  }
  async function voirPhoto(fi) {
    const { data, error } = await sb.storage.from("messagerie").createSignedUrl(fi.chemin, 600);
    if (error || !data) return bad("Photo indisponible", error || "");
    const v = h("div", { class: "msg-photo", role: "dialog", "aria-label": "Photo", tabindex: "-1", onclick: () => v.remove(), onkeydown: e => { if (e.key === "Escape") v.remove(); } },
      h("button", { type: "button", "aria-label": "Fermer la photo" }, "✕"), h("img", { src: data.signedUrl, alt: fi.nom || "Photo" }), h("a", { href: data.signedUrl, target: "_blank", rel: "noopener", onclick: e => e.stopPropagation() }, "Ouvrir à part"));
    document.body.append(v); v.focus(); addEventListener("popstate", () => v.remove(), { once: true });
  }

  /* v1128 : 📷 : la caméra s’ouvre dans GSTF (téléphone et ordinateur). On prend, on regarde, on ajoute un texte, on envoie : même chemin que 📎.
     Le dernier côté choisi (selfie ou arrière) est retenu sur l’appareil. Caméra refusée : l’appareil photo du téléphone, ou un fichier. */
  async function camera() {
    if (!S.cur || document.querySelector(".msg-cam")) return;
    if (A.id) return bad("Caméra occupée", "Terminez d’abord l’appel en cours.");
    const salon = S.cur, mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    let flux = null, photo = null, url = "", ferme = false, tour = 0, cote = "user";
    try { if (localStorage.getItem("gstf-msg-camera") === "environment") cote = "environment"; } catch { }
    const film = h("video", { autoplay: true, playsinline: true, "aria-label": "Image de la caméra" }), vue = h("img", { alt: "Photo prise", hidden: true }), info = h("p", { role: "status" }, "Ouverture de la caméra…"), bas = h("div", { class: "bas" });
    film.muted = true;
    const autre = h("input", { type: "file", hidden: true, accept: "image/*", onchange: e => { const f = e.target.files[0]; if (f) montrer(f); } });
    const b = (t, nom, f, p) => h("button", Object.assign({ type: "button", title: nom, "aria-label": nom, onclick: f }, p || {}), t);
    const D = h("div", { class: "msg-cam", role: "dialog", "aria-modal": "true", "aria-label": "Prendre une photo", tabindex: "-1", onkeydown: e => { if (e.key === "Escape") quitter(); } },
      b("✕", "Fermer la caméra", () => quitter(), { class: "fermer" }), h("div", { class: "vue" }, film, vue, info), bas, autre);
    const couper = () => { tour++; if (flux) flux.getTracks().forEach(t => t.stop()); flux = null; film.srcObject = null; };
    const fermer = () => { if (ferme) return; ferme = true; couper(); if (url) URL.revokeObjectURL(url); D.remove(); removeEventListener("popstate", fermer); document.removeEventListener("visibilitychange", veille); };
    const quitter = () => { const h0 = history.state && history.state.msgCam; fermer(); if (h0) history.back(); };
    const veille = () => { if (photo) return; if (document.hidden) couper(); else if (!flux) allumer(); };
    async function allumer() {
      couper(); const n = tour; photo = null; vue.hidden = true; film.hidden = false; info.hidden = false; info.textContent = "Ouverture de la caméra…"; bas.replaceChildren();
      try {
        if (!navigator.mediaDevices) throw new Error("absente");
        const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cote, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (ferme || n !== tour) return f.getTracks().forEach(t => t.stop());
        flux = f; film.srcObject = f; const reel = (f.getVideoTracks()[0].getSettings() || {}).facingMode; film.classList.toggle("miroir", (reel || (mobile ? cote : "user")) === "user");
        await film.play().catch(() => { }); if (ferme || n !== tour) return;
        info.hidden = true;
        const plusieurs = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(x => x.kind === "videoinput").length > 1; if (ferme || n !== tour) return;
        bas.replaceChildren(h("span"), b("", "Prendre la photo", prendre, { class: "declic", id: "msgDeclic" }),
          plusieurs ? b("🔄", "Changer de caméra", () => { cote = cote === "user" ? "environment" : "user"; try { localStorage.setItem("gstf-msg-camera", cote); } catch { } allumer(); }, { class: "rond" }) : h("span"));
        document.getElementById("msgDeclic").focus();
      } catch (e) {
        if (ferme || n !== tour) return;
        film.hidden = true; info.textContent = e && e.name === "NotAllowedError" ? "La caméra n’est pas autorisée pour GSTF. Autorisez-la dans les réglages du navigateur ou du téléphone, ou utilisez le bouton ci-dessous." : e && e.name === "NotReadableError" ? "La caméra est déjà utilisée par une autre application. Fermez-la, puis réessayez." : "Aucune caméra trouvée sur cet appareil.";
        if (mobile) autre.setAttribute("capture", cote);
        bas.replaceChildren(b("Réessayer", "Réessayer", allumer, { class: "texte" }), b(mobile ? "Appareil photo" : "Choisir une photo", mobile ? "Ouvrir l’appareil photo du téléphone" : "Choisir une photo", () => autre.click(), { class: "texte" }));
      }
    }
    async function prendre() {
      if (!film.videoWidth) return;
      const c = document.createElement("canvas"); c.width = film.videoWidth; c.height = film.videoHeight; c.getContext("2d").drawImage(film, 0, 0);
      const x = await new Promise(ok => c.toBlob(ok, "image/jpeg", .92)); if (!x || ferme) return;
      montrer(new File([x], "Photo.jpg", { type: "image/jpeg" }));
    }
    function montrer(f) {
      couper(); photo = f; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); vue.src = url; vue.hidden = false; film.hidden = info.hidden = true;
      const t = document.getElementById("msgTxt"), mot = h("input", { type: "text", maxlength: "2000", placeholder: "Ajouter un texte", "aria-label": "Texte de la photo", value: t ? t.value : "" });
      const envoi = b("➤", "Envoyer la photo", () => {
        const z = document.getElementById("msgTxt"); quitter();
        if (S.cur !== salon) return bad("Photo non envoyée", "La discussion a été fermée.");
        if (z) z.value = mot.value; envoyerFichier(f);
      }, { class: "rond envoi", id: "msgCamOui" });
      mot.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); envoi.click(); } };
      bas.replaceChildren(b("↺", "Reprendre la photo", allumer, { class: "rond" }), mot, envoi); envoi.focus();
    }
    document.body.append(D); D.focus();
    try { history.pushState(Object.assign({}, history.state, { msgCam: 1 }), "", location.href); } catch { }
    addEventListener("popstate", fermer); document.addEventListener("visibilitychange", veille);
    allumer();
  }

  async function voix() {
    const B = document.getElementById("msgMic");
    if (S.rec) { S.rec.stop(); return; }
    const ou0 = S.cur;
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mt = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(flux, Object.assign({ audioBitsPerSecond: 16000 }, mt ? { mimeType: mt } : {})), morceaux = [];
      S.rec = r; B.textContent = "⏹"; B.setAttribute("aria-label", "Arrêter et envoyer");
      r.ondataavailable = e => morceaux.push(e.data);
      const fin = setTimeout(() => { if (r.state !== "inactive") r.stop(); }, VOIX_S * 1000);
      r.onstop = async () => {
        clearTimeout(fin); flux.getTracks().forEach(t => t.stop()); S.rec = null; B.replaceChildren(ico("micro")); B.setAttribute("aria-label", "Message vocal");
        const son = new Blob(morceaux, { type: r.mimeType || "audio/webm" }), A0 = document.getElementById("msgBar");
        if (S.cur !== ou0 || !A0 || !son.size) return;   /* discussion quittée pendant l’enregistrement : rien ne part */
        const url = URL.createObjectURL(son), finir = () => { annuler(); URL.revokeObjectURL(url); };
        A0.hidden = false; A0.style.flexWrap = "wrap";
        A0.replaceChildren(h("audio", { controls: true, src: url, style: "flex:1 1 100%" }), h("span", {}, "Écoutez, puis envoyez"),
          h("button", { type: "button", class: "btn btn-sm", id: "msgVoixNon", onclick: finir }, "Effacer"), h("button", { type: "button", class: "btn btn-sm", id: "msgVoixOui", onclick: () => { finir(); envoyerFichier(son, true); } }, "Envoyer le vocal"));
      };
      r.start();
    } catch (e) { S.rec = null; bad("Micro indisponible", "Autorisez le micro dans le navigateur."); }
  }

  /* ───── Direct ───── */
  function ajouter(m) {
    const d = S.dernier[m.salon_id];
    if (!d || new Date(m.cree_le) >= new Date(d.cree_le)) S.dernier[m.salon_id] = m;
    if (S.cur && m.salon_id === S.cur.id) { if (!S.msgs.some(x => x.id === m.id)) { S.msgs.push(m); dessinerFlux(false); if (m.user_id !== S.moi && !m.supprime && !appelFini(m) && !sousLesYeux()) S.nl[m.salon_id] = (S.nl[m.salon_id] || 0) + 1; } marquerLu(); if (S.cur.kind === "prive" && m.user_id !== S.moi) rafraichirExtras(); }
    else if (m.user_id !== S.moi && !m.supprime && !appelFini(m)) S.nl[m.salon_id] = (S.nl[m.salon_id] || 0) + 1;
    dessinerListe();
  }
  function abonner() {
    if (S.canal) return;
    S.canal = sb.channel("msg-direct").on("postgres_changes", { event: "*", schema: "public", table: "msg_messages" }, p => {
      const m = p.new; if (!m || !m.id) return;
      if (p.eventType === "INSERT") {
        const deja = S.msgs.some(x => x.id === m.id) || (S.dernier[m.salon_id] && S.dernier[m.salon_id].id === m.id);
        if (!deja) {
          if (!S.salons.some(s => s.id === m.salon_id)) { charger().then(() => { ajouter(m); }); }   /* nouvelle discussion privée ou nouveau groupe */
          else ajouter(m);
          if (m.user_id !== S.moi && (!S.cur || S.cur.id !== m.salon_id || !sousLesYeux())) alerte(m);
        }
      } else if (p.eventType === "UPDATE") {
        { const i = S.msgs.findIndex(x => x.id === m.id); if (i >= 0) S.msgs[i] = Object.assign(S.msgs[i], m); }
        if (S.dernier[m.salon_id] && S.dernier[m.salon_id].id === m.id) S.dernier[m.salon_id] = Object.assign({}, S.dernier[m.salon_id], m);
        dessinerFlux(false); dessinerListe();
      }
    }).on("postgres_changes", { event: "*", schema: "public", table: "msg_reactions" }, () => rafraichirExtras())
      .on("postgres_changes", { event: "*", schema: "public", table: "msg_votes" }, () => rafraichirExtras()).subscribe(st => {
        if (st !== "SUBSCRIBED") return;
        if (S.directPret) rattraper(); S.directPret = 1;   /* v1114 : le direct est revenu après une coupure */
      });
  }
  /* v1114 : messages arrivés pendant une coupure : le direct ne les renvoie pas, on les demande à la base.
     Plusieurs signaux à la fois (réseau, écran, direct) ne font qu’une demande. */
  function rattraper() { clearTimeout(S.tRattrape); S.tRattrape = setTimeout(rattraperVite, 800); }
  async function rattraperVite() {
    if (!S.moi || navigator.onLine === false) return;
    if (S.rattrape) return rattraper();
    S.rattrape = 1;
    try {
      const { data, error } = await sb.rpc("msg_non_lus"); if (error || !Array.isArray(data)) return;
      if (data.some(y => !S.salons.some(s => s.id === y.salon_id))) await charger();   /* nouvelle discussion */
      else data.forEach(y => { S.nl[y.salon_id] = y.non_lus || 0; if (y.dernier) S.dernier[y.salon_id] = y.dernier; });
      const s = S.cur;
      if (s) {
        const q = await derniers(s);
        if (S.cur === s && !q.error) { fusionner(q.data || []); garderMsgs(s.id, S.msgs); await chargerExtras(); if (S.cur === s) { await dessinerFlux(false); marquerLu(); } }
      }
      dessinerListe(); compterSignaux();
    } catch { } finally { S.rattrape = 0; }
  }
  /* v1139 : un appel refusé ou abouti n’est pas un message à lire : on y a déjà répondu (SQL 366 : même règle dans la base) */
  const appelFini = m => !!m && !m.fichier && /^(📞 Appel vocal|🎥 Appel vidéo) · (refusé|\d)/.test(m.texte || "");
  function alerte(m) {
    if (appelFini(m)) return;
    if (enSilence() && !m.urgent) return;   /* v1071 : silence pendant les offices */
    try { const A = new (window.AudioContext || window.webkitAudioContext)(), o = A.createOscillator(), g = A.createGain(); o.connect(g); g.connect(A.destination); o.frequency.value = 880; g.gain.value = .06; o.start(); o.stop(A.currentTime + .12); } catch { }
    try { if (window.Notification && Notification.permission === "granted" && document.hidden) new Notification("GSTF · " + nomDe(m.user_id), { body: resume(m) }); } catch { }
  }
  /* v1112 : discussion lue : sa notification (message, appel en absence) disparaît, et la pastille de l’icône avec elle */
  function effacerSignal(id) {
    try { navigator.serviceWorker && navigator.serviceWorker.getRegistration().then(r => r && r.getNotifications && r.getNotifications().then(l => l.forEach(n => { if (n.tag === "msg-" + id || n.tag === "manque-" + id || (n.tag === "appel-" + id && !A.entrant)) n.close(); }))).catch(() => { }); } catch { }
  }
  function pastille(n) {
    if (S.pastille === n) return; S.pastille = n;
    try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => { }); } catch { }
  }
  async function marquerLu() {
    if (!sousLesYeux() || !S.msgs.length) return;   /* v1114 : jamais « vu » écran éteint ou page cachée */
    effacerSignal(S.cur.id);
    /* v1114 : lu jusqu’au dernier message affiché (avant : l’heure du téléphone, qui marquait lus des messages pas encore reçus) */
    const t = S.msgs[S.msgs.length - 1].cree_le; S.nl[S.cur.id] = 0;
    sb.from("msg_lus").upsert({ user_id: S.moi, salon_id: S.cur.id, lu_jusque: t }).then(() => { }, () => { });
  }

  /* v1079 : sur téléphone, une discussion ouverte prend tout l’écran (comme WhatsApp). Avant, la zone d’écriture tombait
     sous la barre du bas, le bouton « ? » et « ⚠️ » : on croyait ne pas pouvoir envoyer de message. */
  /* ═════════ v1069 : appels vocaux et vidéo à deux (discussions privées) ═════════
     Signalisation : canal privé « appel:<discussion> » (offre, réponse, candidats, raccroche) ; sonnerie : canal privé
     « appels:<personne appelée> » toutes les 3 s pendant 60 s (v1076, avant 45 s), plus une notification par « inviter » (action appel_sonner).
     Les règles d’accès aux canaux sont dans le SQL 348 (seuls les deux membres de la discussion). */
  const SONNE_MS = 60000, STUN = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  const A = { pc: null, canal: null, flux: null, id: null, salon: null, video: false, role: null, etat: "", debut: 0, minuterie: 0, sonnerie: 0, son: null, file: [], ecoute: null, relais: null, entrant: null };
  const autreDe = s => ((S.membres || []).find(x => x.salon_id === s.id && x.user_id !== S.moi) || {}).user_id;
  /* v1080 : appels économes. La voix est toujours légère (Opus 20 kbit/s, rien pendant les silences, pertes corrigées).
     Sur les données mobiles (ou « 📶 toujours économiser »), la vidéo est petite et lente ; chaque téléphone dit à l’autre
     s’il paie ses données (« eco ») et l’image envoyée s’aligne sur le plus économe des deux. Un téléphone qui ne regarde
     pas l’image (GSTF caché, budget atteint) demande à l’autre de ne plus l’envoyer (« voir »). Budget vidéo : 5 Mo par
     appel sur les données mobiles. La consommation s’affiche pendant l’appel et reste dans la trace de la discussion. */
  const ECO_CLE = "gstf_eco", BUDGET_MO = 5, MOIS_CLE = "gstf_mo_appels";
  function surMobile() { try { const c = navigator.connection; if (!c) return false; return c.type === "cellular" || !!c.saveData || (!c.type && /(^|-)2g|3g/.test(c.effectiveType || "")); } catch { return false; } }
  function moiEco() { try { return localStorage.getItem(ECO_CLE) === "1" || surMobile(); } catch { return surMobile(); } }
  const ecoAppel = () => !!(A.moiEco || A.autreEco);
  /* v1109 : ✨ Image nette. Sur les données mobiles, 360 lignes et 300 kbit/s au lieu de 240 et 120, seulement si LES DEUX personnes
     l’acceptent (chacune paie ses données ; aucun chiffre affiché avant mesure réelle). Jamais gardée d’un appel à l’autre. Réseau faible : les
     paliers habituels reprennent. Un téléphone resté sur une ancienne version ne répond pas : la demande s’annule après 30 s. */
  const NET_MO = 25, imageNette = () => !!(A.moiNet && A.autreNet);
  const pasBudget = () => (imageNette() ? NET_MO : BUDGET_MO) * 1048576;
  async function netAppliquer(avant) {
    const on = imageNette(); if (on || !A.moiNet) { clearTimeout(A.netAttente); A.netAttente = 0; }
    const b = document.getElementById("msgAppelNet"); if (b) { b.classList.toggle("off", !A.moiNet); b.setAttribute("aria-pressed", String(on)); }
    if (on !== avant && A.pc) {
      A.netRates = 0; A.plus = false; A.plusRates = 0; A.netT = Date.now(); A.mauvais = A.bons = 0;
      if (on && (A.budgetAtteint || A.demandeT)) budgetContinuer(); else A.budget = (A.vid || 0) + pasBudget();
      const t = A.flux && A.flux.getVideoTracks()[0], pc = A.pc;
      if (t) {
        try { t.contentHint = ""; } catch { }
        try { if (on) await t.applyConstraints({ width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }); else if (moiEco()) await t.applyConstraints({ width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15, max: 15 } }); } catch { }
      }
      if (A.pc !== pc) return;
      await regler(A.niveau || 0, true);
    }
    bandeauPause();
  }
  function netChoisir(on) {   /* mon choix : demander, accepter, refuser ou arrêter */
    if (!A.debut || !A.video) return; const avant = imageNette();
    A.moiNet = on; if (!on) A.autreNet = false;
    signal("nette", { on });
    clearTimeout(A.netAttente); A.netAttente = 0;
    if (on && !A.autreNet) A.netAttente = setTimeout(() => { A.netAttente = 0; if (A.id && A.moiNet && !A.autreNet) { netChoisir(false); toast("✨ Image nette", "Pas de réponse : l’appel continue comme avant."); } }, 30000);
    netAppliquer(avant);
  }
  function netRecu(on) {
    const avant = imageNette(), demandee = A.moiNet;
    A.autreNet = on; if (!on) A.moiNet = false;
    if (!on && demandee) toast("✨ Image nette", avant ? "Arrêtée par l’autre personne." : "L’autre personne préfère garder la petite image.");
    netAppliquer(avant);
  }
  const mo = o => (o / 1048576).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " Mo";
  const voixDebit = () => (wifi() ? 32000 : 24000), ecoVoulue = () => { try { return localStorage.getItem(ECO_CLE) === "1"; } catch { return false; } }, wifi = () => { const c = navigator.connection || {}; return c.type ? /wifi|ethernet/.test(c.type) : false; };
  /* v1152 : la voix s’allège après deux mesures avec des pertes (8 s), et redevient claire après six bonnes mesures (24 s) */
  function voixSelonReseau(perte) {   // A.voixMal, A.voixBonne : remis à zéro à chaque appel
    if (perte > .08) { A.voixBonne = 0; if (++A.voixMal >= 2 && !A.voixBasse) { A.voixBasse = true; prioriteVoix(); } }
    else { A.voixMal = 0; if (A.voixBasse && perte < .03 && ++A.voixBonne >= 6) { A.voixBasse = false; A.voixBonne = 0; prioriteVoix(); } }
  }
  function sdpEco(d) {
    try {
      const m = /a=rtpmap:(\d+) opus\/48000/i.exec(d.sdp); if (!m) return d;
      /* v1091 : épargner les octets des séminaristes : voix « large bande » (16 kHz, la parole entière), 16 kbit/s au plus
         (12 en 2G), rien pendant les silences, pertes corrigées, et paquets de 60 ms au lieu de 20 : trois fois moins
         d’en-têtes, qui pèsent autant que la voix elle-même à ce débit. Un peu plus de délai (40 ms), inaudible. */
      const g2 = (() => { try { return /2g/.test((navigator.connection && navigator.connection.effectiveType) || ""); } catch { return false; } })();
      /* v1152 : demande du Père Préfet : meilleure voix, mais données épargnées. Données mobiles : 24 kbit/s et 24 kHz (avant 16 et 16),
         Wi-Fi : 32 kbit/s et 48 kHz ; paquets de 40 ms.
         NE PAS remettre 60 ms au-dessus de 20 kbit/s : à chaque pause, Chromium envoie alors des rafales (0,8 Mo/min mesurés au lieu de 0,4). Chaque téléphone annonce ce qu’IL veut recevoir et limite
         ce qu’IL envoie (prioriteVoix) : celui qui est en données mobiles est protégé même si l’autre est en Wi-Fi. */
      const claire = !g2 && !ecoVoulue(), large = claire && wifi(), lot = claire ? 40 : 60, hz = large ? 48000 : claire ? 24000 : 16000;
      const pt = m[1], re = new RegExp("a=fmtp:" + pt + " ([^\\r\\n]*)"), aj = ["maxaveragebitrate=" + (g2 ? 12000 : claire ? voixDebit() : 16000), "maxplaybackrate=" + hz, "sprop-maxcapturerate=" + hz, "usedtx=1", "useinbandfec=1", "stereo=0", "minptime=20"];
      let sdp = re.test(d.sdp) ? d.sdp.replace(re, (x, q) => "a=fmtp:" + pt + " " + q.split(";").map(k => k.trim()).filter(k => k && !/^(maxaveragebitrate|maxplaybackrate|sprop-maxcapturerate|usedtx|useinbandfec|stereo|minptime)=/.test(k)).concat(aj).join(";"))
        : d.sdp.replace(m[0], m[0] + "\r\na=fmtp:" + pt + " " + aj.join(";"));
      sdp = sdp.replace(/(m=audio[^\r\n]*\r\n)((?:(?!m=)[^\r\n]*\r\n)*)/, (x, ligne, reste) => ligne + reste.replace(/a=(ptime|maxptime):[^\r\n]*\r\n/g, "") + "a=ptime:" + lot + "\r\na=maxptime:120\r\n");
      return { type: d.type, sdp };
    } catch { return d; }
  }
  async function prioriteVoix() {
    try { const snd = A.pc && A.pc.getSenders().find(y => y.track && y.track.kind === "audio"); if (!snd) return; const p = snd.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; p.encodings[0].priority = "high"; p.encodings[0].networkPriority = "high"; p.encodings[0].maxBitrate = A.voixBasse || ecoVoulue() ? 16000 : voixDebit();   /* v1091, v1152 */ await snd.setParameters(p); } catch { }
  }
  const appliquer = () => regler(A.niveau || 0, true);
  function ecoBasculer() { try { localStorage.getItem(ECO_CLE) === "1" ? localStorage.removeItem(ECO_CLE) : localStorage.setItem(ECO_CLE, "1"); if (localStorage.getItem(ECO_CLE) === "1" && A.moiNet) netChoisir(false); } catch { } A.moiEco = moiEco(); signal("eco", { on: A.moiEco }); A.mauvais = 0; if (A.niveau === 3) regler(2); else appliquer(); return A.moiEco; }
  try { navigator.connection && navigator.connection.addEventListener("change", () => { if (!A.id || !A.debut) return; const e = moiEco(); if (e !== A.moiEco) { A.moiEco = e; signal("eco", { on: e }); appliquer(); } prioriteVoix(); }); } catch { }
  document.addEventListener("visibilitychange", () => { if (A.id && A.debut && A.video) { signal("voir", { on: !document.hidden && !A.budgetAtteint }); direPause(); } });
  const AVERT_VIDEO = "🎥 Vous êtes sur les données mobiles.\n\nUn appel vidéo consomme beaucoup plus de données que la voix seule, même en petite image.\n\nOK : appel vidéo · Annuler : voix seule";
  /* v1151 : une demande déjà partie est attendue, pas refaite (avant : deux demandes l’une après l’autre au décroché) */
  function serveursIce() {
    if (A.relais && A.relais.t > Date.now() - (A.relais.vide ? 2e4 : 6 * 36e5)) return Promise.resolve(A.relais.l);
    return A.relaisP || (A.relaisP = demanderRelais().finally(() => { A.relaisP = null; }));
  }
  async function demanderRelais() {
    let l = [];
    try { const r = await sb.functions.invoke("inviter", { body: { action: "appel_relais" } }); if (r && r.data && Array.isArray(r.data.iceServers)) l = r.data.iceServers; } catch { }
    A.relais = { t: Date.now(), l: STUN.concat(l), vide: !l.length };   /* v1111 : une demande échouée n’est plus gardée 6 heures (appels sans relais, bloqués sur « Connexion… ») */
    return A.relais.l;
  }
  function ecouterAppels() {
    if (A.ecoute || !S.moi) return;
    try {
      A.ecoute = sb.channel("appels:" + S.moi, { config: { private: true } })
        .on("broadcast", { event: "sonne" }, ({ payload: p }) => appelEntrant(p))
        .on("broadcast", { event: "annule" }, ({ payload: p }) => { if (A.entrant && A.entrant.id === p.id) { fermerNotifAppel(A.entrant.salon); finSonnerie(); fermerEcran(); A.entrant = null; if (!p.motif) try { toast("📞 Appel manqué", nomDe(p.de)); } catch { } } })
        .subscribe();
    } catch { A.ecoute = null; }
  }
  function sonnerie(on) {
    clearInterval(A.son); A.son = null; arreterMusique();
    if (!on) { try { navigator.vibrate && navigator.vibrate(0); } catch { } return; }
    if (enSilence()) return;   /* v1071 : pendant un office, l’appel s’affiche sans sonner */
    const c = sonnerieChoisie(); A.sonJoue = c;
    if (c === "musique") { const vib = () => { try { navigator.vibrate && navigator.vibrate([400, 200, 400]); } catch { } }; vib(); A.son = setInterval(vib, 3000); jouerMusique(() => { if (A.sonJoue !== "musique" || !A.son) return; clearInterval(A.son); A.sonJoue = "telephone"; jouerSonnerie("telephone"); A.son = setInterval(() => jouerSonnerie("telephone"), SONNERIES.telephone.toutes); }); return; }
    jouerSonnerie(c); A.son = setInterval(() => jouerSonnerie(c), SONNERIES[c].toutes);
  }
  /* v1105 : 🎵 sonnerie au choix, gardée sur ce téléphone. Les sons sont fabriqués par le téléphone (notes : fréquence en Hz,
     début et durée en secondes) : rien à télécharger. Téléphone verrouillé : c’est Android qui sonne, avec son propre réglage. */
  const SONNERIES = {
    classique: { nom: "Classique", dit: "un bip toutes les 2 secondes", toutes: 2000, vol: .08, notes: [[660, 0, .45]] },
    telephone: { nom: "Téléphone", dit: "deux coups rapprochés", toutes: 3000, vol: .16, notes: [[440, 0, .4], [480, 0, .4], [440, .6, .4], [480, .6, .4]] },
    cloches: { nom: "Cloches", dit: "trois cloches qui descendent", toutes: 3500, vol: .2, doux: true, notes: [[784, 0, 1.4], [659, .5, 1.4], [523, 1, 1.8]] },
    douce: { nom: "Douce", dit: "deux notes calmes", toutes: 3000, vol: .12, doux: true, notes: [[523, 0, .9], [659, .45, 1.1]] },
    montante: { nom: "Montante", dit: "vive, pour un lieu bruyant", toutes: 2200, vol: .24, notes: [[523, 0, .16], [659, .18, .16], [784, .36, .16], [1047, .54, .4]] },
    vibreur: { nom: "Vibreur seul", dit: "aucun son", toutes: 2000, vol: 0, notes: [] }
  };
  const sonnerieChoisie = () => { try { const c = localStorage.getItem("gstf-sonnerie"); if (c === "musique") return prete() ? "telephone" : c; return Object.prototype.hasOwnProperty.call(SONNERIES, c) ? c : "classique"; } catch { return "classique"; } };
  function jouerSonnerie(cle) {
    const s = SONNERIES[cle];
    try {
      if (s.notes.length) {
        const C = new (window.AudioContext || window.webkitAudioContext)(), t0 = C.currentTime + .02; let fin = 0;
        for (const [f, d, l] of s.notes) {
          const o = C.createOscillator(), g = C.createGain(); o.connect(g); g.connect(C.destination); o.frequency.value = f;
          g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(s.vol, t0 + d + .02);
          if (s.doux) g.gain.exponentialRampToValueAtTime(.001, t0 + d + l); else { g.gain.setValueAtTime(s.vol, t0 + d + l - .03); g.gain.linearRampToValueAtTime(0, t0 + d + l); }
          o.start(t0 + d); o.stop(t0 + d + l); fin = Math.max(fin, d + l);
        }
        setTimeout(() => C.close(), fin * 1000 + 400);
      }
    } catch { }
    try { navigator.vibrate && navigator.vibrate([400, 200, 400]); } catch { }
  }
  /* Musique du téléphone comme sonnerie : le morceau est gardé sur ce téléphone seulement (IndexedDB), jamais envoyé.
     Fichier illisible, effacé, ou son bloqué par le navigateur : la sonnerie « Téléphone » le remplace. */
  const MUS = { el: null, url: "", tour: 0, fin: 0 }, MUSMAX = 20 * 1024 * 1024;
  const musBase = (mode, f) => new Promise((ok, ko) => {
    const r = indexedDB.open("gstf-sonnerie", 1); r.onupgradeneeded = () => r.result.createObjectStore("m"); r.onerror = () => ko(r.error);
    r.onsuccess = () => { const d = r.result, t = d.transaction("m", mode), q = f(t.objectStore("m")); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { d.close(); ko(t.error); }; };
  });
  function arreterMusique() {
    MUS.tour++; clearTimeout(MUS.fin);
    if (MUS.el) { try { MUS.el.pause(); } catch { } MUS.el = A.mus = null; }
    if (MUS.url) { URL.revokeObjectURL(MUS.url); MUS.url = ""; }
  }
  async function jouerMusique(echec, fichier, duree) {
    arreterMusique(); const tour = MUS.tour;
    try {
      const f = fichier || await musBase("readonly", b => b.get("son")); if (tour !== MUS.tour) return false;
      if (!f) throw new Error("absente");
      MUS.url = URL.createObjectURL(f); const e = A.mus = MUS.el = new Audio(MUS.url); e.loop = true; await e.play();
      if (tour !== MUS.tour) { e.pause(); return false; }
      if (duree) MUS.fin = setTimeout(arreterMusique, duree);
      return true;
    } catch { if (tour === MUS.tour) { arreterMusique(); if (echec) echec(); } return false; }
  }
  const musiqueNom = () => { try { return localStorage.getItem("gstf-sonnerie-nom") || ""; } catch { return ""; } };
  async function choisirMusique(f, apres) {
    if (!f) return;
    if (prete()) return bad("Appareil prêté", "GSTF n’y garde aucune musique. Choisissez une des autres sonneries.");
    if (f.size > MUSMAX) return bad("Musique trop lourde", "Choisissez un morceau de moins de 20 Mo.");
    if (!await jouerMusique(null, f, 8000)) return bad("Musique illisible", "Ce téléphone ne peut pas lire ce fichier. Essayez un MP3.");
    try { await musBase("readwrite", b => b.put(f, "son")); localStorage.setItem("gstf-sonnerie-nom", String(f.name || "Ma musique").slice(0, 80)); localStorage.setItem("gstf-sonnerie", "musique"); }
    catch { arreterMusique(); return bad("Musique non gardée", "Ce téléphone n’a plus de place, ou refuse de garder les fichiers."); }
    apres();
  }
  function panneauSonnerie() {
    const F = panneau("🎵 Sonnerie des appels", "msgSonF"); if (!F) return;
    const choix = sonnerieChoisie();
    F.replaceChildren(h("p", { class: "text-sm" }, "Touchez une sonnerie pour l’entendre et la choisir. Elle est gardée sur ce téléphone."),
      ...Object.keys(SONNERIES).map(k => h("button", { type: "button", class: "msg-it", "data-son": k, "aria-pressed": String(k === choix), onclick: () => {
        try { localStorage.setItem("gstf-sonnerie", k); } catch { }
        arreterMusique(); jouerSonnerie(k);
        F.querySelectorAll("[data-son]").forEach(b => { const oui = b.dataset.son === k; b.setAttribute("aria-pressed", String(oui)); b.querySelector(".msg-av").textContent = oui ? "✅" : "🎵"; });
      } }, h("div", { class: "msg-av" }, k === choix ? "✅" : "🎵"), h("div", {}, h("b", {}, SONNERIES[k].nom), h("small", {}, SONNERIES[k].dit)))),
      ...(prete() ? [] : [h("button", { type: "button", class: "msg-it", "data-son": "musique", "aria-pressed": String(choix === "musique"), onclick: () => F.querySelector("#msgSonFichier").click() },
        h("div", { class: "msg-av" }, choix === "musique" ? "✅" : "🎵"), h("div", {}, h("b", {}, "Choisir une musique"), h("small", { id: "msgSonNom" }, choix === "musique" && musiqueNom() || "un morceau gardé dans ce téléphone"))),
      h("input", { type: "file", id: "msgSonFichier", accept: "audio/*", hidden: true, "aria-label": "Choisir une musique", onchange: ev => { const z = ev.target, f = z.files[0]; z.value = ""; choisirMusique(f, () => {
        const n = F.querySelector("#msgSonNom"); if (n) n.textContent = musiqueNom();
        F.querySelectorAll("[data-son]").forEach(b => { const oui = b.dataset.son === "musique"; b.setAttribute("aria-pressed", String(oui)); b.querySelector(".msg-av").textContent = oui ? "✅" : "🎵"; });
      }); } })]),
      ...(/Android/i.test(navigator.userAgent) && (() => { try { return !!sessionStorage.getItem("gstf_app_v"); } catch { return false; } })() ? [h("a", { class: "msg-it", id: "msgSonTel", href: "intent://sonnerie#Intent;scheme=gstfapp;package=ovh.gstf_faliarivo.app;end" },
        h("div", { class: "msg-av" }, "📱"), h("div", {}, h("b", {}, "Sonneries du téléphone"), h("small", {}, "pour le téléphone verrouillé")))] : []),
      h("p", { class: "text-sm text-muted" }, "Ce choix vaut quand GSTF est ouvert. Téléphone verrouillé, avec l’application Android : Paramètres › Applications › GSTF › Notifications › « Appels GSTF » › Son. Pendant un office, rien ne sonne."));
  }
  function finSonnerie() { sonnerie(false); clearInterval(A.sonnerie); A.sonnerie = 0; tonalite(false); }
  /* v1083 : tonalité d’attente chez l’APPELANT (« tuut… tuut… » : 440 Hz, 1,5 s de son, 3,5 s de silence, comme en France),
     de l’appel jusqu’au décroché, au refus, à l’annulation ou à « Pas de réponse ». Avant, l’appelant n’entendait rien et
     croyait l’appel muet (signalé par le Père Préfet le 21 décembre 2026). Silencieuse pendant un office. */
  /* v1089 : la v1083 ne s’entendait pas sur Android (essai du 21/12) : le son, fabriqué après plusieurs étapes, était bloqué.
     Maintenant : un vrai fichier son (fabriqué une fois sur le téléphone, sans réseau) est « débloqué » dès le toucher sur 📞,
     puis joué en boucle (1,5 s de 440 Hz, 3,5 s de silence) ; plus fort qu’avant. */
  const TON = { el: null };
  function tonaliteWav() {
    const f = 8000, n = f * 5, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const ec = (o, t) => { for (let k = 0; k < t.length; k++) v.setUint8(o + k, t.charCodeAt(k)); };
    ec(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); ec(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, f, true); v.setUint32(28, f * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ec(36, "data"); v.setUint32(40, n * 2, true);
    const son = f * 1.5, fondu = f * 0.02;
    for (let k = 0; k < n; k++) { let a = 0; if (k < son) { a = Math.sin(2 * Math.PI * 440 * k / f) * 0.45; if (k < fondu) a *= k / fondu; if (k > son - fondu) a *= (son - k) / fondu; } v.setInt16(44 + k * 2, Math.round(a * 32767), true); }
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  function debloquerTonalite() {   /* à appeler PENDANT le toucher sur 📞 / 🎥, avant toute attente */
    try {
      if (!TON.el) { TON.el = new Audio(tonaliteWav()); TON.el.loop = true; TON.el.preload = "auto"; }
      const e = TON.el; e.muted = true; const p = e.play(); if (p && p.then) p.then(() => { if (!A.tonA) { e.pause(); e.currentTime = 0; } e.muted = false; }, () => { e.muted = false; }); else e.muted = false;
    } catch { }
  }
  function tonalite(on) {
    const e = TON.el;
    if (!on) { A.tonA = null; try { if (e) { e.pause(); e.currentTime = 0; } } catch { } return; }
    if (enSilence() || !e) return;
    A.tonA = e; try { e.muted = false; e.currentTime = 0; const p = e.play(); if (p && p.catch) p.catch(() => { }); } catch { }
  }
  function ecran(titre, sous, boutons, video) {
    fermerEcran();
    const qui = (A.salon && autreDe(A.salon)) || (A.entrant && A.entrant.de);
    const E = h("div", { class: "msg-appel", id: "msgAppel", role: "dialog", "aria-label": "Appel" },
      video ? h("video", { class: "loin", id: "msgVidLoin", autoplay: true, playsinline: true }) : h("audio", { id: "msgVidLoin", autoplay: true }),
      video ? h("video", { class: "moi", id: "msgVidMoi", autoplay: true, playsinline: true, muted: true }) : null,
      h("div", { class: "av", id: "msgAppelAv" }, initiale(nomDe(qui))),
      h("div", { class: "qui" }, h("b", {}, nomDe(qui)), h("span", { id: "msgAppelEtat" }, titre), h("div", { id: "msgAppelSous", class: "text-sm" }, sous || ""), h("div", { class: "abs", id: "msgAppelAbs", role: "status", hidden: true }), h("div", { id: "msgAppelReseau", class: "text-xs" }), h("div", { id: "msgAppelMo", class: "text-xs" })),
      h("div", { class: "infos" }, h("b", {}, nomDe(qui)), h("div", { id: "msgAppelDuree", class: "text-sm" })),
      video ? h("div", { class: "pause", id: "msgAppelPause", role: "status", hidden: true }) : null,
      h("div", { class: "bts" }, boutons));
    /* v1094 : en vidéo, dès que l’image de l’autre arrive, plein écran sans écritures ; un toucher les montre 4 s */
    E.addEventListener("click", ev => { if (!E.classList.contains("plein") || ev.target.closest(".bts button")) return; E.classList.remove("calme"); clearTimeout(A.calmeT); A.calmeT = setTimeout(() => E.classList.add("calme"), 4000); });
    document.body.append(E);
    const m = document.getElementById("msgVidMoi"); if (m) m.muted = true;
    attacherFlux();
    return E;
  }
  function fermerEcran() { const E = document.getElementById("msgAppel"); if (E) E.remove(); }
  const etat = (t, sous) => { A.etat = t; const e = document.getElementById("msgAppelEtat"); if (e) e.textContent = t; if (sous !== undefined) { const x = document.getElementById("msgAppelSous"); if (x) x.textContent = sous; } };
  function attacherFlux() {
    const m = document.getElementById("msgVidMoi"); if (m && A.flux && m.srcObject !== A.flux) m.srcObject = A.flux;
    const l = document.getElementById("msgVidLoin"); if (l && A.loin && l.srcObject !== A.loin) { l.srcObject = A.loin; l.play && l.play().catch(() => { }); }
    const av = document.getElementById("msgAppelAv"); if (av) av.hidden = !!(A.video && A.loin && A.loin.getVideoTracks().length);
    if (l && A.video && !l.dataset.ecoute) { l.dataset.ecoute = "1"; ["loadeddata", "playing", "resize"].forEach(e => l.addEventListener(e, pleinEcran)); l.addEventListener("pause", () => { if (A.debut && !document.hidden) setTimeout(() => l.isConnected && l.paused && l.play().catch(() => { }), 300); }); }   /* v1104 : une notification peut arrêter le lecteur : il repart seul */
    pleinEcran();
  }
  function pleinEcran() {   /* v1094 */
    const E = document.getElementById("msgAppel"), l = document.getElementById("msgVidLoin");
    const t = A.loin && A.loin.getVideoTracks()[0], image = !!(E && A.video && A.debut && l && l.videoWidth > 0 && t && !t.muted && t.readyState === "live");
    if (!E) return;
    if (image && !E.classList.contains("plein")) { E.classList.add("plein"); clearTimeout(A.calmeT); A.calmeT = setTimeout(() => E.classList.add("calme"), 4000); }
    else if (!image && E.classList.contains("plein")) E.classList.remove("plein", "calme");
    if (t && !t.__ecoute) { t.__ecoute = 1; t.addEventListener("mute", pleinEcran); t.addEventListener("unmute", pleinEcran); }
    const d = document.getElementById("msgAppelDuree"); if (d && A.debut) d.textContent = duree();
  }
  function boutonsEnCours() {
    const micro = h("button", { type: "button", title: "Couper le micro", "aria-label": "Micro", onclick: () => { const t = A.flux && A.flux.getAudioTracks()[0]; if (!t) return; t.enabled = !t.enabled; micro.classList.toggle("off", !t.enabled); micro.textContent = t.enabled ? "🎙️" : "🔇"; } }, "🎙️");
    const cam = A.video ? h("button", { type: "button", title: "Couper la caméra", "aria-label": "Caméra", onclick: () => { const t = A.flux && A.flux.getVideoTracks()[0]; if (!t) return; t.enabled = !t.enabled; cam.classList.toggle("off", !t.enabled); cam.textContent = t.enabled ? "📷" : "🚫"; direPause(); } }, "📷") : null;
    const eco = A.video ? h("button", { type: "button", title: "Économiser les données (petite image)", "aria-label": "Économie de données", class: moiEco() ? "" : "off", onclick: () => { eco.classList.toggle("off", !ecoBasculer()); } }, "📶") : null;
    const net = A.video ? h("button", { type: "button", id: "msgAppelNet", title: "Image nette (consomme plus de données)", "aria-label": "Image nette", "aria-pressed": String(imageNette()), class: A.moiNet ? "" : "off", onclick: () => {
      if (A.moiNet) return netChoisir(false);
      if (!ecoAppel() && !A.autreNet) return toast("✨ Image nette", "L’image est déjà à sa meilleure qualité : elle suit votre réseau.");
      netChoisir(true); } }, "✨") : null;   /* v1109 */
    return [micro, cam, eco, net, h("button", { type: "button", class: "rouge", title: "Raccrocher", "aria-label": "Raccrocher", onclick: () => raccrocher(true) }, "✆")];
  }
  /* v1091 : rues bruyantes (Antananarivo) : suppression du bruit, de l’écho, volume réglé tout seul, isolement de la voix
     quand le téléphone le sait faire ; une seule voie (mono) : la qualité vient de là, pas du débit. */
  async function media(video) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, voiceIsolation: true }, video: video ? Object.assign({ facingMode: "user" }, moiEco() ? { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15, max: 15 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }) : false }); }
    catch (e) { if (video) { try { const f = await navigator.mediaDevices.getUserMedia({ audio: true }); A.video = false; toast("Caméra indisponible", "L’appel continue en voix seule."); return f; } catch { } } throw e; }
  }
  /* v1111 : un message perdu (3G) laissait l’appel sur « Connexion… » sans fin : on le renvoie toutes les 5 s, et on arrête après 40 s */
  function veillerConnexion() {
    clearInterval(A.veille); const id = A.id, t0 = Date.now();
    A.veille = setInterval(() => {
      if (A.id !== id || A.debut) return clearInterval(A.veille);
      if (Date.now() - t0 > 40000) { clearInterval(A.veille); etat("Connexion impossible", "Le réseau est trop faible ou bloque l’appel. Réessayez, si possible en Wi-Fi."); setTimeout(() => { if (A.id === id && !A.debut) raccrocher(true, "echec"); }, 4000); return; }
      const pc = A.pc;
      if (A.role === "appele" && !pc) signal("accepte", { video: A.video });
      else if (A.role === "appelant" && pc && pc.signalingState === "have-local-offer" && pc.localDescription) signal("offre", { sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription });
    }, 5000);
  }
  async function preparerPc() {
    const pc = new RTCPeerConnection({ iceServers: await serveursIce() });
    A.pc = pc; A.loin = new MediaStream();
    if (A.flux) A.flux.getTracks().forEach(t => pc.addTrack(t, A.flux)); else pc.addTransceiver("audio", { direction: "sendrecv", streams: [new MediaStream()] });   /* v1151 */
    try { const caps = RTCRtpSender.getCapabilities && RTCRtpSender.getCapabilities("video"), rang = c => /vp9/i.test(c.mimeType) ? 0 : /vp8/i.test(c.mimeType) ? 1 : /h264/i.test(c.mimeType) ? 2 : 3; if (caps) pc.getTransceivers().forEach(t => { if (t.sender.track && t.sender.track.kind === "video" && t.setCodecPreferences) t.setCodecPreferences(caps.codecs.slice().sort((a, b) => rang(a) - rang(b))); }); } catch { }   /* v1080 : VP9, environ 30 % de moins que VP8 */
    pc.ontrack = ev => { ev.streams[0] ? (A.loin = ev.streams[0]) : A.loin.addTrack(ev.track); attacherFlux(); };
    pc.onicecandidate = ev => { if (ev.candidate) signal("ice", { c: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate }); };
    pc.onconnectionstatechange = () => {
      const c = pc.connectionState;
      if (c === "connected") {
        if (A.perdu) { A.perdu = 0; clearTimeout(A.tRelance); clearTimeout(A.tAbandon); A.sansImage = 0; bandeauPause(); }
        if (!A.debut) { A.debut = Date.now(); A.minuterie = setInterval(() => { etat("En communication", duree()); const d = document.getElementById("msgAppelDuree"); if (d) d.textContent = duree(); }, 1000); pleinEcran(); garderEcran().then(voile); }
        if (!A.qualite) { A.qualite = setInterval(mesurer, 4000); A.moiEco = moiEco(); signal("eco", { on: A.moiEco }); prioriteVoix(); if (A.video) { try { const t = A.flux && A.flux.getVideoTracks()[0]; if (t) t.contentHint = "";   /* v1111 : « motion » sacrifiait la netteté */ } catch { } try { const v = (navigator.connection && navigator.connection.effectiveType) || ""; if (/2g/.test(v) || (/3g/.test(v) && !ecoAppel())) regler(1); else appliquer();   /* v1111 : en 3G, l’économie de données plafonne déjà : commencer par la meilleure petite image */ } catch { } } }
        etat("En communication", duree());
      }
      else if (c === "failed" || c === "disconnected") {
        /* v1104 : la 4G coupe ou le téléphone passe au Wi-Fi : l’appel se reconnecte tout seul (nouvelle négociation, « ICE restart »)
           au lieu de tomber. Abandon seulement après 20 secondes sans retour (avant : raccroché 2,5 s après l’échec). */
        if (!A.debut) { if (c === "failed") { etat("Connexion impossible", "Le réseau ne permet pas l’appel (relais nécessaire)."); setTimeout(() => raccrocher(true, "echec"), 2500); } return; }
        etat("Reconnexion…", "Le réseau a changé : l’appel reprend tout seul.");
        if (!A.perdu) A.perdu = Date.now(); bandeauPause();
        clearTimeout(A.tRelance); A.tRelance = setTimeout(() => relancer(pc), c === "failed" ? 0 : 2500);
        clearTimeout(A.tAbandon); A.tAbandon = setTimeout(() => { if (A.pc === pc && pc.connectionState !== "connected") { etat("Appel coupé", "Le réseau n’est pas revenu."); raccrocher(true, "echec"); } }, 20000);
      }
    };
    return pc;
  }
  /* v1104 : seul l’appelant relance la négociation (sinon les deux offres se croisent) ; l’appelé répond comme au début */
  async function relancer(pc, force) {
    if (A.pc !== pc || (!force && pc.connectionState === "connected") || pc.signalingState !== "stable" || A.role !== "appelant") return;
    try { pc.restartIce && pc.restartIce(); const o = sdpEco(await pc.createOffer({ iceRestart: true })); await pc.setLocalDescription(o); signal("offre", { sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription, relance: 1 }); } catch { }
    clearTimeout(A.tRelance); A.tRelance = setTimeout(() => relancer(pc), 6000);   // pas de réponse : on réessaie
  }
  /* le téléphone change de réseau (Wi-Fi ↔ données mobiles) : relance tout de suite, sans attendre la coupure */
  try { navigator.connection && navigator.connection.addEventListener("change", () => { if (A.pc && A.debut && A.role === "appelant") { const pc = A.pc; setTimeout(() => relancer(pc, true), 800); } }); } catch { }
  addEventListener("online", () => { if (A.pc && A.debut && A.role === "appelant" && A.pc.connectionState !== "connected") relancer(A.pc); });
  /* v1072, v1080, v1104 : l’image rapetisse par paliers au lieu de se couper (demande du Père Préfet : la vidéo se figeait en 3G).
       0 normale (en économie : 240 lignes, 15 images/s, 120 kbit/s) ; 1 réduite (250 kbit/s ; en économie 160 lignes, 8 images/s,
       60 kbit/s) ; 2 toute petite (120 lignes, 5 images/s, 30 kbit/s) ; 3 en pause, seulement si la VOIX elle-même est menacée,
       puis nouvel essai tout seul après 12, 24, puis 48 et 60 secondes. L’image n’est pas envoyée si l’autre ne la regarde pas
       (A.cache) ou si la personne a choisi la voix seule (A.budgetAtteint). */
  /* v1111 : mesuré le 25/12 sur deux visages filmés (VP9) : à débit égal, 360 lignes est plus net que 240 à 120 kbit/s, 240 que 160 à 60, 432 que 360 à 300 */
  const PALIERS = { nette: [[300000, 480, 20], [120000, 360, 15], [30000, 120, 5]], eco: [[120000, 360, 15], [60000, 240, 10], [30000, 120, 5]], normal: [null, [250000, 0, 15], [30000, 120, 5]] };
  /* v1110 : au-dessus des paliers. ✨ Image nette monte à 480 lignes quand le réseau le permet (A.plus, décidé par mesurer) ; en Wi-Fi des
     deux côtés, jusqu’à 720 lignes, avec un plafond (avant : 480 lignes sans plafond). Par le relais, limité en Mo par mois : jamais plus haut que 480. */
  const PLUS = [700000, 480, 24], WIFI = [1500000, 720, 30], WIFI_RELAIS = [800000, 480, 30];
  function palier(eco, n) {
    if (!eco) return n ? PALIERS.normal[n] : A.parRelais ? WIFI_RELAIS : WIFI;
    return !imageNette() ? PALIERS.eco[n] : n === 0 && A.plus && !A.parRelais ? PLUS : PALIERS.nette[n];
  }
  async function regler(n, force) {
    if (!A.pc || ((A.niveau || 0) === n && !force)) return;
    if (n === 3 && A.niveau !== 3) A.pauseT = Date.now();
    if (n === 0 && A.niveau) A.netT = Date.now();
    if (n) A.plus = false;
    if (A.modeEco !== ecoAppel()) { A.modeEco = ecoAppel(); A.netT = Date.now(); }   /* v1110 : le débit estimé part de bas : ne pas réduire l’image avant qu’il soit monté */
    A.niveau = n;
    const eco = ecoAppel(), x = document.getElementById("msgAppelReseau");
    if (x) x.textContent = A.budgetAtteint ? "📶 Vidéo en pause (données) : l’appel continue en voix"
      : n === 1 ? "📶 Réseau faible : image réduite" : n === 2 ? "📶 Réseau très faible : toute petite image" : n === 3 ? "📶 Réseau trop faible : vidéo en pause pour garder la voix, elle reviendra seule" : eco && A.video ? (imageNette() ? "✨ Image nette" : "📶 Économie de données : petite image") : "";
    direPause(); bandeauPause();
    /* v1111 : un réglage à la fois, toujours avec le dernier état : deux réglages en même temps, le second était refusé et l’image restait petite */
    A.reglage = (A.reglage || Promise.resolve()).then(poserReglage); await A.reglage;
  }
  async function poserReglage() {
    if (!A.pc) return;
    const snd = A.pc.getSenders().find(y => y.track && y.track.kind === "video"); if (!snd) return;
    try {
      const p = snd.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
      const e = p.encodings[0], g = (snd.track.getSettings && snd.track.getSettings()) || {}, h = Math.min(g.width || 1e4, g.height || 480),   /* v1110 : le petit côté, sinon un téléphone tenu debout envoie une image plus petite que prévu */
         c = palier(ecoAppel(), Math.min(A.niveau || 0, 2));
      e.active = (A.niveau || 0) < 3 && !A.cache && !A.budgetAtteint;
      if (c) { e.maxBitrate = c[0]; e.scaleResolutionDownBy = c[1] ? Math.max(1, h / c[1]) : 2; e.maxFramerate = c[2]; }
      else { delete e.maxBitrate; e.scaleResolutionDownBy = 1; delete e.maxFramerate; }
      await snd.setParameters(p);
    } catch { }
  }
  /* v1104 : dire à l’autre téléphone POURQUOI l’image s’arrête (avant : une image figée, sans explication) */
  function maPause() {
    if (!A.video || !A.debut) return null;
    const t = A.flux && A.flux.getVideoTracks()[0];
    return A.budgetAtteint ? "donnees" : t && !t.enabled ? "camera" : document.hidden ? "absent" : A.niveau === 3 ? "reseau" : null;
  }
  function direPause(encore) { const m = maPause(); if (m !== (A.ditPause || null) || (encore && m)) { A.ditPause = m; signal("pausevideo", { r: m }); } }
  function bandeauPause() {
    const E = document.getElementById("msgAppel"), z = document.getElementById("msgAppelPause"); if (!E || !z) return;
    const qui = nomDe((A.salon && autreDe(A.salon)) || (A.entrant && A.entrant.de));
    let t = "", b = [], figee = false;
    if (A.debut && A.video) {
      if (A.perdu) { t = "📶 Reconnexion… l’appel reprend tout seul."; figee = true; }
      else if (A.demandeT) { t = "📶 " + mo(A.vid || 0) + " de vidéo utilisés. Continuer la vidéo ? Sans réponse, l’appel passe en voix seule."; b = [["Continuer", budgetContinuer], ["Voix seule", budgetCouper]]; }
      else if (A.budgetAtteint) { t = "Voix seule, pour épargner vos données."; b = [["Reprendre la vidéo", budgetContinuer]]; figee = true; }
      else if (A.autreNet && !A.moiNet) { t = "✨ " + qui + " propose l’image nette. Elle consomme plus de données, pour chacun de vous."; b = [["Accepter", () => netChoisir(true)], ["Non merci", () => netChoisir(false)]]; }
      else if (A.autrePause) { figee = true; t = { reseau: "📶 Réseau faible chez " + qui + " : vidéo en pause. La voix continue, l’image reviendra seule.", donnees: qui + " est en voix seule, pour épargner ses données.", camera: qui + " a coupé sa caméra.", absent: qui + " regarde une autre application : la vidéo attend." }[A.autrePause] || "Vidéo en pause. La voix continue."; }
      else if ((A.sansImage || 0) >= 2) { figee = true; t = "📶 L’image de " + qui + " n’arrive plus (réseau). La voix continue."; }
      else if (A.moiNet && !A.autreNet) t = "✨ Image nette demandée à " + qui + "…";
      else if (A.niveau === 3) t = "📶 Réseau faible : votre image est en pause, elle reviendra seule.";
    }
    E.classList.toggle("figee", figee);
    const cle = t + b.length; z.hidden = !t; if (z.dataset.cle === cle) return; z.dataset.cle = cle;
    z.replaceChildren(t, ...(b.length ? [h("div", {}, b.map(([x, f]) => h("button", { type: "button", onclick: ev => { ev.stopPropagation(); f(); } }, x)))] : []));
  }
  /* v1104 : au bout de 5 Mo de vidéo (données mobiles), on DEMANDE au lieu de couper ; sans réponse en 20 s : voix seule */
  function budgetDemander() { if (A.demandeT) return; A.demandeT = setTimeout(budgetCouper, 20000); bandeauPause(); }
  function budgetCouper() { clearTimeout(A.demandeT); A.demandeT = 0; if (!A.pc) return; A.budgetAtteint = true; signal("voir", { on: false }); regler(A.niveau || 0, true); }
  function budgetContinuer() {
    clearTimeout(A.demandeT); A.demandeT = 0; if (!A.pc) return;
    A.budget = (A.vid || 0) + pasBudget(); const coupee = A.budgetAtteint; A.budgetAtteint = false;
    if (coupee) { signal("voir", { on: true }); regler(2, true); } else bandeauPause();
  }
  async function mesurer() {
    if (!A.pc) return;
    const relaisAvant = A.parRelais; let debit = 0, perte = 0, perteVoix = 0, images = -1, oct = 0, vid = 0, env = 0, rec = 0;
    try {
      const st = await A.pc.getStats();
      st.forEach(r => {
        /* v1104 : la paire de connexion choisie passe-t-elle par le relais ? (mesure réelle, notée en fin d’appel) */
        if (r.type === "candidate-pair" && r.nominated && r.state === "succeeded") { const l = st.get(r.localCandidateId), d = st.get(r.remoteCandidateId); if ((l && l.candidateType === "relay") || (d && d.candidateType === "relay")) A.parRelais = true; }
        if (r.type === "transport") { env += r.bytesSent || 0; rec += r.bytesReceived || 0; }
        if (r.type === "candidate-pair" && r.nominated && r.state === "succeeded" && r.availableOutgoingBitrate) debit = r.availableOutgoingBitrate;
        if (r.type === "remote-inbound-rtp" && r.kind === "video" && typeof r.fractionLost === "number") perte = Math.max(perte, r.fractionLost);
        if (r.type === "remote-inbound-rtp" && r.kind === "audio" && typeof r.fractionLost === "number") perteVoix = Math.max(perteVoix, r.fractionLost);
        if (r.type === "inbound-rtp" && r.kind === "video") images = Math.max(images, r.framesDecoded || 0);
        if (r.type === "transport") oct += (r.bytesSent || 0) + (r.bytesReceived || 0);   /* v1080 : ce que ce téléphone paie (envoi + réception) */
        if (r.kind === "video" && (r.type === "outbound-rtp" || r.type === "inbound-rtp")) vid += (r.bytesSent || 0) + (r.bytesReceived || 0);
      });
    } catch { return; }
    if (oct) { A.octets = oct; A.env = env; A.rec = rec; const z = document.getElementById("msgAppelMo"); if (z) z.textContent = "📶 " + mo(oct) + (A.video && ecoAppel() && !A.budgetAtteint ? " · vidéo " + mo(vid) + " sur " + Math.round((A.budget || BUDGET_MO * 1048576) / 1048576) + " Mo" : ""); }
    A.vid = vid;
    if (A.parRelais && !relaisAvant && A.video) { A.plus = false; regler(A.niveau || 0, true); }   /* v1110 : relais : image moins gourmande */
    voixSelonReseau(perteVoix);
    if (!A.video) return;
    /* l’image de l’autre avance-t-elle ? (vrai aussi avec un téléphone resté sur une ancienne version) */
    if (images >= 0) { if (images > (A.images || 0)) { A.sansImage = 0; if (A.autrePause && A.autrePause !== "camera" && Date.now() - (A.autrePauseT || 0) > 5000) A.autrePause = null; } else if (A.images) A.sansImage = (A.sansImage || 0) + 1; A.images = images; }
    direPause(true); bandeauPause();
    if (A.budgetAtteint) return;
    if (ecoAppel() && vid > (A.budget || BUDGET_MO * 1048576)) budgetDemander();
    /* v1104 : descendre d’un seul palier à la fois ; le débit estimé ne dépasse guère ce qu’on envoie, d’où des seuils par palier */
    const n = A.niveau || 0, t = Date.now(), eco = ecoAppel(), nette = eco && imageNette();
    if (n === 0 && t - (A.netT || 0) < 12000) debit = 0;   /* v1109 : le débit estimé met quelques secondes à monter ; les pertes, elles, comptent tout de suite */
    if (n === 3) { if (t - (A.pauseT || 0) >= (A.attente || 12000)) { A.attente = Math.min((A.attente || 12000) * 2, 60000); A.essaiT = t; A.mauvais = A.bons = 0; regler(2); } return; }
    if (A.essaiT && t - A.essaiT > 40000) { A.essaiT = 0; A.attente = 12000; }
    const bas = nette && n < 2 ? (n ? 90000 : 220000) : n === 0 ? (eco ? 90000 : 400000) : n === 1 ? (eco ? 50000 : 150000) : 25000, haut = nette && n === 1 ? 160000 : n === 1 ? (eco ? 85000 : 330000) : 60000;
    const menace = n === 2 ? perteVoix > .15 || (debit && debit < bas) : perte > .1 || perteVoix > .15 || (debit && debit < bas);
    if (nette && n === 0 && A.plus) {   /* v1110 : 480 lignes ; au premier signe de faiblesse, retour à 360 avant de descendre plus bas */
      if (perte > .05 || perteVoix > .08 || (debit && debit < 450000)) { A.plus = false; A.plusRates = (A.plusRates || 0) + 1; A.mauvais = A.bons = 0; A.netT = t; regler(0, true); }
      return;
    }
    if (menace) { A.bons = 0; A.mauvais = (A.mauvais || 0) + 1; const grave = perte > .25 || perteVoix > .15; if (A.mauvais >= (n === 2 ? (grave ? 2 : 3) : grave ? 1 : 2)) { A.mauvais = 0; if (nette && n === 0) A.netRates = (A.netRates || 0) + 1; regler(grave ? Math.max(n + 1, 2) : n + 1); } return; }
    A.mauvais = 0;
    if (nette && n === 0) {
      if (!A.parRelais && debit > 330000 && perte < .02 && perteVoix < .02) { A.bons = (A.bons || 0) + 1; if (A.bons >= 3 + 6 * Math.min(A.plusRates || 0, 4)) { A.bons = 0; A.plus = true; A.netT = t; regler(0, true); } } else if (debit) A.bons = 0;
      return;
    }
    if (n > 0 && perte < .04 && (!debit || debit > haut)) { A.bons = (A.bons || 0) + 1; if (A.bons >= (nette && n === 1 ? 3 + 4 * Math.min(A.netRates || 0, 3) : 3)) { A.bons = 0; regler(n - 1); } } else A.bons = 0;
  }
  window.__APPEL_RESEAU = { voixSelonReseau, regler, mesurer, relancer, eco: v => { if (!!v !== moiEco()) ecoBasculer(); return A.moiEco; }, sdpEco };
  const duree = () => { const s = Math.round((Date.now() - (A.debut || Date.now())) / 1000); return Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s"; };
  /* Application Android 2.1 : l’appelé a décroché dans l’application ; la suite passe par son canal secret (« pont »), pas par celui de la discussion */
  function signal(ev, p) { try { const c = A.pont || A.canal; c && c.send({ type: "broadcast", event: ev, payload: Object.assign({ id: A.id, de: S.moi }, p || {}) }); } catch { } }
  /* v1138 : décroché ou refusé sur un appareil : les autres appareils de la personne cessent de sonner (sans « Appel manqué ») */
  function taireAilleurs(motif) { try { A.canalSonne && A.canalSonne.send({ type: "broadcast", event: "annule", payload: { id: A.id, de: S.moi, motif } }); } catch { } }
  function rejoindre(salonId) {
    return new Promise(ok => {
      let fini = false; const fin = v => { if (!fini) { fini = true; ok(v); } };
      A.canal = sb.channel("appel:" + salonId, { config: { private: true, broadcast: { self: false, ack: false } } })
        .on("broadcast", { event: "accepte" }, ({ payload: p }) => p.id === A.id && A.role === "appelant" && accepteRecu(p))
        .on("broadcast", { event: "refuse" }, ({ payload: p }) => { if (p.id === A.id && A.role === "appelant" && !A.debut && !A.refuse) {
          const id = A.id, micro = p.motif === "micro"; A.refuse = true; clearInterval(A.sonnerie); tonalite(false); taireAilleurs(micro ? "micro" : "refuse"); clearTimeout(A.absT); { const x = document.getElementById("msgAppelAbs"); if (x) x.hidden = true; }
          etat(micro ? "Appel impossible" : "Appel refusé", micro ? "Votre correspondant n’a pas autorisé son micro." : undefined); setTimeout(() => { if (A.id === id) raccrocher(false, micro ? "manque" : "refuse"); }, micro ? 3500 : 1500); } })
        .on("broadcast", { event: "offre" }, ({ payload: p }) => p.id === A.id && A.role === "appele" && offreRecue(p))
        .on("broadcast", { event: "reponse" }, ({ payload: p }) => p.id === A.id && A.pc && A.pc.setRemoteDescription(p.sdp).then(viderFile).catch(() => { }))
        .on("broadcast", { event: "ice" }, ({ payload: p }) => { if (p.id !== A.id) return; if (A.pc && A.pc.remoteDescription) A.pc.addIceCandidate(p.c).catch(() => { }); else A.file.push(p.c); })
        .on("broadcast", { event: "eco" }, ({ payload: p }) => { if (p.id === A.id) { A.autreEco = !!p.on; appliquer(); } })
        .on("broadcast", { event: "nette" }, ({ payload: p }) => { if (p.id === A.id && A.video) netRecu(!!p.on); })
        .on("broadcast", { event: "voir" }, ({ payload: p }) => { if (p.id === A.id) { A.cache = !p.on; appliquer(); } })
        .on("broadcast", { event: "pausevideo" }, ({ payload: p }) => { if (p.id === A.id) { A.autrePause = p.r || null; A.autrePauseT = Date.now(); bandeauPause(); } })
        .on("broadcast", { event: "raccroche" }, ({ payload: p }) => { if (p.id === A.id) { etat("Appel terminé"); raccrocher(false, "fini"); } })
        .subscribe(st => { if (st === "SUBSCRIBED") fin(true); else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") fin(false); });
      setTimeout(() => fin(false), 10000);
    });
  }
  /* 2.1 : le nom du pont arrive par le canal privé de la discussion (seuls ses deux membres et « inviter » y écrivent) */
  function ouvrirPont(nom) {
    return new Promise(ok => {
      let fini = false; const fin = v => { if (!fini) { fini = true; ok(v); } }, id = A.id, mien = f => ({ payload: p }) => { if (p && p.id === id && A.id === id) f(p); };
      A.pont = sb.channel(nom, { config: { broadcast: { self: false, ack: false } } })
        .on("broadcast", { event: "reponse" }, mien(p => { if (A.pc && A.pc.signalingState === "have-local-offer") A.pc.setRemoteDescription(p.sdp).then(viderFile).catch(() => { }); }))
        .on("broadcast", { event: "ice" }, mien(p => { if (A.pc && A.pc.remoteDescription) A.pc.addIceCandidate(p.c).catch(() => { }); else A.file.push(p.c); }))
        .on("broadcast", { event: "raccroche" }, mien(() => { etat("Appel terminé"); raccrocher(false, A.debut ? "fini" : "manque"); }))
        .subscribe(st => { if (st === "SUBSCRIBED") fin(true); else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") fin(false); });
      setTimeout(() => fin(false), 10000);
    });
  }
  function viderFile() { const l = A.file; A.file = []; l.forEach(c => A.pc.addIceCandidate(c).catch(() => { })); }
  /* v1083 (SQL 354) : 🚦 interrupteur d’urgence. L’administration (est_admin : Préfet, secrétariat, deuxième code) suspend
     les appels pour tout le monde en un geste, sans nouvelle version, si un défaut grave apparaît ; la messagerie continue.
     Lu au plus une fois par minute. Sans le SQL 354 (table absente), les appels restent possibles. */
  let INTER = { t: 0, coupe: false, motif: "" };
  async function appelsCoupes() {
    if (Date.now() - INTER.t < 60000) return INTER;
    try {
      const r = await sb.from("interrupteurs").select("coupe, motif").eq("cle", "appels");
      if (!r.error) { const l = (r.data || [])[0] || {}; INTER = { t: Date.now(), coupe: !!l.coupe, motif: l.motif || "" }; }
    } catch { }
    return INTER;
  }
  async function basculerAppels() {
    INTER.t = 0; const i = await appelsCoupes();
    let ligne;
    if (!i.coupe) {
      const m = prompt("🚦 Suspendre les appels pour TOUT le monde ?\n\nLa messagerie continue. Motif montré à ceux qui essaient d’appeler :", "Appels suspendus pour quelques heures (vérification en cours). Écrivez plutôt un message.");
      if (m === null) return;
      ligne = { cle: "appels", coupe: true, motif: m.trim().slice(0, 300) || null, le: new Date().toISOString() };
    } else {
      if (!confirm("🚦 Les appels sont suspendus" + (i.motif ? " (« " + i.motif + " »)" : "") + ".\n\nLes remettre en service pour tout le monde ?")) return;
      ligne = { cle: "appels", coupe: false, motif: null, le: new Date().toISOString() };
    }
    const r = await sb.from("interrupteurs").upsert(ligne);
    if (r.error) return bad("Interrupteur non changé", /interrupteurs/.test(err(r.error)) ? "Exécutez d’abord le SQL 354 dans Supabase." : r.error);
    INTER = { t: Date.now(), coupe: ligne.coupe, motif: ligne.motif || "" };
    toast(ligne.coupe ? "🚦 Appels suspendus pour tout le monde" : "🚦 Appels remis en service", ligne.coupe ? "La messagerie continue. Retouchez 🚦 pour les remettre." : "");
  }
  window.__APPEL_INTER = () => { INTER.t = 0; };
  async function appeler(s, video) {
    if (window.GSTF_EXERCICE) { try { toast("Exercice : pas d’appel", "Avec un vrai compte, " + titreDe(s) + " entendrait sonner son téléphone.", "warn"); } catch { } return; }   /* v1158 */
    if (A.id) return bad("Appel en cours", "Raccrochez d’abord l’appel en cours.");
    debloquerTonalite();   /* v1089 : pendant le toucher, avant toute attente */
    serveursIce().catch(() => { });   /* v1094 : relais demandé pendant que ça sonne */
    { const ic = await appelsCoupes(); if (ic.coupe) return bad("Appels suspendus", ic.motif || "L’administration a suspendu les appels pour le moment. Écrivez plutôt un message."); }   /* v1085 */
    /* v1086 : contre l’insistance, au plus 5 appels par heure dans une même discussion (le serveur le vérifie aussi, SQL 354) */
    { const k = "gstf-appels-" + s.id, l = (() => { try { return JSON.parse(localStorage.getItem(k) || "[]").filter(x => x > Date.now() - 36e5); } catch { return []; } })();
      if (l.length >= 5) return bad("Trop d’appels", "5 appels en une heure vers cette personne : écrivez-lui plutôt un message, ou réessayez plus tard.");
      try { localStorage.setItem(k, JSON.stringify(l.concat(Date.now()))); } catch { } }
    if (video && moiEco() && !confirm(AVERT_VIDEO)) video = false;   /* v1080 */
    const autre = autreDe(s); if (!autre) return bad("Appel impossible", "Personne à appeler dans cette discussion.");
    if (!window.RTCPeerConnection || !navigator.mediaDevices) return bad("Appel impossible", "Ce navigateur ne permet pas les appels. Utilisez Chrome ou l’application GSTF.");
    Object.assign(A, { id: nouvelleCle(), salon: s, video: !!video, role: "appelant", debut: 0, file: [], loin: null, rang: 0, voixBasse: false, voixMal: 0, voixBonne: 0 });
    ecran("Appel en cours…", video ? "Appel vidéo" : "Appel vocal", [h("button", { type: "button", class: "rouge", title: "Annuler", "aria-label": "Annuler", onclick: () => raccrocher(true, "annule") }, "✆")], A.video);
    tonalite(true);   /* v1083 */
    /* v1089 : appel vocal : le micro ne s’ouvre qu’au décroché (Android passerait sinon le son dans l’écouteur pendant la sonnerie) */
    if (A.video) { try { A.flux = await media(true); } catch (e) { tonalite(false); fermerEcran(); A.id = null; return bad("Micro ou caméra refusés", "Autorisez le micro (et la caméra) pour ce site, puis réessayez."); } }
    attacherFlux();
    if (!(await rejoindre(s.id))) { raccrocher(false); return bad("Appel impossible", "Le canal d’appel est fermé (SQL 348 à exécuter ?)."); }
    const sonneA = sb.channel("appels:" + autre, { config: { private: true } });
    A.canalSonne = sonneA; A.sonneLa = false; A.notifie = false; { const id0 = A.id; A.canalIci = surIci(s.id, () => { }, caSonne); clearTimeout(A.absT); A.absT = setTimeout(() => { if (A.id === id0) pasLa(); }, 8000); }
    sonneA.subscribe(st => {
      if (st !== "SUBSCRIBED") return;
      const p = { id: A.id, de: S.moi, salon: s.id, video: A.video };
      const t0 = Date.now();
      const tic = () => { if (!A.id || A.role !== "appelant" || A.debut || A.accepte) return clearInterval(A.sonnerie); if (Date.now() - t0 > SONNE_MS) { etat("Pas de réponse"); clearInterval(A.sonnerie); try { toast("Pas de réponse", "Laissez un message dans la discussion : il sera vu à la prochaine connexion."); } catch { } setTimeout(() => raccrocher(true, "manque"), 1500); return; } { const r = Date.now() - t0 >= 40000 ? 2 : Date.now() - t0 >= 20000 ? 1 : 0; if (r > (A.rang || 0)) { A.rang = r; try { sb.functions.invoke("inviter", { body: { action: "appel_sonner", salon: s.id, video: A.video, id: A.id, rang: r } }).catch(() => { }); } catch { } } } /* v1078 : notification renvoyée à 20 s et 40 s */ try { sonneA.send({ type: "broadcast", event: "sonne", payload: p }); } catch { } };
      tic(); A.sonnerie = setInterval(tic, 1500);   /* v1151 : avant 3 s ; GSTF ouvert par la notification attendait ce message */
    });
    try { const id1 = A.id; sb.functions.invoke("inviter", { body: { action: "appel_sonner", salon: s.id, video: A.video, id: A.id, natif: A.video ? 0 : 1 } }).then(r => {
        if (A.id !== id1 || A.role !== "appelant") return;   /* v1138 : appels croisés */
        if (r && r.data && r.data.coupe) { INTER.t = 0; raccrocher(true, "erreur"); return bad("Appels suspendus", r.data.erreur || "L’administration a suspendu les appels pour le moment. Écrivez plutôt un message."); }
        /* v1074 : dire à l’appelant si la personne a pu être prévenue sur son téléphone */
        const d = (r && r.data) || {}, x = document.getElementById("msgAppelReseau"); if (!x || A.debut) return;
        if (d.trop) { raccrocher(true, "annule"); return bad("Trop d’appels", d.erreur || "5 appels en une heure vers cette personne : réessayez plus tard."); }   /* v1086 */
        A.notifie = d.envoyes > 0; if (A.notifie && !document.getElementById("msgAppelAbs").hidden) pasLa();
        x.textContent = r && r.error ? "⚠️ Notification d’appel impossible pour le moment (fonction « inviter »)."
          : d.ok === false ? "⚠️ Notification d’appel : " + (d.erreur || "erreur")
          : d.envoyes > 0 ? "📲 Notification envoyée sur son téléphone (" + d.envoyes + ")."
          : d.deja ? "" : "ℹ️ Cette personne n’a pas activé les notifications : elle n’entend l’appel que si GSTF est ouvert chez elle.";
      }, () => { }); } catch { }
  }
  async function accepteRecu(p) {
    tonalite(false);   /* v1083 */
    if (A.accepte) return; A.accepte = true; clearInterval(A.sonnerie); taireAilleurs("decroche"); appelFin(A.salon && A.salon.id, A.id);
    const id0 = A.id, pont = !A.video && /^app-[A-Za-z0-9_-]{43}$/.test(p.pont || "") ? ouvrirPont(p.pont) : null;   /* 2.1 */
    const ice = serveursIce().catch(() => STUN);   /* v1094 : en même temps que le micro (déjà prêt d’ordinaire : demandé pendant la sonnerie) */
    /* v1151 : voix : l’offre n’attend plus le micro (v1089 : il ne s’ouvre qu’au décroché) ; il rejoint l’appel dès qu’il est prêt */
    const micro = A.flux ? null : media(false).then(f => { if (A.id !== id0) { f.getTracks().forEach(t => t.stop()); return; } A.flux = f; const t = f.getAudioTracks()[0], x = A.pc && A.pc.getSenders().find(y => !y.track); if (x && t) return x.replaceTrack(t); })
      .catch(() => { if (A.id !== id0) return; raccrocher(true, "erreur"); bad("Micro refusé", "Autorisez le micro pour ce site, puis rappelez."); });
    await ice;
    if (pont && !(await pont) && A.id === id0) { raccrocher(true, "erreur"); return bad("Connexion impossible", "Le réseau est trop faible. Réessayez, si possible en Wi-Fi."); }
    if (A.id !== id0) return;   /* raccroché pendant l’attente */
    etat("Connexion…"); ecran("Connexion…", "", boutonsEnCours(), A.video); veillerConnexion();
    const pc = await preparerPc();
    const o = sdpEco(await pc.createOffer()); await pc.setLocalDescription(o);
    signal("offre", { sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription });
  }
  /* v1121 : le téléphone appelé répond « ça sonne ici ». Sans cette réponse en 8 s, on le dit à l’appelant au lieu de le laisser attendre. */
  function surIci(salonId, pret, recu) {
    if (S.ici && S.cur && S.cur.id === salonId) { pret(S.ici.c); return null; }
    try { const c = sb.channel("ici:" + salonId, { config: { private: true, broadcast: { self: false } } }); if (!c || !c.send) return null;
      c.on("broadcast", { event: "ici" }, ({ payload: x }) => recu && x && (x.t === "occupe" ? estOccupe(x.id) : x.t === "sonne" && recu(x.id))).subscribe(st => { if (st === "SUBSCRIBED") pret(c); }); return c; } catch { return null; }
  }
  const lacher = c => { if (c) setTimeout(() => { try { sb.removeChannel(c); } catch { } }, 1500); };
  function direSonne(p, t) { let c = null; c = surIci(p.salon, k => { try { k.send({ type: "broadcast", event: "ici", payload: { t: t || "sonne", id: p.id } }); } catch { } setTimeout(() => lacher(c), 0); }); }
  /* v1138 : l’autre personne est déjà en appel : on le dit (avant : « ne semble pas en ligne ») */
  function estOccupe(id) {
    if (!A.id || A.id !== id || A.role !== "appelant" || A.debut || A.accepte || A.occupe) return;
    A.occupe = true; clearInterval(A.sonnerie); tonalite(false); clearTimeout(A.absT); const x = document.getElementById("msgAppelAbs"); if (x) x.hidden = true;
    etat("Déjà en communication", "Votre correspondant verra que vous avez appelé.");
    setTimeout(() => { if (A.id === id) raccrocher(true, "manque"); }, 3000);
  }
  function caSonne(id) {
    if (!A.id || A.id !== id || A.role !== "appelant" || A.debut || A.accepte || A.occupe) return;
    A.sonneLa = true; etat("Ça sonne…"); tonalite(true); const x = document.getElementById("msgAppelAbs"); if (x) x.hidden = true;
  }
  function pasLa() {
    const x = document.getElementById("msgAppelAbs"); if (!x || !A.id || A.role !== "appelant" || A.debut || A.accepte || A.sonneLa || A.occupe) return;
    const s = A.salon, laisser = f => { raccrocher(true, "manque"); setTimeout(() => { const fin = () => f(); if (S.cur && S.cur.id === s.id) fin(); else ouvrirSalon(s).then(fin, () => { }); }, 300); };
    etat("Votre correspondant ne semble pas en ligne"); if (!A.notifie) tonalite(false);
    x.replaceChildren(h("p", {}, A.notifie ? "Son téléphone a reçu une notification : il peut encore répondre. Vous pouvez aussi laisser un message." : "Laissez un message : il le verra dès sa prochaine connexion."),
      h("button", { type: "button", onclick: () => laisser(voix) }, "🎤 Message vocal"), h("button", { type: "button", onclick: () => laisser(() => { const t = document.getElementById("msgTxt"); if (t) t.focus(); }) }, "✍️ Écrire"));
    x.hidden = false;
  }
  /* v1138 : les deux personnes s’appellent en même temps : l’appel au plus petit numéro reste, l’autre devient la réponse.
     Le canal « appel:… » est déjà ouvert des deux côtés : il sert tel quel. */
  async function croiser(p) {
    const mien = A.id, video = !!(A.video && p.video);
    clearInterval(A.sonnerie); tonalite(false); clearTimeout(A.absT); lacher(A.canalIci); lacher(A.canalSonne);
    Object.assign(A, { id: p.id, role: "appele", canalIci: null, canalSonne: null, file: [], loin: null });
    appelFin(p.salon, mien); appelFin(p.salon, p.id); fermerNotifAppel(p.salon);
    if (A.video && !video) { try { A.flux && A.flux.getTracks().forEach(t => t.stop()); } catch { } A.flux = null; }
    A.video = video; ecran("Connexion…", "", [], video);
    if (!A.flux) { try { const f = await media(video); if (A.id !== p.id) { f.getTracks().forEach(t => t.stop()); return; } A.flux = f; } catch { return sansMicro(p); } }
    ecran("Connexion…", "", boutonsEnCours(), A.video); signal("accepte", { video: A.video }); veillerConnexion();
  }
  /* v1138 : micro refusé au moment de décrocher : l’appelant est prévenu et l’appel s’arrête des deux côtés */
  function sansMicro(p) {
    A.clos = p.id; signal("refuse", { motif: "micro" }); raccrocher(false, "erreur");
    bad("Micro ou caméra refusés", "Autorisez le micro (et la caméra) pour ce site, puis rappelez.");
  }
  /* v1138 : décroché dans l’application Android 2.0.6 (app.js a vérifié que l’adresse vient de ce téléphone) */
  function decrocheDansAppli(p) {
    const d = window.GSTF_DECROCHER; if (!d || !p || d.id !== p.id || Date.now() - d.t > 60000) return false;
    window.GSTF_DECROCHER = null; decrocher(p, !!p.video && !moiEco()); return true;
  }
  addEventListener("hashchange", () => setTimeout(() => { if (A.entrant && !A.id) decrocheDansAppli(A.entrant); }, 0));   // après app.js, qui lit l’adresse
  function fermerNotifAppel(salon) {
    if (salon) try { navigator.serviceWorker && navigator.serviceWorker.getRegistration().then(r => r && r.getNotifications && r.getNotifications({ tag: "appel-" + salon }).then(l => l.forEach(n => n.close()))).catch(() => { }); } catch { }
  }
  /* v1138 : écran gardé allumé pendant l’appel. En voix, l’écran devient noir après 10 s et ses boutons sont protégés
     (joue contre le téléphone) : deux touchers rapprochés les ramènent. */
  async function garderEcran() {
    if (!A.id || !A.debut || document.hidden) return;
    try { if (navigator.wakeLock && !(A.verrou && !A.verrou.released)) { const id = A.id, v = await navigator.wakeLock.request("screen"); if (A.id !== id) v.release(); else A.verrou = v; } } catch { }
  }
  function lacherEcran() { try { A.verrou && A.verrou.release(); } catch { } A.verrou = null; clearTimeout(A.voileT); }
  function voile() {
    clearTimeout(A.voileT); if (A.video || !A.verrou || !navigator.maxTouchPoints) return;
    A.voileT = setTimeout(() => {
      const E = document.getElementById("msgAppel"); if (!E || !A.debut || A.video || document.getElementById("msgVoile")) return;
      let avant = 0; const V = h("div", { class: "voile", id: "msgVoile", role: "button", "aria-label": "Afficher les boutons de l’appel", onclick: ev => { ev.stopPropagation(); if (Date.now() - avant < 700) { V.remove(); voile(); } avant = Date.now(); } }, "En communication · touchez deux fois pour les boutons");
      E.append(V);
    }, 10000);
  }
  document.addEventListener("visibilitychange", () => { garderEcran().then(voile); });
  function appelEntrant(p) {
    if (!p || !p.id || p.de === S.moi) return;
    if (p.id === A.clos) return;                               /* v1138 : appel déjà refusé ou abandonné ici : il ne revient pas à l’écran */
    if (A.id && A.id !== p.id) {
      if (A.role === "appelant" && !A.debut && !A.accepte && !A.occupe && A.salon && A.salon.id === p.salon) { if (A.canalSonne && p.id < A.id) croiser(p); return; }
      const o = A.occupes = A.occupes || {}, n = o[p.id] = (o[p.id] || 0) + 1;   /* v1138 : répondre « occupé » (deux fois, si le premier message se perd) */
      if (n < 3) direSonne(p, "occupe"); if (n === 1) try { toast("📵 " + nomDe(p.de) + " vous appelle", "Vous êtes déjà en appel : cette personne en est prévenue."); } catch { }
      return;
    }
    if (A.id) return;                                          /* déjà en ligne, ou déjà décroché (v1111) : sinon l’écran « appel entrant » revenait par-dessus l’appel */
    if (A.entrant && A.entrant.id === p.id) { if ((A.entrant.redits = (A.entrant.redits || 0) + 1) === 1) direSonne(p); return; }           /* même appel : déjà affiché */
    A.entrant = p; A.entrantT = Date.now(); if (decrocheDansAppli(p)) return; direSonne(p);
    serveursIce().catch(() => { });   /* v1094 : relais demandé pendant la sonnerie, prêt au décroché */
    const s = S.salons.find(x => x.id === p.salon);
    ecran("📞 " + (p.video ? "Appel vidéo" : "Appel vocal"), "", [
      h("button", { type: "button", class: "rouge", title: "Refuser", "aria-label": "Refuser", onclick: () => refuser(p) }, "✆"),
      h("button", { type: "button", class: "vert", title: "Décrocher en voix", "aria-label": "Décrocher", onclick: () => decrocher(p, false) }, "📞"),
      p.video ? h("button", { type: "button", class: "vert", title: "Décrocher en vidéo", "aria-label": "Décrocher en vidéo", onclick: () => decrocher(p, true) }, "🎥") : null], false);
    sonnerie(true);
    clearTimeout(A.entrantFin); A.entrantFin = setTimeout(() => { if (A.entrant && A.entrant.id === p.id && !A.id) { finSonnerie(); fermerEcran(); A.entrant = null; } }, SONNE_MS + 5000);
    if (!s) charger().then(() => dessinerListe());
  }
  async function refuser(p) {
    finSonnerie(); fermerEcran(); A.entrant = null; A.clos = p.id; fermerNotifAppel(p.salon); appelFin(p.salon, p.id);
    Object.assign(A, { id: p.id, role: "appele" });
    if (await rejoindre(p.salon)) signal("refuse", {});
    raccrocher(false);
  }
  async function decrocher(p, video) {
    serveursIce().catch(() => { });   /* v1151 : décroché par la notification, le relais n’était demandé qu’à l’arrivée de l’offre : 2 s perdues en 3G */
    if (video && moiEco() && !confirm(AVERT_VIDEO)) video = false;   /* v1080 */
    finSonnerie(); fermerNotifAppel(p.salon); appelFin(p.salon, p.id);
    Object.assign(A, { id: p.id, salon: S.salons.find(x => x.id === p.salon) || { id: p.salon, kind: "prive" }, video: !!video, role: "appele", debut: 0, file: [], loin: null, voixBasse: false, voixMal: 0, voixBonne: 0 });
    A.entrant = null;
    ecran("Connexion…", "", [], A.video);
    /* v1094 : caméra/micro et canal d’appel en même temps (avant : l’un après l’autre) */
    const canal = rejoindre(p.salon);
    try { A.flux = await media(A.video); } catch { await canal; return sansMicro(p); }   /* v1138 */
    ecran("Connexion…", "", boutonsEnCours(), A.video);
    if (!(await canal)) { raccrocher(false); return bad("Appel impossible", "Le canal d’appel est fermé."); }
    signal("accepte", { video: A.video }); veillerConnexion();
  }
  async function offreRecue(p) {
    const pc = A.pc || await preparerPc();
    await pc.setRemoteDescription(p.sdp); viderFile();
    const r = sdpEco(await pc.createAnswer()); await pc.setLocalDescription(r);
    signal("reponse", { sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription });
  }
  /* v1078 : arrête la vraie sonnerie de l’application Android 2.0 (décroché, refusé, annulé, sans réponse) */
  function appelFin(salon, id) { try { salon && id && sb.functions.invoke("inviter", { body: { action: "appel_fin", salon, id } }).catch(() => { }); } catch { } }
  /* v1104 (SQL 355) : la vraie consommation, mesurée par le téléphone (nombres seulement, aucun contenu) ; sans la table, rien ne se passe */
  function noterMesure(m) {
    try {
      if (!m || m.duree_s < 5 || !(m.envoye_o + m.recu_o)) return;
      const c = navigator.connection || {}, reseau = c.type === "wifi" ? "wifi" : c.type === "cellular" ? "mobile" : "inconnu";
      sb.from("appels_mesures").insert(Object.assign({}, m, { duree_s: Math.min(36000, m.duree_s), reseau, version: typeof VERSION_SITE === "number" ? VERSION_SITE : null })).then(() => { }, () => { });
    } catch { }
  }
  function raccrocher(prevenir, motif) {
    if (!A.id) { fermerEcran(); return; }
    lacherEcran(); fermerNotifAppel(A.salon && A.salon.id);   /* v1138 */
    if (A.role === "appelant" && !A.debut && !A.accepte && A.salon) appelFin(A.salon.id, A.id);
    if (prevenir) { signal("raccroche", {}); if (A.canalSonne && A.role === "appelant" && !A.debut) { try { A.canalSonne.send({ type: "broadcast", event: "annule", payload: { id: A.id, de: S.moi } }); } catch { } } }
    const fut = A.debut ? duree() : "", salon = A.salon, appelant = A.role === "appelant", video = A.video, octets = A.octets || 0;
    clearTimeout(A.demandeT); noterMesure({ video: !!video, duree_s: A.debut ? Math.round((Date.now() - A.debut) / 1000) : 0, envoye_o: A.env || 0, recu_o: A.rec || 0, relais: !!A.parRelais });
    if (octets) { try { const m = new Date().toISOString().slice(0, 7), t = JSON.parse(localStorage.getItem(MOIS_CLE) || "{}"), o = (t.m === m ? t.o : 0) + octets; localStorage.setItem(MOIS_CLE, JSON.stringify({ m, o })); toast("📶 Appel : " + mo(octets), "Ce mois-ci : " + mo(o) + " d’appels sur ce téléphone."); } catch { } }
    finSonnerie(); clearInterval(A.minuterie); clearInterval(A.qualite);
    try { A.pc && A.pc.close(); } catch { }
    try { A.flux && A.flux.getTracks().forEach(t => t.stop()); } catch { }
    const c1 = A.canal, c2 = A.canalSonne, c3 = A.pont; clearTimeout(A.absT); lacher(A.canalIci); A.canalIci = null;
    setTimeout(() => { try { c1 && sb.removeChannel(c1); } catch { } try { c2 && sb.removeChannel(c2); } catch { } try { c3 && sb.removeChannel(c3); } catch { } }, 800);
    clearInterval(A.veille); clearTimeout(A.netAttente); Object.assign(A, { moiNet: false, autreNet: false, netAttente: 0, netT: 0, netRates: 0, plus: false, plusRates: 0, modeEco: null });
    Object.assign(A, { pc: null, pont: null, canal: null, canalSonne: null, flux: null, loin: null, id: null, role: null, debut: 0, accepte: false, occupe: false, refuse: false, file: [], qualite: 0, niveau: 0, bons: 0, octets: 0, moiEco: false, autreEco: false, cache: false, budgetAtteint: false, parRelais: false, voixBasse: false, voixMal: 0, voixBonne: 0, env: 0, rec: 0, perdu: 0, vid: 0, budget: 0, demandeT: 0, ditPause: null, autrePause: null, autrePauseT: 0, images: 0, sansImage: 0, mauvais: 0, pauseT: 0, attente: 0, essaiT: 0 }); clearTimeout(A.tRelance); clearTimeout(A.tAbandon);
    { const E = document.getElementById("msgAppel"); if (E) setTimeout(() => { if (document.getElementById("msgAppel") === E) fermerEcran(); },  motif === "fini" || motif === "echec" ? 1200 : 0); }
    /* L’appelant laisse une trace dans la discussion (comme WhatsApp) */
    if (appelant && salon && motif !== "erreur") {
      const t = (video ? "🎥 Appel vidéo" : "📞 Appel vocal") + (fut ? " · " + fut + (octets ? " · " + mo(octets) : "") : motif === "refuse" ? " · refusé" : " · sans réponse");
      inserer({ cle: nouvelleCle(), salon_id: salon.id, texte: t }).then(r => { if (r && r.data) { ajouter(r.data); if (!fut && motif !== "refuse") annoncer(r.data); } }, () => { });
    }
  }
  window.__APPEL = A;


  /* ═════════ v1071 (SQL 351) : vie du Séminaire, dans la messagerie ═════════
     ⛪ Silence pendant les offices : l’administration et les éducateurs fixent l’horaire (vie_offices) ;
        pendant un office, les notifications arrivent sans son ni vibration (sw.js lit l’horaire gardé sur le téléphone),
        la messagerie ne sonne pas, sauf 🚨 Urgent.
     🧹 Tours de service : services (vie_services) et personnes de service, semaine par semaine (vie_tours).
     🌙 Résumé du soir : à partir de 19 h, en haut de la messagerie (et à tout moment par 🌙) : messages non lus,
        demandes de permission en attente, offices et services de demain. */
  const MADA = "Indian/Antananarivo", JOURS = ["L", "M", "M", "J", "V", "S", "D"], JOURS_L = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  const V = { offices: [], services: [], tours: [], absent: false, charge: false };
  function madaMaintenant(d) {
    const p = {}; new Intl.DateTimeFormat("fr-FR", { timeZone: MADA, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" })
      .formatToParts(d || new Date()).forEach(x => p[x.type] = x.value);
    const jour = `${p.year}-${p.month}-${p.day}`, dow = ((new Date(jour + "T12:00:00Z").getUTCDay() + 6) % 7) + 1;
    return { jour, dow, hm: `${p.hour}:${p.minute}`, h: +p.hour };
  }
  const plusJours = (jour, n) => { const d = new Date(jour + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const lundiDe = jour => plusJours(jour, -(((new Date(jour + "T12:00:00Z").getUTCDay() + 6) % 7)));
  const hm5 = t => String(t || "").slice(0, 5);
  const hFr = t => { const [a, b] = hm5(t).split(":"); return (+a) + " h" + (b && b !== "00" ? " " + b : ""); };
  const jourFr = j => new Date(j + "T12:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  function officeEnCours(d) {
    const n = madaMaintenant(d);
    return V.offices.find(o => o.actif !== false && (o.jours || [1, 2, 3, 4, 5, 6, 7]).includes(n.dow) && hm5(o.debut) <= n.hm && n.hm < hm5(o.fin)) || null;
  }
  const enSilence = () => { try { return !!officeEnCours(); } catch { return false; } };
  async function garderHoraire() {
    /* Pour sw.js : l’horaire reste sur le téléphone, même application fermée */
    try { if (!window.caches) return; const c = await caches.open("gstf-vie");
      await c.put("/__vie_offices.json", new Response(JSON.stringify(V.offices.filter(o => o.actif !== false).map(o => ({ debut: hm5(o.debut), fin: hm5(o.fin), jours: o.jours || [1, 2, 3, 4, 5, 6, 7] }))), { headers: { "content-type": "application/json" } })); } catch { }
  }
  async function chargerVie() {
    const lundi = lundiDe(madaMaintenant().jour);
    const [a, b, c] = await Promise.all([
      sb.from("vie_offices").select("*").order("debut"),
      sb.from("vie_services").select("*").order("ordre"),
      sb.from("vie_tours").select("*").gte("semaine", plusJours(lundi, -7)).lte("semaine", plusJours(lundi, 7))].map(p => p.then(x => x, e => ({ error: e }))));
    const ko = [a, b, c].find(x => x.error);
    if (ko) { V.absent = /vie_|relation|does not exist|schema cache/i.test(String((ko.error && ko.error.message) || "")); V.rate = !V.absent; V.charge = true; return; }
    Object.assign(V, { rate: false, offices: a.data || [], services: b.data || [], tours: c.data || [], absent: false, charge: true });
    garderHoraire();
  }
  const pasActive = () => h("p", { class: "msg-vide" }, "Pas encore activé : SQL 351 à exécuter.");
  /* v1081 : 🔧 Vérifier ce téléphone. Un seul écran dit ce qui empêche un appel ou une notification d’arriver, et quoi faire :
     application GSTF 2 (vraie sonnerie), compte, notifications, inscription du téléphone (SQL 353), fonction « inviter »,
     réseau, micro (niveau mesuré), haut-parleur, connexion directe ou relais, office en cours, enregistrements refusés.
     « 📋 Copier le rapport » donne un texte sans secret (identifiant du téléphone abrégé) à envoyer au développeur. */
  try { if (/android-app:\/\/ovh\.gstf_faliarivo\.app/.test(document.referrer)) sessionStorage.setItem("gstf_appli", "1"); } catch { }
  async function panneauDiagnostic() {
    const F = panneau("🔧 Vérifier ce téléphone", "msgDiagF"); if (!F) return;
    const R = [], liste = h("div", { class: "vie" }), ligne = (niv, titre, detail, action) => {
      R.push((niv === "ok" ? "✅ " : niv === "warn" ? "⚠️ " : niv === "info" ? "ℹ️ " : "❌ ") + titre + (detail ? " : " + detail : ""));
      liste.append(h("div", { class: "vie-bloc" }, h("b", {}, (niv === "ok" ? "✅ " : niv === "warn" ? "⚠️ " : niv === "info" ? "ℹ️ " : "❌ ") + titre), detail ? h("p", { class: "text-sm" }, detail) : null, action || null));
    };
    const ls = k => { try { return localStorage.getItem(k); } catch { return null; } };
    F.replaceChildren(h("p", { class: "text-sm" }, "Vérification en cours…"), liste);
    /* v1082 : le profil des professeurs, éducateurs et de l’administration n’a pas d’email : celui de la connexion */
    const email = (typeof state !== "undefined" && state.profil && state.profil.email) || (S.moi ? await sb.auth.getSession().then(x => (x && x.data && x.data.session && x.data.session.user && x.data.session.user.email) || "", () => "") : "") || "";
    // 1. application
    const appli = (() => { try { return sessionStorage.getItem("gstf_appli") === "1" || /android-app:\/\/ovh\.gstf_faliarivo\.app/.test(document.referrer); } catch { return false; } })();
    const fcm = ls("gstf_fcm"), fcmOk = ls("gstf_fcm_ok");
    const android = /Android/i.test(navigator.userAgent), autonome = (() => { try { return matchMedia("(display-mode: standalone)").matches; } catch { return false; } })();
    /* v1139 : l’identifiant gardé survit à une désinstallation : il n’est « vert » que si l’application vient de le donner à cette page */
    const vu = (() => { try { return sessionStorage.getItem("gstf_fcm_vu"); } catch { return null; } })(), appV = (() => { try { return sessionStorage.getItem("gstf_app_v") || ""; } catch { return ""; } })(), sur = !!fcm && vu === fcm;
    if (sur) ligne("ok", "Application GSTF " + (appV || "2"), "elle vient de donner son identifiant de sonnerie à cette page");
    else if (appli) ligne("bad", "Application GSTF ancienne, ou sans identifiant", "elle n’a pas donné d’identifiant de sonnerie : installez la dernière version (« 📲 Installer l’application »), fermez GSTF complètement, puis rouvrez-le par son icône.");
    else if (fcm) ligne("warn", "Application GSTF non vérifiée", "cette page n’a pas été ouverte par l’application. Fermez-la, ouvrez GSTF par son icône, puis relancez cette vérification.");
    else if (android) ligne("warn", "Application GSTF 2 non utilisée", autonome ? "GSTF est ouvert comme l’ancienne application : installez la version 2 (vraie sonnerie, écran plein)." : "GSTF est ouvert dans un navigateur : installez l’application GSTF 2 pour que le téléphone sonne même verrouillé.");
    else ligne("info", "Appareil", "ordinateur ou iPhone : les appels sonnent quand GSTF est ouvert ; notifications seulement sinon.");
    if (android) ligne("info", "Batterie", "si le téléphone ne sonne pas écran éteint (Tecno, Infinix, Xiaomi…) : Paramètres › Applications › GSTF › Batterie › « Sans restriction ». Détails : Aide, « Mon téléphone ne sonne pas pour les appels GSTF ».");   /* v1087 */
    // 2. compte
    ligne(S.moi && email ? "ok" : "bad", "Compte connecté", S.moi && email ? email.replace(/^(.{2}).*(@.*)$/, "$1…$2") : "connectez-vous dans GSTF (dans l’application si vous l’utilisez : elle n’a pas la connexion du navigateur).");
    // 3. inscription du téléphone pour la vraie sonnerie
    if (fcm && !sur) ligne("info", "Vraie sonnerie : non vérifiée", "un identifiant plus ancien est gardé (" + fcm.slice(0, 8) + "…) ; il ne prouve pas que l’application est encore installée.");
    else if (fcm) {
      if (email && fcmOk === email + "|" + fcm) ligne("ok", "Téléphone inscrit pour la vraie sonnerie", "identifiant " + fcm.slice(0, 8) + "…");
      else if (!email) ligne("bad", "Téléphone pas encore inscrit", "il faut être connecté pour l’inscrire.");
      else {
        const r = await sb.rpc("push_fcm_enregistrer", { p_jeton: fcm }).then(x => x, e => ({ error: e }));
        if (r && !r.error) { try { localStorage.setItem("gstf_fcm_ok", email + "|" + fcm); } catch { } ligne("ok", "Téléphone inscrit pour la vraie sonnerie", "inscrit à l’instant (identifiant " + fcm.slice(0, 8) + "…)"); }
        else ligne("bad", "Inscription du téléphone refusée", (/push_fcm|schema cache|Could not find/i.test(String(r && r.error && r.error.message || "")) ? "SQL 353 à exécuter. " : "") + String(r && r.error && (r.error.message || r.error) || "erreur inconnue").slice(0, 160));
      }
    } else if (appli) ligne("info", "Identifiant de sonnerie absent", "fermez GSTF complètement (balayage dans les applications récentes) puis rouvrez-le : le téléphone le reçoit au premier lancement et le donne au suivant.");
    // 4. notifications du site
    let perm = "absent", abo = false;
    try { perm = typeof Notification === "undefined" ? "absent" : Notification.permission; } catch { }
    try { const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(() => ok(null), 2500))]); abo = !!(reg && await reg.pushManager.getSubscription()); } catch { }
    if (perm === "granted" && abo) ligne("ok", "Notifications du site", "activées et abonnées");
    else if (perm === "denied") ligne("bad", "Notifications du site refusées", "réglages du téléphone › Applications › " + (appli ? "GSTF" : "navigateur") + " › Notifications › autoriser.");
    else ligne(fcm ? "info" : "warn", "Notifications du site non activées", "touchez « 🔔 Recevoir les notifications » en haut de Serasera." + (fcm ? " (La vraie sonnerie Android passe par l’application, sans cela.)" : ""),
      typeof activerNotifications === "function" ? h("button", { type: "button", class: "btn btn-sm", onclick: () => activerNotifications() }, "🔔 Activer maintenant") : null);
    // 5. serveur
    const et = await sb.functions.invoke("inviter", { body: { action: "etat" } }).then(x => x, e => ({ error: e }));
    const d = (et && et.data) || {};
    if (et && et.error) ligne("bad", "Fonction « inviter » injoignable", String(et.error.message || et.error).slice(0, 120));
    else ligne(d.version >= 93 && d.secrets && d.secrets.firebase ? "ok" : "warn", "Serveur des appels", "« inviter » v" + (d.version || "?") + (d.secrets ? " · Firebase " + (d.secrets.firebase ? "réglé" : "NON réglé") + " · notifications " + (d.secrets.vapid ? "réglées" : "NON réglées") : ""));
    // 6. réseau
    const c = navigator.connection || {};
    ligne(navigator.onLine === false ? "bad" : "ok", "Réseau", (navigator.onLine === false ? "hors connexion" : (c.type === "cellular" ? "données mobiles" : c.type === "wifi" ? "Wi-Fi" : "connecté")) + (c.effectiveType ? " · " + c.effectiveType.toUpperCase() : "") + (c.downlink ? " · ~" + c.downlink + " Mbit/s" : "") + (moiEco() ? " · économie de données active" : ""));
    if (typeof enSilence === "function" && enSilence()) ligne("info", "Office en cours", "les appels s’affichent sans sonner jusqu’à la fin de l’office (sauf 🚨 Urgent).");
    // 7. connexion pour les appels (directe, relais)
    try {
      const ice = await serveursIce(), pc = new RTCPeerConnection({ iceServers: ice }), types = new Set();
      pc.createDataChannel("t"); pc.onicecandidate = e => { if (e.candidate && e.candidate.type) types.add(e.candidate.type); };
      await pc.setLocalDescription(await pc.createOffer()); await new Promise(ok => setTimeout(ok, 3500)); pc.close();
      const relais = ice.some(x => /turns?:/.test(JSON.stringify(x.urls || "")));
      ligne(types.has("relay") || (types.has("srflx") && !relais) ? "ok" : "warn", "Connexion pour les appels", (types.has("srflx") ? "adresse publique trouvée" : "pas d’adresse publique (réseau fermé)") + " · relais " + (types.has("relay") ? "joignable" : relais ? "réglé mais non joint (v1096 : si cela dure, le quota gratuit du mois du relais Metered, 500 Mo, est sans doute épuisé : l’administration le voit sur dashboard.metered.ca)" : "non réglé") + (types.has("srflx") || types.has("relay") ? "" : " : sans relais, l’appel peut se connecter sans son."));
    } catch { ligne("bad", "Connexion pour les appels", "ce navigateur ne permet pas les appels (utilisez Chrome ou l’application GSTF)."); }
    // 8. micro et haut-parleur
    let pm = "?"; try { pm = (await navigator.permissions.query({ name: "microphone" })).state; } catch { }
    const niveau = h("span", { class: "text-sm" });
    ligne(pm === "denied" ? "bad" : pm === "granted" ? "ok" : "info", "Micro", pm === "denied" ? "refusé : réglages › Applications › " + (appli ? "GSTF" : "navigateur") + " › Autorisations › Micro." : pm === "granted" ? "autorisé" : "sera demandé au premier appel",
      h("div", {}, h("button", { type: "button", class: "btn btn-sm", onclick: async () => {
        niveau.textContent = " Parlez pendant 3 secondes…";
        try {
          const f = await navigator.mediaDevices.getUserMedia({ audio: true }), C = new (window.AudioContext || window.webkitAudioContext)(), a = C.createAnalyser(), buf = new Uint8Array(a.fftSize); C.createMediaStreamSource(f).connect(a);
          let max = 0; const t0 = Date.now(); while (Date.now() - t0 < 3000) { a.getByteTimeDomainData(buf); for (const v of buf) max = Math.max(max, Math.abs(v - 128)); await new Promise(ok => setTimeout(ok, 60)); }
          f.getTracks().forEach(t => t.stop()); C.close();
          niveau.textContent = max > 12 ? " ✅ Le micro entend votre voix (" + max + ")." : " ❌ Aucun son reçu : micro coupé, protégé par une coque, ou utilisé par une autre application.";
          R.push("Essai du micro : niveau " + max);
        } catch (e) { niveau.textContent = " ❌ Micro refusé ou indisponible."; R.push("Essai du micro : refusé"); }
      } }, "🎤 Tester le micro"), " ", h("button", { type: "button", class: "btn btn-sm", onclick: () => {
        try { const C = new (window.AudioContext || window.webkitAudioContext)(), o = C.createOscillator(), g = C.createGain(); o.connect(g); g.connect(C.destination); o.frequency.value = 520; g.gain.value = .2; o.start(); o.stop(C.currentTime + 1.2); setTimeout(() => C.close(), 1600); niveau.textContent = " 🔊 Vous devez entendre un son d’une seconde. Sinon : volume « Multimédia » du téléphone."; } catch { niveau.textContent = " ❌ Son impossible."; }
      } }, "🔊 Tester le son"), niveau));
    // 9. enregistrements refusés
    const errs = (() => { try { return typeof erreursLire === "function" ? erreursLire() : []; } catch { return []; } })();
    if (errs.length) ligne("warn", "Enregistrements refusés sur ce téléphone : " + errs.length, errs.slice(0, 5).map(x => (x.quoi || "?") + " (" + (x.statut || 0) + ") " + (x.msg || "")).join(" · ").slice(0, 400));
    else ligne("ok", "Aucun enregistrement refusé", "");
    // rapport
    const tete = ["GSTF · Vérifier ce téléphone · " + new Date().toLocaleString("fr-FR") + " · site v" + (window.VERSION_SITE || window.GSTF_V || "?"), navigator.userAgent.replace(/\s+/g, " ").slice(0, 160)];
    F.firstChild.replaceWith(h("div", { class: "flex flex-wrap gap-2", style: "padding:.6rem 1rem" },
      h("button", { type: "button", class: "btn btn-sm", onclick: () => { const t = tete.concat(R).join("\n"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("📋 Rapport copié", "Collez-le dans un message au développeur."), () => prompt("Copiez ce rapport :", t)); } }, "📋 Copier le rapport"),
      h("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: panneauDiagnostic }, "↻ Refaire")));
    window.__GSTF_DIAG = R;
  }
  function panneau(titre, id) {
    const C = document.getElementById("msgChat"); if (!C) return null; S.cur = null;
    ouvrirVue();
    const F = h("div", { class: "msg-flux vie", id });
    C.replaceChildren(h("div", { class: "msg-head" }, h("button", { type: "button", class: "btn btn-sm msg-retour", onclick: retour, "aria-label": "Retour" }, "←"), h("b", {}, titre)), F);
    return F;
  }
  function bandeauVie() {
    const o = V.charge && !V.absent ? officeEnCours() : null, n = madaMaintenant();
    const vu = (() => { try { return localStorage.getItem("gstf-vie-resume") === n.jour; } catch { return false; } })();
    if (o) return h("div", { class: "vie-bandeau", id: "vieBandeau" }, `⛪ ${o.nom} jusqu’à ${hFr(o.fin)} : notifications en silence, sauf 🚨 Urgent.`);
    if (n.h >= 19 && !vu && V.charge) return h("button", { type: "button", class: "vie-bandeau", id: "vieBandeau", onclick: panneauResume }, "🌙 Résumé du soir : touchez pour le voir.");
    return h("div", { id: "vieBandeau", hidden: true });
  }
  function majBandeau() { const b = document.getElementById("vieBandeau"); if (b) b.replaceWith(bandeauVie()); }

  /* ⛪ Horaire des offices */
  async function panneauOffices() {
    const F = panneau("⛪ Silence pendant les offices", "vieOff"); if (!F) return;
    if (!V.charge || V.rate) await chargerVie();
    if (V.absent) return F.replaceChildren(pasActive());
    if (V.rate) return F.replaceChildren(h("p", { class: "msg-vide" }, "L’horaire n’a pas pu être chargé. Vérifiez la connexion, puis rouvrez cette page."));   /* v1156 */
    const aide = h("p", { class: "text-sm text-muted" }, "Pendant ces heures (heure de Madagascar), les notifications de la messagerie arrivent sans son ni vibration, et les appels ne sonnent pas. Les messages 🚨 Urgent sonnent toujours.");
    if (!S.gere) return F.replaceChildren(aide, ...(V.offices.length ? V.offices.filter(o => o.actif !== false).map(o =>
      h("div", { class: "msg-it" }, h("div", { class: "msg-av" }, "⛪"), h("div", {}, h("b", {}, o.nom), h("small", {}, `${hFr(o.debut)} – ${hFr(o.fin)} · ${joursTexte(o.jours)}`))))
      : [h("p", { class: "msg-vide" }, "L’horaire des offices n’est pas encore fixé.")]));
    const lignes = h("div", {});
    const ajouter = o => {
      const j = o.jours || [1, 2, 3, 4, 5, 6, 7];
      const L = h("div", { class: "vie-off" },
        h("input", { type: "text", class: "vie-nom", value: o.nom || "", placeholder: "Laudes", maxlength: 40, "aria-label": "Nom de l’office" }),
        h("input", { type: "time", class: "vie-deb", value: hm5(o.debut) || "06:00", "aria-label": "Début" }),
        h("input", { type: "time", class: "vie-fin", value: hm5(o.fin) || "06:30", "aria-label": "Fin" }),
        h("span", { class: "vie-jours" }, ...JOURS.map((x, i) => h("label", { title: JOURS_L[i] }, h("input", { type: "checkbox", value: i + 1, checked: j.includes(i + 1) || null }), x))),
        h("button", { type: "button", class: "btn btn-sm btn-ghost", "aria-label": "Retirer", onclick: () => L.remove() }, "✕"));
      L.dataset.id = o.id || ""; lignes.append(L);
    };
    V.offices.forEach(ajouter);
    if (!V.offices.length) [["Laudes", "06:00", "06:30"], ["Messe", "06:30", "07:15"], ["Vêpres", "18:00", "18:30"], ["Complies", "20:30", "20:50"]].forEach(([nom, debut, fin]) => ajouter({ nom, debut, fin }));
    const etat = h("p", { class: "text-sm", role: "status" });
    remplir(F, aide, lignes,
      h("div", { class: "flex flex-wrap gap-2 mt-3" },
        h("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: () => ajouter({}) }, "+ Un office"),
        h("button", { type: "button", class: "btn btn-sm", id: "vieOffOk", onclick: enregistrer }, "Enregistrer l’horaire")), etat,
      !V.offices.length ? h("p", { class: "text-sm text-muted" }, "Horaire proposé pour commencer : corrigez les heures, puis « Enregistrer ».") : null);
    async function enregistrer() {
      const l = [...lignes.children].map((L, i) => ({ id: L.dataset.id ? +L.dataset.id : null, nom: L.querySelector(".vie-nom").value.trim().slice(0, 40), debut: L.querySelector(".vie-deb").value,
        fin: L.querySelector(".vie-fin").value, jours: [...L.querySelectorAll(".vie-jours input:checked")].map(x => +x.value), ordre: i }));
      const faux = l.find(x => !x.nom || !x.debut || !x.fin || x.fin <= x.debut || !x.jours.length);
      if (faux) { etat.textContent = "Chaque office a besoin d’un nom, d’une heure de fin après l’heure de début (le même jour) et d’au moins un jour."; return; }
      etat.textContent = "Enregistrement…";
      const gardes = l.filter(x => x.id).map(x => x.id), retires = V.offices.filter(o => !gardes.includes(o.id)).map(o => o.id);
      const r1 = retires.length ? await sb.from("vie_offices").delete().in("id", retires) : {};
      const champs = x => ({ nom: x.nom, debut: x.debut, fin: x.fin, jours: x.jours, ordre: x.ordre, actif: true });
      const anciens = l.filter(x => x.id), nouveaux = l.filter(x => !x.id);   /* deux envois : un « upsert » mêlé enverrait id = null pour les nouveaux */
      const r2 = anciens.length ? await sb.from("vie_offices").upsert(anciens.map(x => Object.assign({ id: x.id }, champs(x)))) : {};
      const r3 = nouveaux.length ? await sb.from("vie_offices").insert(nouveaux.map(champs)) : {};
      const e = r1.error || r2.error || r3.error; if (e) { etat.textContent = "Non enregistré : " + err(e); return; }
      await chargerVie(); etat.textContent = "✅ Horaire enregistré. Il s’applique sur chaque téléphone à la prochaine ouverture de la messagerie.";
      try { toast("⛪ Horaire des offices enregistré", ""); } catch { }
    }
  }
  const joursTexte = j => { j = j || [1, 2, 3, 4, 5, 6, 7]; return j.length === 7 ? "tous les jours" : j.map(x => JOURS_L[x - 1]).join(", "); };

  /* 🧹 Tours de service */
  async function panneauServices(decal) {
    const F = panneau("🧹 Tours de service", "vieServ"); if (!F) return;
    if (!V.charge || V.rate) await chargerVie();
    if (V.absent) return F.replaceChildren(pasActive());
    if (V.rate) return F.replaceChildren(h("p", { class: "msg-vide" }, "L’horaire n’a pas pu être chargé. Vérifiez la connexion, puis rouvrez cette page."));   /* v1156 */
    S.vieSem = decal === undefined ? (S.vieSem || 0) : decal;
    const lundi = plusJours(lundiDe(madaMaintenant().jour), 7 * S.vieSem);
    if (S.vieSem < -1 || S.vieSem > 1) { const r = await sb.from("vie_tours").select("*").eq("semaine", lundi); if (!r.error) V.tours = V.tours.filter(t => t.semaine !== lundi).concat(r.data || []); }
    const tours = V.tours.filter(t => t.semaine === lundi), actifs = V.services.filter(s => s.actif !== false);
    const miens = actifs.filter(s => tours.some(t => t.service_id === s.id && t.user_id === S.moi));
    const tete = h("div", { class: "vie-sem" },
      h("button", { type: "button", class: "btn btn-sm btn-ghost", "aria-label": "Semaine précédente", onclick: () => panneauServices(S.vieSem - 1) }, "←"),
      h("b", {}, (S.vieSem === 0 ? "Cette semaine" : S.vieSem === 1 ? "Semaine prochaine" : "Semaine") + " · du " + jourFr(lundi).replace(/^lundi /, "") + " au " + jourFr(plusJours(lundi, 6)).replace(/^dimanche /, "")),
      h("button", { type: "button", class: "btn btn-sm btn-ghost", "aria-label": "Semaine suivante", onclick: () => panneauServices(S.vieSem + 1) }, "→"));
    const moi = h("p", { class: "vie-moi" }, miens.length ? "Vos services : " + miens.map(s => s.nom).join(", ") + "." : "Vous n’avez pas de service cette semaine-là.");
    const liste = actifs.map(s => {
      const qui = tours.filter(t => t.service_id === s.id);
      return h("div", { class: "vie-serv" }, h("b", {}, s.nom),
        h("div", { class: "vie-qui" }, ...(qui.length ? qui.map(t => h("span", { class: "vie-pers" + (t.user_id === S.moi ? " moi" : "") }, nomDe(t.user_id),
          S.gere ? h("button", { type: "button", "aria-label": "Retirer " + nomDe(t.user_id), onclick: () => retirer(t) }, "✕") : null)) : [h("small", { class: "text-muted" }, "Personne")]),
          S.gere ? choisirPersonne(s, lundi, qui.map(t => t.user_id)) : null));
    });
    remplir(F, tete, moi, ...(actifs.length ? liste : [h("p", { class: "msg-vide" }, S.gere ? "Aucun service pour l’instant : ajoutez-en ci-dessous (réfectoire, vaisselle, sacristie, lecteur…)." : "Les tours de service ne sont pas encore préparés.")]),
      S.gere ? gestionServices(lundi, tours) : null);
    async function retirer(t) {
      const r = await sb.from("vie_tours").delete().eq("id", t.id); if (r.error) return bad("Non retiré", r.error);
      V.tours = V.tours.filter(x => x.id !== t.id); panneauServices();
    }
  }
  function choisirPersonne(s, lundi, deja) {
    const id = "vieDl" + s.id, champ = h("input", { type: "search", list: id, class: "vie-ajout", placeholder: "+ Ajouter quelqu’un", "aria-label": "Ajouter une personne à " + s.nom });
    const gens = Object.values(S.profils).filter(x => !deja.includes(x.user_id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const dl = h("datalist", { id }, ...gens.map(x => h("option", { value: x.nom + (x.annee && x.type === "etudiant" ? " (" + x.annee + "e)" : "") })));
    champ.onchange = async () => {
      const v = champ.value.trim(), p = gens.find(x => (x.nom + (x.annee && x.type === "etudiant" ? " (" + x.annee + "e)" : "")) === v) || gens.find(x => x.nom === v);
      if (!p || champ.disabled || V.tours.some(t => t.semaine === lundi && t.service_id === s.id && t.user_id === p.user_id)) return;
      champ.disabled = true;
      const r = await sb.from("vie_tours").insert({ semaine: lundi, service_id: s.id, user_id: p.user_id }).select().single();
      champ.disabled = false; if (r.error) return bad("Non ajouté", r.error);
      V.tours.push(r.data || { id: Date.now(), semaine: lundi, service_id: s.id, user_id: p.user_id }); panneauServices();
    };
    return h("span", {}, champ, dl);
  }
  function gestionServices(lundi, tours) {
    const nom = h("input", { type: "text", maxlength: 50, placeholder: "Nouveau service (ex. Vaisselle)", "aria-label": "Nom du nouveau service" });
    return h("details", { class: "vie-gestion" }, h("summary", {}, "⚙️ Préparer les services"),
      h("div", { class: "flex flex-wrap gap-2 mt-2" }, nom, h("button", { type: "button", class: "btn btn-sm", onclick: async () => {
        const n = nom.value.trim(); if (!n) return;
        const r = await sb.from("vie_services").insert({ nom: n.slice(0, 50), ordre: V.services.length }).select().single();
        if (r.error) return bad("Service non ajouté", r.error);
        V.services.push(r.data || { id: Date.now(), nom: n, ordre: V.services.length }); panneauServices();
      } }, "+ Ajouter le service")),
      h("button", { type: "button", class: "btn btn-sm btn-ghost mt-2", onclick: async () => {
        const avant = V.tours.filter(t => t.semaine === plusJours(lundi, -7)).filter(t => !tours.some(x => x.service_id === t.service_id && x.user_id === t.user_id));
        if (!avant.length) { try { toast("Rien à copier", "La semaine précédente n’a pas d’autre service à reprendre."); } catch { } return; }
        const r = await sb.from("vie_tours").insert(avant.map(t => ({ semaine: lundi, service_id: t.service_id, user_id: t.user_id }))).select();
        if (r.error) return bad("Non copié", r.error);
        V.tours = V.tours.concat(r.data || []); panneauServices();
      } }, "↺ Reprendre les services de la semaine précédente"),
      h("div", { class: "mt-2" }, ...V.services.filter(s => s.actif !== false).map(s => h("div", { class: "flex gap-2 items-center" }, h("span", {}, s.nom),
        h("button", { type: "button", class: "btn btn-sm btn-ghost", "aria-label": "Ne plus utiliser " + s.nom, onclick: async () => {
          const r = await sb.from("vie_services").update({ actif: false }).eq("id", s.id); if (r.error) return bad("Non modifié", r.error);
          s.actif = false; panneauServices();
        } }, "Ne plus utiliser")))));
  }

  /* 🌙 Résumé du soir */
  async function panneauResume() {
    const F = panneau("🌙 Résumé du soir", "vieRes"); if (!F) return;
    if (!V.charge || V.rate) await chargerVie();
    const n = madaMaintenant(), demain = plusJours(n.jour, 1), dowD = n.dow % 7 + 1, semD = lundiDe(demain);
    try { localStorage.setItem("gstf-vie-resume", n.jour); } catch { }
    const nl = S.salons.filter(s => (S.nl[s.id] || 0) > 0), total = nl.reduce((t, s) => t + S.nl[s.id], 0);
    const bloc = (titre, ...kids) => h("div", { class: "vie-bloc" }, h("b", {}, titre), ...kids);
    const parts = [bloc("✉️ Messages", total ? h("p", {}, `${total} message${total > 1 ? "s" : ""} non lu${total > 1 ? "s" : ""} :`) : h("p", {}, "Tout est lu. 👍"),
      ...nl.slice(0, 8).map(s => h("button", { type: "button", class: "msg-it", onclick: () => ouvrirSalon(s) }, h("div", {}, h("b", {}, titreDe(s)), h("small", {}, apercu(s))), h("span", { class: "msg-n" }, S.nl[s.id]))))];
    if (S.ens || S.admin) {
      const r = await sb.rpc("msg_permissions", { p_jours: 7 }).then(x => x, () => ({}));
      const att = ((r && r.data) || []).filter(x => x.etat !== "accorde" && x.etat !== "refuse");
      if (r && !r.error) parts.push(bloc("📝 Demandes de permission", h("p", {}, att.length ? `${att.length} en attente de réponse.` : "Aucune en attente."),
        att.length ? h("button", { type: "button", class: "btn btn-sm", onclick: panneauPermissions }, "Voir les demandes") : null));
    }
    if (V.rate) parts.push(bloc("🧹 Offices et services", h("p", {}, "Ils n’ont pas pu être chargés. Fermez le résumé et rouvrez-le quand la connexion est meilleure.")));   /* v1156 */
    else if (!V.absent) {
      const off = V.offices.filter(o => o.actif !== false && (o.jours || [1, 2, 3, 4, 5, 6, 7]).includes(dowD));
      parts.push(bloc("⛪ Demain, " + JOURS_L[dowD - 1], h("p", {}, off.length ? off.map(o => `${o.nom} à ${hFr(o.debut)}`).join(" · ") : "Pas d’office enregistré.")));
      let tours = V.tours.filter(t => t.semaine === semD);
      if (semD !== lundiDe(n.jour) && !tours.length) { const r = await sb.from("vie_tours").select("*").eq("semaine", semD).then(x => x, () => ({})); if (r && r.data) { tours = r.data; V.tours = V.tours.filter(t => t.semaine !== semD).concat(r.data); } }
      const miens = V.services.filter(s => tours.some(t => t.service_id === s.id && t.user_id === S.moi));
      parts.push(bloc("🧹 Vos services", h("p", {}, miens.length ? (semD === lundiDe(n.jour) ? "Cette semaine : " : "Semaine qui commence demain : ") + miens.map(s => s.nom).join(", ") + "." : "Aucun service pour vous.")));
    }
    F.replaceChildren(h("p", { class: "text-sm text-muted" }, jourFr(n.jour) + ", " + hFr(n.hm)), ...parts);
    majBandeau();
  }

  /* v1072 : écoute des appels dès la connexion, sans ouvrir l’onglet */
  async function veiller() {
    try {
      if (S.moi || typeof sb === "undefined" || !sb) return;
      const { data: { session } } = await sb.auth.getSession();
      const p = typeof state !== "undefined" ? state.profil : null;
      if (!session || !p || p.type === "inconnu") return;
      css(); S.moi = session.user.id; reglerRoles(p);
      await charger(); ecouterAppels(); abonner(); bulle();   /* v1093 : messages en direct partout, pour la bulle 💬 */
    } catch { }
  }
  /* v1093 : bouton flottant 💬 sur toutes les pages, avec le nombre de messages non lus ; un toucher ouvre Serasera.
     Caché dans Serasera elle-même et pendant un appel. Rien n’est chargé en plus : il lit les compteurs déjà tenus. */
  function bulle() {
    if (!S.moi) return;
    let b = document.getElementById("msgBulle");
    if (!b) {
      b = h("button", { type: "button", id: "msgBulle", class: "msg-bulle", title: "Serasera", "aria-label": "Serasera",
        onclick: () => { try { if (typeof showTab === "function") showTab("messagerie"); else location.hash = "#messagerie"; } catch { } } }, "💬", h("span", { class: "n", hidden: true }));
      document.body.append(b); setInterval(bulle, 1500);
    }
    const W = document.getElementById("msgWrap"), dansMsg = !!(W && W.offsetParent !== null) || (typeof currentTab !== "undefined" && currentTab === "messagerie");
    try { if (typeof barreCompte === "function") barreCompte(); } catch { }
    const bb = document.querySelector('#barreBas [data-bb="messagerie"]'), barre = !!bb && bb.getClientRects().length > 0;   /* v1121 */
    b.hidden = barre || dansMsg || !!document.getElementById("msgAppel");
    document.body.classList.toggle("avec-bulle", !b.hidden);   // v1102 : place en bas de page pour que la bulle ne cache rien
    const n = S.salons.reduce((t, s) => t + (S.sourdine.has(s.id) || cachee(s) ? 0 : (S.nl[s.id] || ((S.rang[s.id] || {}).non_lu ? 1 : 0))), 0), c = b.querySelector(".n");
    c.hidden = !n; c.textContent = n > 99 ? "99+" : String(n); pastille(n);
    if (bb) {
      let k = bb.querySelector(".bb-n"); if (!k) { k = h("span", { class: "bb-n", hidden: true, "aria-hidden": "true" }); bb.append(k); }
      k.hidden = !n; k.textContent = n > 99 ? "99+" : String(n); if (n) bb.setAttribute("aria-label", "Serasera : " + n + " non lu(s)"); else bb.removeAttribute("aria-label");
    }
    b.setAttribute("aria-label", n ? "Serasera : " + n + " message(s) non lu(s)" : "Serasera");
  }
  window.MESSAGERIE = { saison, cielAuto, ouvrir: rendre, veiller, allerSalon };
  window.__M_messagerie = 1;
})();
