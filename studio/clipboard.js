// Clipboard conversion is kept independent from article rendering.
import {decorateOriginal,readOriginalStyles} from './inline-styles.js?v=7';
export function normalizeMarkdown(value,{unwrap=false}={}){
 let text=String(value).replace(/\r\n?/g,'\n').replace(/^\uFEFF/,'').replace(/^[\u200B\uFEFF]+/gm,'');
 if(unwrap){const wrapped=text.trim().match(/^(`{3,}|~{3,})[ \t]*(?:markdown|md)[ \t]*\n([\s\S]*?)\n\1[ \t]*$/i);if(wrapped)text=wrapped[2];}
 let fence=null;
 return text.split('\n').map(line=>{const marker=line.match(/^\s{0,3}(`{3,}|~{3,})/);if(marker){if(!fence)fence=marker[1][0];else if(marker[1][0]===fence)fence=null;return line;}if(fence)return line;return line.replace(/^([ \t]*)[\u200B\uFEFF]+/,'$1').replace(/^( {0,3}#{1,6})[\u00A0\u3000]+/,'$1 ').replace(/^( {0,3}#{1,6})(?=[\u4e00-\u9fff])/,'$1 ').replace(/^( {0,3}(?:>|[-+*]|\d+[.)]))[\u00A0\u3000]+/,'$1 ');}).join('\n');
}
export function looksLikeMarkdown(text){return /^\s{0,3}#{1,6}[ \u00a0\u3000]/m.test(text)||/^\s*```(?:md|markdown)?\s*$/m.test(text)||/!?\[[^\]\n]+\]\([^\n]+\)/.test(text)||/\*\*[^*\n]+\*\*/.test(text)||/(?:^|\n)\s*\|[^\n]+\|\s*\n\s*\|?\s*:?-{3}/.test(text);}
const forbidden=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','NOSCRIPT','BUTTON','INPUT']);
const safe=url=>{try{const u=new URL(url);return !u.username&&!u.password&&['https:','http:'].includes(u.protocol);}catch{return false;}};
const escape=text=>text.replace(/([\\`*\[\]])/g,'\\$1');
function fenceFor(text){const runs=text.match(/`+/g)||[];return '`'.repeat(Math.max(3,...runs.map(s=>s.length+1)));}
function alignOf(node){const style=node.style||{};const value=String(style.textAlign||node.getAttribute?.('align')||node.getAttribute?.('data-align')||node.getAttribute?.('data-text-align')||'').toLowerCase();return ['center','right','justify'].includes(value)?value:'';}
function alignMark(align){return align?'\n\n<!-- align:'+align+' -->\n\n':'';}
export function nodeToMarkdown(node,context={}){
 if(node.nodeType===3){const s=node.textContent||'';const text=s.replace(/[\t\r\n]+/g,' ').replace(/\u00a0/g,' ');return context.code?s:context.literalMarkdown?text:escape(text);}
 if(node.nodeType!==1&&node.nodeType!==11&&node.nodeType!==9)return '';
 const tag=node.tagName||'',get=k=>node.getAttribute?.(k)||'';if(forbidden.has(tag))return '';
 const kind=(get('data-block-type')||get('data-type')).toLowerCase();
 if(tag==='PRE'){const text=node.textContent||'',f=fenceFor(text);const code=node.querySelector?.('code'),language=(code?.getAttribute('class')||'').match(/language-([\w+-]+)/)?.[1]||'';return '\n\n'+f+language+'\n'+text.replace(/\n$/,'')+'\n'+f+'\n\n';}
 if(tag==='CODE'){const text=node.textContent||'',runs=text.match(/`+/g)||[],f='`'.repeat(Math.max(1,...runs.map(s=>s.length+1)));return f+(text.includes('`')?' ':'')+text+(text.includes('`')?' ':'')+f;}
 const ownStyle=readOriginalStyles(node);const color=ownStyle.color||context.inheritedColor||'',background=ownStyle.backgroundColor||context.inheritedBackground||'';
 const ownAlign=alignOf(node),align=ownAlign||context.inheritedAlign||'';
 const childContext={...context,inheritedColor:color,inheritedBackground:background,inheritedAlign:align};
 const children=[...(node.childNodes||[])];const inner=children.map(n=>nodeToMarkdown(n,childContext)).join('');
 const decorate=content=>decorateOriginal(content,{tagName:node.tagName,style:{...ownStyle,color,backgroundColor:background}});
 const roleHeading=get('role')==='heading'&&/^[1-6]$/.test(get('aria-level'))?get('aria-level'):'';
 const level=tag.match(/^H([1-6])$/)?.[1]||kind.match(/^heading([1-6])$/)?.[1]||roleHeading;
 if(level)return alignMark(align)+'\n\n'+'#'.repeat(Number(level))+' '+decorate(inner.trim())+'\n\n';
 if(tag==='BR')return '\n';if(tag==='HR')return '\n\n---\n\n';
 const isBold=tag==='STRONG'||tag==='B'||/^(?:bold|[6-9]\d\d)$/.test(node.style?.fontWeight||'');const isItalic=tag==='EM'||tag==='I'||node.style?.fontStyle==='italic';
 if(!['P','DIV','SECTION','ARTICLE','UL','OL','LI','TABLE','TR','TH','TD','BLOCKQUOTE','A'].includes(tag)&&(isBold||isItalic)){let text=inner.trim();if(isBold&&!(context.literalMarkdown&&/^\*\*[\s\S]*\*\*$/.test(text)))text='**'+text+'**';if(isItalic)text='*'+text+'*';return decorate(text);}
 if(tag==='DEL'||tag==='S')return decorate('~~'+inner.trim()+'~~');
 if(tag==='A'){const href=get('href');return decorate(safe(href)?'['+inner.trim()+']('+href.replace(/ /g,'%20').replace(/\(/g,'%28').replace(/\)/g,'%29')+')':inner);}
 if(tag==='IMG'){const src=get('src'),alt=escape(get('alt')||'图片');return safe(src)?'!['+alt+']('+src.replace(/ /g,'%20').replace(/\(/g,'%28').replace(/\)/g,'%29')+')':'[图片待补充：'+alt+']';}

 if(tag==='VIDEO'||kind==='video'){const src=get('src')||node.querySelector?.('source')?.getAttribute('src')||'';return src&&safe(src)?'\n\n<video controls src="'+src.replace(/"/g,'&quot;')+'"></video>\n\n':'';}
 if(tag==='BLOCKQUOTE'||kind==='quote')return '\n\n'+inner.trim().split('\n').map(line=>'> '+decorate(line)).join('\n')+'\n\n';
 if(tag==='UL'||tag==='OL'){const ordered=tag==='OL';let n=Number(get('start'))||1;return '\n'+children.filter(c=>c.tagName==='LI').map(c=>{const body=nodeToMarkdown(c,{...childContext,inList:true}).trim();const lines=body.split('\n');const prefix=ordered?(n++)+'. ':'- ';return prefix+lines[0]+lines.slice(1).map(l=>'\n'+(l?' '.repeat(prefix.length)+l:'')).join('');}).join('\n')+'\n';}
 if(kind==='bullet'||kind==='ordered')return '\n'+(kind==='ordered'?'1. ':'- ')+inner.trim()+'\n';
 if(tag==='TABLE'){const rows=[...(node.querySelectorAll?.('tr')||[])].map(r=>[...(r.children||[])].filter(c=>['TH','TD'].includes(c.tagName)).map(c=>nodeToMarkdown(c,childContext).trim().replace(/\|/g,'\\|').replace(/\n+/g,'<br>')));if(!rows.length)return '';const count=Math.max(...rows.map(r=>r.length));const line=row=>'| '+Array.from({length:count},(_,i)=>row[i]||'').join(' | ')+' |';return '\n\n'+line(rows[0])+'\n'+line(Array(count).fill('---'))+'\n'+rows.slice(1).map(line).join('\n')+'\n\n';}
 if(['P','DIV','SECTION','ARTICLE'].includes(tag)){let text=inner.trim();if(isBold&&text&&!text.includes('\n\n'))text='**'+text+'**';if(isItalic&&text&&!text.includes('\n\n'))text='*'+text+'*';const prefix=align&&!inner.includes('<!-- align:')?alignMark(align):'';return prefix+'\n\n'+(text.includes('\n\n')?text:decorate(text))+'\n\n';}
 return decorate(inner);
}
export function htmlToMarkdown(html,document,context={}){const template=document.createElement('template');template.innerHTML=html;return nodeToMarkdown(template.content,context).replace(/\n[ \t]+\n/g,'\n\n').replace(/\n{3,}/g,'\n\n').trim();}
export function choosePaste(plain,html,document){const normalized=normalizeMarkdown(plain),isMarkdown=looksLikeMarkdown(normalized);if(!html.trim())return {text:normalized,converted:false};if(isMarkdown){if(!document?.createElement)return {text:normalized,converted:false};const template=document.createElement('template');template.innerHTML=html;const nodes=[...template.content.querySelectorAll('*')];const formatted=nodes.some(n=>['STRONG','B','U','MARK'].includes(n.tagName)||Object.keys(readOriginalStyles(n)).length);if(!formatted||template.content.querySelector('pre'))return {text:normalized,converted:false};}const text=htmlToMarkdown(html,document,{literalMarkdown:isMarkdown});return text?{text,converted:true}:{text:normalized,converted:false};}
