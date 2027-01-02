/* GSTF : application installable.
   Rapide : la page du site est servie tout de suite depuis le téléphone, puis mise à jour en arrière-plan
   (le site affiche « Nouvelle version disponible » quand il y en a une). Sans Internet, le site s'ouvre quand même ;
   la toute première fois sans Internet, la page « hors connexion » montre la carte d’étudiant et les prières.
   v328 : les contenus déjà vus (prières, agenda, livres, articles) restent lisibles sans Internet. */
const CACHE = 'gstf-v8';
const HORS_LIGNE = ['/offline.html', '/icon-192.png', '/badge-96.png', '/therese.jpg'];
const PAGE = '/', STATIQUES = ['/i18n.js', '/fiches.js'];
// v328 : dès la première visite, la page, son code et ses programmes sont gardés (avant : il fallait deux visites)
async function garderPage() {
  const r = await fetch('/', { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return;
  const html = await r.clone().text(), m = html.match(/\/app\.js\?v=[\w.-]+/);
  if (!await stylesGardes(html)) return;   // v515
  if (m) { if (!await garde(new URL(m[0], self.location.origin))) return; await garderTout(m[0].split('v=')[1], html).catch(() => {}); }
  for (const u of html.match(/\/supabase-\d+\.\d+\.\d+\.js/g) || []) await cdnVersionne(new Request(u, { mode: 'cors' })).catch(() => {});   // v1106 : programme de connexion servi par le site
  for (const u of html.match(/https:\/\/cdn\.jsdelivr\.net\/[^"'\s]+@\d+\.\d+\.\d+\/[^"'\s]+/g) || []) await cdnVersionne(new Request(u, { mode: 'cors' })).catch(() => {});
  const c = await caches.open(CACHE);
  for (const x of STATIQUES) { const y = await fetch(x, { credentials: 'same-origin' }).catch(() => null); if (y && y.ok) await c.put(x, y); }
  await c.put(PAGE, r);
}
/* v515 : les styles sont dans site.css?v=<empreinte> ; une page n'est gardée qu'avec ses styles (sinon, hors ligne, une page sans mise en forme) */
async function stylesGardes(html) {
  const m = html.match(/\/site\.css\?v=[\w.-]+/); if (!m) return true;
  return garde(new URL(m[0], self.location.origin));   // v530
}
/* v715 : nouvel offline.html (protection des textes) : ce fichier change pour que les téléphones déjà installés reprennent la page hors ligne */
/* v713 : la page de restauration (restauration.html et restauration.js) est gardée dès l'installation : elle s'ouvre même sans Internet */
async function garderRestauration() {
  const p = await fetch('/restauration.html', { cache: 'no-cache', credentials: 'same-origin' }); if (p.ok) { const h = new Headers(p.headers); h.set('x-gstf-lu', new Date().toISOString()); await (await caches.open(LUS)).put('/restauration.html', new Response(await p.blob(), { status: 200, headers: h })); }
  const j = await fetch('/restauration.js', { cache: 'no-cache', credentials: 'same-origin' }); if (j.ok) await (await caches.open(CACHE)).put('/restauration.js', j);
}
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(HORS_LIGNE)).then(() => garderPage().catch(() => {})).then(() => garderRestauration().catch(() => {})).then(() => self.skipWaiting())); });
// « gstf-donnees » : la dernière copie des contenus (prières, agenda, livres, articles…) gardée par la page, à ne pas effacer
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE && n !== 'gstf-donnees' && n !== 'gstf-vie' && n !== LUS && n !== IMAGES).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
// Le code du site (app.js?v=…, espace.js?v=… pour le personnel, aide.js?v=… pour « Aide ») : une version = un contenu ; gardée sur le téléphone, les anciennes versions effacées
/* v530 : avant de garder un fichier, le téléphone recalcule son empreinte (sha-256, 10 premiers caractères) et la compare
   à celle de son adresse (?v=…). Si elles diffèrent (fichier pas encore à jour chez GitHub), il s'en sert cette fois mais
   ne le garde pas : il le redemandera. Les adresses sans empreinte (anciennes versions) restent gardées comme avant. */
