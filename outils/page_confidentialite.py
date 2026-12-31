#!/usr/bin/env python3
"""GSTF : fabrique confidentialite.html (page publique sans programme, demandée par Google Play) à partir du texte
« Confidentialité » d'index.html : un seul texte à tenir à jour. Usage : python3 outils/page_confidentialite.py [--verifier]"""
import os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
lire = lambda n: open(os.path.join(R, n), encoding="utf-8").read()
s = lire("index.html"); i = s.index('id="panel-confidentialite"'); t = s[i:s.index("</section>", i)]
t = t[t.index("</h2>") + 5:t.rindex("</div>")]
t = re.sub(r'<span data-ann-pub="oui">.*?</span>', "", t, flags=re.S)           # la règle la plus discrète, valable dans les deux cas
t = re.sub(r'<span data-ann-pub="non" hidden>(.*?)</span>', r"\1", t, flags=re.S)
t = re.sub(r'<h3 class="fh">Supprimer votre compte</h3>', '<h2 id="supprimer-compte">Supprimer votre compte</h2>', t)
t = t.replace('<h3 class="fh">', "<h2>").replace("</h3>", "</h2>")
t = re.sub(r' (class|target)="[^"]*"', "", t); t = re.sub(r"\n\s+", "\n", t).strip()
t = t.replace("(seminairetheo@yahoo.fr)", '(<a href="mailto:seminairetheo@yahoo.fr?subject=Suppression%20de%20mon%20compte%20GSTF">seminairetheo@yahoo.fr</a>)')
EN = """<h2 lang="en">In English</h2>
<div lang="en"><p>GSTF is the website and Android app of the Major Seminary of Theology Saint Thérèse of the Child Jesus, Faliarivo, Antananarivo, Madagascar. It is intended for adults: students, teachers and staff. Accounts are created by the Seminary.</p>
<ul><li><b>Data</b>: name, photo, contact details, studies (marks, attendance, reports), messages and files exchanged in Serasera, call length and data used, and a device identifier for notifications. Calls are encrypted and never recorded.</li>
<li><b>Use</b>: studies, community life and communication. No advertising, and no data is sold.</li>
<li><b>Providers</b>: Supabase (database), Google Firebase (notifications), Metered (call relay), and those listed above.</li>
<li><b>Retention</b>: photos, documents and voice messages in Serasera are deleted after 90 days; other periods are listed above.</li>
<li><b>Delete your account</b>: write to <a href="mailto:seminairetheo@yahoo.fr?subject=Delete%20my%20GSTF%20account">seminairetheo@yahoo.fr</a> from your registered address. We reply within 30 days. Only records the Seminary must retain (reports, diplomas) are kept.</li></ul></div>"""
m = lire("contact-acces.html"); T = "Confidentialité et données personnelles – Grand Séminaire de Théologie de Faliarivo"; D = "Données personnelles gardées par le site et l’application GSTF, qui les voit, combien de temps, et comment demander la suppression de son compte."
m = re.sub(r"<title>.*?</title>", f"<title>{T}</title>", m); m = re.sub(r'(<meta (?:name|property)="(?:og:)?description" content=")[^"]*', r"\g<1>" + D, m)
m = re.sub(r'(<meta property="og:title" content=")[^"]*', r"\g<1>" + T, m).replace("contact-acces.html\">\n<meta property", "confidentialite.html\">\n<meta property").replace('og:url" content="https://gstf-faliarivo.ovh/contact-acces.html', 'og:url" content="https://gstf-faliarivo.ovh/confidentialite.html')
page = m[:m.index("<main>")] + '<main><h1>Confidentialité et données personnelles</h1>\n<p><a href="#supprimer-compte">Supprimer votre compte</a></p>\n' + t + "\n" + EN + "\n</main>" + m[m.index("</main>") + 7:]
if "--verifier" in sys.argv:
    ok = os.path.exists(os.path.join(R, "confidentialite.html")) and lire("confidentialite.html") == page
    print("page_confidentialite : " + ("à jour" if ok else "❌ relancer python3 outils/page_confidentialite.py")); sys.exit(not ok)
open(os.path.join(R, "confidentialite.html"), "w", encoding="utf-8").write(page); print("confidentialite.html :", len(page), "caractères")
