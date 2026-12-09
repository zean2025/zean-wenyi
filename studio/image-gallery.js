export function captionInfo(title=''){
 const match=/^dg-caption:(on|off):(.*)$/s.exec(title);
 if(!match)return {text:title,visible:!!title};
 try{return {text:decodeURIComponent(match[2]),visible:match[1]==='on'};}catch{return {text:'',visible:false};}
}
export function imageMarkdown({alt='',src='',caption='',visible=false}){
 const safeAlt=alt.replace(/[\\\[\]]/g,'\\$&').replace(/\n/g,' ');
 const safeSrc=src.replace(/>/g,'%3E').replace(/</g,'%3C').replace(/\n/g,'');
 return '!['+safeAlt+'](<'+safeSrc+'> "dg-caption:'+(visible?'on':'off')+':'+encodeURIComponent(caption)+'")';
}
export function imageOnly(node){
 if(node.tagName!=='P')return false;
 const valid=n=>n.nodeType===3?!n.textContent.trim():n.tagName==='IMG'||n.tagName==='BR'||(n.tagName==='A'&&[...n.childNodes].every(valid));
 return node.querySelectorAll('img').length>0&&[...node.childNodes].every(valid);
}
export function galleryRuns(nodes){const runs=[];let run=[];for(const node of nodes){if(node.hasAttribute?.('data-side-by-side')){if(run.length)runs.push(run);run=[];continue;}if(imageOnly(node))run.push(node);else {if(run.length)runs.push(run);run=[];}}if(run.length)runs.push(run);return runs;}
const style=(node,values)=>Object.assign(node.style,values);
let autoTimers = [];
export function decorateImages(root,{collapse=true,captions=true,auto=false,onCaption,refresh=()=>{}}){
 for(const timer of autoTimers)clearInterval(timer);
 autoTimers=[];
 const doc=root.ownerDocument;const make=(tag,values={})=>{const el=doc.createElement(tag);style(el,values);return el;};
 for(const child of [...root.children]){if(child.tagName==='IMG'||(child.tagName==='A'&&child.querySelector('img'))){const p=doc.createElement('p');child.before(p);p.append(child);}}
 for(const child of [...root.children]){if(child.hasAttribute?.('data-side-by-side')&&child.querySelectorAll('img').length>1){child.removeAttribute('data-side-by-side');for(const img of child.querySelectorAll('img')){img.style.width='';img.style.maxWidth='';img.style.display='';img.style.verticalAlign='';img.style.margin='';}}}
 const images=[...root.querySelectorAll('img')];
 onCaption?.(images);
 const runs=galleryRuns([...root.children]);const grouped=new Set(runs.flatMap(run=>run.flatMap(p=>[...p.querySelectorAll('img')])));
 for(const img of images){if(grouped.has(img))continue;const info=captionInfo(img.title);img.removeAttribute('title');if(captions&&info.visible&&info.text.trim()){const note=make('span',{display:'block',fontSize:'13px',lineHeight:'1.7',color:'#8a8094',textAlign:'center',margin:'9px 0 12px',whiteSpace:'pre-wrap'});note.textContent=info.text;img.after(note);}}
 for(const run of runs){
  const items=run.flatMap(p=>[...p.querySelectorAll('img')]);
  const group=make('section',{margin:'20px 0'});group.dataset.imageGroup='true';
  const track=make('section',{overflowX:'auto',whiteSpace:collapse&&items.length>1?'nowrap':'normal',scrollSnapType:'x mandatory',overscrollBehaviorX:'contain',WebkitOverflowScrolling:'touch'});track.dataset.imageTrack='true';
  for(const img of items){
   const slide=make('section',{display:collapse&&items.length>1?'inline-block':'block',width:'100%',verticalAlign:'top',whiteSpace:'normal',scrollSnapAlign:'start',marginBottom:collapse&&items.length>1?'0':'16px',boxSizing:'border-box',padding:'0 2px'});slide.dataset.imageSlide='true';
   for(const attr of ['data-source-start','data-source-end'])if(img.hasAttribute(attr))slide.setAttribute(attr,img.getAttribute(attr));
   const linked=img.parentElement.tagName==='A'?img.parentElement:img;
   style(img,{display:'block',width:collapse&&items.length>1?'100%':'auto',maxWidth:'100%',height:'auto',objectFit:'contain',margin:'0 auto',backgroundColor:'#f8f7fa'});slide.append(linked);
   const info=captionInfo(img.title);img.removeAttribute('title');
   if(captions&&info.visible&&info.text.trim()){const note=make('p',{fontSize:'13px',lineHeight:'1.7',color:'#8a8094',textAlign:'center',margin:'9px 0 12px',whiteSpace:'pre-wrap',overflowWrap:'anywhere'});note.textContent=info.text;slide.append(note);}
   track.append(slide);
  }
  group.append(track);run[0].before(group);run.forEach(p=>p.remove());
  if(collapse&&items.length>1){
   const controls=make('div',{display:'flex',alignItems:'center',justifyContent:'center',gap:'12px',marginTop:'10px'});controls.dataset.galleryUi='true';
   const prev=make('button'),next=make('button'),count=make('span',{fontSize:'12px',color:'#91859d'});prev.textContent='‹';next.textContent='›';prev.type=next.type='button';prev.setAttribute('aria-label','上一张图片');next.setAttribute('aria-label','下一张图片');
   const current=()=>Math.max(0,Math.min(items.length-1,Math.round(track.scrollLeft/(track.clientWidth||1))));
   const update=()=>{const i=current();count.textContent=(i+1)+' / '+items.length;prev.disabled=i===0;next.disabled=i===items.length-1;};
   const move=d=>track.scrollTo({left:Math.max(0,Math.min(items.length-1,current()+d))*track.clientWidth,behavior:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
   prev.addEventListener('click',e=>{e.stopPropagation();move(-1);});next.addEventListener('click',e=>{e.stopPropagation();move(1);});controls.append(prev,count,next);group.append(controls);track.addEventListener('scroll',update,{passive:true});update();
   track.tabIndex=0;track.setAttribute('aria-label','图片组，左右滑动或按方向键切换');track.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();move(e.key==='ArrowLeft'?-1:1);}});
   if(auto){
    let paused=false, settleTimer=null;
    const advance=()=>{if(paused||document.hidden)return;const i=current();const next=i>=items.length-1?0:i+1;const target=next*track.clientWidth;track.scrollTo({left:target,behavior:'smooth'});clearTimeout(settleTimer);settleTimer=setTimeout(()=>{if(Math.abs(track.scrollLeft-target)>2){track.scrollLeft=target;update();}},520);};
    autoTimers.push(setInterval(advance,3200));
    track.addEventListener('pointerenter',()=>{paused=true;});
    track.addEventListener('pointerleave',()=>{paused=false;});
    track.addEventListener('focusin',()=>{paused=true;});
    track.addEventListener('focusout',()=>{paused=false;});
   }
  }
 }
 return images.length;
}
export function prepareGalleryOutput(root,mode='expanded'){
 root.querySelectorAll('[data-gallery-ui]').forEach(n=>n.remove());
 for(const track of root.querySelectorAll('[data-image-track]')){
  track.removeAttribute('tabindex');track.removeAttribute('aria-label');
  const slides=[...track.children];
  if(slides.length>1)slides.forEach((slide,i)=>{
   if(slide.querySelector('[data-gallery-index]'))return;
   const label=root.ownerDocument.createElement('p');
   label.setAttribute('data-gallery-index','true');
   label.textContent='‹ '+(i+1)+' / '+slides.length+' ›';
   Object.assign(label.style,{display:'block',textAlign:'center',fontSize:'12px',lineHeight:'1.7',color:'#91859d',margin:'8px 0 0',letterSpacing:'.5px',fontFamily:'inherit'});
   slide.append(label);
  });
  if(mode==='expanded'){style(track,{overflowX:'visible',overflowY:'visible',whiteSpace:'normal',scrollSnapType:'none',overscrollBehaviorX:'auto'});for(const slide of track.children){style(slide,{display:'block',width:'100%',scrollSnapAlign:'none',marginBottom:'16px'});for(const img of slide.querySelectorAll('img'))style(img,{height:'auto',width:'auto',objectFit:'contain',margin:'12px auto'});}}
  else if(mode==='horizontal'){
   // 横向模式：保留 overflow-x 滚动，让公众号里手指左右滑切换图片。
   // 公众号能放行 CSS 的 overflow-x:scroll + scroll-snap（无需 JS，查证自 WeChat md 的 slider 实现）。
   // 不附加任何分页指示器/提示文字，保持最干净的「左右滑动」效果。
   style(track,{display:'flex',flexWrap:'nowrap',overflowX:'auto',overflowY:'hidden',WebkitOverflowScrolling:'touch',scrollSnapType:'x mandatory',padding:'0 0 8px'});
   for(const slide of track.children){style(slide,{flex:'0 0 100%',minWidth:'100%',width:'100%',boxSizing:'border-box',scrollSnapAlign:'start',marginBottom:'0'});for(const img of slide.querySelectorAll('img'))style(img,{width:'100%',height:'auto',objectFit:'cover',margin:'0 auto'});}
  }
  else if(track.children.length>1){const hint=root.ownerDocument.createElement('p');hint.textContent='左右滑动查看全部图片';style(hint,{fontSize:'12px',textAlign:'center',color:'#91859d',margin:'8px 0'});track.after(hint);}
 }
}