async function empreinteJuste(u, r) {
  const v = u.searchParams.get('v'); if (!/^[0-9a-f]{10}$/.test(v || '')) return true;
  try { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()));
    return [...h.slice(0, 5)].map(b => b.toString(16).padStart(2, '0')).join('') === v; } catch (_) { return false; }
}
// v530 : vrai seulement si le fichier est maintenant gardé sur le téléphone (empreinte juste)
async function garde(u) { const r = await scriptVersionne(u).catch(() => null); if (!r || !r.ok) return false; return !!(await (await caches.open(CACHE)).match(u.pathname + u.search)); }
/* v1100 : mise à jour par correctif. Le téléphone a gardé l'ancienne version d'un fichier : il demande seulement les
   lignes qui ont changé (maj/<fichier>/<ancienne>-<nouvelle>.json, fabriqué à la publication par outils/publication/correctifs.py),
   reconstruit le nouveau fichier et vérifie son empreinte (sha-256). Au moindre écart, ou sans correctif, il télécharge
   le fichier entier comme avant. Économie : souvent plus de 90 % des octets d'une mise à jour. */
async function parCorrectif(c, u) {
  const v = u.searchParams.get('v'); if (!/^[0-9a-f]{10}$/.test(v || '') || self.navigator.onLine === false) return null;
  let k = null; for (const x of await c.keys()) { const y = new URL(x.url); if (y.pathname === u.pathname && /^[0-9a-f]{10}$/.test(y.searchParams.get('v') || '') && y.search !== u.search) { k = x; break; } }
  if (!k) return null;
  const vieux = new URL(k.url).searchParams.get('v'), r = await fetch('/maj' + u.pathname + '/' + vieux + '-' + v + '.json', { credentials: 'same-origin' });
  if (!r.ok) return null;
  const ops = await r.json(), a = (await (await c.match(k)).text()).split('\n'), out = []; let i = 0;
  if (!Array.isArray(ops)) return null;
  for (const o of ops) { if (typeof o === 'number') { if (o > 0) { for (let j = 0; j < o; j++) out.push(a[i + j]); i += o; } else i -= o; } else if (typeof o === 'string') out.push(o); else return null; }
  if (out.some(x => x === undefined)) return null;
  const b = new TextEncoder().encode(out.join('\n')), h = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  if ([...h.slice(0, 5)].map(x => x.toString(16).padStart(2, '0')).join('') !== v) return null;
  const rep = new Response(b, { status: 200, headers: { 'content-type': (u.pathname.endsWith('.css') ? 'text/css' : 'text/javascript') + '; charset=utf-8', 'x-gstf-correctif': '1' } });
  const cle = u.pathname + u.search; await c.put(cle, rep.clone());
  for (const x of await c.keys()) { const y = new URL(x.url); if (y.pathname === u.pathname && y.search !== u.search) await c.delete(x); }
  return rep;
}
async function scriptVersionne(u) {
  const c = await caches.open(CACHE), cle = u.pathname + u.search, enCache = await c.match(cle);
  if (enCache) return enCache;
  const corrige = await parCorrectif(c, u).catch(() => null); if (corrige) return corrige;   // v1100
  /* v777 : sans réseau, la copie gardée d'une autre version du même fichier (l'Aide d'hier répond mieux que pas d'Aide) */
  const r = await fetch(u.href, { credentials: 'same-origin' }).catch(async err => {
    for (const k of await c.keys()) if (new URL(k.url).pathname === u.pathname) { const x = await c.match(k); if (x) return x; }
    throw err;
  });
  if (r.ok && await empreinteJuste(u, r)) {
    await c.put(cle, r.clone());
    for (const k of await c.keys()) { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) await c.delete(k); }
  }
  return r;
}
// Servir depuis le téléphone, puis rafraîchir en arrière-plan.
// Une nouvelle page n'est gardée qu'une fois son code (app.js) gardé aussi : l'application s'ouvre toujours, même sans Internet.
/* v450 : à chaque nouvelle version, garder tout de suite tout le code (Aide, nouveautés) et les pages du Séminaire */
const PAGES_SEMINAIRE = ['/le-seminaire.html', '/programme-des-etudes.html', '/corps-enseignant.html', '/calendrier-academique.html', '/contact-acces.html', '/je-pense-au-sacerdoce.html', '/dioceses-congregations.html', '/familles.html', '/inscription-seminaire.html', '/bibliotheque-seminaire.html', '/soutenir-seminaire.html', '/liens-utiles.html'];
/* v513 : chaque fichier a sa propre empreinte, écrite dans la page (window.GSTF_EMP = {"aide.js": "…", …}) */
function empreintes(html) { try { const m = html.match(/GSTF_EMP=(\{[^<]*?\})<\/script>/); return m ? JSON.parse(m[1]) : {}; } catch (_) { return {}; } }
/* v514 (vitesse) : l'Aide et les nouveautés ne sont gardées d'avance que pour ceux qui les ont déjà ouvertes sur cet appareil ;
   une page du Séminaire n'est relue que si son empreinte a changé */
