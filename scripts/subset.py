from fontTools import subset
from pathlib import Path
chars=set()
for base in ['src','data','dist']:
 for p in Path(base).rglob('*'):
    if p.suffix in ['.ts','.astro','.json','.html']:chars.update(p.read_text(encoding='utf8'))
opts=subset.Options()
opts.hinting=False
f=subset.load_font('.local/kai.ttf',opts)
s=subset.Subsetter(options=opts)
s.populate(text=''.join(chars))
s.subset(f)
subset.save_font(f,'public/fonts/kai.ttf',opts)
