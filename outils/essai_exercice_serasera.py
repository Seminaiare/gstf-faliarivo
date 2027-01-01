#!/usr/bin/env python3
"""GSTF · v1158 : « Essayer sans compte » et Serasera d'exercice (personnes inventées, aucune requête vers la vraie base).

  - l'écran de connexion propose « Essayer sans compte » ; l'adresse ?essai=1 ouvre Serasera avec l'étudiant EXEMPLE, bandeau orange affiché ;
  - écrire, recevoir la réponse automatique, réagir, chercher, envoyer un fichier, créer un groupe, signaler, bloquer, supprimer pour moi, écrire à quelqu'un de nouveau ;
  - un appel est expliqué, jamais lancé ;
  - ce que le vrai compte garde sur le téléphone (copie, messages en attente) reste identique ;
  - chaque onglet du compte d'exercice s'ouvre sans erreur JavaScript ; « Quitter » revient au site normal ;
  - aucune requête vers la base ni vers une fonction du serveur, du début à la fin de l'exercice.
Usage : python3 outils/essai_exercice_serasera.py [dossier du dépôt]     (GSTF_CAPTURES=dossier garde des images)"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAP = os.environ.get("GSTF_CAPTURES")
class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=R)); B = f"http://127.0.0.1:{srv.server_address[1]}"
threading.Thread(target=srv.serve_forever, daemon=True).start()
fautes = []
def verifier(c, t):
    if not c: fautes.append(t)
with sync_playwright() as p:
    b = p.chromium.launch()
    for nom, l, h in (("téléphone", 360, 740), ("ordinateur", 1280, 860)):
        tel = l < 700; c = b.new_context(viewport={"width": l, "height": h}, service_workers="block", locale="fr-FR", timezone_id="Europe/Rome", is_mobile=tel, has_touch=tel); pg = c.new_page(); pg.set_default_timeout(8000)
        err, reseau = [], []; pg.on("pageerror", lambda e: err.append(str(e))); pg.on("request", lambda r: reseau.clear() if r.is_navigation_request() else reseau.append(r.url) if "/index.html" not in r.frame.url else None)
        # une nouvelle page repart de zéro. Tant qu'elle n'est pas arrivée, l'ancienne (/index.html, site normal) peut encore lire la base : ces lectures ne comptent pas (échec du 1er janvier 2027)
        pg.on("dialog", lambda d: d.accept())
        def route(r):
            u = r.request.url
            if u.startswith(B) or u.startswith("blob:"): return r.continue_()
            if "supabase.co" in u: return r.fulfill(status=200, body="[]", content_type="application/json", headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*"})
            return r.fulfill(status=204, body="")
        pg.route("**/*", route)
        V = lambda x, t: verifier(x, f"[{nom}] {t}")
        photo = lambda n: CAP and pg.screenshot(path=os.path.join(CAP, f"{n}-{l}.png"))
        pg.goto(B + "/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.setItem('gstf-msg-cache','VRAI');localStorage.setItem('gstf-msg-attente','[{\"u\":\"vrai\",\"texte\":\"en attente\"}]')")
        pg.evaluate("showTab('portails')"); pg.wait_for_timeout(1200); lien = pg.locator("a:visible", has_text="Essayer sans compte"); V(lien.count() >= 1 and pg.locator(".loginBox a[href='/?essai=1']").count() >= 1, "pas de lien « Essayer sans compte » (Mon espace, connexion)")
        if lien.count(): lien.first.scroll_into_view_if_needed(); photo("1-connexion")
        del reseau[:]
        if lien.count(): lien.first.click()
        else: pg.goto(B + "/?essai=1")
        pg.wait_for_selector("#msgList .msg-it", timeout=15000); pg.wait_for_timeout(1200); photo("2-liste")
        t = pg.inner_text("body"); V("EXERCICE · rien n’est enregistré" in t, "bandeau absent"); V(not tel or pg.evaluate("document.querySelector('#msgWrap').getBoundingClientRect().top>=document.querySelector('#exoBandeau').offsetHeight-1"), "le bandeau cache le haut de Serasera"); V("undefined" not in t, "« undefined » affiché"); V("essai=1" not in pg.url, "l'adresse garde ?essai=1"); V("/index.html" not in pg.url, "l'exercice s'ouvre sur /index.html : ses requêtes ne seraient plus comptées")
        V(pg.evaluate("state.profil.type") == "etudiant", "ce n'est pas le compte d'étudiant")
        it = lambda n: pg.locator("#msgList .msg-it").filter(has=pg.locator("b", has_text=n))
        V(it("ESSAI Paul").count() == 1 and it("Chorale").count() == 1 and it("Annonces").count() == 1, "discussions d'exercice absentes"); V(it("ESSAI Paul").locator(".msg-n").count() == 1, "pas de message non lu au départ")
        retour = lambda: (tel and pg.locator(".msg-head .msg-retour").first.click(), pg.wait_for_timeout(300))
        it("ESSAI Paul").click(); pg.wait_for_timeout(600); V("as-tu le plan du cours" in pg.inner_text("#msgFlux"), "messages absents")
        pg.fill("#msgTxt", "Bonjour, ceci est un essai"); pg.press("#msgTxt", "Enter") if not tel else pg.locator("#msgEnvoi, .msg-form button[type=submit], .msg-form .msg-env").first.click(); pg.wait_for_timeout(4000)
        f = pg.inner_text("#msgFlux"); V("ceci est un essai" in f and f.count("ceci est un essai") == 1, "message envoyé absent ou en double"); V("réponse automatique d’exercice)" in f, "pas de réponse automatique"); photo("3-discussion")
        pg.evaluate("""async()=>{const i=[...document.querySelectorAll('.msg-form input[type=file]')].pop();window.__nf=!!i}""")
        # appel : expliqué, jamais lancé
        a = pg.locator(".msg-head button[title*='ppel'], .msg-head button[aria-label*='ppel']"); V(a.count() > 0, "pas de bouton d'appel")
        if a.count(): a.first.click(); pg.wait_for_timeout(400); V("Exercice : pas d’appel" in pg.inner_text("body") and pg.locator("#msgAppel").count() == 0, "l'appel n'est pas expliqué")
        # base d'exercice : mêmes gestes que les boutons
        r = pg.evaluate("""async()=>{const o={},ok=async(n,q)=>{const x=await q;o[n]=x.error?String(x.error.message):x.data;return x.data};
          await ok('reac',sb.from('msg_reactions').upsert({message_id:10,user_id:'exercice',emoji:'👍'},{onConflict:'message_id,user_id'}));
          await ok('cherche',sb.rpc('msg_chercher',{p_q:'répétition'}));
          const g=await ok('groupe',sb.from('msg_salons').insert({nom:'Essai',kind:'groupe'}).select().single());o.membre=(await sb.from('msg_membres').select('*')).data.filter(x=>x.salon_id===g.id).length;
          await ok('prive',sb.rpc('msg_ouvrir_prive',{autre:'exo-luc'}));o.prive2=(await sb.rpc('msg_ouvrir_prive',{autre:'exo-luc'})).data;
          await sb.storage.from('messagerie').upload('a/b.txt',new Blob(['x']));o.url=(await sb.storage.from('messagerie').createSignedUrl('a/b.txt',60)).data.signedUrl;
          o.avant=(await sb.from('msg_messages').select('*').eq('salon_id','exo-s-paul').lt('cree_le',new Date().toISOString()).order('cree_le',{ascending:false}).limit(2)).data.length;return o}""")
        V(r["cherche"] and r["membre"] == 1 and r["prive"] == r["prive2"] and r["url"].startswith("blob:") and r["avant"] == 2, f"base d'exercice : {r}")
        retour(); pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(900)
        # menu d'un message : signaler ; menu de la personne : bloquer
        it("DÉMO").click(); pg.wait_for_timeout(600); pg.locator("#msgFlux .msg-b:not(.moi)").first.click(button="right"); pg.wait_for_timeout(500)
        if pg.locator("#msgBar button:has-text('Signaler')").count() == 0: pg.locator("#msgFlux .msg-b:not(.moi)").first.click(); pg.wait_for_timeout(500)
        if pg.locator("button:has-text('🚩 Signaler'):visible").count(): pg.locator("button:has-text('🚩 Signaler'):visible").first.click(); pg.wait_for_timeout(400); pg.click("#msgSignalOk"); pg.wait_for_timeout(300); V("Message signalé" in pg.inner_text("body"), "signalement sans réponse")
        else: V(False, "« Signaler » introuvable")
        retour(); it("ESSAI Paul").click(button="right"); pg.wait_for_timeout(500); pg.click(".msg-feuille .msg-choix:has-text('Supprimer pour moi')"); pg.wait_for_timeout(600); V(it("ESSAI Paul").count() == 0, "« Supprimer pour moi » ne marche pas")
        it("MODÈLE").click(); pg.wait_for_timeout(500); pg.click("#msgMenuD summary"); pg.wait_for_timeout(200); q = pg.locator("#msgMenuD button:has-text('Bloquer')"); V(q.count() == 1, "« Bloquer » introuvable")
        if q.count(): q.click(); pg.wait_for_timeout(600); V(pg.evaluate("sb.from('msg_bloques').select('*').then(x=>x.data.length)") == 1, "blocage non gardé")
        V(pg.evaluate("Object.getOwnPropertyDescriptor(localStorage,'gstf-msg-cache').value") == "VRAI" and "en attente" in pg.evaluate("Object.getOwnPropertyDescriptor(localStorage,'gstf-msg-attente').value"), "la copie du vrai compte a changé")
        # tous les onglets
        for o in pg.evaluate("[...new Set([...document.querySelectorAll('[data-tab]')].filter(x=>!x.hidden).map(x=>x.dataset.tab))]"):
            pg.evaluate("o=>{try{showTab(o)}catch(e){setTimeout(()=>{throw new Error(o+' : '+e.message)})}}", o); pg.wait_for_timeout(450); n = len(err)
            if n: fautes.append(f"[{nom}] onglet {o} : {err[0][:160]}"); del err[:]
        pg.evaluate("showTab('portails')"); pg.wait_for_timeout(700); photo("4-espace")
        # témoin : une vraie requête partie de l'exercice doit être vue, sinon le compte ne prouve rien
        avant = len(reseau); pg.evaluate("fetch('https://temoin-essai.supabase.co/x').catch(()=>{})"); pg.wait_for_timeout(300); V(any("temoin-essai" in u for u in reseau[avant:]), "une requête de l'exercice n'est pas vue par l'essai"); reseau[:] = [u for u in reseau if "temoin-essai" not in u]
        m = [u for u in reseau if "supabase.co" in u or "/functions/v1/" in u]; V(not m, f"{len(m)} requête(s) vers la vraie base : {m[:1]}")
        pg.click("#exoQuitter"); pg.wait_for_timeout(2500); V(pg.locator("#exoBandeau").count() == 0 and pg.evaluate("localStorage.getItem('gstf-msg-cache')") == "VRAI", "« Quitter » ne revient pas au site normal")
        for e in err: fautes.append(f"[{nom}] erreur JavaScript : {e[:200]}")
        c.close()
    b.close()
print("essai_exercice_serasera : " + ("tout est en ordre" if not fautes else "❌\n  - " + "\n  - ".join(fautes))); sys.exit(bool(fautes))
