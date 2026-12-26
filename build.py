#!/usr/bin/env python3
"""Assemble les pages du site Centribel.

    python3 build.py

Sources : src/pages/*.html (une page par fichier : quelques lignes « clé: valeur », une ligne « --- », puis le contenu),
src/partials/ (en-tête et pied de page communs) et src/data/ (données structurées).
Résultat : index.html à la racine et un dossier par page (deposer/index.html, etc.).
Les fichiers produits portent un commentaire « fichier généré » : on modifie src/, puis on relance ce script.
Les pages légales (rgpd/, cgdventes/) et 404.html ne passent pas par ce script.
"""
import base64, hashlib, html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
SITE = 'https://www.centribel.com'
# Adresse qui sert les images citées dans les aperçus de partage et les données structurées.
# À remplacer par SITE le jour où le site passe sur centribel.com.
IMG = 'https://centribel-site.onrender.com'
MODIFIED = '2026-12-26'

HEAD_JS = "document.documentElement.classList.add('js')"
# Page à échelle réduite (PC portables) : Chrome réduit aussi les « vh », Safari non. On mesure le rapport avant le premier affichage.
PROBE_JS = ("(function(){var d=document,e=d.createElement('i');e.style.cssText='position:absolute;top:0;height:100vh;visibility:hidden';"
            "d.body.appendChild(e);var k=e.getBoundingClientRect().height/innerHeight;d.body.removeChild(e);"
            "if(k>.5&&k<1.5)d.documentElement.style.setProperty('--vhz',k.toFixed(4))})()")

def sha(js):
    return "'sha256-" + base64.b64encode(hashlib.sha256(js.encode()).digest()).decode() + "'"

CSP = ("default-src 'self'; script-src 'self' " + sha(HEAD_JS) + ' ' + sha(PROBE_JS) + "; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src https://maps.google.com https://www.google.com; "
       "object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests")

def version(name):
    """Empreinte courte du fichier, ajoutée à son adresse : une nouvelle version n'est jamais servie depuis un cache."""
    return hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:10]

def read(p):
    return (SRC / p).read_text(encoding='utf-8')

# Cartes de renvoi « À voir aussi » : adresse, titre, sous-titre, vignette
CARDS = {
    'deposer': ('/deposer', 'Déposer des déchets', 'Ce que nous acceptons, centre par centre', '/assets/photos/photo-1570026990292-2df6b1443cde-240.webp'),
    'materiaux': ('/materiaux', 'Nos matériaux', 'Granulats, sable, terre, béton maigre', '/assets/photos/photo-1793114545886-f640dbca82f5-240.webp'),
    'quel-materiau': ('/quel-materiau', 'Quel matériau choisir ?', 'Allée, terrasse, tranchée : les couches à prévoir', '/assets/photos/photo-1762117360928-1548ff7ab5a2-240.webp'),
    'calculateur': ('/calculateur', 'Calculer ma quantité', 'Tonnes et m³ selon vos dimensions', '/assets/photos/photo-1760045788252-d8d386ea1d12-240.webp'),
    'services': ('/services', 'Nos services', 'Concassage, criblage, pinçage, livraison', '/assets/pincage-160.webp'),
    'centres': ('/centres', 'Nos deux centres', "Adresses, horaires et plans d'accès", '/assets/centre-chastres-160.webp'),
    'faq': ('/faq', 'Questions fréquentes', 'Horaires, tarifs, déchets refusés', '/assets/camion-centribel-160.webp'),
    'contact': ('/contact', 'Demander un devis', 'Gratuit, par téléphone ou par formulaire', '/assets/concasseur-160.webp'),
}

def next_block(keys, line):
    cards = ''.join(
        f'\n      <a class="qcard" href="{u}"><img src="{img}" alt="" loading="lazy" decoding="async" width="66" height="66">'
        f'<div><b>{html.escape(t)}</b><span>{html.escape(s)}</span></div><i>›</i></a>'
        for u, t, s, img in (CARDS[k] for k in keys))
    return (f'\n<nav class="next{" line" if line else ""}" aria-label="À voir aussi">\n  <div class="wide">\n'
            f'    <h2 class="t3">À voir aussi</h2>\n    <div class="nextgrid">{cards}\n    </div>\n  </div>\n</nav>\n')

def parse(path):
    meta, body = path.read_text(encoding='utf-8').split('\n---\n', 1)
    m = {}
    for l in meta.strip().split('\n'):
        k, v = l.split(':', 1)
        m[k.strip()] = v.strip()
    m['name'] = path.stem
    m['url'] = SITE + ('/' if path.stem == 'index' else '/' + path.stem)
    return m, body

def jsonld(m):
    site = json.loads(read('data/site.json'))
    by = {n['@id'].split('#')[1]: n for n in site}
    home = m['name'] == 'index'
    page = {'@type': 'WebPage', '@id': m['url'] + '#webpage', 'url': m['url'], 'name': m['title'], 'description': m['description'],
            'inLanguage': 'fr-BE', 'isPartOf': {'@id': SITE + '/#website'}, 'about': {'@id': SITE + '/#org'},
            'primaryImageOfPage': IMG + '/assets/og-centribel.jpg', 'dateModified': MODIFIED}
    graph = [by['website'], page, by['org']]
    if home or m['name'] == 'centres':
        graph += [by['mariembourg'], by['chastres']]
    if not home:
        page['breadcrumb'] = {'@id': m['url'] + '#fil'}
        graph.append({'@type': 'BreadcrumbList', '@id': m['url'] + '#fil', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Accueil', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': m['crumb'], 'item': m['url']}]})
    if m['name'] == 'faq':
        graph.append(json.loads(read('data/faq.json')))
    txt = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, indent=1)
    return txt.replace('{{IMG}}', IMG).replace('</', '<\\/')

