# GSTF · v1014 : fabrique les deux TP d'essai du rapport de conformité aux normes rédactionnelles (texte inventé, aucun étudiant réel).
# Usage : python3 fabriquer.py && soffice --headless --convert-to pdf tp_conforme.fodt tp_non_conforme.fodt
# tp_conforme : suit les normes du 21 septembre 2026 ; tp_non_conforme : Arial 11, marges de 2,5 cm, interligne simple, guillemets droits, « op. cit. », etc.
import random, sys, html
random.seed(7)
MOTS = "la grâce du Christ éclaire la foi de l'Église qui reçoit la Parole et la transmet dans la Tradition vivante selon le sens des fidèles et le Magistère au service de la vérité révélée pour le salut de tous les hommes".split()
def phrase(n=None, ap="’"):
    n = n or random.randint(14, 26); m = [random.choice(MOTS) for _ in range(n)]
    s = " ".join(m); s = s[0].upper() + s[1:] + "."
    return s.replace("'", ap)
def para(k=5, ap="’"): return " ".join(phrase(ap=ap) for _ in range(k))

def doc(bon=True):
    ap = "’" if bon else "'"
    F = "Times New Roman" if bon else "Arial"
    taille = "12pt" if bon else "11pt"
    inter = "150%" if bon else "100%"
    ind = "1cm" if bon else "0cm"
    just = "justify" if bon else "start"
    mg = ("2.5cm","2.5cm","3.5cm","2.5cm") if bon else ("2.5cm","2.5cm","2.5cm","2.5cm")
    pnum = "end" if bon else "center"
    notes = []
    def note(t):
        return f'<text:note text:note-class="footnote"><text:note-body><text:p text:style-name="Note">{html.escape(t)}</text:p></text:note-body></text:note>'
    corps = []
    P = lambda t, st="Corps": corps.append(f'<text:p text:style-name="{st}">{t}</text:p>')
    BR = lambda: corps.append('<text:p text:style-name="Saut"/>')
    # couverture
    for t, st in [("GRAND SÉMINAIRE DE THÉOLOGIE", "C16"), ("FALIARIVO-AMBANIDIA", "C16"), ("ANNÉE ACADÉMIQUE 2026-2027", "C16"), ("THÉOLOGIE DOGMATIQUE", "C14"),
                  ("Extra Ecclesiam nulla salus", "C18"), ("Comment Jésus-Christ sauve-t-il les « saints païens » ?", "C14i"),
                  ("Étudiant : Jean RANDRIA (L3, n° 20)", "C14"), ("Enseignant : P. Rodolphe RAZAFINIARIVO", "C14"), ("Mai 2027", "C14")]:
        P(html.escape(t), "Couv16" if t.startswith("GRAND") else st)
    BR()
    P("SIGLES ET ABRÉVIATIONS", "Ch"); P("CEC Catéchisme de l’Église catholique", "Simple"); P("LG Lumen gentium", "Simple"); BR()
    P("SOMMAIRE", "ChStd")
    for t, p in [("INTRODUCTION", 1), ("CHAPITRE I : LES FONDEMENTS BIBLIQUES", 3), ("CHAPITRE II : LA TRADITION", 7), ("CONCLUSION GÉNÉRALE", 12), ("BIBLIOGRAPHIE", 13)]:
        P(f"{t}<text:tab/>{p}", "Som")
    BR()
    # introduction
    P("INTRODUCTION" if bon else "Introduction.", "Ch")
    q = "« " if bon else '"'; q2 = " »" if bon else '"'
    P(f"Le contexte de cette étude est celui de la christologie contemporaine. {para(3, ap)} L’importance du sujet tient à son enjeu doctrinal{note('J. RATZINGER – BENOÎT XVI, Foi et avenir, Paris, Cerf, 1971, p. 12.' if bon else 'Joseph Ratzinger, Foi et avenir, op. cit., p 12')}. {para(3, ap)}".replace("’", ap))
    P(f"Ce travail est né d’une motivation personnelle. {para(2, ap)} L’actualité de ce sujet se manifeste aujourd’hui dans les débats récents. {para(3, ap)}".replace("’", ap))
    if bon:
        P(f"Le terme « infidèles » sera entendu ici au sens de non-baptisés. L’étude se limitera à l’aspect dogmatique. {para(2, ap)}")
        P(f"D’où notre problématique : comment le Christ sauve-t-il les non-chrétiens ? {para(1, ap)}")
        P(f"Nous faisons l’hypothèse que l’affirmation « le Christ est mort pour tous » (GS 22) offre une clé de lecture pertinente (Jn 3, 16). {para(2, ap)}")
        P(f"Ce travail s’organisera en deux parties. La première partie posera les fondements bibliques. La deuxième partie analysera la Tradition. {para(1, ap)}")
    else:
        P(f"Ce sujet est intéressant (Jn 3:16). {para(2, ap)}")
    # développement
    nch = 2; pp = 11 if bon else 5
    for c in range(1, nch + 1):
        BR(); titre = ["LES FONDEMENTS BIBLIQUES", "LA TRADITION"][c - 1]
        P(f"CHAPITRE {'I' * c} : {titre}" if bon else f"Chapitre {c} : {titre.lower()}.", "Ch")
        P(f"Ce chapitre présente brièvement son objet. {para(2, ap)}")
        for s in range(1, 4):
            P(f"{c}.{s} Section {s} du chapitre {c}" if bon else f"{c}. {s} Section {s}.", "Sous")
            for k in range(pp // 2 + 1):
                nt = (f"I. DE LA POTTERIE, La vérité dans saint Jean, Rome, Biblical Institute Press, 1977, t. I, pp. {40 + k}-{45 + k}." if bon else
                      f"De la Potterie, La vérité dans saint Jean, op. cit., pp. {40 + k}")
                extra = (f" Comme le dit l’Écriture : « Dieu veut que tous les hommes soient sauvés » (1 Tm 2, 4)." if bon else
                         f' Comme le dit l\'Écriture : "Dieu veut que tous les hommes soient sauvés" (1 Tm 2.4), au 19e siècle le 06 février 1854.')
                P(f"{para(4, ap)[:-1]}{note(nt)}.{extra} {para(2, ap)}")
        P("Conclusion du chapitre" if bon else "Conclusion.", "Sous"); P(para(2, ap))
    BR()
    P("CONCLUSION GÉNÉRALE" if bon else "Conclusion générale", "Ch")
    for k in range(3 if bon else 9): P(para(7 if bon else 5, ap))
    BR()
    P("BIBLIOGRAPHIE", "Ch")
    if bon:
        P("Bible, Tradition et Magistère", "Sous"); P("–Bible de Jérusalem, Paris, Cerf, 2001.", "Biblio"); P("–Catéchisme de l’Église catholique, Paris, Mame-Plon, 1992.", "Biblio")
        P("Ouvrages", "Sous"); P("–LA POTTERIE I. DE, La vérité dans saint Jean, Rome, Biblical Institute Press, 1977, pp. 1-1120.", "Biblio")
        P("–RATZINGER J. – BENOÎT XVI, Foi et avenir, Paris, Cerf, 1971, pp. 1-140.", "Biblio")
        P("Articles", "Sous"); P("–TORRELL J.-P., « Saint Thomas et les non-chrétiens », in RT, 106 (2006), pp. 17-49.", "Biblio")
        P("Webographie", "Sous"); P("–CANTALAMESSA R., « Le salut universel » [En ligne], 29 mars 2002, in zenit.org – (cons. 18/02/2021). URL : https://fr.zenit.org/2002/03/29/salut/.", "Biblio")
    else:
        P("Ratzinger Joseph, Foi et avenir, Cerf 1971", "Biblio"); P("Bible de Jérusalem", "Biblio"); P("Torrell, Saint Thomas et les non-chrétiens", "Biblio")
    if bon:
        BR(); P("TABLE DES MATIÈRES", "Ch"); P("INTRODUCTION<text:tab/>1", "Som")
    corps = "\n".join(corps)
    st = f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text">
<office:font-face-decls><style:font-face style:name="F" svg:font-family="'{F}'"/></office:font-face-decls>
<office:styles>
<style:default-style style:family="paragraph"><style:paragraph-properties fo:orphans="2" fo:widows="2"/><style:text-properties style:font-name="F" fo:font-size="{taille}" fo:language="fr" fo:country="FR"/></style:default-style>
<style:style style:name="Corps" style:family="paragraph"><style:paragraph-properties fo:line-height="{inter}" fo:text-indent="{ind}" fo:text-align="{just}" fo:margin-bottom="6pt"/></style:style>
<style:style style:name="Simple" style:family="paragraph"/>
<style:style style:name="Biblio" style:family="paragraph"><style:paragraph-properties fo:margin-left="0.5cm" fo:text-indent="-0.5cm"/></style:style>
<style:style style:name="Som" style:family="paragraph"><style:paragraph-properties><style:tab-stops><style:tab-stop style:position="15cm" style:type="right" style:leader-style="dotted" style:leader-text="."/></style:tab-stops></style:paragraph-properties></style:style>
<style:style style:name="Ch" style:family="paragraph"><style:paragraph-properties fo:margin-top="12pt" fo:margin-bottom="12pt" fo:keep-with-next="always"/><style:text-properties fo:font-size="{'14pt' if bon else '12pt'}" fo:font-weight="bold"/></style:style>
<style:style style:name="Sous" style:family="paragraph"><style:paragraph-properties fo:margin-top="8pt" fo:margin-bottom="6pt" fo:keep-with-next="always"/><style:text-properties fo:font-size="{taille}" fo:font-weight="bold"/></style:style>
<style:style style:name="Note" style:family="paragraph"><style:text-properties fo:font-size="{'10pt' if bon else '11pt'}"/></style:style>
<style:style style:name="Saut" style:family="paragraph"><style:paragraph-properties fo:break-after="page"/></style:style>
<style:style style:name="Pied" style:family="paragraph"><style:paragraph-properties fo:text-align="{pnum}"/></style:style>
''' + "".join(f'<style:style style:name="C{n}" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-bottom="18pt"/><style:text-properties fo:font-size="{n}pt"{" fo:font-style=\"italic\"" if i else ""}/></style:style>' for n, i in [(16, 0), (14, 0), (18, 0)]) + \
    '<style:style style:name="C14i" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-bottom="18pt"/><style:text-properties fo:font-size="14pt" fo:font-style="italic"/></style:style>' + f'''
</office:styles>
<office:automatic-styles><style:style style:name="Couv16" style:family="paragraph" style:parent-style-name="C16" style:master-page-name="Couv"/><style:style style:name="ChStd" style:family="paragraph" style:parent-style-name="Ch" style:master-page-name="Standard"><style:paragraph-properties style:page-number="1"/></style:style><style:page-layout style:name="PL"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="{mg[0]}" fo:margin-bottom="{mg[1]}" fo:margin-left="{mg[2]}" fo:margin-right="{mg[3]}"><style:footnote-sep style:width="0.018cm" style:rel-width="25%" style:adjustment="left"/></style:page-layout-properties><style:footer-style><style:header-footer-properties fo:min-height="0.6cm" fo:margin-top="0.2cm"/></style:footer-style></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Couv" style:page-layout-name="PL"/><style:master-page style:name="Standard" style:page-layout-name="PL"><style:footer><text:p text:style-name="Pied"><text:page-number text:select-page="current">1</text:page-number></text:p></style:footer></style:master-page></office:master-styles>
<office:body><office:text>
{corps}
</office:text></office:body></office:document>'''
    return st
open("tp_conforme.fodt", "w").write(doc(True)); open("tp_non_conforme.fodt", "w").write(doc(False))
