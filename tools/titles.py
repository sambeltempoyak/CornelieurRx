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
  'B001': ('great-vibes', '400-normal', 1.35, 0, ''), 'B004': ('poiret-one', '400-normal', 1.12, '.04em', '-webkit-text-stroke:.6px currentColor'), 'B005': ('lobster-two', '700-italic', 1.1, 0, ''), 'B003': ('chewy', '400-normal', 1.1, 0, ''),
  'dorothy': ('leckerli-one', '400-normal', 1, 0, ''), 'bell': ('playfair-display', '700-normal', 1, 0, ''), 'mauveine': ('great-vibes', '400-normal', 1.3, 0, ''), 'barber': ('rye', '400-normal', .9, 0, ''),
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
