import {authorIntroHtml} from './author-intro.js?v=17';
import {attachMediaEditor} from './media-notes.js?v=13';
import {decorateImages,captionInfo,imageMarkdown,prepareGalleryOutput} from './image-gallery.js?v=26';
import { marked } from './marked.js';
import { choosePaste, normalizeMarkdown } from './clipboard.js?v=8';
import { readOriginalStyles, restoreOriginalStyles } from './inline-styles.js?v=7';
import { HEADING_STYLES, applyHeadingStyle, tint } from './heading-styles.js?v=18';
import { parseMapped } from './source-map.js?v=12';
import { setupScrollLink } from './scroll-link.js?v=10';
import { preparePlatform, platformWrapper, applyImageProxy, proxyImageUrl, IMAGE_PROXY } from './platform-copy.js?v=4';
import { buildCarouselSvg, collectGalleryUrls } from './carousel-svg.js?v=4';
let scrollLink;
const $=id=>document.getElementById(id);
const header=document.querySelector('header');
const syncHeaderHeight=()=>document.documentElement.style.setProperty('--header-height',header.getBoundingClientRect().height+'px');
syncHeaderHeight();
if(typeof ResizeObserver!=='undefined')new ResizeObserver(syncHeaderHeight).observe(header);
else window.addEventListener('resize',syncHeaderHeight);
const SAMPLE=`# 让公众号文章排版变得超级简单

工具越来越多，真正值得用的有多少？

与其把功能清单再讲一遍，不如从一个具体任务开始。**用真实结果，回答读者最关心的问题。**

## 01 从真实问题开始

最近，我试着让 AI 整理一份杂乱的工作资料：会议记录、产品文档，还有几张表格。

目标很简单：把散落的信息，变成一份能直接使用的行动清单。

> 好的测评，不只告诉你工具有什么，更要告诉你它能解决什么。

## 02 用案例说话

### 案例一：把长文变成清单

先给工具一份原始材料，再要求它提取任务、负责人和时间。检查的重点不是写得多漂亮，而是有没有遗漏。

- **看准确性**：关键数字和结论有没有保留？
- **看实用性**：拿到结果后，还需要多少手动调整？
- **看边界**：哪些内容仍然需要自己核对？

### 案例二：把内容排成文章

同一份 Markdown，换一种风格，就能拥有不同的阅读节奏。标题、引用和留白各司其职，让重点更容易被看见。

| 检查项 | 我会怎么做 |
| --- | --- |
| 内容保真 | 对照原文，核对数字和链接 |
| 手机阅读 | 检查标题层级和段落留白 |
| 图片显示 | 粘贴到公众号后逐张核验 |

## 03 让经验可以复用

把常用的文章结构保存下来，下一次就能少花一点时间在重复操作上。

1. 先写清楚这次要解决的问题。
2. 选两三个有代表性的真实案例。
3. 记录效果，也记录需要调整的地方。

---

**让工具服务内容，让内容服务读者。**

你可以直接修改左侧原稿，试试右侧不同的排版风格。

参考工具：[示例链接](https://example.com/)
`;
const THEMES={warm:{accent:'#a05e42',leading:1.9,spacing:18,font:16,padx:0},guide:{accent:'#2563eb',leading:1.85,spacing:16,font:16,padx:0},minimal:{accent:'#333333',leading:1.8,spacing:14,font:16,padx:0},mist:{accent:'#4a7c9b',leading:1.8,spacing:18,font:16,padx:0},forest:{accent:'#4f7a68',leading:1.85,spacing:17,font:16,padx:0},terracotta:{accent:'#c2643f',leading:1.9,spacing:18,font:16,padx:0},press:{accent:'#1a1a18',leading:1.8,spacing:16,font:16,padx:0},ink:{accent:'#b23a2e',leading:1.85,spacing:18,font:16,padx:0},emerald:{accent:'#059669',leading:1.9,spacing:18,font:16,padx:0},redwhite:{accent:'#dc2626',leading:1.85,spacing:18,font:16,padx:0},graphite:{accent:'#52525b',leading:1.95,spacing:22,font:16,padx:0},zen:{accent:'#4a5d52',leading:2.05,spacing:24,font:16,padx:0},ticket:{accent:'#059669',leading:1.8,spacing:16,font:16,padx:0},olive:{accent:'#ed7b2f',leading:1.9,spacing:19,font:16,padx:0},lime:{accent:'#65a30d',leading:1.85,spacing:16,font:16,padx:0},nocturne:{accent:'#1e3a5f',leading:1.95,spacing:20,font:16,padx:0}};
const GRID_IMG='linear-gradient(rgba(15,23,42,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(15,23,42,.035) 1px,transparent 1px)';
const GRID_INDENT=8;
// 网格外框固定：始终 1px，不随格子大小变化；#fafafb 比网线（白底约 #f7f7f8）再浅一档，避免看起来更重
const GRID_FRAME='1px solid #fafafb';
// 仅作用于工具内预览页的内边距（让画布边框与文字之间有呼吸感），不影响复制到公众号的输出
const PREVIEW_GRID_PAD='14px 10px 18px';
function isPatternBackground(style){return ['grid','dots','lines','vertical'].includes(style);}
function backgroundSpec(style,size){
  const s=Math.max(8,Number(size)||24);
  if(style==='grid')return {color:'#ffffff',image:GRID_IMG,size:s+'px '+s+'px',border:GRID_FRAME};
  if(style==='dots')return {color:'#ffffff',image:'radial-gradient(circle, rgba(15,23,42,.14) 1px, transparent 1.2px)',size:s+'px '+s+'px',border:GRID_FRAME};
  if(style==='lines')return {color:'#ffffff',image:'repeating-linear-gradient(0deg, rgba(15,23,42,.07) 0px, rgba(15,23,42,.07) 1px, transparent 1px, transparent '+s+'px)',size:'auto',border:GRID_FRAME};
  if(style==='vertical')return {color:'#ffffff',image:'repeating-linear-gradient(90deg, rgba(15,23,42,.07) 0px, rgba(15,23,42,.07) 1px, transparent 1px, transparent '+s+'px)',size:'auto',border:GRID_FRAME};
  if(style==='paper')return {color:'#fffdf9',image:'radial-gradient(circle at 18% 22%, rgba(160,140,100,.055), transparent 42%),radial-gradient(circle at 82% 72%, rgba(160,140,100,.045), transparent 48%)',size:'cover',border:'1px solid #f3ede2'};
  if(style==='warm')return {color:'#fffdf9',image:'linear-gradient(180deg, #fffdf9 0%, #fbf4e9 100%)',size:'auto',border:'1px solid #f3ece1'};
  if(style==='mist')return {color:'#ffffff',image:'linear-gradient(180deg, #ffffff 0%, #f2f8fb 100%)',size:'auto',border:'1px solid #e8f0f5'};
  return null;
}
const KEY='zean-typeset-v1'; let theme='warm',issues=[],toastTimer,saveTimer;
function notify(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4000);}
const srcHistory={list:[],at:-1,timer:null};
function srcSyncButtons(){$('undo').disabled=srcHistory.at<=0;$('redo').disabled=srcHistory.at>=srcHistory.list.length-1;}
function srcResetHistory(){const s=$('source');srcHistory.list=[{v:s.value,s:0,e:0}];srcHistory.at=0;if(srcHistory.timer){clearTimeout(srcHistory.timer);srcHistory.timer=null;}srcSyncButtons();}
function srcCommitHistory(){const s=$('source');const cur=s.value;const top=srcHistory.list[srcHistory.at];if(top&&top.v===cur)return;srcHistory.list=srcHistory.list.slice(0,srcHistory.at+1);srcHistory.list.push({v:cur,s:s.selectionStart,e:s.selectionEnd});if(srcHistory.list.length>160)srcHistory.list.shift();srcHistory.at=srcHistory.list.length-1;srcSyncButtons();}
function srcFlushHistory(){if(srcHistory.timer){clearTimeout(srcHistory.timer);srcHistory.timer=null;srcCommitHistory();}}
function srcApplyHistory(at){const s=$('source');const snap=srcHistory.list[at];if(!snap)return;s.value=snap.v;s.focus();try{s.setSelectionRange(snap.s,snap.e);}catch{s.setSelectionRange(snap.v.length,snap.v.length);}srcHistory.at=at;srcSyncButtons();render();save();}
function srcUndo(){srcFlushHistory();if(srcHistory.at>0)srcApplyHistory(srcHistory.at-1);}
function srcRedo(){srcFlushHistory();if(srcHistory.at<srcHistory.list.length-1)srcApplyHistory(srcHistory.at+1);}
function config(){return {gallery:$('gallery').checked,theme,headingStyle:$('headingstyle').value,font:Number($('font').value),leading:Number($('leading').value),spacing:Number($('spacing').value),padx:Number($('padx').value),accent:$('accent').value,footnotes:$('footnotes').checked,showtitle:$('showtitle').checked,imgborder:$('imgborder').checked,brandtoggle:$('brandtoggle').checked,gridbg:$('bgstyle').value!=='none',bgstyle:$('bgstyle').value,gridsize:Number($('gridsize').value),width:$('width').value,labels:$('labels').checked,imgcarousel:$('imgcarousel').value,imgproxy:$('imgproxy').value};}
function applyConfig(c){if(THEMES[c.theme])theme=c.theme;else c={...c,theme,...THEMES[theme]};if(HEADING_STYLES[c.headingStyle])$('headingstyle').value=c.headingStyle;for(const id of ['font','leading','spacing','padx','accent','gridsize','width','imgproxy','imgcarousel','bgstyle'])if(c[id]!=null)$(id).value=c[id];for(const id of ['footnotes','showtitle','imgborder','brandtoggle','gridbg','gallery','labels'])if(typeof c[id]==='boolean')$(id).checked=c[id];const bgSel=$('bgstyle');if(c.bgstyle==null&&typeof c.gridbg==='boolean')bgSel.value=c.gridbg?'grid':'none';else if(!['none','grid','dots','lines','vertical','paper','warm','mist'].includes(bgSel.value))bgSel.value='none';$('gridbg').checked=bgSel.value!=='none';document.querySelectorAll('[data-theme]').forEach(el=>el.classList.toggle('active',el.dataset.theme===theme));}
function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({markdown:$('source').value,title:$('title').value,bio:$('bio').value,config:config()}));$('saved').textContent='已保存到当前浏览器';}catch{$('saved').textContent='保存失败，请导出备份';notify('本机保存失败，请导出文章备份');}},300);}
const ALLOWED=new Set(['SPAN','B','I','U','MARK','FONT','H1','H2','H3','H4','H5','H6','P','BR','STRONG','EM','S','DEL','BLOCKQUOTE','UL','OL','LI','A','IMG','PRE','CODE','HR','TABLE','THEAD','TBODY','TR','TH','TD','VIDEO','SOURCE']);
function safeUrl(url,image=false){try{const u=new URL(url,location.href);if(u.username||u.password)return false;return ['https:','http:'].includes(u.protocol)||(image&&u.protocol==='blob:');}catch{return false;}}
function sanitize(html){const template=document.createElement('template');template.innerHTML=html;for(const node of [...template.content.querySelectorAll('*')]){if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','INPUT','SVG','MATH'].includes(node.tagName)){node.remove();continue;}if(!ALLOWED.has(node.tagName)){node.replaceWith(...node.childNodes);continue;}const originalStyle=readOriginalStyles(node);const attrs={};for(const key of ['href','src','alt','title','start','data-source-start','data-source-end'])if(node.hasAttribute(key))attrs[key]=node.getAttribute(key);for(const a of [...node.attributes])node.removeAttribute(a.name);Object.assign(node.style,originalStyle);for(const key of ['data-source-start','data-source-end'])if(/^\d+$/.test(attrs[key]||''))node.setAttribute(key,attrs[key]);if(node.tagName==='A'&&attrs.href&&safeUrl(attrs.href))node.setAttribute('href',attrs.href);if(['VIDEO','SOURCE'].includes(node.tagName)){if(attrs.src&&safeUrl(attrs.src))node.setAttribute('src',attrs.src);if(node.tagName==='VIDEO'){node.controls=true;node.setAttribute('playsinline','');node.setAttribute('preload','metadata');}}if(['IMG','VIDEO'].includes(node.tagName)&&attrs.title)node.setAttribute('title',attrs.title);if(node.tagName==='IMG'){if(attrs.src&&(safeUrl(attrs.src,true)||/^data:image\//i.test(attrs.src)))node.setAttribute('src',attrs.src);node.setAttribute('alt',attrs.alt||'文章配图');node.setAttribute('referrerpolicy','no-referrer');}if(node.tagName==='OL'&&/^\d+$/.test(attrs.start||''))node.setAttribute('start',attrs.start);}return template.content;}
function styleNode(node,style){Object.assign(node.style,style);}
/* 公众号 / CSDN 的图片「转存」都是平台服务端去拉原图。
   能拉到的前提：公网可访问 + 源站不设防盗链。
   这里按域名分级，把「必然失败」和「高风险」提前告诉作者，而不是等他粘贴后才发现裂图。 */
let imageAuditMap=new Map();
function imageAudit(raw){
  const src=(raw||'').trim();
  if(!src)return{level:'error',label:'缺少图片地址',advice:'请在原稿里补上图片链接'};
  if(/^blob:/i.test(src))return{level:'error',label:'blob 临时地址',advice:'这种地址只在当前浏览器有效，粘贴后必然裂图，请先上传到图床或公众号素材库'};
  if(/^data:/i.test(src))return{level:'error',label:'base64 内联图片',advice:'公众号不接受 data URI 图片，请上传为网络图片'};
  if(/^file:/i.test(src))return{level:'error',label:'本地文件路径',advice:'平台无法读取你电脑上的文件，请上传为网络图片'};
  if(!/^https?:\/\//i.test(src))return{level:'error',label:'相对路径或本地路径',advice:'请改用完整的 https 图片地址'};
  let host='';
  try{host=new URL(src).hostname.toLowerCase();}catch{return{level:'error',label:'地址无法解析',advice:'请检查图片链接是否完整'};}
  if(/^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[?::1\]?)$/i.test(host))return{level:'error',host,label:'本机地址图片',advice:'这是你电脑上的地址，平台服务器读不到，粘贴后就是裂图。请先导出图片，再到平台后台上传'};
  if(/(^|\.)(qpic\.cn|qlogo\.cn)$/.test(host)||/^mmbiz\./.test(host))return{level:'ok',host,label:'微信图床',advice:''};
  if(/(^|\.)(feishucdn\.com|feishu\.cn|larksuitecdn\.com|larksuite\.com)$/.test(host))return{level:'warn',host,label:'飞书图床',advice:'飞书图片需要登录态和防盗链校验，微信拉不到，转存会失败。建议先另存本地，在公众号后台「图片」重新上传'};
  if(/(^|\.)(toutiaoimg\.com|byteimg\.com|pstatp\.com|snssdk\.com|ixigua\.com|douyinpic\.com|zhimg\.com|csdnimg\.cn|juejin\.cn|sinaimg\.cn|hdslb\.com|weibo\.com|bilibili\.com)$/.test(host))return{level:'warn',host,label:'平台图床（有防盗链）',advice:'知乎 / 头条 / 微博 / B 站 / CSDN / 掘金系图床普遍设防盗链，平台服务端拉不到，建议改用公众号素材库或可直链的公开图床'};
  if(/(^|\.)(githubusercontent\.com|github\.com|jsdelivr\.net|raw\.githubusercontent\.com)$/.test(host))return{level:'warn',host,label:'GitHub / jsDelivr',advice:'国内访问不稳定，微信可能超时拉不到；粘贴后请核验图片是否显示'};
  return{level:'warn',host,label:'外部图床',advice:'微信服务端需要能直连下载且不被防盗链拦截，粘贴后请逐张核验'};
}
function auditImage(raw){
  const a=imageAudit(raw),key=a.level+'|'+(a.host||a.label);
  const rec=imageAuditMap.get(key)||{level:a.level,host:a.host||'',label:a.label,advice:a.advice,count:0,src:raw};
  rec.count++;imageAuditMap.set(key,rec);
}
function flushImageIssues(){
  for(const rec of imageAuditMap.values()){
    if(rec.level==='ok')continue;
    const where=rec.host?'（'+rec.host+'）':'';
    if(rec.level==='error')issues.push(rec.count+' 张图片'+rec.label+where+'：'+rec.advice);
    else issues.push(rec.count+' 张图片来自'+rec.label+where+'，公众号 / CSDN 转存大概率失败：'+rec.advice);
  }
}
function collectImageSrcs(){const out=[];for(const img of $('article').querySelectorAll('img')){const src=(img.getAttribute('src')||'').trim();if(src&&!out.includes(src))out.push(src);}return out;}
function themeH3Style(c,size){
 if(theme==='emerald')return {fontSize:size+'px',margin:'28px 0 14px',color:'#065f46',borderLeft:'3px solid #059669',paddingLeft:'9px'};
 if(theme==='redwhite')return {fontSize:size+'px',margin:'28px 0 14px',color:'#7f1d1d',borderLeft:'3px solid #dc2626',paddingLeft:'9px'};
 if(theme==='graphite')return {fontSize:size+'px',margin:'30px 0 14px',color:'#27272a',paddingBottom:'5px',borderBottom:'1px solid #d4d4d8',letterSpacing:'.01em'};
 if(theme==='zen')return {fontSize:size+'px',margin:'32px 0 16px',color:'#2b2b2b',fontFamily:'Georgia,Songti SC,SimSun,serif',fontWeight:'600',letterSpacing:'.03em'};
 if(theme==='ticket')return {fontSize:size+'px',margin:'28px 0 14px',color:'#065f46',padding:'6px 10px',border:'1px solid #a7f3d0',borderRadius:'2px',fontWeight:'800',...(c.gridbg?{}:{backgroundColor:'#f0fdf4'})};
 if(theme==='olive')return {fontSize:size+'px',margin:'28px 0 14px',color:'#23251d',fontWeight:'700',paddingBottom:'5px',borderBottom:'1px solid #d8d9d1'};
 if(theme==='lime')return {fontSize:size+'px',margin:'28px 0 14px',color:'#3f6212',borderLeft:'3px solid #84cc16',paddingLeft:'9px'};
 if(theme==='nocturne')return {fontSize:size+'px',margin:'30px 0 15px',color:'#1e3a5f',borderLeft:'3px solid #c8a45c',paddingLeft:'10px',fontWeight:'700'};
 return {fontSize:size+'px',marginTop:'22px'};
}
function themeH2Style(c,size){
 const a=c.accent;
 if(theme==='guide')return {fontSize:size+'px',color:a,padding:'10px 13px',borderRadius:'4px',...(c.gridbg?{}:{backgroundColor:tint(a,'0d')})};
 if(theme==='minimal')return {fontSize:size+'px',paddingBottom:'10px',borderBottom:'1px solid #e5e5e5'};
 if(theme==='mist')return {fontSize:size+'px',color:'#3d6a8a',paddingBottom:'10px',borderBottom:'1px dashed rgba(74,124,155,0.3)'};
 if(theme==='forest')return {fontSize:size+'px',color:'#3e5d50',padding:'9px 13px',borderLeft:'4px solid '+a,borderRadius:'3px',...(c.gridbg?{}:{backgroundColor:tint(a,'08')})};
 if(theme==='terracotta')return {fontSize:size+'px',color:'#ffffff',padding:'9px 14px',borderRadius:'3px',backgroundColor:a};
 if(theme==='press')return {fontSize:size+'px',fontFamily:'Georgia,Songti SC,SimSun,serif',letterSpacing:'.5px',textAlign:'center',padding:'10px 0',borderTop:'2px solid #1a1a18',borderBottom:'1px solid #1a1a18'};
 if(theme==='ink')return {fontSize:size+'px',fontFamily:'Georgia,Songti SC,SimSun,serif',color:'#1f1d1a',letterSpacing:'.5px',paddingBottom:'10px',borderBottom:'3px double #b23a2e'};
 if(theme==='emerald')return {fontSize:size+'px',margin:'30px 0 18px',color:'#065f46',padding:'10px 14px',borderLeft:'4px solid #059669',borderBottom:'2px solid #a7f3d0',borderRadius:'4px',...(c.gridbg?{}:{backgroundColor:'#ecfdf5'})};
 if(theme==='redwhite')return {fontSize:size+'px',margin:'30px 0 17px',color:'#991b1b',padding:'9px 13px',borderLeft:'4px solid #dc2626',borderBottom:'1px solid #fecaca',borderRadius:'3px',...(c.gridbg?{}:{backgroundColor:'#fef2f2'})};
 if(theme==='graphite')return {fontSize:size+'px',margin:'42px 0 20px',color:'#27272a',padding:'14px 0 10px',borderTop:'1px solid #e4e4e7',borderBottom:'1px solid #d4d4d8',letterSpacing:'.02em'};
 if(theme==='zen')return {fontSize:size+'px',margin:'48px 0 22px',color:'#2b2b2b',fontFamily:'Georgia,Songti SC,SimSun,serif',fontWeight:'600',letterSpacing:'.06em',textAlign:'center',padding:'2px 0 16px',borderBottom:'1px solid #e8e8e8'};
 if(theme==='ticket')return {fontSize:size+'px',margin:'30px 0 18px',color:'#1a1a1a',padding:'11px 14px',border:'1px solid #059669',borderLeft:'5px solid #059669',borderRadius:'2px',boxShadow:'4px 4px 0 rgba(5,150,105,.14)',letterSpacing:'.02em',...(c.gridbg?{}:{backgroundColor:'#f0fdf4'})};
 if(theme==='olive')return {fontSize:size+'px',margin:'32px 0 18px',color:'#23251d',padding:'10px 13px',borderLeft:'4px solid #ed7b2f',borderBottom:'1px solid #d8d9d1',borderRadius:'0',...(c.gridbg?{}:{backgroundColor:'#eeefe9'})};
 if(theme==='lime')return {fontSize:size+'px',margin:'30px 0 18px',color:'#3f6212',padding:'10px 14px',borderLeft:'4px solid #84cc16',borderBottom:'2px solid #d9f99d',borderRadius:'6px',...(c.gridbg?{}:{backgroundColor:'#f7fee7'})};
 if(theme==='nocturne')return {fontSize:size+'px',margin:'34px 0 20px',color:'#f8f4e8',padding:'11px 15px',backgroundColor:'#1e3a5f',borderBottom:'2px solid #c8a45c',borderRadius:'3px',letterSpacing:'.02em'};
 return {fontSize:size+'px',color:a,paddingBottom:'9px',borderBottom:'1px solid '+a+'33'};
}
function themeStrongStyle(c){
 if(theme==='mist')return {color:'#3a4150',fontWeight:'700',background:'linear-gradient(transparent 50%, rgba(255,214,102,0.55) 50%)'};
 if(theme==='press')return {color:'#1a1a18',fontWeight:'700',borderBottom:'1px solid #1a1a18'};
 if(theme==='emerald')return {color:'#047857',fontWeight:'700',background:'linear-gradient(transparent 55%, #fef3c7 55%)'};
 if(theme==='redwhite')return {color:'#b91c1c',fontWeight:'700',borderBottom:'2px solid #fecaca'};
 if(theme==='graphite')return {color:'#27272a',fontWeight:'600',borderBottom:'2px solid #52525b'};
 if(theme==='zen')return {color:'#2b2b2b',fontWeight:'500',borderBottom:'1.5px solid #b5c8bc'};
 if(theme==='ticket')return {color:'#065f46',fontWeight:'700',borderBottom:'2px solid #a7f3d0'};
 if(theme==='olive')return {color:'#23251d',fontWeight:'600',borderBottom:'2px solid #ed7b2f'};
 if(theme==='lime')return {color:'#3f6212',fontWeight:'700',background:'linear-gradient(transparent 55%, #ecfccb 55%)'};
 if(theme==='nocturne')return {color:'#1e3a5f',fontWeight:'700',borderBottom:'2px solid #c8a45c'};
 return {color:c.accent,fontWeight:'700'};
}
function themeQuoteStyle(c){
 const f=c.font-1+'px';
 if(theme==='mist')return {margin:'0 0 18px',padding:'14px 18px',backgroundColor:'#e8f0f8',borderLeft:'5px solid #4a7c9b',borderRadius:'6px',boxShadow:'inset 0 0 12px rgba(0,0,0,0.04)',color:'#3a4150',fontSize:f};
 if(theme==='forest')return {margin:'20px 0',padding:'13px 16px',backgroundColor:tint(c.accent,'0a'),borderLeft:'4px solid '+c.accent,borderRadius:'4px',color:'#5a6a60',fontSize:f};
 if(theme==='terracotta')return {margin:'20px 0',padding:'14px 17px',backgroundColor:'#fbf1eb',borderLeft:'3px solid '+c.accent,borderRadius:'8px',color:'#7a6258',fontSize:f};
 if(theme==='press')return {margin:'22px 0',padding:'12px 8px',backgroundColor:'transparent',borderTop:'1px solid #1a1a18',borderBottom:'1px solid #1a1a18',color:'#3a3a36',fontFamily:'Georgia,Songti SC,SimSun,serif',fontStyle:'italic',textAlign:'center',fontSize:f};
 if(theme==='ink')return {margin:'20px 0',padding:'13px 16px',backgroundColor:'#fbf4f2',borderLeft:'4px solid #b23a2e',borderRadius:'2px',color:'#5a4a46',fontFamily:'Georgia,Songti SC,SimSun,serif',fontSize:f};
 if(theme==='emerald')return {margin:'20px 0',padding:'14px 16px',backgroundColor:'#f0fdf4',border:'1px solid #bbf7d0',borderLeft:'4px solid #059669',borderRadius:'8px',color:'#36524a',fontSize:f};
 if(theme==='redwhite')return {margin:'20px 0',padding:'14px 17px',backgroundColor:'#fef2f2',borderLeft:'3px solid #dc2626',borderRadius:'4px',color:'#5f3a3a',fontSize:f};
 if(theme==='graphite')return {margin:'24px 0',padding:'14px 6px',backgroundColor:'transparent',borderTop:'1px solid #d4d4d8',borderBottom:'1px solid #d4d4d8',color:'#3f3f46',textAlign:'center',fontSize:f};
 if(theme==='zen')return {margin:'28px 0',padding:'18px 8px',backgroundColor:'transparent',borderTop:'1px solid #e8e8e8',borderBottom:'1px solid #e8e8e8',color:'#4a5d52',fontFamily:'Georgia,Songti SC,SimSun,serif',fontStyle:'normal',textAlign:'center',fontSize:(Number(c.font)+1)+'px'};
 if(theme==='ticket')return {margin:'20px 0',padding:'14px 16px',backgroundColor:'#fffef8',border:'1px dashed #059669',boxShadow:'4px 4px 0 #d1fae5',borderRadius:'3px',color:'#36524a',fontSize:f};
 if(theme==='olive')return {margin:'20px 0',padding:'14px 16px',backgroundColor:'#f8f8f2',borderLeft:'4px solid #ed7b2f',borderRadius:'0',color:'#4d4f46',fontSize:f};
 if(theme==='lime')return {margin:'20px 0',padding:'14px 16px',backgroundColor:'#f7fee7',border:'1px solid #d9f99d',borderLeft:'4px solid #84cc16',borderRadius:'8px',color:'#4d5f2a',fontSize:f};
 if(theme==='nocturne')return {margin:'22px 0',padding:'15px 18px',backgroundColor:'#1e3a5f',borderLeft:'4px solid #c8a45c',borderRadius:'4px',color:'#f5f0e3',fontSize:f};
 return {margin:'22px 0',padding:'15px 17px 1px',backgroundColor:tint(c.accent,'0a'),borderLeft:'3px solid '+c.accent+'88',color:'#7b708d',fontSize:f};
}
function applyAlignMarkers(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_COMMENT);const comments=[];while(walker.nextNode())comments.push(walker.currentNode);
 for(const comment of comments){const match=/^\s*align\s*:\s*(center|right|justify)\s*$/i.exec(comment.data||comment.nodeValue||'');if(match){const next=comment.nextElementSibling;if(next)styleNode(next,{textAlign:match[1].toLowerCase()});}comment.remove();}
}
function render(){const c=config();
for(const specimen of document.querySelectorAll('[data-specimen]')){if(specimen.dataset.accent===c.accent+(c.labels?'-1':'-0'))continue;const h=document.createElement('h2');h.textContent=specimen.dataset.title;applyHeadingStyle(h,specimen.dataset.specimen,c.accent,1,c.gridbg,c.labels,Math.min(c.font,15));if(specimen.dataset.specimen!=='sticker')h.style.width='100%';specimen.replaceChildren(h);specimen.dataset.accent=c.accent+(c.labels?'-1':'-0');}
issues=[];imageAuditMap=new Map();const root=$('article');root.replaceChildren(sanitize(parseMapped($('source').value)));if(!c.showtitle)root.querySelector('h1')?.remove();const originalStyles=new Map([...root.querySelectorAll('*')].map(node=>[node,readOriginalStyles(node)]));styleNode(root,{fontFamily:'-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif',fontSize:c.font+'px',lineHeight:String(c.leading),color:'#37333f',wordBreak:'break-word'});
let chapter=0;const H1S=c.font+6,H2S=c.font+3,H3S=c.font+1;for(const node of root.querySelectorAll('*')){const t=node.tagName;const base={};if(/^H[1-6]$/.test(t)){styleNode(node,{fontWeight:'700',lineHeight:'1.5',margin:'28px 0 16px',color:'#282330'});if(t==='H1'){styleNode(node,{fontSize:H1S+'px',margin:'0 0 22px',letterSpacing:'-.5px'});if(theme==='press'||theme==='ink'||theme==='forest'||theme==='zen'||theme==='nocturne')styleNode(node,{fontFamily:'Georgia,Songti SC,SimSun,serif',letterSpacing:'0'});}else if(t==='H2'){chapter++;const styles=themeH2Style(c,H2S);styleNode(node,styles);}else styleNode(node,themeH3Style(c,H3S));}else if(t==='P'){const innerImgs=[...node.querySelectorAll('img')];if(innerImgs.length>=2&&!node.textContent.replace(/\s/g,'')){node.setAttribute('data-side-by-side','1');styleNode(node,{margin:'0 0 '+c.spacing+'px',textAlign:'center',fontSize:'0',lineHeight:'0'});}else styleNode(node,{margin:'0 0 '+c.spacing+'px'});}else if(t==='STRONG')styleNode(node,themeStrongStyle(c));else if(t==='BLOCKQUOTE')styleNode(node,themeQuoteStyle(c));else if(t==='UL'||t==='OL')styleNode(node,{paddingLeft:'24px',margin:'0 0 '+c.spacing+'px'});else if(t==='LI')styleNode(node,{margin:'7px 0',paddingLeft:'2px'});else if(t==='A')styleNode(node,{color:c.accent,textDecoration:'none',borderBottom:'1px solid '+c.accent+'55'});else if(t==='IMG'){const side=node.parentElement?.hasAttribute('data-side-by-side');const imgStyle=side?{display:'inline-block',width:'48%',maxWidth:'48%',height:'auto',verticalAlign:'top',margin:'0 1% 10px',borderRadius:'4px',boxSizing:'border-box'}:{maxWidth:'100%',height:'auto',display:'block',margin:'18px auto',borderRadius:'4px',boxSizing:'border-box'};if(c.imgborder){imgStyle.border='1px solid #d8e0ea';imgStyle.borderRadius='6px';imgStyle.boxShadow='0 2px 12px rgba(61,106,138,0.10)';}styleNode(node,imgStyle);auditImage(node.getAttribute('src'));node.addEventListener('error',()=>{node.style.minHeight='60px';node.style.background='#fff1f0';node.style.border='1px dashed #edaaa6';},{once:true});}else if(t==='HR')styleNode(node,{border:'0',borderTop:'1px solid #e8e4ef',margin:'28px 0'});else if(t==='TABLE'){styleNode(node,{width:'100%',borderCollapse:'collapse',fontSize:'13px',margin:'20px 0',tableLayout:'fixed'});if(node.querySelectorAll('thead th').length>3)issues.push('表格超过三列，请在手机预览中检查阅读效果。');}else if(t==='TH'||t==='TD')styleNode(node,{border:'1px solid #e4dfed',padding:'9px 8px',textAlign:'left',wordBreak:'break-word',backgroundColor:t==='TH'?tint(c.accent,'0a'):'#ffffff',color:t==='TH'?c.accent:'#615a6f'});else if(t==='PRE'){
    const doc=node.ownerDocument;
    // 壳用 div 而不是 section：飞书云文档 / CSDN / 知乎的粘贴解析只认 div 这个通用块容器，
    // 遇到 section 会当成无法识别的语义结构整块丢弃，导致代码块「没展示出来」。
    const card=doc.createElement('div');
    card.setAttribute('data-code-card','1');
    const bar=doc.createElement('div');
    // 微信 / CSDN 编辑器会过滤掉没有文字内容的空 <span>，圆点会整排消失。
    // 塞一个不换行空格占位，再用 font-size:0 把字符本身压掉，只留 12px 背板圆。
    for(const dotColor of ['#ff5f57','#febc2e','#28c840']){
      const dot=doc.createElement('span');
      dot.textContent='\u00A0';
      styleNode(dot,{display:'inline-block',width:'12px',height:'12px',borderRadius:'50%',backgroundColor:dotColor,marginRight:'7px',fontSize:'0',lineHeight:'0',verticalAlign:'top'});
      bar.append(dot);
    }
    // 不用 flex：微信编辑器对 flex 支持不稳，inline-block 横排最保险
    styleNode(bar,{margin:'0 0 13px',height:'12px',lineHeight:'0',fontSize:'0'});
    styleNode(card,{margin:'20px 0',backgroundColor:'#1e1e26',borderRadius:'12px',padding:'15px 16px 13px'});
    styleNode(node,{backgroundColor:'transparent',color:'#d9d9e6',fontFamily:'ui-monospace,SFMono-Regular,Consolas,Menlo,monospace',fontSize:'13px',whiteSpace:'pre-wrap',overflowWrap:'anywhere',lineHeight:'1.75',margin:'0',maxHeight:'228px',overflowY:'auto'});
    node.replaceWith(card);
    card.append(bar,node);
    if(node.textContent.split('\n').some(line=>line.length>70))issues.push('代码含长行，请检查手机阅读时的折行。');
  }
  else if(t==='CODE'){if(node.parentElement&&node.parentElement.tagName==='PRE')styleNode(node,{backgroundColor:'transparent',padding:'0',borderRadius:'0'});else styleNode(node,{fontFamily:'ui-monospace,SFMono-Regular,Consolas,monospace',fontSize:'0.88em',backgroundColor:'#f2f0f7',padding:'2px 5px',borderRadius:'3px'});}}
let headingIndex=0;for(const heading of root.querySelectorAll('h1,h2,h3,h4,h5,h6')){if(heading.tagName==='H2')headingIndex++;applyHeadingStyle(heading,c.headingStyle,c.accent,headingIndex,c.gridbg,c.labels,c.font);}restoreOriginalStyles(root,originalStyles);applyAlignMarkers(root);const links=[...root.querySelectorAll('a[href]')];if(c.footnotes&&links.length){const references=[];for(const link of links){const href=link.getAttribute('href');if(href.startsWith('#'))continue;let index=references.indexOf(href);if(index<0){references.push(href);index=references.length-1;}const label=document.createElement('span');for(const key of ['color','backgroundColor','fontWeight','fontStyle','textDecorationLine'])if(link.style[key])label.style[key]=link.style[key];label.append(...link.childNodes,document.createTextNode(' ['+(index+1)+']'));link.replaceWith(label);}if(references.length){const section=document.createElement('section');styleNode(section,{borderTop:'1px solid #e8e4ef',marginTop:'28px',paddingTop:'15px',fontSize:'12px',color:'#9a90a7',lineHeight:'1.8'});const heading=document.createElement('p');heading.textContent='参考资料';heading.style.margin='0 0 8px';section.append(heading);references.forEach((url,i)=>{const p=document.createElement('p');p.textContent='['+(i+1)+'] '+url;styleNode(p,{margin:'0 0 8px',wordBreak:'break-all'});section.append(p);});root.append(section);}}else if(links.length)issues.push('正文含链接，公众号内是否可点击需要单独核验。');
decorateImages(root,{collapse:c.imgcarousel!=='off',captions:true,auto:c.imgcarousel==='auto',onCaption:()=>attachMediaEditor({root,source:$('source'),onSave:()=>{render();save();}})});if(c.imgcarousel==='auto')issues.push('自动轮播使用 SVG 动画，部分旧版本微信可能不播放；粘贴后请在手机预览里核对。');const multiGroups=[...root.querySelectorAll('[data-image-group]')].filter(g=>g.querySelectorAll('[data-image-slide]').length>1).length;const imgStatus=$('imggroups-status');if(imgStatus){const labels={swipe:'左右滑动',auto:'自动轮播',off:'竖排显示'};imgStatus.textContent=multiGroups?('已检测到 '+multiGroups+' 组多图 · 当前「'+(labels[c.imgcarousel]||'左右滑动')+'」'):'未检测到连续多图组：连续放 2 张以上图片后即可预览轮播效果';imgStatus.classList.toggle('has-groups',multiGroups>0);}
flushImageIssues();if(c.gridbg)issues.push('画布背景由 CSS 渐变/纹理实现，公众号编辑器可能过滤掉，粘贴后请在手机端核验；需要完全保真请用「导出排版 HTML」。');
if(root.querySelector('video'))issues.push('视频可在网页预览播放；复制到公众号后需在后台单独上传视频，备注文字会保留。');
const sig=$('signature');sig.removeAttribute('style');sig.innerHTML=c.brandtoggle?authorIntroHtml($('bio').value,c.accent):'';
const padX=(c.padx+(c.gridbg?GRID_INDENT:0))+'px';for(const el of [$('article'),sig]){el.style.paddingLeft=padX;el.style.paddingRight=padX;}const phone=document.querySelector('.phone-page');phone.style.width=c.width+'px';const bgSpec=c.gridbg?backgroundSpec(c.bgstyle,c.gridsize):null;if(bgSpec){phone.style.padding=PREVIEW_GRID_PAD;phone.style.backgroundColor=bgSpec.color;phone.style.backgroundImage=bgSpec.image;phone.style.backgroundSize=bgSpec.size;phone.style.backgroundOrigin='border-box';phone.style.border=bgSpec.border;}else{phone.style.padding='';phone.style.backgroundColor='';phone.style.backgroundImage='';phone.style.backgroundSize='';phone.style.backgroundOrigin='';phone.style.border='';}const bgPattern=isPatternBackground(c.bgstyle);$('gridsize').disabled=!bgPattern;$('gridsize-group').hidden=!bgPattern;for(const id of ['font','leading','spacing','padx','gridsize'])$(id+'value').textContent=c[id]+(id==='leading'?'':' px');const words=$('source').value.replace(/<!--[\s\S]*?-->/g,'').replace(/\s/g,'').length;$('wordcount').textContent=words.toLocaleString()+' 字 · 约 '+Math.max(1,Math.ceil(words/450))+' 分钟';$('issuesCount').textContent=new Set(issues).size;document.querySelectorAll('[data-heading-style]').forEach(button=>{const active=button.dataset.headingStyle===c.headingStyle;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});scrollLink?.refresh();}
function outputHtml(mode='expanded',forWechat=true){const c=config();const body=cleanArticleHtml(mode,forWechat);const brand=c.brandtoggle?$('signature').innerHTML:'';const bgSpec=c.gridbg?backgroundSpec(c.bgstyle,c.gridsize):null;const bg=bgSpec?';background-color:'+bgSpec.color+';background-image:'+bgSpec.image+';background-size:'+bgSpec.size+';background-origin:border-box;border:'+bgSpec.border+';box-sizing:border-box':'';const side=c.padx+(bgSpec?GRID_INDENT:0);const pad=bgSpec?'10px '+side+'px':'0 '+side+'px 0';return '<section style="padding:'+pad+';font-size:'+c.font+'px;line-height:'+c.leading+';overflow-wrap:anywhere'+bg+';">'+body+brand+'</section>';}
function download(text,ext,type){const blob=new Blob([text],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=($('title').value.trim()||'公众号文章').replace(/[\\/:*?"<>|]/g,'_')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function fetchImageBlob(src){
  if(/^data:/i.test(src))return fetch(src).then(res=>res.blob());
  // 先直连：同源 / 开了 CORS 的图床能直接拿到
  return fetch(src,{mode:'cors',referrerPolicy:'no-referrer',credentials:'omit'}).then(res=>{if(!res.ok)throw new Error('http '+res.status);return res.blob();}).catch(()=>fetch(IMAGE_PROXY+encodeURIComponent(src),{mode:'cors'}).then(res=>{if(!res.ok)throw new Error('proxy '+res.status);return res.blob();}));
}
async function exportAllImages(srcs){
  if(!srcs.length){notify('正文里没有图片');return;}
  notify('正在导出 '+srcs.length+' 张图片，浏览器若提示「下载多个文件」请点允许');
  let ok=0;const failed=[];
  for(let i=0;i<srcs.length;i++){
    const index=String(i+1).padStart(2,'0');
    try{
      const blob=await fetchImageBlob(srcs[i]);
      const type=((blob.type||'image/png').split('/')[1]||'png').replace('jpeg','jpg').replace('svg+xml','svg').split(';')[0];
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download='图'+index+'.'+type;a.click();
      setTimeout(()=>URL.revokeObjectURL(url),5000);
      ok++;
    }catch{failed.push(srcs[i]);}
    await new Promise(resolve=>setTimeout(resolve,320));
  }
  if(failed.length)notify('已导出 '+ok+' 张，'+failed.length+' 张读取失败，请用「复制图片地址清单」逐张另存');
  else notify('已导出 '+ok+' 张图片，文件名即正文顺序，按顺序拖进平台编辑器即可');
  return {ok,failed};
}
function checks(){const unique=[...new Set(issues)];$('reportbody').replaceChildren();const imgs=collectImageSrcs();const imgBtn=$('copyimgs');imgBtn.hidden=!imgs.length;imgBtn.textContent='复制图片地址清单（'+imgs.length+' 张）';imgBtn.onclick=()=>{const ok=copyPlainText(imgs.join('\n'));notify(ok?'已复制 '+imgs.length+' 个图片地址，逐张打开另存后再到平台后台上传':'复制失败，请手动选中地址复制');};
const expBtn=$('exportimgs');if(expBtn){expBtn.hidden=!imgs.length;expBtn.textContent='导出全部图片（'+imgs.length+' 张，按正文顺序编号）';expBtn.onclick=()=>exportAllImages(imgs);}
const mode=(config().imgproxy||'auto');const localImgs=imgs.filter(src=>{if(!/^https?:\/\//i.test(src))return true;try{return /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[?::1\]?)$/i.test(new URL(src).hostname);}catch{return true;}});
if(localImgs.length)unique.push(localImgs.length+' 张图片是本地 / 内联地址（base64、blob、相对路径或本机 127.0.0.1），平台服务器读不到，复制时会自动剔除、粘贴后不会显示。请先点「导出全部图片」按正文顺序导出，再在平台编辑器里逐张上传。');
if(imgs.length&&mode!=='off')unique.push('复制到公众号 / CSDN / 掘金时，外链图片会自动换成代理直链（wsrv.nl），用来绕过平台转存时的防盗链；如果平台提示图片异常，可在「排版设置」里改成「不改写」。');if(!unique.length){const p=document.createElement('p');p.textContent='未发现需要预先处理的项目。复制后，仍请在公众号手机预览中核对效果。';$('reportbody').append(p);}else{const ul=document.createElement('ul');unique.forEach(message=>{const li=document.createElement('li');li.textContent=message;ul.append(li);});$('reportbody').append(ul);}const note=document.createElement('p');note.textContent='此检查不等于公众号兼容性认证；内容没有自动上传或发布。';note.style.color='#9c92aa';note.style.fontSize='12px';$('reportbody').append(note);$('report').showModal();}
function selectTheme(name){if(!THEMES[name])throw new Error('不支持的主题');applyConfig({theme:name,...THEMES[name]});render();save();}
for(const id of ['source','headingstyle','font','leading','spacing','padx','accent','width','footnotes','showtitle','imgborder','brandtoggle','gridsize','bio','gallery','labels'])$(id).addEventListener('input',()=>{render();save();});$('title').addEventListener('input',save);$('bgstyle').addEventListener('change',()=>{render();save();});$('imgcarousel').addEventListener('change',()=>{render();save();const status=$('imggroups-status');if(!status||!status.classList.contains('has-groups')){notify('当前文章没有连续多图组：先连续放 2 张以上图片，再切换排布');return;}const preview=document.querySelector('.preview-scroll');const group=[...$('article').querySelectorAll('[data-image-group]')].find(g=>g.querySelectorAll('[data-image-slide]').length>1);if(group&&preview){const top=group.getBoundingClientRect().top-preview.getBoundingClientRect().top+preview.scrollTop;preview.scrollTo({top:Math.max(0,top-40),behavior:'smooth'});}});
$('imgproxy')?.addEventListener('change',save);
$('undo').addEventListener('click',srcUndo);
$('redo').addEventListener('click',srcRedo);
$('source').addEventListener('input',()=>{clearTimeout(srcHistory.timer);srcHistory.timer=setTimeout(()=>{srcHistory.timer=null;srcCommitHistory();},500);});
$('source').addEventListener('keydown',event=>{if(event.isComposing)return;if(!(event.ctrlKey||event.metaKey))return;const key=event.key.toLowerCase();if(key==='z'&&!event.shiftKey){event.preventDefault();srcUndo();}else if((key==='z'&&event.shiftKey)||key==='y'){event.preventDefault();srcRedo();}});
$('source').addEventListener('paste',event=>{const clipboard=event.clipboardData;if(!clipboard)return;const plain=clipboard.getData('text/plain'),html=clipboard.getData('text/html');if(!plain&&!html)return;try{const result=choosePaste(plain,html,document);event.preventDefault();const field=$('source');const replaceSample=field.value===SAMPLE||!field.value.trim();field.setRangeText(result.text,replaceSample?0:field.selectionStart,replaceSample?field.value.length:field.selectionEnd,'end');render();save();srcCommitHistory();notify(result.converted?'已保留粘贴内容的加粗、颜色与对齐，请核对预览':'Markdown 已粘贴并排版');}catch{notify('未能转换富文本，将粘贴纯文本；也可以导入 .md 文件');}});
$('normalize').addEventListener('click',()=>{const original=$('source').value;const normalized=normalizeMarkdown(original,{unwrap:true});if(original===normalized){notify('未发现可整理的 Markdown 标记。若格式已在复制时丢失，请从飞书重新复制或导入 .md 文件。');return;}$('source').value=normalized;render();save();srcCommitHistory();notify('已整理标题标记与外层 Markdown 包装，请核对预览');});
document.querySelectorAll('[data-theme]').forEach(el=>el.addEventListener('click',()=>selectTheme(el.dataset.theme)));$('reset').addEventListener('click',()=>{applyConfig(THEMES[theme]);$('headingstyle').value='splitlabel';$('gridbg').checked=false;$('bgstyle').value='none';$('imgcarousel').value='swipe';render();save();notify('已恢复当前主题的默认排版');});$('export').addEventListener('click',()=>download($('source').value,'md','text/markdown;charset=utf-8'));$('html').addEventListener('click',()=>download('<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>文章排版</title><body>'+outputHtml($('imgcarousel').value==='off'?'expanded':'horizontal',false)+'</body></html>','html','text/html;charset=utf-8'));
$('check').addEventListener('click',checks);$('close-report').addEventListener('click',()=>$('report').close());$('reportdone').addEventListener('click',()=>$('report').close());$('import').addEventListener('click',()=>$('file').click());$('file').addEventListener('change',async()=>{const file=$('file').files[0];if(!file)return;if(file.size>2*1024*1024){notify('请导入小于 2 MB 的 Markdown 或文本文件');return;}try{$('source').value=await file.text();$('title').value=file.name.replace(/\.(md|txt)$/i,'');render();save();srcCommitHistory();notify('文章已导入');}catch{notify('读取文件失败，请重试');}$('file').value='';});
$('sample').addEventListener('click',()=>{if($('source').value!==SAMPLE&&!confirm('载入示例会替换当前文章，请先导出需要保留的内容。继续吗？'))return;$('source').value=SAMPLE;$('title').value='让公众号文章排版变得超级简单';render();save();srcCommitHistory();notify('示例已载入');});
document.querySelectorAll('[data-insert]').forEach(button=>button.addEventListener('click',()=>{const t=$('source'),start=t.selectionStart,end=t.selectionEnd,selected=t.value.slice(start,end);const type=button.dataset.insert;const text={h2:'\n\n## '+(selected||'章节标题')+'\n\n',bold:'**'+(selected||'重点文字')+'**',italic:'*'+(selected||'斜体文字')+'*',underline:'<u>'+(selected||'下划线文字')+'</u>',strike:'~~'+(selected||'删除线文字')+'~~',code:'`'+(selected||'行内代码')+'`',quote:'\n\n> '+(selected||'引用内容')+'\n\n',list:'\n\n- '+(selected||'列表内容')+'\n',olist:'\n\n1. '+(selected||'列表内容')+'\n',task:'\n\n- ☐ '+(selected||'待办事项')+'\n',link:'['+(selected||'链接文字')+'](https://example.com)',image:'\n\n!['+(selected||'图片说明')+'](https://example.com/image.jpg)\n\n',video:'\n\n<video controls src="https://example.com/video.mp4"></video>\n\n',table:'\n\n| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |\n\n',codeblock:'\n\n```\n'+(selected||'代码块')+'\n```\n\n',line:'\n\n---\n\n'}[type];t.setRangeText(text,start,end,'end');t.focus();render();save();srcCommitHistory();}));
function buildSwipeCarouselHtml(urls){
  const n=urls.length;const slides=urls.map((u,i)=>'<section style="display:inline-block;width:100%;vertical-align:top;white-space:normal;scroll-snap-align:start;box-sizing:border-box;padding:0 2px;"><img src="'+u+'" style="display:block;width:100%;height:auto;border-radius:8px;" /><p style="display:block;text-align:center;font-size:12px;line-height:1.7;color:#91859d;margin:8px 0 0;letter-spacing:.5px;">‹ '+(i+1)+' / '+n+' ›</p></section>').join('');
  return '<section style="margin:18px 0;"><section style="overflow-x:auto;overflow-y:hidden;white-space:nowrap;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:0 0 6px;">'+slides+'</section></section>';
}
function carouselHeightForImages(imgs){
  let h=0;
  for(const img of imgs||[]){if(img&&img.naturalWidth&&img.naturalHeight)h=Math.max(h,677*img.naturalHeight/img.naturalWidth);}
  return h?Math.max(260,Math.min(560,Math.round(h))):380;
}
function buildAutoCarouselHtml(urls,height){
  return '<section style="margin:18px 0;">'+buildCarouselSvg(urls,{bg:'#f7f5f2',border:'#e3ddd3',height:height||380})+'<p style="text-align:center;font-size:12px;line-height:1.7;color:#91859d;margin:8px 0 0;letter-spacing:.5px;">自动轮播 · 共 '+urls.length+' 张</p></section>';
}
function galleryUrlsFor(group,c){
  return [...group.querySelectorAll('img')].map(img=>proxyImageUrl(img.getAttribute('src')||'','wechat',c.imgproxy)).filter(Boolean);
}
function replaceGalleryWithAuto(root,c){
  for(const group of [...root.querySelectorAll('[data-image-group]')]){
    const raw=[...group.querySelectorAll('img')].map(img=>img.getAttribute('src')||'').filter(Boolean);
    const urls=raw.map(u=>proxyImageUrl(u,'wechat',c.imgproxy)).filter(Boolean);
    if(urls.length<2)continue;
    const previewImgs=[...$('article').querySelectorAll('img')].filter(img=>raw.includes(img.getAttribute('src')));
    const holder=document.createElement('section');
    holder.innerHTML=buildAutoCarouselHtml(urls,carouselHeightForImages(previewImgs));
    group.replaceWith(holder.firstElementChild||holder);
  }
}
function applyAlignment(align){
 const t=$('source');const value=t.value;let start=t.selectionStart??value.length,end=t.selectionEnd??start;
 let s=start,e=end;
 const prev=value.lastIndexOf('\n\n',Math.max(0,s-1));s=prev<0?0:prev+2;
 const next=value.indexOf('\n\n',e);e=next<0?value.length:next;
 while(s<e&&value[s]==='\n')s++;
 while(e>s&&value[e-1]==='\n')e--;
 const before=value.slice(0,s);
 const markerBefore=before.match(/<!--\s*align\s*:\s*(?:left|center|right|justify)\s*-->\s*$/i);
 if(markerBefore)s-=markerBefore[0].length;
 let block=value.slice(s,e).replace(/<!--\s*align\s*:\s*(?:left|center|right|justify)\s*-->\s*\n?/gi,'');
 const parts=block.split(/\n{2,}/).map(part=>part.trim()).filter(Boolean);
 if(!parts.length){notify('把光标放在要调整对齐的段落后再试');return;}
 const replacement=parts.map(part=>align==='left'?part:'<!-- align:'+align+' -->\n\n'+part).join('\n\n');
 t.value=value.slice(0,s)+replacement+value.slice(e);
 const pos=s+replacement.length;t.focus();t.setSelectionRange(pos,pos);
 render();save();srcCommitHistory();
 const labels={left:'左对齐',center:'居中',right:'右对齐',justify:'两端对齐'};notify(labels[align]||'已调整对齐');
}
document.querySelectorAll('[data-align]').forEach(button=>button.addEventListener('click',()=>applyAlignment(button.dataset.align)));
function setBlockType(type){
 const t=$('source');const value=t.value;const start=t.selectionStart??0,end=t.selectionEnd??start;
 const lineStart=value.lastIndexOf('\n',start-1)+1;let lineEnd=value.indexOf('\n',end);if(lineEnd<0)lineEnd=value.length;
 const block=value.slice(lineStart,lineEnd);const prefix=type==='p'?'':'#'.repeat(Number(type.slice(1)))+' ';
 const updated=block.split('\n').map(line=>line.trim()?prefix+line.replace(/^\s{0,3}#{1,6}\s+/,''):line).join('\n');
 t.value=value.slice(0,lineStart)+updated+value.slice(lineEnd);const pos=lineStart+updated.length;t.focus();t.setSelectionRange(pos,pos);
 render();save();srcCommitHistory();syncBlockType();
}
function syncBlockType(){
 const t=$('source');const sel=$('blocktype');if(!t||!sel)return;
 const value=t.value;const pos=t.selectionStart??0;const start=value.lastIndexOf('\n',pos-1)+1;let end=value.indexOf('\n',pos);if(end<0)end=value.length;const line=value.slice(start,end);
 const match=line.match(/^\s{0,3}(#{1,6})\s/);sel.value=match?'h'+match[1].length:'p';
}
const blockSelect=$('blocktype');if(blockSelect)blockSelect.addEventListener('change',()=>setBlockType(blockSelect.value));
const sourceEl=$('source');['click','keyup','input'].forEach(ev=>sourceEl.addEventListener(ev,syncBlockType));
document.addEventListener('selectionchange',()=>{if(document.activeElement===sourceEl)syncBlockType();});
function wrapInlineStyle(style,placeholder){
 const t=$('source');const start=t.selectionStart??0,end=t.selectionEnd??start;const selected=t.value.slice(start,end)||placeholder;
 const text='<span style="'+style+'">'+selected+'</span>';t.setRangeText(text,start,end,'end');t.focus();render();save();srcCommitHistory();
}
$('textcolor')?.addEventListener('change',e=>wrapInlineStyle('color:'+e.target.value,'文字颜色'));
$('highlightcolor')?.addEventListener('change',e=>wrapInlineStyle('background-color:'+e.target.value,'高亮文字'));
$('clear-format')?.addEventListener('click',()=>{
 const t=$('source');const start=t.selectionStart??0,end=t.selectionEnd??start;if(start===end){notify('先选中要清除格式的文字');return;}
 let text=t.value.slice(start,end);text=text.replace(/<\/?(?:u|mark|span|strong|em|b|i|s|del)\b[^>]*>/gi,'').replace(/\*\*|__|~~|`+/g,'');
 t.setRangeText(text,start,end,'end');t.focus();render();save();srcCommitHistory();notify('已清除选中文字的格式');
});
syncBlockType();
const videoDialog=$('video-dialog'),videoUrl=$('video-url');
$('video-insert')?.addEventListener('click',()=>{videoUrl.value='';videoDialog.showModal();setTimeout(()=>videoUrl.focus(),30);});
$('video-close')?.addEventListener('click',()=>videoDialog.close());
$('video-cancel')?.addEventListener('click',()=>videoDialog.close());
$('video-save')?.addEventListener('click',()=>{
 const url=videoUrl.value.trim();
 if(!safeUrl(url)){notify('请输入 http(s) 开头的视频直链');return;}
 const t=$('source');const start=t.selectionStart??t.value.length,end=t.selectionEnd??start;
 const tag='<video controls src="'+url.replace(/"/g,'&quot;')+'"></video>';
 t.setRangeText('\n\n'+tag+'\n\n',start,end,'end');t.focus();
 videoDialog.close();videoUrl.value='';
 render();save();srcCommitHistory();notify('视频已插入；复制到公众号时会保留上传提示，请在公众号后台上传视频');
});
function platformPayload(target){
  const c=config();
  if(target==='wechat'){
    const box=document.createElement('div');
    const mode=c.imgcarousel==='swipe'?'horizontal':'expanded';
    box.innerHTML=outputHtml(mode,true);
    if(c.imgcarousel==='auto')replaceGalleryWithAuto(box,c);
    const stats=applyImageProxy(box,target,c.imgproxy);
    return {html:box.innerHTML,stats};
  }
  const box=document.createElement('div');
  box.innerHTML=cleanArticleHtml('expanded',false);
  const shell=box.querySelector('article');
  if(shell)shell.replaceWith(...shell.childNodes);
  preparePlatform(box,target);
  // 图片代理必须在平台清洗之后做：清样式的环节会过滤属性，先换 src 更稳
  const stats=applyImageProxy(box,target,c.imgproxy);
  let sig='';
  if(c.brandtoggle&&$('signature').innerHTML.trim()){
    const wrap=document.createElement('div');
    wrap.innerHTML=$('signature').innerHTML;
    preparePlatform(wrap,target);
    sig=wrap.innerHTML;
  }
  return {html:platformWrapper(target,c.font,c.leading)+box.innerHTML+sig+'</section>',stats};
}
function manualCopy(html,message){const dialog=document.createElement('dialog');dialog.className='manual-copy';const title=document.createElement('p');title.textContent=message;const body=document.createElement('div');body.innerHTML=html;const close=document.createElement('button');close.textContent='关闭';close.addEventListener('click',()=>dialog.close());dialog.append(title,body,close);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();const range=document.createRange();range.selectNodeContents(body);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}
function copyRichText(html,text){
  // 兜底路径：同步 execCommand。临时节点不能压成 1px 或 overflow:hidden，
  // Chrome 会把「选区不可见」判为拒绝复制；移出视口 + 接近透明的常规尺寸才可选。
  const tmp=document.createElement('div');
  tmp.setAttribute('contenteditable','true');
  tmp.style.cssText='position:fixed;top:0;left:-99999px;width:auto;height:auto;z-index:-1;opacity:0.01;pointer-events:none';
  tmp.innerHTML=html;
  document.body.appendChild(tmp);
  const selection=window.getSelection();
  const saved=selection&&selection.rangeCount?selection.getRangeAt(0).cloneRange():null;
  selection.removeAllRanges();
  const range=document.createRange();
  range.selectNodeContents(tmp);
  selection.addRange(range);
  let ok=false;
  const handler=event=>{event.preventDefault();try{event.clipboardData.setData('text/html',html);event.clipboardData.setData('text/plain',text);}catch{}};
  document.addEventListener('copy',handler,true);
  try{ok=document.execCommand('copy');}catch{ok=false;}
  document.removeEventListener('copy',handler,true);
  selection.removeAllRanges();
  if(saved){try{selection.addRange(saved);}catch{}}
  tmp.remove();
  return ok;
}
function copyPlainText(text){
  const area=document.createElement('textarea');
  area.value=text;
  area.style.cssText='position:fixed;top:0;left:-99999px;width:200px;height:60px;opacity:0.01;border:0;padding:0;resize:none';
  document.body.appendChild(area);
  let ok=false;
  const handler=event=>{event.preventDefault();try{event.clipboardData.setData('text/plain',text);}catch{}};
  document.addEventListener('copy',handler,true);
  try{area.focus();area.select();ok=document.execCommand('copy');}catch{ok=false;}
  document.removeEventListener('copy',handler,true);
  area.remove();
  return ok;
}
function fallbackMDTextarea(md){const dialog=document.createElement('dialog');dialog.className='manual-copy';const p=document.createElement('p');p.textContent='自动复制不可用，原文已选中，请按 Ctrl+C / ⌘C 复制。';const area=document.createElement('textarea');area.value=md;area.style.cssText='width:100%;height:320px;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.7;border:1px solid #e3e3ec;border-radius:8px;padding:10px';const close=document.createElement('button');close.textContent='关闭';close.addEventListener('click',()=>dialog.close());dialog.append(p,area,close);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();area.focus();area.select();}
function copyRichWrite(html,text,okMessage){
  // 主路径与原站一致：Clipboard API。这是实测能用的那条，不要换。
  let pending=null;
  try{if(navigator.clipboard&&navigator.clipboard.write&&typeof ClipboardItem==='function'){pending=navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);}}catch(error){pending=null;}
  if(pending){
    pending.then(()=>notify(okMessage)).catch(error=>{
      window.__copyFail='clipboard:'+String(error&&error.name||error);
      if(copyRichText(html,text))notify(okMessage);
      else manualCopy(html,'自动复制不可用（'+window.__copyFail+'）。正文已选中，请按 Ctrl+C / ⌘C 复制；图片已全部展开。');
    });
    return;
  }
  if(copyRichText(html,text)){notify(okMessage);return;}
  manualCopy(html,'自动复制不可用（execCommand 被拒）。正文已选中，请按 Ctrl+C / ⌘C 复制；图片已全部展开。');
}
function copyPlainWrite(text,okMessage,fallback){
  let pending=null;
  try{if(navigator.clipboard&&navigator.clipboard.writeText)pending=navigator.clipboard.writeText(text);}catch(error){pending=null;}
  if(pending){pending.then(()=>notify(okMessage)).catch(()=>{if(copyPlainText(text))notify(okMessage);else fallback();});return;}
  if(copyPlainText(text)){notify(okMessage);return;}
  fallback();
}
function copyCarousel(){
  const c=config();
  const groups=collectGalleryUrls($('article'));
  if(!groups.length){
    notify('正文里没有多图组。请先插入至少 2 张连续图片，再复制轮播。');
    return;
  }
  if(c.imgcarousel==='off'){
    notify('当前图片排布是竖排。请先在「细节 → 图片排布」切换为左右滑动或自动轮播。');
    return;
  }
  const blocks=groups.map(urls=>{
    const mapped=urls.map(u=>proxyImageUrl(u,'wechat',c.imgproxy)).filter(Boolean);
    if(mapped.length<2)return '';
    return c.imgcarousel==='auto'?buildAutoCarouselHtml(mapped,carouselHeightForImages([...$('article').querySelectorAll('img')].filter(img=>urls.includes(img.getAttribute('src'))))):buildSwipeCarouselHtml(mapped);
  }).filter(Boolean);
  if(!blocks.length){
    notify('这组图片里有平台读不到的地址，暂时无法生成轮播。请先用「检查输出 → 导出全部图片」换成本地图片再上传。');
    return;
  }
  const modeLabel=c.imgcarousel==='auto'?'自动轮播':'左右滑动';
  const html=blocks.join('');
  const plain='[图片轮播：共 '+blocks.length+' 组（'+modeLabel+'），粘贴到公众号后查看]';
  copyRichWrite(html,plain,'图片轮播已复制（'+blocks.length+' 组，'+modeLabel+'）。粘贴到公众号后请在手机端核对：'+(c.imgcarousel==='auto'?'SVG 动画是否播放；如果不动，请切回左右滑动。':'左右滑动是否顺畅。'));
}

function copyFor(target){
  closeCopyMenu();
  if(target==='zhihu'||target==='csdn'){notify('知乎 / CSDN 复制入口已停用');return;}
  try{
    render();
    if(target==='markdown'){
      const markdown=$('source').value;
      copyPlainWrite(markdown,'Markdown 原文已复制，粘贴进掘金 / CSDN 的 Markdown 编辑器',()=>fallbackMDTextarea(markdown));
      return;
    }
    if(target==='carousel'){
      copyCarousel();
      return;
    }
    const payload=platformPayload(target);
    const plain=document.createElement('div');
    plain.innerHTML=payload.html;
    const text=plain.textContent;
    const stats=payload.stats||{rewritten:0,removed:0,hosts:[],unfetchable:[]};
    const proxyNote=stats.rewritten?'；'+stats.rewritten+' 张图片已换成代理直链':'';
    const lostNote=stats.removed?'；另有 '+stats.removed+' 张是本地 / 内联图片，已从复制内容里去掉':'';
    const imgGuide='。图片可能转存失败，请在粘贴后点「检查输出」→「导出全部图片」，按顺序手动上传到平台';
    const done={wechat:'排版已复制，请到公众号粘贴'+proxyNote+lostNote,zhihu:'知乎版已复制：只留基础格式，样式会被知乎清洗，图片请逐张核对',csdn:'CSDN 版已复制'+proxyNote+lostNote+imgGuide,juejin:'掘金版已复制'+proxyNote+lostNote+imgGuide};
    copyRichWrite(payload.html,text,done[target]||'已复制');
  }catch(error){
    // 关键兜底：此前这里没有 try，payload 生成一旦抛错，函数静默中断，
    // 用户看到的就是「点了没反应」，连手动复制框都不弹。
    window.__copyFail='build:'+String(error&&error.message||error);
    manualCopy('<p>生成复制内容时出错，请先改用下拉菜单里的「Markdown 原文」出口。</p>','复制流程出错：'+window.__copyFail);
  }
}
const copyMenu=$('copy-menu'),copyToggle=$('copy-menu-toggle');
function closeCopyMenu(){copyMenu.hidden=true;copyToggle.setAttribute('aria-expanded','false');}
copyToggle.addEventListener('click',event=>{event.stopPropagation();copyMenu.hidden=!copyMenu.hidden;copyToggle.setAttribute('aria-expanded',String(!copyMenu.hidden));});
document.addEventListener('click',event=>{if(!event.target.closest('.copy-group'))closeCopyMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeCopyMenu();});
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',()=>copyFor(button.dataset.copy)));

try{const draft=JSON.parse(localStorage.getItem(KEY)||'null');if(draft&&typeof draft.markdown==='string'){$('source').value=draft.markdown;$('title').value=draft.title||'公众号文章';$('bio').value=draft.bio||$('bio').value;if(draft.config)applyConfig(draft.config);}else $('source').value=SAMPLE;}catch{$('source').value=SAMPLE;}render();srcResetHistory();syncBlockType();
if(document.modelContext?.registerTool){const lifecycle=new AbortController();const register=t=>{try{Promise.resolve(document.modelContext.registerTool(t,{signal:lifecycle.signal})).catch(()=>{});}catch{}};register({name:'read_article',description:'读取当前 Markdown 原稿、排版设置和检查项，不改变文章。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute:()=>({markdown:$('source').value,title:$('title').value,config:config(),issues:[...new Set(issues)]})});register({name:'set_article_theme',description:'为当前文章切换排版主题，不修改原文。',inputSchema:{type:'object',properties:{theme:{type:'string',enum:Object.keys(THEMES)}},required:['theme'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||typeof input!=='object'||Object.keys(input).some(k=>k!=='theme')||!THEMES[input.theme])throw new Error('主题参数无效');selectTheme(input.theme);return {theme,config:config()};}});window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}

scrollLink=setupScrollLink({source:$('source'),preview:document.querySelector('.preview-scroll'),article:$('article'),toggle:$('syncscroll'),status:$('linkstatus')});
$('settings-toggle').addEventListener('click',()=>{const open=document.body.classList.toggle('settings-open');$('settings-toggle').setAttribute('aria-expanded',String(open));});

/* 公众号编辑器对深色终端卡片（div 壳 + 圆点栏 + pre）清洗极狠：
   会把 pre 的等宽字体剥掉、把圆点栏的 &nbsp; 占位重新解析成 emoji。
   但「内联样式的深色背景」微信是能保留的（参考 Markdown Here 深灰代码块方案）。
   所以这里只做两件事：① 摘掉 div 壳和圆点栏，把卡片拍平成裸 pre，规避圆点变 emoji；
   ② 把深色背景和浅色字原样保留（不再降级成浅灰），让公众号里的代码块和预览观感一致。 */
function downgradeCodeForWechat(root){
  for(const card of [...root.querySelectorAll('[data-code-card]')]){
    const pre=card.querySelector('pre');
    if(!pre){card.remove();continue;}
    // 摘掉圆点栏和 div 壳，只留 pre；深色背景与浅色字原样保留
    const doc=root.ownerDocument;
    const p=doc.createElement('pre');
    for(const child of [...pre.childNodes])p.append(child.cloneNode(true));
    // 清掉嵌套 code 里残留的内联样式（transparent/padding），避免公众号拿它做文章；
    // 深色底统一由 pre 这一层承接，文字浅色。
    for(const code of p.querySelectorAll('code'))code.removeAttribute('style');
    // 深灰蓝底 + 浅色字 + 等宽 + 保留换行：与预览卡片观感一致
    p.setAttribute('style','background-color:#1e1e26;color:#d9d9e6;font-family:ui-monospace,SFMono-Regular,Consolas,Menlo,monospace;font-size:13px;line-height:1.7;padding:14px 16px;border-radius:12px;white-space:pre-wrap;word-break:break-all;overflow-x:auto;max-height:228px;overflow-y:auto;margin:18px 0;');
    card.replaceWith(p);
  }
}
function cleanArticleHtml(mode='expanded',forWechat=true){const copy=$('article').cloneNode(true);prepareGalleryOutput(copy,mode);for(const media of copy.querySelectorAll('img,video')){media.removeAttribute('tabindex');media.removeAttribute('aria-label');}if(forWechat){downgradeCodeForWechat(copy);for(const card of copy.querySelectorAll('[data-code-card]'))card.removeAttribute('data-code-card');}if(forWechat)for(const video of copy.querySelectorAll('video')){const label=document.createElement('p');const src=(video.getAttribute('src')||'').trim();label.textContent='[视频：请在公众号后台 / 视频号上传后插入]'+(/^https?:\/\//i.test(src)?' 原地址：'+src:'');label.style.cssText='font-size:13px;line-height:1.7;color:#8a8094;margin:16px 0;word-break:break-all;';video.replaceWith(label);}for(const node of copy.querySelectorAll('[data-source-start],.linked-highlight')){node.removeAttribute('data-source-start');node.removeAttribute('data-source-end');node.classList.remove('linked-highlight');if(!node.className)node.removeAttribute('class');}while(copy.firstChild&&copy.firstChild.nodeType===3&&!copy.firstChild.textContent.trim())copy.firstChild.remove();while(copy.firstElementChild&&/^(P|BR)$/.test(copy.firstElementChild.tagName)&&!copy.firstElementChild.textContent.trim()&&!copy.firstElementChild.querySelector('img,video'))copy.firstElementChild.remove();if(copy.firstElementChild)copy.firstElementChild.style.marginTop='0';for(;;){const last=copy.lastChild;if(last&&last.nodeType===3&&!last.textContent.trim()){last.remove();continue;}const block=copy.lastElementChild;if(block&&/^(P|BR)$/.test(block.tagName)&&!block.textContent.trim()&&!block.querySelector('img,video')){block.remove();continue;}break;}let tailNode=copy.lastElementChild;while(tailNode){tailNode.style.marginBottom='0';tailNode.style.paddingBottom='0';tailNode=tailNode.lastElementChild;}return copy.outerHTML;}

document.querySelectorAll('[data-heading-style]').forEach(button=>button.addEventListener('click',()=>{$('headingstyle').value=button.dataset.headingStyle;render();save();}));

/* Skill bridge: only exposed when the page is opened with ?skill=1.
   The headless skill runner uses this to render a Markdown draft with a
   deterministic config, without touching the normal studio UI. */
if(new URLSearchParams(location.search).get('skill')==='1'){
  window.ZeanTypeset={
    render(input){
      const payload=input&&typeof input==='object'?input:{};
      if(typeof payload.markdown==='string')$('source').value=payload.markdown;
      if(typeof payload.title==='string')$('title').value=payload.title;
      if(typeof payload.bio==='string')$('bio').value=payload.bio;
      const patch=payload.config&&typeof payload.config==='object'?payload.config:{};
      const themeDefaults=THEMES[patch.theme]||{};
      applyConfig(Object.assign({},config(),themeDefaults,patch));
      render();
      const c=config();
      const mode=c.imgcarousel==='off'?'expanded':'horizontal';
      return {
        ok:true,
        html:outputHtml(mode,true),
        issues:[...new Set(issues)],
        config:c,
        title:$('title').value
      };
    }
  };
}
