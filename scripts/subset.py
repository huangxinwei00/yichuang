import sys; sys.path.insert(0, '.local/py')
from fontTools import subset
from pathlib import Path
from bs4 import BeautifulSoup
chars=set()
for base in ['src','data','dist']:
 for p in Path(base).rglob('*'):
    if p.suffix in ['.ts','.astro','.json','.html']:chars.update(p.read_text(encoding='utf-8-sig'))
ui=set(''.join(chr(i) for i in range(32,127)))
for lang in ['', 'hant/']:
 for page in ['', 'gua/', 'me/', 'learn/', 'gua/01-qian/', 'gua/02-kun/', 'divine/', 'daily/', 'atlas/', 'recite/', 'practice/']:
    doc=BeautifulSoup(Path('dist',lang+page+'index.html').read_text(encoding='utf8'),'html.parser')
    for tag in doc.select('h1,h2,h3,.logo,.btn,.grid,.classic'):
        ui.update(tag.get_text(strip=True))
for name,letters in [('ui',ui),('book',chars)]:
 opts=subset.Options();opts.hinting=False
 f=subset.load_font('.local/kai.ttf',opts);s=subset.Subsetter(options=opts);s.populate(text=''.join(letters));s.subset(f);f.flavor='woff2';f.save('public/fonts/'+name+'.woff2')