async function dejaGarde(c, chemin) { for (const k of await c.keys()) if (new URL(k.url).pathname === chemin) return true; return false; }
async function garderTout(v, html) {
  const emp = empreintes(html), n = (html.match(/GSTF_V=(\d+)/) || [0, v])[1];
  const c = await caches.open(CACHE), marque = '/__gstf-tout-' + n;
  if (await c.match(marque)) return;
  for (const s of ['aide.js', 'nouveautes-recentes.js', ...Object.keys(emp).filter(k => /^m-[a-z]+\.js$/.test(k))]) if (emp[s] && await dejaGarde(c, '/' + s)) /* v522 : aussi les morceaux déjà ouverts */ await scriptVersionne(new URL('/' + s + '?v=' + emp[s], self.location.origin)).catch(() => null);
  const l = await caches.open(LUS);
  for (const p of PAGES_SEMINAIRE) { try {
    const e = emp[p.slice(1)], avant = await l.match(p);
    if (e && avant && avant.headers.get('x-gstf-emp') === e) continue;   // v514 : inchangée, rien à télécharger
    const x = await fetch(p, { cache: 'no-cache', credentials: 'same-origin' });
    if (x.ok) { const h = new Headers(x.headers); h.set('x-gstf-lu', new Date().toISOString()); if (e) h.set('x-gstf-emp', e); await l.put(p, new Response(await x.blob(), { status: 200, headers: h })); } } catch (_) {} }
  for (const k of await c.keys()) if (/\/__gstf-tout-/.test(k.url)) await c.delete(k);
  await c.put(marque, new Response('1'));
}
async function rapideEtFrais(e, cle, url) {
  const c = await caches.open(CACHE), enCache = await c.match(cle);
  const reseau = fetch(url, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => {
    if (!r.ok) return r;
    if (cle === PAGE) {
      const html = await r.clone().text(), m = html.match(/\/app\.js\?v=[\w.-]+/);
      if (!await stylesGardes(html)) return r;   // v515
      if (m) { if (!await garde(new URL(m[0], self.location.origin))) return r;   // v530 : la nouvelle page n'est gardée qu'avec son code vérifié
        const v = m[0].split('v=')[1]; const g = garderTout(v, html).catch(() => {}); try { e.waitUntil(g); } catch (_) {} }   // v450
    }
    await c.put(cle, r.clone()); return r;
  });
  if (enCache) { e.waitUntil(reseau.catch(() => {})); return enCache; }
  return reseau;
}
// v275 : les programmes pris sur jsdelivr avec un numéro de version exact (supabase-js…) ne changent jamais : gardés sur le téléphone
async function cdnVersionne(r) {
  const c = await caches.open(CACHE), en = await c.match(r.url);
  if (en) return en;
  const x = await fetch(r);
  if (x.ok && (x.type === 'cors' || x.type === 'basic')) await c.put(r.url, x.clone());
  return x;
}
/* v346 : les pages publiques lues (articles, homélies, pages du Séminaire) restent lisibles hors connexion :
   les 10 derniers articles ou homélies lus, et les pages du Séminaire ; hors ligne, un bandeau dit de quand date la copie */
