import {courses} from '../../../lib/library';
import {toHant} from '../../../lib/book';
export function getStaticPaths(){return [undefined,'hant'].map(lang=>({params:{lang}}))}
const questions=[
['一条连续线表示什么？|阳|阴|初爻','两种爻叠两层有几种组合？|四|二|八'],
['一阳在下的三画卦是？|震|坎|艮','离象征什么？|火|水|风'],
['上坤下乾是哪一卦？|泰|否|复','上下各有八种选择，共多少卦？|六十四|八|十六'],
['上卦哪一爻居中？|五|四|三','二爻与哪一爻相对？|五|三|六'],
['潜龙勿用出自哪一爻？|初九|九二|上九','飞龙在天的飞指向什么？|行动|卦名|爻数'],
['逐爻解释的传文是？|小象|彖|序卦','哪篇关注卦的先后？|序卦|杂卦|文言'],
['哪些数是动爻？|六和九|七和八|六和八','乾卦三爻变成？|履|坤|否'],
['比较卦画首先依靠什么？|象数|故事|音韵','现代故事属于？|当代引申|经文|原注'],
['先天图中乾的对面是？|坤|震|离','后天图中哪一卦居东？|震|兑|巽'],
['全部爻阴阳反转叫？|错卦|综卦|互卦','互卦下卦取哪三画？|二三四|初二三|三四五'],
['单动爻所在经卦是？|用|体|综','同一五行的体用称？|比和|相生|相克'],
['游魂世在第几爻？|四|三|五','归魂世在第几爻？|三|四|上']];
export function GET({params}:{params:{lang?:string}}){const data=JSON.stringify({names:courses.map(x=>x.name),questions});return new Response(params.lang?toHant(data):data,{headers:{"Content-Type":"application/json;charset=utf-8"}})}
