"""Extract public-domain text from local Wikisource snapshots. Python 3 + beautifulsoup4."""
from pathlib import Path
from bs4 import BeautifulSoup
import json,re
names="乾 坤 屯 蒙 需 訟 師 比 小畜 履 泰 否 同人 大有 謙 豫 隨 蠱 臨 觀 噬嗑 賁 剝 復 無妄 大畜 頤 大過 坎 離 咸 恆 遯 大壯 晉 明夷 家人 睽 蹇 解 損 益 夬 姤 萃 升 困 井 革 鼎 震 艮 漸 歸妹 豐 旅 巽 兌 渙 節 中孚 小過 既濟 未濟".split()
slugs="qian kun zhun meng xu song shi bi xiaoxu lv tai pi tongren dayou qian yu sui gu lin guan shihe bi bo fu wuwang daxu yi daguo kan li xian heng dun dazhuang jin mingyi jiaren kui jian jie sun yi guai gou cui sheng kun jing ge ding zhen gen jian guimei feng lv xun dui huan jie zhongfu xiaoguo jiji weiji".split()
def plain(x):return ''.join(x.stripped_strings)
items=[]
for i,name in enumerate(names+'繫辭上 繫辭下 說卦 序卦 雜卦'.split()):
 try:
    html=Path('.local/'+name+'.html').read_text(encoding='utf8')
    d=BeautifulSoup(html,'html.parser').select_one('#mw-content-text .mw-parser-output')
    notes=[plain(x) for x in d.select('small,.variant-tooltip')]
    for x in d.select('small,.variant-tooltip,sup,.mw-editsection,style,table,.reference'):x.decompose()
    a=dict(name=name,source='https://zh.wikisource.org/zh-hant/周易/'+name,variants=notes)
    if i<64:
        tr=re.search('([乾兌離震巽坎艮坤])下([乾兌離震巽坎艮坤])上',plain(d))
        u=d.find_all('ul',recursive=False)
        def rows(x):return [plain(t) for t in x.select('ol>li')]
        a.update(id=i+1,slug=f'{i+1:02}-{slugs[i]}',tr=''.join(tr.groups()),judgment=plain(u[0].ul),lines=rows(u[0]),tuan=plain(u[1].ul),image=plain(u[2].ul),xiang=rows(u[2]),wenyan=[plain(t) for t in u[3].select('li li') if not t.find('li')] if i<2 else [])
        assert len(a['lines'])==len(a['xiang'])==6+(i<2),[len(a['lines']),len(a['xiang'])]
    else:
        paras=[plain(t).replace('周易/夬','夬') for t in d.find_all(['p','li','dd','h2','h3']) if plain(t).strip(chr(39)) and not t.find(['li','p','dd'])]
        if '校詁版' in paras:
            notes.append('維基文庫同頁另附「校詁版」，標點斷句及「蒙雜/蒙稚」「隨無故/隨無事」「親寡旅/旅寡親」「小人道消/小人道憂」等處有異文。')
            paras=paras[:paras.index('校詁版')]
        if name=='繫辭下':
            notes.append('維基文庫原文作「蓋取諸周易/夬」，係內鏈格式殘留，校作「夬」。')
        a.update(slug=['xici-shang','xici-xia','shuogua','xugua','zagua'][i-64],paragraphs=paras)
        print(name,len(a['paragraphs']),a['paragraphs'][0][:30],a['paragraphs'][-1][-30:])
    items.append(a)
 except Exception as e: print(name,str(e)[:65])
print(len(items))
if len(items)==69:
 for file,rows_ in [('gua',items[:64]),('wings',items[64:])]:
    Path('data/'+file+'.json').write_text(json.dumps(rows_,ensure_ascii=False,indent=2),encoding='utf8')