const LUS = 'gstf-lus';
async function pageLue(r, u) {
  try {
    const x = await fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (x.ok) {
      const c = await caches.open(LUS), h = new Headers(x.headers); h.set('x-gstf-lu', new Date().toISOString());
      await c.put(u.pathname, new Response(await x.clone().blob(), { status: 200, headers: h }));
      const k = (await c.keys()).filter(q => /\/(articles|homelies)\//.test(q.url));
      for (const q of k.slice(0, Math.max(0, k.length - 10))) await c.delete(q);   // les plus anciens d’abord
    }
    return x;
  } catch (_) {
    const en = await caches.match(u.pathname, { cacheName: LUS });
    if (!en) return (await caches.match('/offline.html')) || Response.error();
    const d = new Date(en.headers.get('x-gstf-lu') || Date.now()), j = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    const video = /\/homelies\//.test(u.pathname) ? ' La vidéo de l’homélie se regarde quand vous aurez Internet.' : '';
    const bandeau = `<div style="background:#fff4d6;color:#5a4300;padding:8px 12px;font:14px/1.4 sans-serif;text-align:center">📴 Hors connexion – informations du ${j} (copie gardée sur cet appareil).${video}</div>`;
    const html = (await en.text()).replace(/<body([^>]*)>/i, m => m + bandeau);
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
}
/* Images PUBLIQUES du site (couvertures des livres, photos des articles et des actualités) : gardées 30 jours sur le téléphone,
   300 au plus, pour ne pas les redemander à Supabase (offre gratuite : 5 Go de sortie par mois). Chaque image a un nom unique et
   n'est jamais remplacée. Seulement /object/public/ des espaces « actualites » et « documents » : les photos des personnes, les TP,
   la messagerie et tout ce qui a une adresse signée ne passent JAMAIS ici. */
const IMAGES = 'gstf-images', IMAGES_MAX = 300, IMAGES_JOURS = 30, BASE_IMAGES = 'https://lznusbdqkzcxhskgdyip.supabase.co';
const imagePublique = (r, u) => r.method === 'GET' && r.destination === 'image' && u.origin === BASE_IMAGES && !u.search && /^\/storage\/v1\/object\/public\/(actualites|documents)\//.test(u.pathname);
async function imageGardee(e, r, u) {
  const c = await caches.open(IMAGES).catch(() => null); if (!c) return fetch(r);
  const en = await c.match(u.href).catch(() => null);
  if (en && Date.now() - Number(en.headers.get('x-gstf-le') || 0) < IMAGES_JOURS * 864e5) return en;
  let x; try { x = await fetch(u.href, { mode: 'cors', credentials: 'omit' }); } catch (_) { return en || fetch(r); }
  if (!x.ok) { if (x.status === 400 || x.status === 404) { if (en) e.waitUntil(c.delete(u.href)); return x; } return en || x; }   // retirée du site : effacée aussi d'ici
  if (!/^image\//.test(x.headers.get('content-type') || '')) return x;
  const copie = x.clone();
  e.waitUntil((async () => {
    const b = await copie.blob(); if (b.size > 3e6) return;
    await c.put(u.href, new Response(b, { status: 200, headers: { 'content-type': copie.headers.get('content-type'), 'access-control-allow-origin': '*', 'x-gstf-le': String(Date.now()) } }));
    const k = await c.keys(); for (const q of k.slice(0, Math.max(0, k.length - IMAGES_MAX))) await c.delete(q);   // les plus anciennes d'abord
  })().catch(() => {}));
  return x;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (imagePublique(r, u)) { e.respondWith(imageGardee(e, r, u)); return; }
  if (r.method === 'GET' && u.origin === 'https://cdn.jsdelivr.net' && /@\d+\.\d+\.\d+\//.test(u.pathname)) { e.respondWith(cdnVersionne(r).catch(() => fetch(r))); return; }
  if (u.origin !== location.origin || r.method !== 'GET') return;
  if (/^\/supabase-\d+\.\d+\.\d+\.js$/.test(u.pathname)) { e.respondWith(cdnVersionne(r).catch(() => fetch(r))); return; }   // v1106 : numéro exact dans le nom, ne change jamais
  if (r.mode === 'navigate') {
    if (u.pathname === '/' || u.pathname === '/index.html') { e.respondWith(rapideEtFrais(e, PAGE, '/').catch(() => caches.match('/offline.html'))); return; }
    if (u.pathname === '/aujourdhui.html') {   // v344 : la page légère du jour reste lisible hors ligne (avec la date du jour où elle a été lue)
      e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(async x => { if (x.ok) { const c = await caches.open(CACHE); await c.put('/aujourdhui.html', x.clone()); } return x; })
        .catch(async () => (await caches.match('/aujourdhui.html')) || caches.match('/offline.html'))); return;
    }
    if (/^\/(articles|homelies)\/[^/]+$/.test(u.pathname) || /^\/[a-z0-9-]+\.html$/.test(u.pathname)) { e.respondWith(pageLue(r, u)); return; }   // v346
    e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => caches.match('/offline.html'))); return;
  }
  if (u.pathname === '/app.js' || u.pathname === '/espace.js' || u.pathname === '/aide.js' || u.pathname === '/nouveautes.js' || u.pathname === '/nouveautes-recentes.js' || (u.pathname === '/site.css' && u.search) || /^\/m-[a-z]+\.js$/.test(u.pathname)) { /* v522 : les morceaux */ e.respondWith(scriptVersionne(u)); return; }
  if (u.pathname === '/restauration.js') {   // v713 : toujours la version du jour si Internet répond ; sinon la copie gardée
    e.respondWith(fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).then(async x => { if (x.ok) await (await caches.open(CACHE)).put('/restauration.js', x.clone()); return x; })
      .catch(async () => (await caches.match('/restauration.js', { cacheName: CACHE })) || Response.error())); return;
  }
  if (STATIQUES.includes(u.pathname)) { e.respondWith(rapideEtFrais(e, u.pathname, u.pathname)); return; }
  if (HORS_LIGNE.includes(u.pathname)) e.respondWith(caches.match(r).then(x => x || fetch(r)));
});
/* v1104 : une image et un nom par sorte de notification (le serveur la dit dans « genre » ; sinon elle se lit dans « tag » ou le lien) */
const SORTES = { message: 'Serasera', appel: 'Appel', annonce: 'Annonce', actu: 'Actualité', article: 'Article', homelie: 'Homélie', livre: 'Bibliothèque', agenda: 'Agenda', accord: 'Administration', alerte: 'Administration' };
function sorteDe(m) {
  const g = String(m.genre || ''), t = String(m.tag || ''), u = String(m.url || '');
  if (SORTES[g]) return g;
  if (/^msg-/.test(t)) return 'message'; if (/^appel-/.test(t)) return 'appel'; if (/^livres?-/.test(t) || /#bibliotheque/.test(u)) return 'livre';
  const x = /^(annonce|actu|article|homelie|agenda|accord|alerte)/.exec(t); if (x) return x[1];
  return /#admin/.test(u) ? 'accord' : '';
}
/* v1112 : messages et appels en absence : un signal à part pour chacun, avec le nombre. Android met lui-même la pastille sur l'icône GSTF tant que
   la notification est là ; ailleurs (iPhone, ordinateur), le nombre s'écrit sur l'icône. « deja » = notifications encore affichées. */
const MANQUE = /(📞|🎥) Appel (vidéo|vocal) · sans réponse/;
function signalMessage(m, deja) {
  const t = /^msg-(.+)$/.exec(String(m.tag || '')); if (!t) return null;
  const x = MANQUE.exec(String(m.body || '')), appel = /^(📞|🎥) Appel (vidéo|vocal) · /.test(String(m.body || '')),   /* v1138 : appel refusé : « Appel de… » se ferme aussi */
    tag = x ? 'manque-' + t[1] : m.tag, avant = deja.find(n => n.tag === tag);
  const n = ((avant && avant.data && avant.data.n) || (avant ? 1 : 0)) + 1, nom = String(m.title || 'GSTF');
  return x ? { n, tag, genre: 'appel', manque: true, title: '📵 ' + (n > 1 ? n + ' appels' : 'Appel') + ' en absence · ' + nom, body: (x[2] === 'vidéo' ? 'Appel vidéo' : 'Appel vocal') + ' sans réponse. Touchez pour ouvrir la discussion et rappeler.', fermer: 'appel-' + t[1] }
    : { n, tag, title: n > 1 ? nom + ' (' + n + ' messages)' : nom, fermer: appel ? 'appel-' + t[1] : undefined };
}
async function pastille() {
  try {
    if (!self.navigator.setAppBadge) return;
    const n = (await self.registration.getNotifications()).filter(x => /^(msg|manque)-/.test(x.tag || '')).reduce((t, x) => t + ((x.data && x.data.n) || 1), 0);
    await (n ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge());
  } catch (_) { }
}
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (_) { m = { title: 'Grand Séminaire de Faliarivo', body: e.data ? e.data.text() : '' }; }
  /* v1071 : pendant un office (horaire gardé par la messagerie), la notification arrive sans son ni vibration, sauf 🚨 Urgent */
  e.waitUntil(enOffice().then(async off => {
    let sig = null; try { const deja = await self.registration.getNotifications(); sig = signalMessage(m, deja); if (sig) { m = Object.assign({}, m, sig); if (sig.fermer) deja.filter(n => n.tag === sig.fermer).forEach(n => n.close()); } } catch (_) { }
    const calme = (off || await nuitCalme(m) || await salonCalme(m)) && !(m.urgent || /🚨|urgent/i.test(String(m.title || '') + ' ' + String(m.tag || '')));
    /* v1076 : un appel (📞 / 🎥) reste affiché jusqu'à ce qu'on le touche, avec une longue vibration (environ 10 s) */
    const appel = !!m.appel || /^\s*(📞|🎥)/.test(String(m.title || '')) || /^appel/i.test(String(m.tag || ''));
    const vib = appel ? [800, 400, 800, 400, 800, 400, 800, 400, 800, 400, 800, 400, 800, 400] : sig && sig.manque ? [300, 150, 300, 150, 300] : [80, 40, 80];
    await self.registration.showNotification(m.title || 'Grand Séminaire de Faliarivo', Object.assign({
      body: m.body || '', icon: sorteDe(m) ? '/notif-' + sorteDe(m) + '.png' : '/icon-192.png', badge: '/badge-96.png', tag: m.tag || undefined, renotify: !!m.tag && !calme, image: m.image || undefined,
      data: { url: m.url || '/?app=1', n: sig ? sig.n : 0 }, lang: 'fr' }, appel && !calme ? { requireInteraction: true } : {}, calme ? { silent: true } : { vibrate: vib }));
    await pastille();
  }));
});
/* v1113 : la nuit (21 h à 6 h, heure de Madagascar), un message ou un appel en absence s'affiche SANS son ni vibration ; les annonces et 🚨 sonnent.
   Le serveur, lui, n'envoie rien la nuit tant que le réglage « messagerie_silence » n'est pas mis à actif:false (SQL 359). */
