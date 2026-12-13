import {book,chapters,toHans,toHant} from '../../../lib/book';
import {translation} from '../../../lib/wings';
import {library,courses,experts,terms} from '../../../lib/library';
import readings from '../../../../data/readings.json';
import references from '../../../../data/zhengyi.json';
import comments from '../../../../data/commentary.json';
export function getStaticPaths(){return [undefined,'hant'].flatMap(lang=>['gua','wings','library'].map(part=>({params:{lang,part}})))}
export function GET({params}:{params:{lang?:string,part:string}}){
 const orig=(s:string)=>s+' '+toHans(s);
 const modern=(s:string)=>toHans(s)+' '+toHant(s)+' '+s;
 const entries=params.part==='gua'?book.map((x,i)=>[x.url,orig([references[i].quote,x.full,x.image,x.judgment,x.tuan,...x.lines,...x.xiang,...x.wenyan].join(' '))+' '+modern([...readings[i],...comments.xiang[i],...[['创业 起步',3],['合作 团队',13],['婚姻 成家',31],['职业 升职',46],['学习 教育',4],['投资 风险',29],['家庭 亲子',37],['考试 准备',5],['沟通 争执',6],['旅行 出行',56]].filter(([,n])=>n===x.id).map(([t])=>t)].join(' '))]):params.part==='wings'?chapters.map(c=>['yizhuan/'+c.slug+'/',orig(c.name+' '+c.blocks.flatMap(b=>b.text).join(' '))+' '+modern(c.blocks.flatMap(b=>b.text.map((_,i)=>translation(c.slug,b.g?.id,i))).join(' '))]):library.map(x=>[x.url,modern(x.title+x.description+(courses.find(c=>x.url==='learn/'+c.slug+'/')?.example||'')+(terms.find(c=>x.url==='wiki/'+c.slug+'/')?.py||'')+(experts.find(c=>x.url.includes('/'+c.slug+'/'))?.school||''))]);
 return new Response(JSON.stringify(Object.fromEntries(entries)),{headers:{'Content-Type':'application/json;charset=utf-8'}})
}
