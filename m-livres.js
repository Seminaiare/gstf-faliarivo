/* GSTF · « Livres à valider » (portail des professeurs et du Préfet) et « Livres recommandés » (Bibliothèque).
   La liste de la semaine vient d'un fichier du site (livres-a-valider.json, fait chaque lundi par outils/livres_semaine.py) : elle ne coûte rien à Supabase.
   Seules les décisions sont dans la base (SQL 369). Première décision = le livre disparaît de tous les portails. */
(() => {
  "use strict";
  const MAT = { dogme: ["Dogmatique et sacrements", /dogm|christolog|trinit|ecclesiolog|mariolog|pneumatolog|sacrement|eucharist|baptem|grace|eschatolog|theologie fondamentale|theologie (de|du) |revelation|onction/],
    bible: ["Écriture sainte", /ecriture|bibl|testament|exeges|pentateuque|prophet|psaum|sapient|evangile|synopt|paul|johann|hebreu|grec|apocalyp|actes des/], morale: ["Morale", /moral|ethique|bioeth|doctrine sociale|vertu/], pastorale: ["Pastorale et mission", /pastoral|catech|homilet|missiolog|mission|inculturation|anthropologie|encyclique/],
    droit: ["Droit canonique", /droit|canon/], histoire: ["Histoire de l’Église", /histoire|concile/], patrologie: ["Patrologie", /patrolog|patrist|peres de l/], liturgie: ["Liturgie et musique", /liturg|musique|chant/],
    spiritualite: ["Spiritualité", /spiritu/], oecumenisme: ["Œcuménisme et religions", /oecumen|religions|islam/], outils: ["Langues et méthode", /latin|grec|hebra|hebreu|francais|methodolog/] };
  const $$ = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) v == null || v === false ? 0 : n.startsWith("on") ? e.addEventListener(n.slice(2), v) : n === "hidden" ? e.hidden = !!v : e.setAttribute(n, v === true ? "" : v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
  const S = { livres: null, sujets: {}, faits: null, mat: "", n: 20, tout: false };
  const absent = e => /livres_choix|livre_decider|schema cache|Could not find|does not exist|PGRST20/i.test(String(e && (e.message || "") + (e.code || "")));
  const dire = (t, d, k) => { try { toast(t, d || "", k); } catch { } };
  const lienSur = u => /^https:\/\//i.test(String(u || "")) ? u : null;
  const infos = l => [l.auteur, [l.editeur, l.annee, l.pages ? l.pages + " p." : ""].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
  const prix = l => l.isbn ? "https://www.google.com/search?tbm=bks&q=isbn:" + l.isbn : "https://www.google.com/search?tbm=bks&q=" + encodeURIComponent(l.titre);
  const net = t => sans(t).replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
  /* le professeur voit d'abord les livres de SES cours (nom du cours dans la liste) ; un cours inconnu de la liste : ceux de sa matière ; l'administration voit tout */
  const mien = () => {
    if (isAdmin()) return null;
    const l = COURS.filter(c => c.prof === state.profil.id).map(c => net(c.nom)); if (!l.length) return null;
    const sujets = Object.keys(S.sujets).filter(k => (S.sujets[k].cours || []).some(c => l.includes(net(c)))), connus = new Set(sujets.flatMap(k => S.sujets[k].cours.map(net)));
    const large = Object.keys(MAT).filter(k => l.some(n => !connus.has(n) && MAT[k][1].test(n))), mats = Object.keys(MAT).filter(k => l.some(n => MAT[k][1].test(n)));
    return sujets.length || mats.length ? x => x.sujet ? sujets.includes(x.sujet) || large.includes(x.matiere) : mats.includes(x.matiere) : null;
  };
  async function charger() {
    const r = await fetch("/livres-a-valider.json", { cache: "no-cache" }); if (!r.ok) throw new Error("liste de la semaine introuvable");
    const j = await r.json(), tous = (j.semaines || []).flatMap(s => (s.livres || []).map(l => Object.assign({ semaine: s.le }, l))).filter(l => MAT[l.matiere] && lienSur(l.url));
    const depuis = (j.semaines || []).map(s => s.le).sort()[0], faits = new Set();
    if (depuis) for (let i = 0; ; i += 1000) {
      const x = await sb.from("livres_choix").select("cle").gte("le", depuis).order("cle").range(i, i + 999); if (x.error) throw x.error;
      x.data.forEach(y => faits.add(y.cle)); if (x.data.length < 1000) break;
    }
    S.livres = tous; S.faits = faits; S.sujets = j.sujets && typeof j.sujets === "object" ? j.sujets : {};
  }
  async function decider(l, d, carte, E) {
    carte.querySelectorAll("button").forEach(b => { b.disabled = true; });
    const x = await sb.rpc("livre_decider", { p_cle: l.cle, p_decision: d, p_fiche: { matiere: l.matiere, titre: l.titre, auteur: l.auteur || "", editeur: l.editeur || "", annee: l.annee || null, isbn: l.isbn || "", url: l.url, acces: l.acces } }).then(y => y, y => ({ error: y }));
    if (x.error) { carte.querySelectorAll("button").forEach(b => { b.disabled = false; }); return dire("Décision non enregistrée", absent(x.error) ? "Le fichier SQL 369 n’est pas encore exécuté." : errText(x.error), "bad"); }
    S.faits.add(l.cle); S.dernier = x.data.nouveau ? l : null;
    S.decision = d; S.place = [...E.querySelectorAll("[data-livre]")].indexOf(carte); if (!x.data.nouveau) dire("Déjà décidé", (x.data.decision === "valide" ? "Validé par " : "Écarté par ") + x.data.par + ".", "warn");
    dessiner(E);
  }
  function carte(l, E) {
    const c = $$("article", { class: "bg-surface border border-line rounded-lg p-4", "data-livre": l.cle });
    c.append(...[$$("p", { class: "text-xs text-muted" }, ((S.sujets[l.sujet] || {}).nom || MAT[l.matiere][0]) + " · ", l.acces === "libre" ? $$("b", { style: "color:var(--good)" }, "Gratuit à lire") : "À acheter ou à emprunter", l.verifier ? $$("span", { class: "text-warn" }, " · éditeur à vérifier") : null),
      $$("h3", { class: "font-semibold mt-1", style: "overflow-wrap:anywhere" }, l.titre), $$("p", { class: "text-sm" }, infos(l)), (l.sujets || []).length ? $$("p", { class: "text-xs text-muted mt-1" }, "Sujets : " + l.sujets.join(" ; ")) : null,
      $$("p", { class: "text-sm mt-2 flex flex-wrap gap-3" }, $$("a", { class: "linkbtn", href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.acces === "libre" ? "Lire ↗" : "Voir la notice ↗"), l.acces === "libre" ? null : $$("a", { class: "linkbtn", href: prix(l), target: "_blank", rel: "noopener noreferrer" }, "Extrait et prix ↗")),
      $$("div", { class: "flex flex-wrap gap-2 mt-3" }, $$("button", { type: "button", class: "btn btn-sm", "data-valider": true, onclick: () => decider(l, "valide", c, E) }, "✓ Valider"), $$("button", { type: "button", class: "btn btn-ghost btn-sm", "data-ecarter": true, onclick: () => decider(l, "ecarte", c, E) }, "✗ Écarter"))].filter(Boolean));
    return c;
  }
  function dessiner(E) {
    const mes = mien(), reste = S.livres.filter(l => !S.faits.has(l.cle)), dans = S.tout || !mes ? reste : reste.filter(mes), vues = Object.keys(MAT).filter(k => k === S.mat || dans.some(l => l.matiere === k)), choisi = vues.includes(S.mat) ? S.mat : "";
    const l = dans.filter(x => !choisi || x.matiere === choisi), puce = (k, t, n) => $$("button", { type: "button", class: "btn btn-sm" + (choisi === k ? "" : " btn-ghost"), "aria-pressed": String(choisi === k), "data-mat": k || "tout", onclick: () => { S.mat = k; S.n = 20; S.place = 0; dessiner(E); } }, t + " (" + n + ")");
    const cartes = l.slice(0, S.n).map(x => carte(x, E)), ligne = S.dernier ? $$("p", { class: "text-sm", role: "status", style: "grid-column:1/-1;overflow-wrap:anywhere" }, (S.decision === "valide" ? "✓ Validé" : "✗ Écarté") + " : « " + S.dernier.titre + " ». ", $$("button", { type: "button", class: "linkbtn", "data-annuler": true, onclick: async () => { const d = S.dernier, x = await sb.rpc("livre_annuler", { p_cle: d.cle }); if (x.error || !x.data) return dire("Non annulé", x.error ? errText(x.error) : "Ce livre a été décidé par une autre personne.", "bad"); S.faits.delete(d.cle); S.dernier = null; dessiner(E); } }, "Annuler")) : null;   /* à la place du livre décidé : pas de message qui couvre les boutons */
    if (ligne) cartes.splice(Math.min(S.place || 0, cartes.length), 0, ligne);
    E.replaceChildren($$("h2", { class: "h2" }, "Livres à valider"),
      $$("p", { class: "text-sm text-muted mb-3" }, "Chaque lundi, le site propose environ 100 livres pour les cours du Séminaire. Un programme les trie par cours, il ne juge pas la doctrine : ouvrez la notice avant de valider. Dès qu’un professeur ou le Préfet a décidé, le livre disparaît de tous les portails. Un livre validé apparaît dans la Bibliothèque."),
      $$("div", { class: "flex flex-wrap gap-2 mb-3" }, vues.length > 1 ? puce("", "Tout", dans.length) : null, vues.map(k => puce(k, MAT[k][0], dans.filter(x => x.matiere === k).length))),
      mes ? $$("p", { class: "text-sm mb-3" }, $$("button", { type: "button", class: "linkbtn", "data-tout": true, onclick: () => { S.tout = !S.tout; S.mat = ""; S.n = 20; dessiner(E); } }, S.tout ? "Voir seulement mes cours" : "Voir aussi les autres cours")) : "",
      cartes.length ? $$("div", { class: "grid md:grid-cols-2 gap-3" }, cartes) : "", l.length ? "" : $$("p", { class: "text-muted" }, S.livres.length ? "Tout est décidé ici. Merci ! La prochaine liste arrive lundi." : "Aucun livre à valider pour l’instant. La prochaine liste arrive lundi."),
      l.length > S.n ? $$("p", { class: "mt-3" }, $$("button", { type: "button", class: "btn btn-ghost btn-sm", "data-plus": true, onclick: () => { S.n += 20; dessiner(E); } }, "Voir plus (" + (l.length - S.n) + ")")) : "");
  }
  window.livresAValider = async E => {
    if (!E) return; if (S.livres) return dessiner(E);
    E.replaceChildren($$("p", { class: "text-muted" }, "Chargement…"));
    try { await charger(); dessiner(E); } catch (e) { E.replaceChildren($$("p", { class: "text-muted" }, absent(e) ? "Cette page attend le fichier SQL 369." : "La liste ne peut pas s’afficher : " + errText(e))); }
  };
  /* Bibliothèque : seulement quand la personne ouvre le volet */
  window.livresRecommandes = async E => {
    const L = { mat: "", l: [] };
    const page = async plus => {
      let q = sb.from("livres_choix").select("cle,matiere,titre,auteur,editeur,annee,isbn,url,acces").eq("decision", "valide"); if (L.mat) q = q.eq("matiere", L.mat);
      const x = await q.order("le", { ascending: false }).range(plus ? L.l.length : 0, (plus ? L.l.length : 0) + 29); if (x.error) throw x.error; L.l = plus ? L.l.concat(x.data) : x.data; return x.data.length === 30;
    };
    const voir = async plus => {
      let encore; try { encore = await page(plus); } catch (e) { return E.replaceChildren($$("p", { class: "text-muted text-sm" }, absent(e) ? "Ce rayon ouvrira bientôt." : "La liste ne peut pas s’afficher : " + errText(e))); }
      E.replaceChildren($$("div", { class: "flex flex-wrap gap-2 my-3" }, ["", ...Object.keys(MAT)].map(k => $$("button", { type: "button", class: "btn btn-sm" + (L.mat === k ? "" : " btn-ghost"), "aria-pressed": String(L.mat === k), onclick: () => { L.mat = k; voir(); } }, k ? MAT[k][0] : "Tout"))),
        L.l.length ? $$("div", { class: "grid md:grid-cols-2 gap-3" }, L.l.filter(x => lienSur(x.url) && MAT[x.matiere]).map(x => $$("article", { class: "bg-surface border border-line rounded-lg p-3" }, $$("p", { class: "text-xs text-muted" }, MAT[x.matiere][0] + " · " + (x.acces === "libre" ? "gratuit à lire" : "à acheter ou à emprunter")), $$("b", { style: "overflow-wrap:anywhere" }, x.titre), $$("p", { class: "text-sm" }, infos(x)),
          $$("a", { class: "linkbtn text-sm", href: x.acces === "libre" ? x.url : prix(x), target: "_blank", rel: "noopener noreferrer" }, x.acces === "libre" ? "Lire ↗" : "Extrait et prix ↗")))) : $$("p", { class: "text-muted text-sm" }, "Aucun livre validé pour l’instant."),
        encore ? $$("p", { class: "mt-3" }, $$("button", { type: "button", class: "btn btn-ghost btn-sm", onclick: () => voir(true) }, "Voir plus")) : "");
    };
    await voir();
  };
  window.__M_livres = 1;
})();
