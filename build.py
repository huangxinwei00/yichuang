"""Rebuild the portable HTML pages from the editorial and canonical texts."""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TRIGRAM = dict(乾="111", 兑="110", 离="101", 震="100", 巽="011", 坎="010", 艮="001", 坤="000")
NATURAL = dict(乾="天", 兑="泽", 离="火", 震="雷", 巽="风", 坎="水", 艮="山", 坤="地")
BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/></svg>'

def save(path, value):
    (ROOT / path).write_text(value, encoding="utf-8")

def figure(bits):
    lines = ''.join('<i class="yang"></i>' if b == '1' else '<i class="yin"></i>' for b in reversed(bits))
    return f'<span class="figure" aria-hidden="true">{lines}</span>'

def page(title, body, active='', nested=False, scripts=''):
    base = '../' if nested else ''
    links = [('index.html', '读本首页'), ('catalog.html', '六十四卦目录'), ('toss.html', '手投记录')]
    nav = ''.join(f'<a href="{base}{url}"' + (' aria-current="page"' if active == url else '') + f'>{label}</a>' for url, label in links)
    return f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} · 易经故事读本</title><link rel="stylesheet" href="{base}assets/site.css"></head>
<body><a class="skip" href="#main">跳到正文</a><header><div class="bar"><a class="brand" href="{base}index.html"><span class="seal">{BOOK}</span>易经故事读本</a><nav aria-label="主导航">{nav}</nav></div></header>
<main id="main">{body}</main><footer><span>易经故事读本</span><a href="{base}catalog.html">六十四卦目录 ↗</a></footer>{scripts}</body></html>'''

def card(h):
    return f'''<a class="card" href="stories/{h["slug"]}.html"><img src="assets/art/{h["slug"]}.webp" alt="{h["alt"]}" loading="lazy"><div class="cardfoot">{figure(h["bits"])}<div><small>第 {h["id"]:02} 卦 · {h["name"]}</small><h3>{h["title"]}</h3></div><span aria-hidden="true">↗</span></div></a>'''

def story(h, following):
    low, high = h['trigrams']
    texts = h['texts']
    lines = ''.join(f'<li>{line}</li>' for line in texts[1:])
    paragraphs = ''.join(f'<p>{p}</p>' for p in h['story'].split('¶'))
    rows = ''.join(f'<div><span>{label}</span>{figure(bit)}<small>{"阳" if bit=="1" else "阴"}爻</small></div>' for label,bit in reversed(list(zip(["初爻","二爻","三爻","四爻","五爻","上爻"],h["bits"]))))
    nextlink = f'<a class="button" href="{following["slug"]}.html">下一篇 · {following["name"]}卦 →</a>' if following else '<a class="button" href="../catalog.html">读完未济，回到目录 →</a>'
    return f'''<article class="reader"><a class="back" href="../catalog.html">← 六十四卦目录</a><p class="kicker">第 {h["id"]:02} 卦　／　{h["name"]}卦</p><h1>{h["title"]}</h1><img class="cover" src="../assets/art/{h["slug"]}.webp" alt="{h["alt"]}"><div class="prose"><h2>生活故事</h2>{paragraphs}<section class="quote"><small>读一句经文</small><blockquote>{texts[h["focus"]]}</blockquote><h3>白话解读</h3><p>{h["reading"]}</p></section><h2>一起聊聊</h2><p>{h["question"]}</p><details><summary>细读这一卦</summary><p>上卦为{high}（{NATURAL[high]}），下卦为{low}（{NATURAL[low]}）。从最下方的初爻往上读。</p><div class="linechart">{rows}</div><h3>卦辞</h3><p>{texts[0]}</p><h3>爻辞</h3><ol class="verses">{lines}</ol><p class="source">经文据<a href="{h["source"]}">维基文库《周易·{h["name"]}》</a>简体版，异文注从略。生活故事与解读为本读本原创。</p></details>{nextlink}</div></article>'''

def build():
    hexes = json.loads((ROOT/'content/classic.json').read_text('utf-8'))
    entries = (ROOT/'content/stories.txt').read_text('utf-8-sig').strip().splitlines()
    alts = (ROOT/'content/illustrations.txt').read_text('utf-8').splitlines()
    assert len(entries) == len(alts) == len(hexes) == 64
    for i, (h, row, alt) in enumerate(zip(hexes, entries, alts),1):
        title, body, focus, reading, question = row.split('|')
        bits = ''.join(TRIGRAM[t] for t in h['trigrams'])
        assert len(h['texts']) == (8 if i <= 2 else 7)
        for j, bit in enumerate(bits):
            assert ('九' if bit=='1' else '六') in h['texts'][j+1][:2]
        h.update(id=i, slug=f'{i:02}', bits=bits, title=escape(title), story=escape(body), focus=int(focus), reading=escape(reading), question=escape(question), alt=escape(alt))
    assert len({h['bits'] for h in hexes}) == 64
    for i in [0,1,4]+[j for j in range(64) if j not in (0,1,4)]:
        h=hexes[i]
        save(f'stories/{h["slug"]}.html',page(h['title'],story(h,hexes[i+1] if i<63 else None),nested=True))
    first=hexes[0]
    hero=f'''<section class="hero"><div class="intro"><div class="chaptertag">{figure(first["bits"])} 第一卦　·　乾为天</div><h1>风筝什么时候<br>才能飞起来？</h1><p>草坡上，阿禾举起红燕子。风还没来，<br class="wide">她可以先做些什么？</p><a href="stories/01.html" class="button">{BOOK} 从乾卦开始 <b>→</b></a></div><figure class="heroart"><img src="assets/art/01.webp" alt="{first["alt"]}"><figcaption>乾卦　·　草坡上的红燕子</figcaption></figure></section>'''
    picks=''.join(card(hexes[i]) for i in [1,2,4])
    home=hero+f'''<section class="shelf"><div class="sectionhead"><div><div class="kicker">故事选读</div><h2>翻开下一篇故事</h2></div><a href="catalog.html">查看全部 64 卦　→</a></div><div class="cards">{picks}</div></section><a class="tosslink" href="toss.html"><span class="coin">三</span><div><h2>记录手投结果</h2><p>准备三枚钱币，亲手把六次结果画成一卦。</p></div><b>→</b></a>'''
    save('index.html',page('读本首页',home,'index.html'))
    entries=''.join(f'<a class="entry" data-scene="{h["alt"]} {h["story"]}" href="stories/{h["slug"]}.html">{figure(h["bits"])}<span><small>第 {h["id"]:02} 卦 · {h["name"]}</small><span class="sr">下卦{h["trigrams"][0]}，上卦{h["trigrams"][1]}。</span><strong>{h["title"]}</strong></span><b aria-hidden="true">↗</b></a>' for h in hexes)
    catalog=f'''<section class="listing"><p class="kicker">读本目录</p><h1>六十四卦目录</h1><p>沿卦序阅读，也可以用卦名或故事里的词来找。</p><div id="search-panel" hidden><label for="search">找故事</label><input id="search" type="search" placeholder="试试「风筝」「桃子」或「乾」"><output id="count" aria-live="polite"></output></div><div class="entries">{entries}</div></section>'''
    save('catalog.html',page('六十四卦目录',catalog,'catalog.html',scripts='<script src="assets/search.js"></script>'))
    data=[{k:h[k] for k in ('bits','name','slug','texts')} for h in hexes]
    save('assets/hexes.js','const hexagrams = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n')
    toss=(ROOT/'content/toss.html').read_text('utf-8')
    save('toss.html',page('手投记录',toss,'toss.html',scripts='<script src="assets/hexes.js"></script><script src="assets/toss.js"></script>'))

if __name__ == '__main__':
    build()