#!/usr/bin/env python3
"""GSTF · Garde-fou : le contrôle des factures repère-t-il ce qu'il doit repérer ?

Prend dans espace.js le bloc « factures-calcul », le fait tourner avec Node sur des dépenses INVENTÉES et vérifie :
pièce obligatoire manquante (selon le montant fixé, ou aucune obligation s'il est vide), pièce écartée qui ne compte
plus, doublons (même fichier, même n° de facture écrit autrement), même montant le même jour, facture datée après
le paiement, dernier contrôle qui fait foi, filtres et bilan. Aucun accès à la base, aucune clé.
Usage : python3 outils/essai_factures.py [dossier du dépôt]"""
import json, os, re, subprocess, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
src = open(os.path.join(RACINE, "espace.js"), encoding="utf-8").read()
m = re.search(r"/\* factures-calcul début.*?\*/(.*?)/\* factures-calcul fin \*/", src, re.S)
if not m:
    print("## Factures\n\n- ❌ bloc « factures-calcul » introuvable dans espace.js"); sys.exit(1)

ESSAI = r"""
const ops=[
 {id:1,date_op:"2090-01-02",montant:"150000.00",categorie:"Entretien",fournisseur:"Quincaillerie Été",facture_num:"F-12",facture_date:"2090-01-01"},
 {id:2,date_op:"2090-01-03",montant:"20000",categorie:"Divers"},
 {id:3,date_op:"2090-01-04",montant:"250000",categorie:"Gaz"},
 {id:4,date_op:"2090-01-04",montant:"250000.00",categorie:"gaz",fournisseur:"quincaillerie ete",facture_num:"f 12",facture_date:"2090-02-01"},
 {id:5,date_op:"2090-01-05",montant:"99999.99",categorie:"Divers"},
 {id:6,date_op:"2090-01-06",montant:"100000",categorie:"Divers",piece:"ancien/6.jpg"},
 {id:7,date_op:"2090-01-07",montant:"300000",categorie:"Divers"}];
const pieces=[{op_id:1,sorte:"facture",empreinte:"a".repeat(64)},{op_id:2,sorte:"recu",empreinte:"a".repeat(64)},
 {op_id:7,sorte:"facture",empreinte:"b".repeat(64),ecarte_le:"2090-01-08"},{op_id:5,sorte:"facture",empreinte:"c".repeat(64)}];
const ctr=[{op_id:1,etat:"anomalie",le:"2090-01-05T10:00:00Z"},{op_id:1,etat:"conforme",le:"2090-01-09T10:00:00Z"},{op_id:2,etat:"a_revoir",le:"2090-01-04T00:00:00Z"}];
const L=facAnalyse(ops,pieces,ctr,100000),S=facAnalyse(ops,pieces,ctr,null),g=i=>L.find(l=>l.op.id===i);
const tout={du:"",au:"",cat:"",compte:"",q:"",min:"",piece:"",ctrl:"",alerte:false};
console.log(JSON.stringify({
  etat:L.map(l=>[l.op.id,l.etatPiece]),al:Object.fromEntries(L.map(l=>[l.op.id,l.alertes])),dbl:Object.fromEntries(L.map(l=>[l.op.id,l.doublons])),
  ctrl:Object.fromEntries(L.map(l=>[l.op.id,l.controle])),sansSeuil:S.filter(l=>l.etatPiece==="manquante").length,ecartees:g(7).ecartees,
  fManq:facFiltre(L,{...tout,piece:"manquante"}).map(l=>l.op.id),fSans:facFiltre(L,{...tout,piece:"sans_toutes"}).map(l=>l.op.id),
  fQ:facFiltre(L,{...tout,q:"quincaillerie ete"}).map(l=>l.op.id),fPer:facFiltre(L,{...tout,du:"2090-01-04",au:"2090-01-05",min:"100000"}).map(l=>l.op.id),
  bilan:facBilan(L)}));
"""
r = subprocess.run(["node", "-e", m.group(1) + ESSAI], capture_output=True, text=True)
ok, ko = [], []
def v(c, q): (ok if c else ko).append(q)
if r.returncode:
    ko.append("le calcul plante : " + (r.stderr.strip().splitlines() or ["?"])[-1][:200])
else:
    o = json.loads(r.stdout); e = dict((str(a), b) for a, b in o["etat"]); al = o["al"]
    v(e["3"] == "manquante" and e["4"] == "manquante" and e["7"] == "manquante", "pièce obligatoire manquante au-dessus du montant (y compris quand la seule pièce est écartée)")
    v(e["5"] == "avec" and e["2"] == "avec" and e["6"] == "avec", "pièce présente : nouvelle pièce ou ancien justificatif")
    v(o["sansSeuil"] == 0, "montant vide : aucune pièce n'est obligatoire")
    v(o["ecartees"] == 1, "pièce écartée comptée à part")
    v(o["dbl"]["1"] == [2, 4] and o["dbl"]["2"] == [1] and o["dbl"]["4"] == [1], "doublons : même fichier, et même n° de facture écrit autrement (F-12 / f 12, accents)")
    v("meme_jour" in al["3"] and "meme_jour" in al["4"] and "meme_jour" not in al["1"], "même montant, même jour, même catégorie")
    v("facture_apres_paiement" in al["4"] and "facture_apres_paiement" not in al["1"], "facture datée après le paiement")
    v("facture_sans_numero" in al["5"] and "facture_sans_numero" not in al["1"], "facture jointe sans numéro")
    v(o["ctrl"]["1"] == "conforme" and o["ctrl"]["2"] == "a_revoir" and o["ctrl"]["3"] == "a_verifier", "le dernier contrôle fait foi")
    v(sorted(o["fManq"]) == [3, 4, 7] and sorted(o["fSans"]) == [3, 4, 7], "filtres « obligatoire manquante » et « sans pièce »")
    v(sorted(o["fQ"]) == [1, 4], "recherche sans accents ni majuscules")
    v(sorted(o["fPer"]) == [3, 4], "période et montant minimum")
    b = o["bilan"]
    v(b["nb"] == 7 and abs(b["total"] - 1169999.99) < 1e-6 and b["manquantes"] == 3 and b["aVerifier"] == 5 and b["aRevoir"] == 1, "bilan (nombre, total exact au centime, manquantes, à vérifier)")
texte = "## Factures (contrôle)\n\n" + ("\n".join(f"- ❌ {x}" for x in ko) if ko else f"- ✅ {len(ok)} contrôles justes (données inventées) : pièces manquantes, doublons, alertes, filtres, bilan.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"): open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if ko else 0)
