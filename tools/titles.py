"""titles.py <folder with unpacked @fontsource packages> [ID ID ...]
With ids only those pieces are cut and put in their place in the css and the licences; every other file stays byte for byte, and
only their packages are needed. Without ids everything is written again, the signs too.
Every outfit, haircut, jewel and shop has its name set in lettering of its own. This cuts each typeface down to the letters
its name uses, plus figures and the pound sign for the price, and writes assets/titles/*.woff2 and styles/titles.css.
It also writes the outlines of the street signs (src/ui/street-letters.js).
All faces are under the SIL Open Font Licence (Special Elite, Chewy, Yellowtail, Satisfy and Mountains of Christmas: Apache 2.0); see assets/titles/LICENCES.txt.
After renaming a piece or adding one: add its row here and run again (needs fonttools and brotli)."""
import os, re, sys
from fontTools.subset import Subsetter, Options
from fontTools.ttLib import TTFont
SRC = sys.argv[1]; ONLY = sys.argv[2:]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# id: (package, weight-style, size against the common one, letter spacing, extra css)
FACE = {
  'C001': ('cormorant-garamond', '600-italic', 1.12, 0, ''), 'C014': ('syncopate', '700-normal', .66, '-.04em', ''), 'C007': ('big-shoulders-display', '800-normal', 1.12, '.02em', 'text-transform:uppercase'),
  'C008': ('kanit', '700-italic', .98, '-.01em', ''), 'C006': ('righteous', '400-normal', .9, 0, ''), 'C025': ('graduate', '400-normal', .92, 0, ''),
  'C002': ('squada-one', '400-normal', 1.2, '.03em', 'text-transform:uppercase'), 'C020': ('pacifico', '400-normal', .9, 0, ''), 'C011': ('courgette', '400-normal', 1, 0, ''),
  'C027': ('josefin-sans', '400-normal', .92, '.02em', ''), 'C015': ('satisfy', '400-normal', 1.06, 0, ''), 'C013': ('bodoni-moda', '700-italic', 1.08, 0, ''),
  'C019': ('poiret-one', '400-normal', 1.12, '.04em', '-webkit-text-stroke:.6px currentColor'), 'C003': ('special-elite', '400-normal', .94, 0, ''), 'C009': ('yellowtail', '400-normal', 1.22, 0, ''),
  'C005': ('cinzel', '500-normal', .94, '.02em', ''), 'C010': ('limelight', '400-normal', 1.06, 0, ''), 'C004': ('abril-fatface', '400-normal', 1.14, 0, ''),
  'C012': ('delius-swash-caps', '400-normal', .96, 0, ''), 'C016': ('cabin-sketch', '700-normal', .98, 0, ''), 'C017': ('monoton', '400-normal', .86, 0, ''),
  'C018': ('amatic-sc', '700-normal', 1.45, '.04em', ''), 'C021': ('cinzel-decorative', '700-normal', .92, 0, ''), 'C022': ('metal-mania', '400-normal', 1.12, '.02em', ''),
  'C023': ('parisienne', '400-normal', 1.2, 0, ''), 'C024': ('stardos-stencil', '700-normal', 1, '.02em', ''), 'C026': ('oleo-script', '700-normal', 1.1, 0, ''),
  'C030': ('rochester', '400-normal', 1.14, 0, ''), 'C031': ('pinyon-script', '400-normal', 1.2, 0, '-webkit-text-stroke:.35px currentColor'), 'C032': ('italianno', '400-normal', 1.42, 0, ''), 'C033': ('tangerine', '700-normal', 1.5, 0, ''), 'C034': ('alex-brush', '400-normal', 1.3, 0, ''), 'C035': ('allura', '400-normal', 1.4, 0, ''),
  'C028': ('mountains-of-christmas', '700-normal', 1.18, 0, ''), 'C029': ('gabriela', '400-normal', .98, 0, ''),
  'B001': ('great-vibes', '400-normal', 1.35, 0, ''), 'B004': ('poiret-one', '400-normal', 1.12, '.04em', '-webkit-text-stroke:.6px currentColor'), 'B005': ('lobster-two', '700-italic', 1.1, 0, ''), 'B003': ('chewy', '400-normal', 1.1, 0, ''),
  # the glasses and jewellery (docs/jewels.md)
  'D201': ('megrim', '400-normal', 1.02, 0, '-webkit-text-stroke:.7px currentColor'), 'D202': ('shrikhand', '400-normal', .96, 0, ''), 'D101': ('fredoka', '600-normal', .98, 0, ''), 'D301': ('kaushan-script', '400-normal', 1, 0, ''),
  'D401': ('codystar', '400-normal', 1, 0, '-webkit-text-stroke:.8px currentColor'), 'D404': ('caveat-brush', '400-normal', 1.12, 0, ''), 'D451': ('iceberg', '400-normal', 1.1, '.01em', ''),
  'D203': ('goudy-bookletter-1911', '400-normal', 1.04, 0, ''), 'D102': ('emilys-candy', '400-normal', 1, 0, ''), 'D104': ('italiana', '400-normal', 1.16, '.04em', ''), 'D302': ('im-fell-dw-pica', '400-italic', 1.1, 0, ''),
  'D402': ('marcellus', '400-normal', 1.02, '.02em', ''), 'D452': ('uncial-antiqua', '400-normal', .98, 0, ''), 'D454': ('pirata-one', '400-normal', 1.2, '.01em', ''),
  'D204': ('elsie-swash-caps', '900-normal', .98, 0, ''), 'D103': ('alex-brush', '400-normal', 1.3, 0, ''), 'D303': ('petit-formal-script', '400-normal', .94, 0, ''), 'D304': ('almendra', '700-italic', 1.1, 0, ''),
  'D403': ('forum', '400-normal', 1.14, '.02em', ''), 'D453': ('rouge-script', '400-normal', 1.3, 0, ''), 'D455': ('almendra-display', '400-normal', 1.2, 0, '-webkit-text-stroke:.9px currentColor'),
  # the six shops: a face for what each sells and for its story (docs/shops.md)
  'dorothy': ('grand-hotel', '400-normal', 1.3, 0, ''), 'bell': ('libre-caslon-text', '700-normal', .92, '.01em', ''),
  'mauveine': ('bodoni-moda', '500-normal', .86, '.2em', 'text-transform:uppercase'), 'barber': ('im-fell-english-sc', '400-normal', .92, '.02em', ''),
  'sapphire': ('aref-ruqaa', '700-normal', .98, '.01em', ''), 'hygieia': ('marcellus-sc', '400-normal', .9, '.16em', 'text-transform:uppercase'),
}
names = dict(re.findall(r"fit\('(C\d+)', '([^']+)'", open(HERE + '/src/content/outfits.js').read()))
names.update(re.findall(r"id: '(B\d+)', name: '([^']+)'", open(HERE + '/src/content/outfits.js').read()))
names.update(re.findall(r"id: '(\w+)', name: [\"']([^\"]+?)[\"'], kind", open(HERE + '/src/ui/shop-art.js').read()))
names.update(re.findall(r"jewel\('(D\d+)', '\w+', '\w+', \d+, '([^']+)'", open(HERE + '/src/content/jewels.js').read()))
css = ['/* Written by tools/titles.py: the lettering of each outfit, haircut, jewel and shop. Do not edit by hand. */']; lic = []; total = 0
CREDIT = {'im-fell-dw-pica': 'The Fell Types, digitally reproduced by Igino Marini (www.iginomarini.com), Copyright (c) 2010 Igino Marini', 'im-fell-english-sc': 'The Fell Types, digitally reproduced by Igino Marini (www.iginomarini.com), Copyright (c) 2010 Igino Marini', 'im-fell-double-pica': 'The Fell Types, digitally reproduced by Igino Marini (www.iginomarini.com), Copyright (c) 2010 Igino Marini'}
licence = lambda pk: ' (Apache Licence 2.0)' if pk in ('special-elite', 'chewy', 'yellowtail', 'satisfy', 'mountains-of-christmas', 'rochester') else ' (SIL Open Font Licence 1.1)'
first = lambda pk: CREDIT.get(pk) or open(next(f'{SRC}/{pk}/{x}' for x in ('LICENSE', 'LICENSE.txt', 'README.md') if os.path.exists(f'{SRC}/{pk}/{x}'))).read().strip().split('\n')[0]
for i, (pk, ws, size, sp, more) in FACE.items():
    n = names.get(i)
    if ONLY and i not in ONLY: continue
    if not n: print('no name for', i); continue
    f = TTFont(f'{SRC}/{pk}/files/{pk}-latin-{ws}.woff2'); o = Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'mark', 'mkmk']; o.name_IDs = [0, 13, 14]
    s = Subsetter(o); s.populate(text=n + n.upper() + "0123456789£,.kM '"); s.subset(f); f.flavor = 'woff2'; p = f'{HERE}/assets/titles/{i}.woff2'; f.save(p); total += os.path.getsize(p)
    w, st = ws.split('-')
    css.append(f"@font-face {{ font-family: \"T{i}\"; src: url(../assets/titles/{i}.woff2) format('woff2'); font-display: swap; }}\n.t-{i} {{ font-family: \"T{i}\", var(--display); --ts: {size}; letter-spacing: {sp};{' ' + more + ';' if more else ''} }}")
    lic.append(f'{i}  {n}  ->  {pk} {ws}: ' + first(pk) + licence(pk))
