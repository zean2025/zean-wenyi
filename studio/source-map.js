import {marked} from './marked.js';
export function parseMapped(source){
 const tokens=marked.lexer(source,{gfm:true,breaks:false});const ranges=new WeakMap();let cursor=0;
 for(const token of tokens){const raw=token.raw||'';const start=source.indexOf(raw,cursor);if(start<0)continue;const end=start+raw.trimEnd().length;ranges.set(token,{start,end});cursor=start+raw.length;
  if(token.type==='list'){let itemCursor=start;for(const item of token.items){const itemStart=source.indexOf(item.raw,itemCursor);if(itemStart<0||itemStart>=cursor)continue;ranges.set(item,{start:itemStart,end:itemStart+item.raw.trimEnd().length});itemCursor=itemStart+item.raw.length;}}
 }
 function mapChildren(token){const range=ranges.get(token);if(!range||!token.tokens)return;let pos=range.start;for(const child of token.tokens){const start=source.indexOf(child.raw||'',pos);if(start<pos||start>=range.end)continue;ranges.set(child,{start,end:start+(child.raw||'').length});pos=start+(child.raw||'').length;mapChildren(child);}}
 for(const token of tokens){mapChildren(token);if(token.type==='list')for(const item of token.items){mapChildren(item);}}
 const renderer=new marked.Renderer();const originalImage=renderer.image;renderer.image=function(token){const html=originalImage.call(this,token),range=ranges.get(token);return range?html.replace('<img','<img data-source-start="'+range.start+'" data-source-end="'+range.end+'"'):html;};const originalHtml=renderer.html;renderer.html=function(token){const html=originalHtml.call(this,token),range=ranges.get(token);if(!range)return html;return html.replace(/<(video|img)\b[^>]*>/gi,(raw,tag,offset)=>{const start=range.start+offset;const close=tag.toLowerCase()==='video'?source.slice(start).match(/<\/video\s*>/i):null;if(tag.toLowerCase()==='video'&&!close)return raw;const end=close?start+close.index+close[0].length:start+raw.length;return raw.replace(/^<(video|img)/i,'<$1 data-source-start="'+start+'" data-source-end="'+end+'"');});};for(const name of ['heading','paragraph','list','listitem','blockquote','code','table','hr']){const original=renderer[name];renderer[name]=function(token){const html=original.call(this,token),range=ranges.get(token);return range?html.replace(/^(\s*<[a-z][\w-]*)/i,'$1 data-source-start="'+range.start+'" data-source-end="'+range.end+'"'):html;};}
 return marked.Parser.parse(tokens,{renderer,gfm:true,breaks:false});
}
export function interpolate(points,value,from='source',to='preview'){
 if(!points.length)return 0;const sorted=[...points].sort((a,b)=>a[from]-b[from]);if(value<=sorted[0][from])return sorted[0][to];if(value>=sorted.at(-1)[from])return sorted.at(-1)[to];
 for(let i=1;i<sorted.length;i++){const a=sorted[i-1],b=sorted[i];if(value<=b[from]){const gap=b[from]-a[from];return a[to]+(gap?(value-a[from])/gap:0)*(b[to]-a[to]);}}
 return sorted.at(-1)[to];
}
export function compileInterpolator(points,from='source',to='preview'){
 const sorted=points.filter(p=>Number.isFinite(p[from])&&Number.isFinite(p[to])).map(p=>({x:p[from],y:p[to]})).sort((a,b)=>a.x-b.x);const anchors=[];
 for(const point of sorted){if(anchors.at(-1)?.x===point.x){if(point.x!==0)anchors[anchors.length-1]=point;}else anchors.push(point);}
 return value=>{if(!anchors.length)return 0;if(value<=anchors[0].x)return anchors[0].y;if(value>=anchors.at(-1).x)return anchors.at(-1).y;let lo=0,hi=anchors.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(anchors[mid].x<=value)lo=mid;else hi=mid;}const a=anchors[lo],b=anchors[hi];return a.y+(value-a.x)/(b.x-a.x)*(b.y-a.y);};
}
