"""titles.py <folder with unpacked @fontsource packages>
Every outfit, haircut and shop has its name set in lettering of its own. This cuts each typeface down to the letters
its name uses, plus figures and the pound sign for the price, and writes assets/titles/*.woff2 and styles/titles.css.
All faces are under the SIL Open Font Licence (Special Elite, Chewy, Yellowtail and Satisfy: Apache 2.0); see assets/titles/LICENCES.txt.
After renaming a piece or adding one: add its row here and run again (needs fonttools and brotli)."""
import os, re, sys
from fontTools.subset import Subsetter, Options
from fontTools.ttLib import TTFont
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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
  'B001': ('great-vibes', '400-normal', 1.35, 0, ''), 'B004': ('poiret-one', '400-normal', 1.12, '.04em', '-webkit-text-stroke:.6px currentColor'), 'B005': ('lobster-two', '700-italic', 1.1, 0, ''), 'B003': ('chewy', '400-normal', 1.1, 0, ''),
  'dorothy': ('leckerli-one', '400-normal', 1, 0, ''), 'bell': ('playfair-display', '700-normal', 1, 0, ''), 'mauveine': ('limelight', '400-normal', .96, '.02em', ''), 'barber': ('rye', '400-normal', .9, 0, ''),
}
names = dict(re.findall(r"fit\('(C\d+)', '([^']+)'", open(HERE + '/src/content/outfits.js').read()))
names.update(re.findall(r"id: '(B\d+)', name: '([^']+)'", open(HERE + '/src/content/outfits.js').read()))
names.update(re.findall(r"id: '(\w+)', name: [\"']([^\"]+?)[\"'], kind", open(HERE + '/src/ui/shop-art.js').read()))
css = ['/* Written by tools/titles.py: the lettering of each outfit, haircut and shop. Do not edit by hand. */']; lic = []; total = 0
for i, (pk, ws, size, sp, more) in FACE.items():
    n = names.get(i)
    if not n: print('no name for', i); continue
    f = TTFont(f'{SRC}/{pk}/files/{pk}-latin-{ws}.woff2'); o = Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'mark', 'mkmk']; o.name_IDs = [0, 13, 14]
    s = Subsetter(o); s.populate(text=n + n.upper() + "0123456789£,.kM '"); s.subset(f); f.flavor = 'woff2'; p = f'{HERE}/assets/titles/{i}.woff2'; f.save(p); total += os.path.getsize(p)
    w, st = ws.split('-')
    css.append(f"@font-face {{ font-family: \"T{i}\"; src: url(../assets/titles/{i}.woff2) format('woff2'); font-display: swap; }}\n.t-{i} {{ font-family: \"T{i}\", var(--display); --ts: {size}; letter-spacing: {sp};{' ' + more + ';' if more else ''} }}")
    lic.append(f'{i}  {n}  ->  {pk} {ws}: ' + open(next(f'{SRC}/{pk}/{x}' for x in ('LICENSE', 'LICENSE.txt', 'README.md') if os.path.exists(f'{SRC}/{pk}/{x}'))).read().strip().split('\n')[0] + (' (Apache Licence 2.0)' if pk in ('special-elite', 'chewy', 'yellowtail', 'satisfy') else ' (SIL Open Font Licence 1.1)'))
open(HERE + '/styles/titles.css', 'w').write('\n'.join(css) + '\n'); open(HERE + '/assets/titles/LICENCES.txt', 'w').write('Each file is a cut-down copy of an open typeface, taken from the @fontsource packages on npm.\nSIL Open Font Licence 1.1 (https://openfontlicense.org) or Apache Licence 2.0, as each line says.\n\n' + '\n'.join(lic) + '\n')
print(len(css) - 1, 'faces', total // 1024, 'KB')

# The signs in the street are built in 3D (src/ui/street3d.js), so they need outlines, not a font:
# each word as glyphs [advance, path], y up, a capital letter 100 units high.
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
SIGNS = {'mauveine': ('MAUVEINE', 'DOROTHY\u2019S', 'JACOB', 'BELL', 'BARBER', 'SURGEON', '&'), 'C011': ('Opening', 'one day')}
out = ['// Written by tools/titles.py: the outlines of the lettering on the shop signs. Do not edit by hand.', 'export const LETTERS = {']
for i, words in SIGNS.items():
    pk, ws = FACE[i][:2]; f = TTFont(f'{SRC}/{pk}/files/{pk}-latin-{ws}.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap(); b = BoundsPen(gs); gs[cm[ord(next(c for c in words[0] if c.isupper()))]].draw(b); k = 100 / b.bounds[3]
    def glyph(c):
        pen = SVGPathPen(gs, ntos=lambda v: str(round(v))); gs[cm[ord(c)]].draw(TransformPen(pen, (k, 0, 0, k, 0, 0))); return [round(gs[cm[ord(c)]].width * k), pen.getCommands()]
    out += [f"  '{w}': [{', '.join(str(glyph(c)) for c in w)}]," if "'" not in w else f'  "{w}": [{", ".join(str(glyph(c)) for c in w)}],' for w in words]
open(HERE + '/src/ui/street-letters.js', 'w').write('\n'.join(out) + '\n};\n')