def render(m, body):
    home = m['name'] == 'index'
    e = lambda k: html.escape(m[k], quote=True)
    css_v, js_v = version('assets/site.css'), version('site.js')
    header = read('partials/header.html').replace('{{header_class}}', ' class="top"' if home else '')
    header = re.sub(r'\{\{cur:([\w-]+)\}\}', lambda x: ' aria-current="page"' if x.group(1) == m['name'] else '', header)
    if not home:
        crumb = (f'<nav class="crumb rv" aria-label="Fil d\'Ariane"><a href="/">Accueil</a><span aria-hidden="true">›</span>'
                 f'<b aria-current="page">{html.escape(m["crumb"])}</b></nav>')
        assert body.count('{{crumb}}') == 1, m['name']
        body = body.replace('{{crumb}}', crumb)
        if m.get('next'):
            body += next_block([k.strip() for k in m['next'].split(',')], m.get('next-line') == 'oui')
    preload_hero = ('<link rel="preload" as="image" href="/assets/concasseur-1920.webp" imagesrcset="/assets/concasseur-960.webp 960w, '
                    '/assets/concasseur-1920.webp 1920w" imagesizes="(max-width:700px) 400vw, (max-width:1000px) 250vw, 100vw" fetchpriority="high">\n'
                    if home else '')
    og_title = e('og') if m.get('og') else e('title')
    return f'''<!DOCTYPE html>
<!-- Fichier généré par build.py à partir de src/ : modifier src/pages/{m['name']}.html, puis relancer build.py -->
<html lang="fr-BE"{' class="home"' if home else ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{e('title')}</title>
<meta name="description" content="{e('description')}">
<link rel="canonical" href="{m['url']}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="{'#0b1a10' if home else '#ffffff'}">
<meta name="geo.region" content="BE-WNA">
<meta name="geo.placename" content="Mariembourg">

<meta property="og:type" content="website">
<meta property="og:locale" content="fr_BE">
<meta property="og:site_name" content="Centribel">
<meta property="og:title" content="{og_title}">
<meta property="og:description" content="{e('description')}">
<meta property="og:url" content="{m['url']}">
<meta property="og:image" content="{IMG}/assets/og-centribel.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Concasseur mobile de Centribel sur un tas de gravats">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{og_title}">
<meta name="twitter:description" content="{e('description')}">
<meta name="twitter:image" content="{IMG}/assets/og-centribel.jpg">

<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" href="/assets/icon-270.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" as="font" type="font/woff2" href="/assets/inter-latin.woff2" crossorigin>
{preload_hero}<script>{HEAD_JS}</script>
<link rel="stylesheet" href="/assets/site.css?v={css_v}">

<script type="application/ld+json">
{jsonld(m)}
</script>
</head>
<body class="{'home' if home else 'page'}">
<div class="tint" aria-hidden="true"></div>
{'<script>' + PROBE_JS + '</script>' + chr(10) if home else ''}
{header}
<main id="top">

{body.strip()}

</main>

{read('partials/footer.html').strip()}

<script src="/site.js?v={js_v}" defer></script>
</body>
</html>
'''

def main():
    pages = sorted((SRC / 'pages').glob('*.html'))
    urls = []
    for p in pages:
        m, body = parse(p)
        for k in ('title', 'description'):
            assert m.get(k), (p.name, k)
        if len(m['title']) > 60 or len(m['description']) > 160:
            print(f"  attention {p.name} : titre {len(m['title'])} car., description {len(m['description'])} car.")
        out = ROOT / 'index.html' if p.stem == 'index' else ROOT / p.stem / 'index.html'
        out.parent.mkdir(exist_ok=True)
        out.write_text(render(m, body), encoding='utf-8')
        urls.append((m['url'], '1.0' if p.stem == 'index' else '0.8'))
        print('écrit', out.relative_to(ROOT))
    urls.sort(key=lambda u: (u[1] != '1.0', u[0]))
    legal = [(SITE + '/cgdventes', '2026-12-15', 'yearly', '0.3'), (SITE + '/rgpd', '2026-12-15', 'yearly', '0.3')]
    rows = [f'  <url><loc>{u}</loc><lastmod>{MODIFIED}</lastmod><changefreq>monthly</changefreq><priority>{pr}</priority></url>' for u, pr in urls]
    rows += [f'  <url><loc>{u}</loc><lastmod>{d}</lastmod><changefreq>{f}</changefreq><priority>{pr}</priority></url>' for u, d, f, pr in legal]
    (ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                      + '\n'.join(rows) + '\n</urlset>\n', encoding='utf-8')
    print('écrit sitemap.xml')

if __name__ == '__main__':
    sys.exit(main())