async function nuitCalme(m) {
  const t = /^(?:msg|manque)-(.+)$/.exec(String(m.tag || '')); if (!t) return false;
  const h = Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Indian/Antananarivo', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).find(x => x.type === 'hour').value);
  if (h >= 6 && h < 21) return false;
  if (/annonce/i.test(String(m.title || ''))) return false;
  try { const r = await (await caches.open('gstf-vie')).match('/__annonces.json'); if (r && (await r.json()).includes(t[1])) return false; } catch (_) { }
  return true;
}
/* v1124 : un salon suivi (« Me prévenir (sans son) ») s'affiche sans son ; il sonne seulement si l'on m'y cite avec @ */
async function salonCalme(m) {
  if (!/^msg-/.test(String(m.tag || '')) || !/^# /.test(String(m.title || ''))) return false;
  const t = String(m.body || ''); if (!/ a cité @/.test(t)) return !/ vous a cité : /.test(t);
  try { const r = await (await caches.open('gstf-vie')).match('/__moi.json'), nom = r && (await r.json()).nom; return !!nom && !t.includes('@' + nom) && t.length < 155; } catch (_) { return false; }
}
async function enOffice() {
  try {
    const r = await (await caches.open('gstf-vie')).match('/__vie_offices.json'); if (!r) return false;
    const l = await r.json(), p = {};
    new Intl.DateTimeFormat('fr-FR', { timeZone: 'Indian/Antananarivo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => p[x.type] = x.value);
    const hm = p.hour + ':' + p.minute, dow = ((new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;
    return Array.isArray(l) && l.some(o => (o.jours || []).includes(dow) && o.debut <= hm && hm < o.fin);
  } catch (_) { return false; }
}
self.addEventListener('notificationclick', e => {
  e.notification.close(); e.waitUntil(pastille());
  const url = new URL((e.notification.data && e.notification.data.url) || '/?app=1', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const ouvert = l.find(c => new URL(c.url).origin === self.location.origin);
    /* v1104 : GSTF déjà ouvert : la page change sur place, sans tout recharger ; sans réponse en 1,2 s, l'adresse est ouverte */
    if (ouvert) return ouvert.focus().catch(() => ouvert).then(async c => {
      c = c || ouvert; const h = new URL(url).hash;
      if (h && await new Promise(ok => { const k = new MessageChannel(); k.port1.onmessage = () => ok(true); setTimeout(() => ok(false), 1200); try { c.postMessage({ type: 'gstf-aller', hash: h }, [k.port2]); } catch (_) { ok(false); } })) return c;
      return c.navigate ? c.navigate(url) : c;
    });
    return self.clients.openWindow(url);
  }));
});
