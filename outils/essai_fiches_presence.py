#!/usr/bin/env python3
"""GSTF · Garde-fou : « 📷 Fiches de présence du jour » (v1050, décision du Père Préfet du 14 décembre 2026).

Le site est servi en local avec la FAUSSE base. Les fiches sont DESSINÉES par l'essai, avec des noms inventés
(aucune vraie fiche, aucun vrai nom dans ce dépôt public) : en-tête (MATIÈRE, ENSEIGNANT), tableau aux proportions
de la fiche du site, numéros, NOMS en gras et prénoms, signatures au stylo bleu, puis la photo est tournée de 1,5°,
réduite comme une photo de téléphone et enregistrée en JPEG.

  A. Trois photos, données dans le désordre : la 1re année sur deux pages (page 1, puis « suite »), la 2e année sur une page.
     Le site en fait 2 fiches : la bonne classe (d'après les noms), le bon cours (d'après l'en-tête, parmi les deux cours
     de la classe ce jour-là dans l'emploi du temps), les pages réunies.
  B. Chaque appel est enregistré comme dans l'écran d'appel (rosterEnvoyer) : la date, la durée d'après l'emploi du temps
     (4 h quand le cours occupe deux créneaux), les absents = les cases vides, et rien d'autre.
  C. Une ligne barrée n'est pas une absence : elle reste « à vérifier ».
  D. Une signature déjà enregistrée comme absence est effacée quand la fiche montre une signature.
  E. Le résultat montre chaque fiche (✓ Appel enregistré), les absents par leur nom, et le bouton « Absent » d'une ligne
     à vérifier enregistre cette absence.
  F. Une photo sans tableau est signalée « illisible » ; rien n'est enregistré pour elle.
  G. (v1053) En-tête illisible, un seul cours de la classe prévu ce jour-là : rien n'est enregistré d'office sous ce cours
     (le 14 décembre, une fiche « Histoire des conciles » a été enregistrée comme « Français », seul cours prévu) ;
     le résultat PROPOSE ce cours (présélectionné, sans bloquer) ; le Père Préfet confirme ou change, et l'appel est enregistré
     sous la matière choisie.
  H. (v1053) En-tête mal lu (« Meatisire des con ses ») et un AUTRE cours prévu ce jour-là : la matière lue l'emporte
     sur l'emploi du temps (Histoire des conciles, pas Liturgie), et un nom court (« Latin ») ne gagne pas sur un débris.
  J. (v1053, demande du Père Préfet) Chaque fiche du résultat a sa durée (2 h ou 4 h, d'après l'emploi du temps) ;
     la changer enregistre la nouvelle durée de la séance.
  I. (v1053) Un autre jour qu'aujourd'hui est écrit en clair (« …, pas aujourd'hui ») et demande confirmation : sans elle, rien n'est envoyé
     (le 15 décembre, des fiches du 15 ont été enregistrées au 14, la case gardant le jour de l'envoi précédent).
Usage : python3 outils/essai_fiches_presence.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

PREP = r"""async () => {
  await chargerEspace(); await chargerMorceau('membre');
  const NOMS = ['ANDRIAMBOLA', 'BEMAHAFALY', 'FANANTENANA', 'HAJAFINDRAZANA', 'KOTOMANGA', 'LAHATRA', 'MAHEFARIVO', 'NARINDRASOA', 'RABEARIVONY', 'RAFALIMIRANA',
    'RAHAJASOLO', 'RAKOTOVELO', 'RAMANANDRAIBE', 'RANAIVOSOA', 'RASOAMIARANA', 'RATSIMBAZAFY', 'RAVELOJAONA', 'RAZAKAMBOLA', 'SOLOFONIAINA', 'TAHIRINIAINA',
    'TOLOJANAHARY', 'VELONJARA', 'ZAFIMAHOVA', 'ANDRIANJAFY', 'FENOSOA', 'HARIVELO', 'MAMINIAINA', 'NOMENJANAHARY', 'RAJAOFETRA', 'RANDRIAMBOLOLONA'];
  const PRE = ['Jean Luc', 'Pierre', 'Hery', 'Tiana', 'Michel', 'Faly', 'Andry', 'Lova', 'Mamy', 'Rado', 'Solo', 'Toky', 'Haja', 'Nirina', 'Fidy'];
  const R = [];
  for (let i = 0; i < 30; i++) R.push({id: 500 + i, annee: 1, numero: i + 1, nom: NOMS[i], prenoms: PRE[i % PRE.length], actif: true});
  for (let i = 0; i < 22; i++) R.push({id: 600 + i, annee: 2, numero: i + 1, nom: NOMS[(i * 7 + 3) % 30] + (i % 2 ? 'SOA' : 'ZAKA'), prenoms: PRE[(i * 4) % PRE.length], actif: true});
  window.__DB.etudiants = R; window.__DB.seances = [];
  window.__DB.presences = [{etudiant_id: 503, cours_id: 'HCX', date_seance: '2026-12-14', statut: 'A'}];
  C.HCX = {id: 'HCX', an: 1, sem: 1, nom: 'Histoire des conciles', h: 30, prof: 'p1'};
  C.LTX = {id: 'LTX', an: 1, sem: 1, nom: 'Liturgie', h: 30, prof: 'p2'};
  C.MAX = {id: 'MAX', an: 2, sem: 1, nom: 'Mariologie', h: 30, prof: 'p3'};
  C.ECX = {id: 'ECX', an: 2, sem: 1, nom: 'Ecclésiologie', h: 30, prof: 'p4'};
  EDT['2026-12-14'] = {y: {1: ['HCX', 'HCX', 'LTX'], 2: ['MAX', 'ECX'], 3: []}};
  window.__envois = []; rosterEnvoyer = async d => { window.__envois.push(JSON.parse(JSON.stringify(d))); };
  window.__toasts = []; toast = (a, b) => window.__toasts.push(a + ' | ' + (b || ''));
  // une fiche dessinée : en-tête, tableau (proportions de la fiche du site), noms, signatures ; tournée et réduite comme une photo
  window.dessiner = async (an, mat, prof, eleves, absents, barres, suite) => {
    const W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, W, H); g.fillStyle = '#111';
    g.font = 'bold 40px serif'; g.fillText('GSTF 2026-2027 - FICHE DE PRÉSENCE' + (suite ? ' (suite)' : ''), 150, 120);
    g.font = '30px serif'; g.fillText((an === 1 ? '1ère A' : an + 'e A'), 1080, 120);
    g.font = 'bold 28px serif'; g.fillText('MATIÈRE :', 150, 200); g.fillText('ENSEIGNANT :', 150, 250);
    g.font = '28px serif'; g.fillText(mat, 400, 200); g.fillText(prof, 400, 250); g.font = 'bold 26px serif'; g.fillText('SEMESTRE : 1', 960, 250);
    const x0 = 90, x1 = 1150, F = [0, .083, .533, .822, 1].map(f => x0 + f * (x1 - x0)), y0 = 290, rh = 44, n = eleves.length;
    g.lineWidth = 2; g.strokeStyle = '#222';
    for (let r = 0; r <= n + 1; r++) { g.beginPath(); g.moveTo(x0, y0 + r * rh); g.lineTo(x1, y0 + r * rh); g.stroke(); }
    F.forEach(x => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + (n + 1) * rh); g.stroke(); });
    g.font = 'bold 24px serif'; g.fillText('Numéro', F[0] + 6, y0 + 30); g.fillText('Nom et Prénoms', F[1] + 10, y0 + 30); g.fillText('Signatures', F[2] + 60, y0 + 30); g.fillText('Observations', F[3] + 20, y0 + 30);
    let graine = an * 97 + n; const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    eleves.forEach((e, i) => {
      const y = y0 + (i + 1) * rh, yb = y + 32;
      g.fillStyle = '#111'; g.font = '26px serif'; g.textAlign = 'right'; g.fillText(String(e.numero), F[1] - 10, yb); g.textAlign = 'left';
      g.font = 'bold 26px serif'; g.fillText(e.nom, F[1] + 10, yb); const w = g.measureText(e.nom).width; g.font = '26px serif'; g.fillText(e.prenoms, F[1] + 18 + w, yb);
      if (barres.includes(e.id)) { g.strokeStyle = '#1b2f9a'; g.lineWidth = 3; g.beginPath(); g.moveTo(F[1] + 5, y + 22); g.lineTo(F[3] - 5, y + 24); g.stroke(); return; }
      if (absents.includes(e.id)) return;
      g.strokeStyle = '#1b2f9a'; g.lineWidth = 3; g.beginPath(); let px = F[2] + 40 + hasard() * 60, py = y + 26; g.moveTo(px, py);
      for (let k = 0; k < 7; k++) { const nx = px + 18 + hasard() * 22, ny = y + 8 + hasard() * 30; g.quadraticCurveTo((px + nx) / 2, y + 4 + hasard() * 36, nx, ny); px = nx; py = ny; } g.stroke();
    });
    g.fillStyle = '#111'; g.font = '24px serif'; g.fillText('Date : ........  Présents : ....  Absents : ....', 120, y0 + (n + 1) * rh + 70); g.fillText('Signature du professeur : ........', 700, y0 + (n + 1) * rh + 130);
    // photo de téléphone : légère rotation, réduite à 720 points de large, JPEG
    const o = document.createElement('canvas'); o.width = 720; o.height = Math.round(720 * H / W); const go = o.getContext('2d'); go.fillStyle = '#9a9488'; go.fillRect(0, 0, o.width, o.height);
    go.translate(o.width / 2, o.height / 2); go.rotate(1.5 * Math.PI / 180); go.scale(.95 * 720 / W, .95 * 720 / W); go.drawImage(c, -W / 2, -H / 2);
    const b = await new Promise(r => o.toBlob(r, 'image/jpeg', .85)); return new File([b], `fiche_${an}_${suite ? 2 : 1}.jpg`, {type: 'image/jpeg'});
  };
  return true;
}"""

RUN = r"""async () => {
  const R = window.__DB.etudiants, A1 = R.filter(e => e.annee === 1), A2 = R.filter(e => e.annee === 2);
  const tri = L => L.slice().sort(ordreFeuille);
  const T1 = tri(A1), barre = T1[21].id, absent2 = T1[25].id, absent1 = T1.slice(0, 17).filter(e => e.id !== 503)[6].id; window.__attendu = {barre, abs: [absent1, absent2].sort((a, b) => a - b)};
  const p1 = await dessiner(1, 'Histoire des conciles', 'P. Abel RAMANANA', T1.slice(0, 17), [absent1], [], false);
  const p2 = await dessiner(1, 'Histoire des conciles', 'P. Abel RAMANANA', T1.slice(17), [absent2], [barre], true);
  const p3 = await dessiner(2, 'Mariologie', 'P. Hery SOLOFO', tri(A2), [], [], false);
  const vide = document.createElement('canvas'); vide.width = 600; vide.height = 800; const gv = vide.getContext('2d'); gv.fillStyle = '#ccc'; gv.fillRect(0, 0, 600, 800);
  const p4 = new File([await new Promise(r => vide.toBlob(r, 'image/jpeg', .8))], 'mur.jpg', {type: 'image/jpeg'});
  const z = document.createElement('div'); document.body.appendChild(z); const et = [];
  const t0 = performance.now(); await fpEnvoyer([p2, p3, p4, p1], '2026-12-14', t => et.push(t), z);
  const avant = window.__envois.length, doutes = [...z.querySelectorAll('[data-fp-abs]')].map(b => b.dataset.fpAbs), bt = z.querySelector(`[data-fp-abs$=":${window.__attendu.barre}"]`); let clic = null;
  if (bt) { bt.click(); for (let i = 0; i < 30 && window.__envois.length === avant; i++) await new Promise(r => setTimeout(r, 100)); clic = {sur: bt.dataset.fpAbs, envoi: window.__envois[avant] || null}; }
  const sd = z.querySelector('[data-fp-duree]'), j0 = window.__envois.length; let duree = null;
  if (sd) { const opts = [...sd.options].map(o => o.value + (o.selected ? '*' : '')), fi = Number(sd.dataset.fpDuree); sd.value = sd.value === '4' ? '2' : '4'; sd.dispatchEvent(new Event('change'));
    for (let i = 0; i < 30 && window.__envois.length === j0; i++) await new Promise(r => setTimeout(r, 100));
    for (let i = 0; i < 50 && !window.__toasts.some(x => x.startsWith('Durée')); i++) await new Promise(r => setTimeout(r, 100));
    const e = window.__envois[j0] || null, s = (window.__DB.seances || []).filter(x => e && x.cours_id === e.cid && x.date_seance === '2026-12-14');
    duree = {opts, choisi: sd.value, envoi: e && {cid: e.cid, duree: e.duree, up: e.upPres.length, del: e.delPres.length}, seance: s.map(x => x.duree), texte: z.innerText.includes(Number(sd.value) + ' h')}; }
  window.__envois.length = j0;
  return {duree, ms: Math.round(performance.now() - t0), envois: window.__envois.slice(0, avant), clic, doutes, attendu: window.__attendu, texte: z.innerText, etats: et.slice(-3)};
}"""


RUN2 = r"""async () => {
  const R = window.__DB.etudiants, T1 = R.filter(e => e.annee === 1).slice().sort(ordreFeuille);
  EDT['2026-12-13'] = {y: {1: ['LTX'], 2: [], 3: []}};
  // G : en-tête vide (ni matière ni professeur), seul cours prévu : Liturgie
  const n0 = window.__envois.length, z = document.createElement('div'); document.body.appendChild(z);
  const g1 = await dessiner(1, '', '', T1.slice(0, 17), [T1[4].id], [], false);
  await fpEnvoyer([g1], '2026-12-13', () => {}, z);
  const avantChoix = window.__envois.slice(n0), texteAvant = z.innerText, sel = z.querySelector('[data-fp-mat]'), ok = z.querySelector('[data-fp-matok]');
  const options = sel ? [...sel.options].map(o => o.textContent) : [], desactive = ok ? ok.disabled : null, propose = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : null; let apres = null;
  if (sel && ok) { sel.value = 'HCX'; sel.dispatchEvent(new Event('change')); ok.click(); for (let i = 0; i < 50 && window.__envois.length === n0; i++) await new Promise(r => setTimeout(r, 100)); apres = window.__envois.slice(n0); }
  // H : en-tête mal lu, un autre cours prévu ce jour-là
  const n1 = window.__envois.length, z2 = document.createElement('div'); document.body.appendChild(z2);
  const h1 = await dessiner(1, 'Meatisire des con ses', 'P Atuten 8 API', T1.slice(0, 17), [], [], false);
  await fpEnvoyer([h1], '2026-12-13', () => {}, z2);
  return {avantChoix, options, desactive, propose, apres, texteAvant, texteG: z.innerText, H: window.__envois.slice(n1).map(e => C[e.cid] && C[e.cid].nom), texteH: z2.innerText};
}"""


RUN3 = r"""async () => {
  const n0 = window.__envois.length; let demande = null; window.confirm = m => { demande = m; return false; };
  fpOuvrir(); const d = [...document.querySelectorAll('dialog')].pop(), q = k => d.querySelector(`[data-fp="${k}"]`);
  const auj = q('jourlib').textContent; const hier = parseIso(TODAY); hier.setDate(hier.getDate() - 1);
  const h = hier.getFullYear() + '-' + String(hier.getMonth() + 1).padStart(2, '0') + '-' + String(hier.getDate()).padStart(2, '0');
  q('date').value = h; q('date').dispatchEvent(new Event('change')); const autre = q('jourlib').textContent;
  const f = await dessiner(2, 'Mariologie', 'P. Hery SOLOFO', window.__DB.etudiants.filter(e => e.annee === 2), [], [], false), dt = new DataTransfer(); dt.items.add(f);
  q('photos').files = dt.files; q('photos').dispatchEvent(new Event('change')); q('envoyer').click(); await new Promise(r => setTimeout(r, 1500));
  d.close(); return {auj, autre, demande, envois: window.__envois.length - n0};
}"""


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": 1200, "height": 900}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") or "cdn.jsdelivr.net" in r.request.url else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate(PREP)
        r = pg.evaluate(RUN)
        env = {e["cid"]: e for e in r["envois"]}
        # A. deux fiches, les bons cours
        if sorted(env) != ["HCX", "MAX"]:
            pb.append(f"A. fiches enregistrées : {sorted(env)} (attendu HCX et MAX) · {r['texte'][:400]}")
        else:
            vus.append("4 photos dans le désordre → 2 fiches : 1re année « Histoire des conciles » (pages 1 et suite réunies), 2e année « Mariologie » ; Liturgie et Ecclésiologie, le même jour, écartées")
        # B. date, durée, absents
        h = env.get("HCX"), env.get("MAX")
        if h[0]:
            ab = sorted(x["etudiant_id"] for x in h[0]["upPres"])
            if h[0]["date"] != "2026-12-14" or h[0]["duree"] != 4 or ab != r["attendu"]["abs"] or any(x["statut"] != "A" for x in h[0]["upPres"]):
                pb.append(f"B. Histoire des conciles : date {h[0]['date']}, durée {h[0]['duree']}, absents {ab} (attendu 4 h, absents {r['attendu']['abs']})")
            else:
                vus.append("Histoire des conciles : 4 h (deux créneaux dans l’emploi du temps), absents = les deux cases vides (une sur chaque page)")
            # C. ligne barrée
            if r["attendu"]["barre"] in ab:
                pb.append("C. la ligne barrée a été enregistrée comme absence")
            elif not any(d.endswith(":" + str(r["attendu"]["barre"])) for d in r["doutes"]) or "ligne barrée" not in r["texte"]:
                pb.append(f"C. la ligne barrée n’est pas montrée « à vérifier » : {r['doutes']}")
            elif len(r["doutes"]) > 3:
                pb.append(f"C. trop de signatures « à vérifier » sur des fiches nettes : {r['doutes']}")
            else:
                vus.append("ligne barrée : pas d’absence enregistrée, montrée « à vérifier » avec l’image de la ligne")
            # D. absence déjà notée, mais signée sur la fiche → effacée
            if h[0]["delPres"] != [503]:
                pb.append(f"D. absence déjà notée puis signée : effacées {h[0]['delPres']} (attendu [503])")
            else:
                vus.append("une absence déjà notée pour un étudiant qui a signé est effacée")
        if h[1]:
            if h[1]["duree"] != 2 or h[1]["upPres"]:
                pb.append(f"B. Mariologie : durée {h[1]['duree']}, absents {h[1]['upPres']} (attendu 2 h, aucun absent)")
            else:
                vus.append("Mariologie : 2 h, aucun absent (tous ont signé)")
        # E. résultat et bouton « Absent »
        t = r["texte"]
        if "Appel enregistré" not in t or "RAKOTOVELO" not in t.upper() and "absents (2)" not in t.lower():
            pb.append(f"E. résultat : {t[:500]}")
        else:
            vus.append("résultat : chaque fiche « ✓ Appel enregistré », les absents nommés")
        c = r.get("clic")
        if not c or not c["envoi"] or c["envoi"]["upPres"][0]["etudiant_id"] != r["attendu"]["barre"]:
            pb.append(f"E. bouton « Absent » d’une ligne à vérifier : {c}")
        else:
            vus.append("« Absent » sur une ligne à vérifier : cette absence est enregistrée (une seule)")
        # F. photo illisible
        if "illisible" not in t or "mur.jpg" not in t:
            pb.append("F. la photo sans tableau n’est pas signalée illisible")
        else:
            vus.append(f"une photo sans tableau : « illisible », rien d’enregistré · durée totale {r['ms'] / 1000:.0f} s")
        dj = r.get("duree")
        if not dj or not dj["envoi"] or dj["envoi"]["duree"] != int(dj["choisi"]) or dj["envoi"]["up"] or dj["envoi"]["del"] or int(dj["choisi"]) != (dj["seance"] or [None])[-1]:
            pb.append(f"J. changement de durée : {dj}")
        else:
            vus.append(f"durée de la fiche : choix 2 h / 4 h ({' '.join(dj['opts'])}) ; passée à {dj['choisi']} h → séance enregistrée à {dj['choisi']} h, sans toucher aux absences")
        g = pg.evaluate(RUN2)
        if g["avantChoix"]:
            pb.append(f"G. en-tête illisible : appel enregistré sans choix de la matière ({[e['cid'] for e in g['avantChoix']]})")
        elif "Matière à confirmer" not in g["texteAvant"] or "proposé" not in g["texteAvant"] or not g["options"] or g["desactive"] is not False or not (g["propose"] or "").startswith("Liturgie"):
            pb.append(f"G. le résultat ne demande pas la matière : {g['texteAvant'][:300]} · options {g['options']} · bouton désactivé {g['desactive']} · proposé {g['propose']}")
        elif not any("prévu ce jour" in o and "Liturgie" in o for o in g["options"]):
            pb.append(f"G. le cours prévu ce jour n’est pas signalé dans la liste : {g['options']}")
        elif not g["apres"] or [e["cid"] for e in g["apres"]] != ["HCX"] or len(g["apres"][0]["upPres"]) != 1:
            pb.append(f"G. après le choix « Histoire des conciles » : {g['apres']}")
        elif "Matière à confirmer" in g["texteG"] or "Appel enregistré" not in g["texteG"]:
            pb.append("G. la demande de matière reste affichée après l’enregistrement")
        else:
            vus.append("en-tête illisible, un seul cours prévu (Liturgie) : rien d’enregistré d’office ; le résultat PROPOSE Liturgie (seul cours prévu ce jour), présélectionnée, bouton actif ; « Histoire des conciles » choisie à la place → l’appel est enregistré sous ce cours, avec son absent")
        if g["H"] != ["Histoire des conciles"]:
            pb.append(f"H. en-tête mal lu, autre cours prévu : enregistré sous {g['H']} (attendu Histoire des conciles) · {g['texteH'][:200]}")
        else:
            vus.append("en-tête mal lu « Meatisire des con ses », Liturgie prévue ce jour-là : enregistré sous « Histoire des conciles »")
        i3 = pg.evaluate(RUN3)
        if "aujourd" not in i3["auj"] or "pas aujourd" not in i3["autre"]:
            pb.append(f"I. jour écrit en clair : « {i3['auj']} » puis « {i3['autre']} »")
        elif not i3["demande"] or i3["envois"]:
            pb.append(f"I. un autre jour qu’aujourd’hui : confirmation {i3['demande']!r}, envois sans confirmation {i3['envois']}")
        else:
            vus.append(f"jour d’hier choisi : « {i3['autre']} » ; « Envoyer » demande confirmation, et sans elle rien n’est enregistré")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:200]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
L = ["## Fiches de présence du jour (photos → fiches reconnues → appels enregistrés)", ""]
L.append("- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :")
L += [f"  - {x}" for x in pb] + ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(L)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