if ONLY:
    def put(path, new, mine, last):   # new lines take the place of the old ones of the same piece, or go in before `last`
        L = [l for l in open(HERE + path).read().split('\n') if not mine(l)]; at = next(i for i, l in enumerate(L) if l.startswith(last)); open(HERE + path, 'w').write('\n'.join(L[:at] + new + L[at:]))
    put('/styles/titles.css', [x for c in css[1:] for x in c.split('\n')], lambda l: any(f'"T{i}"' in l for i in ONLY), '/* the Fell'); put('/assets/titles/LICENCES.txt', lic, lambda l: l.split('  ')[0] in ONLY, 'street signs')
    print(len(lic), 'faces', total // 1024, 'KB'); sys.exit()
css += ['/* the Fell letters have small old figures, and £80 read as £8o: the barber\'s prices take their figures from the neighbour */', '@font-face { font-family: "Tfigures"; src: url(../assets/titles/bell.woff2) format(\'woff2\'); font-display: swap; unicode-range: U+2C, U+2E, U+30-39, U+A3; }', '.pay-price.t-barber { font-family: "Tfigures", "Tbarber", var(--display); }']
open(HERE + '/styles/titles.css', 'w').write('\n'.join(css) + '\n'); open(HERE + '/assets/titles/LICENCES.txt', 'w').write('Each file is a cut-down copy of an open typeface, taken from the @fontsource packages on npm.\nSIL Open Font Licence 1.1 (https://openfontlicense.org) or Apache Licence 2.0, as each line says.\n\n' + '\n'.join(lic) + '\n')
print(len(FACE), 'faces', total // 1024, 'KB')

# The signs in the street are built in 3D (src/ui/street3d.js), so they need outlines, not a font:
# each word as glyphs [advance, path], y up, a capital letter 100 units high. Paths are straight runs only.
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.basePen import BasePen
class Flat(BasePen):
    def __init__(self, gs): super().__init__(gs); self.rings = []
    def _moveTo(self, p): self.rings.append([p])
    def _lineTo(self, p): self.rings[-1].append(p)
    def _curveToOne(self, a, b, c):
        o = self._getCurrentPoint(); self.rings[-1] += [tuple((1 - s) ** 3 * o[i] + 3 * (1 - s) ** 2 * s * a[i] + 3 * (1 - s) * s * s * b[i] + s ** 3 * c[i] for i in (0, 1)) for s in (j / 12 for j in range(1, 13))]
    def _qCurveToOne(self, a, b):
        o = self._getCurrentPoint(); self.rings[-1] += [tuple((1 - s) ** 2 * o[i] + 2 * (1 - s) * s * a[i] + s * s * b[i] for i in (0, 1)) for s in (j / 12 for j in range(1, 13))]
def thin(pts, eps):   # Ramer, Douglas and Peucker
    if pts[0] == pts[-1]: pts = pts[:-1]
    def run(a, b):
        (x0, y0), (x1, y1) = pts[a], pts[b]; L = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** .5 or 1; far, at = 0, -1
        for i in range(a + 1, b):
            d = abs((pts[i][0] - x0) * (y1 - y0) - (pts[i][1] - y0) * (x1 - x0)) / L
            if d > far: far, at = d, i
        return run(a, at)[:-1] + run(at, b) if far > eps else [pts[a], pts[b]]
    m = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    return run(0, m)[:-1] + run(m, len(pts) - 1)
# (package, weight-style, words, before). A word's key in LETTERS is the word itself, with `before` in front of it when another face has the same word.
SIGNS = [('grand-hotel', '400-normal', ('Dorothy', 'Hodgkin')), ('libre-caslon-text', '700-normal', ('JACOB', 'BELL')), ('bodoni-moda', '700-normal', ('MAUVEINE', 'M')),
         ('im-fell-double-pica', '400-normal', ('BARBER', 'SURGEON')), ('im-fell-double-pica', '400-italic', ('&',)),
         ('paytone-one', '400-normal', ('DOROTHYH',), 'atoms:'), ('yellowtail', '400-normal', ('Dorothy', 'Hodgkin'), 'script:'), ('limelight', '400-normal', ('MAUVEINE',), 'blade:'),
         ('aref-ruqaa', '700-normal', ('SAPPHIRE', 'PRESCRIPTION')), ('marcellus-sc', '400-normal', ('HYGIEIA',))]
out = ['// Written by tools/titles.py: the outlines of the lettering on the shop signs. Do not edit by hand.', 'export const LETTERS = {']
for pk, ws, words, *before in SIGNS:
    before = before[0] if before else ''
    f = TTFont(f'{SRC}/{pk}/files/{pk}-latin-{ws}.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap(); b = BoundsPen(gs); gs[cm[ord(next((c for c in words[0] if c.isupper()), 'H'))]].draw(b); k = 100 / b.bounds[3]
    def glyph(c):   # curves become short straight runs, as few as keep the shape to half a hundredth of a capital's height
        pen = Flat(gs); gs[cm[ord(c)]].draw(pen); d = ''
        for ring in pen.rings:
            q = thin([(x * k, y * k) for x, y in ring], .5)
            if len(q) > 2: d += 'M' + 'L'.join(f'{round(x)} {round(y)}' for x, y in q) + 'Z'
        return [round(gs[cm[ord(c)]].width * k), d]
    out += [f"  '{before}{w}': [{', '.join(str(glyph(c)) for c in w)}]," if "'" not in w else f'  "{before}{w}": [{", ".join(str(glyph(c)) for c in w)}],' for w in words]
    if pk not in [v[0] for v in FACE.values()]: open(HERE + '/assets/titles/LICENCES.txt', 'a').write(f'street signs  ->  {pk} {ws}: ' + first(pk) + licence(pk) + '\n')
open(HERE + '/src/ui/street-letters.js', 'w').write('\n'.join(out) + '\n};\n')
