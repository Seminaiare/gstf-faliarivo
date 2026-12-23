#!/usr/bin/env python3
"""GSTF · Garde-fou : l'Aide de l'administration ne se retélécharge plus à chaque ouverture (v1103).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Vérifie, pour le Père Préfet :
  1. première fois : fiches et modes d'emploi lus dans la base, puis gardés sur l'appareil ;
  2. page rouverte : l'Aide répond avec autant de fiches SANS relire la base ; un mode d'emploi s'affiche sans charger aide.js ;
  3. copie de plus de 24 h, d'une autre version du site ou abîmée : la base est relue ;
  4. un professeur ne reçoit jamais la copie ni les modes d'emploi de l'administration ;
  5. chargement tout seul (9 s) : une fois par jour, jamais en 3G ni en économie de données.
Usage : python3 outils/essai_aide_legere.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
COMPTE = """(()=>{window.__lus=[];const c=window.supabase.createClient(),f=c.from;c.from=t=>{window.__lus.push(t);return f(t)};
window.__DB.aide_admin=[{cle:"comptes",fiche:{t:"ESSAI COMPTES",but:"but",etapes:["étape"]}}]})();"""
PREFET = "{type:'enseignant',role:'prefet',id:'p1',email:'p@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}"
PROF = "{type:'enseignant',role:'enseignant',id:'e1',email:'e@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Prof',roles:[]}"


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb, err = [], []


def dire(ok, texte):
    print(("✅ " if ok else "❌ ") + texte)
    if not ok: pb.append(texte)


def route(r):
    u = r.request.url
    if "supabase" in u and u.endswith(".js"): return r.fulfill(status=404, body="")
    if not u.startswith(f"http://127.0.0.1:{PORT}"): return r.fulfill(status=204, body="")
    return r.continue_()


HEURE = [0]


def page(c, avant=""):
    HEURE[0] += 1   # chaque ouverture a lieu 2 minutes après la précédente (horloge figée des essais)
    avant = f"window.__HORLOGE_ESSAI='2026-12-17T07:{2 * HEURE[0]:02d}:00Z';" + avant
    pg = c.new_page()
    pg.on("pageerror", lambda e: err.append(str(e)[:200]))
    pg.add_init_script(avant + FAUSSE + COMPTE)
    pg.route("**/*", route)
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(1500)
    return pg


def aide(pg, profil):
    return pg.evaluate("async()=>{state.profil=" + profil + """;window.__lus=[];await aideCharger();await new Promise(r=>setTimeout(r,300));
      return {lus:window.__lus.filter(t=>t==='aide_personnel'||t==='aide_admin'),n:AIDE.filter(a=>a.perso).length,adm:typeof AIDE_ADMIN!=='undefined'}}""")


def copie(pg, js):
    pg.evaluate("()=>{const k=Object.keys(localStorage).find(x=>x.startsWith('gstf-aide-perso-')&&x.includes('admin'));let c=JSON.parse(localStorage.getItem(k));" + js + "}")


with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block")
    pg = page(c); a = aide(pg, PREFET); n = a["n"]
    dire(a["lus"] == ["aide_personnel", "aide_admin"] and n > 50 and a["adm"], f"première fois : base lue, {n} fiches réservées")
    pg.close(); pg = page(c)
    m = pg.evaluate("()=>{state.profil=" + PREFET + ";const h=modeEmploi('comptes');return [h.includes('ESSAI COMPTES'),AIDE_CHARGEE]}")
    dire(m == [True, False], "mode d'emploi affiché depuis l'appareil, sans charger aide.js")
    a = aide(pg, PREFET)
    dire(a["lus"] == [] and a["n"] == n and a["adm"], "page rouverte : mêmes fiches, base non relue")
    for quoi, js in [("copie de plus de 24 h", "c.t-=9e7;localStorage.setItem(k,JSON.stringify(c))"),
                     ("copie d'une autre version", "c.v=1;localStorage.setItem(k,JSON.stringify(c))"),
                     ("copie d'avant la v1103 (sans date)", "delete c.t;localStorage.setItem(k,JSON.stringify(c))"),
                     ("copie abîmée", "localStorage.setItem(k,'{abc')")]:
        copie(pg, js); pg.close(); pg = page(c); a = aide(pg, PREFET)
        dire("aide_personnel" in a["lus"] and a["n"] == n, f"{quoi} : base relue")
    pg.close(); pg = page(c); a = aide(pg, PROF)
    dire("aide_personnel" in a["lus"] and not a["adm"], "professeur : pas la copie de l'administration, pas ses modes d'emploi")
    m = pg.evaluate("()=>modeEmploi('comptes').includes('ESSAI COMPTES')")
    dire(not m, "professeur : aucun mode d'emploi de l'administration")
    pg.close()
    # 5. chargement tout seul après la connexion
    for quoi, reseau, veut in [("bon réseau, première ouverture du jour", "4g", True), ("bon réseau, deuxième ouverture", "4g", False), ("3G", "3g", False)]:
        if reseau == "3g": c.close(); c = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block")
        pg = page(c, "Object.defineProperty(navigator,'connection',{get:()=>({effectiveType:'" + reseau + "',saveData:false,addEventListener(){}})});")
        pg.evaluate("async()=>{await chargerMorceau('membre');window.deuxiemeCodeSiBesoin=async()=>true;window.__RPC={mon_profil:" + PREFET
                    + ",mes_roles:[]};sb.auth.getSession=async()=>({data:{session:{user:{id:'p1',email:'p@gstf-faliarivo.ovh'}}}});await loadProfil()}")
        pg.wait_for_timeout(11000)
        dire(pg.evaluate("()=>AIDE_CHARGEE") == veut, f"{quoi} : l'Aide {'se charge seule' if veut else 'attend qu’on la touche'}")
        pg.close()
    b.close()
if err: pb.append("erreurs JavaScript : " + " | ".join(sorted(set(err))[:4]))
print("\n".join(["", "❌ " + str(len(pb)) + " problème(s)"] + pb) if pb else "\n✅ Aide légère : tout est bon")
sys.exit(1 if pb else 0)
