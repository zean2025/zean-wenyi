import {compileInterpolator} from './source-map.js?v=5';
import {createScrollScheduler} from './scroll-scheduler.js';
export function setupScrollLink({source,preview,article,toggle,status}){
 let refreshTimer=null,refreshFrame=null,highlightTimer,sourceMax=0,previewMax=0;
 let forward=()=>0,backward=()=>0;const sourcePositions=new Map();
 const mirror=document.createElement('div');mirror.className='source-mirror';document.body.append(mirror);
 const clamp=(value,max)=>Math.max(0,Math.min(value,max));
 const scheduler=createScrollScheduler({source,preview,read:el=>el.scrollTop,write:(el,value)=>{el.scrollTop=value;},translate:(origin,value)=>origin===source?clamp(forward(value),previewMax):clamp(backward(value),sourceMax),enabled:()=>toggle.checked,requestFrame:requestAnimationFrame,cancelFrame:cancelAnimationFrame});
 function rebuild(){
  refreshFrame=null;const style=getComputedStyle(source);
  for(const key of ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','paddingTop','paddingRight','paddingBottom','paddingLeft','tabSize','textIndent'])mirror.style[key]=style[key];mirror.style.width=source.clientWidth+'px';
  const blocks=[...article.querySelectorAll('[data-source-start]')].sort((a,b)=>Number(a.dataset.sourceStart)-Number(b.dataset.sourceStart)||Number(a.dataset.sourceEnd)-Number(b.dataset.sourceEnd));
  const unique=new Map();for(const block of blocks){const start=Number(block.dataset.sourceStart);if(!unique.has(start))unique.set(start,block);}
  const fragment=document.createDocumentFragment(),markers=[];let cursor=0;
  for(const start of unique.keys()){fragment.append(document.createTextNode(source.value.slice(cursor,start)));const marker=document.createElement('span');marker.textContent='\u200b';fragment.append(marker);markers.push([start,marker]);cursor=start;}
  fragment.append(document.createTextNode(source.value.slice(cursor)));mirror.replaceChildren(fragment);
  const mirrorTop=mirror.getBoundingClientRect().top,previewTop=preview.getBoundingClientRect().top;
  sourceMax=Math.max(0,source.scrollHeight-source.clientHeight);previewMax=Math.max(0,preview.scrollHeight-preview.clientHeight);
  const previewOffset=preview.scrollTop;sourcePositions.clear();const points=[{source:0,preview:0}];
  for(const [start,marker] of markers){const y=marker.getBoundingClientRect().top-mirrorTop;sourcePositions.set(start,y);const block=unique.get(start);points.push({source:clamp(y,sourceMax),preview:clamp(block.getBoundingClientRect().top-previewTop+previewOffset,previewMax)});}
  points.push({source:sourceMax,preview:previewMax});forward=compileInterpolator(points);backward=compileInterpolator(points,'preview','source');
 }
 function refresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(refreshFrame!==null)cancelAnimationFrame(refreshFrame);refreshFrame=requestAnimationFrame(rebuild);},60);}
 source.addEventListener('scroll',()=>scheduler.onScroll(source),{passive:true});preview.addEventListener('scroll',()=>scheduler.onScroll(preview),{passive:true});
 for(const el of [source,preview]){const takeControl=()=>scheduler.takeControl(el);el.addEventListener('wheel',takeControl,{passive:true});el.addEventListener('touchstart',takeControl,{passive:true});el.addEventListener('pointerdown',takeControl,{passive:true});el.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(event.key))takeControl();});}
 article.addEventListener('click',event=>{
  if(event.target.closest('[data-gallery-ui]'))return;
  const block=event.target.closest('[data-source-start]');if(!block)return;const start=Number(block.dataset.sourceStart),end=Number(block.dataset.sourceEnd);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>source.value.length)return;event.preventDefault();
  if(!sourcePositions.has(start))rebuild();source.focus({preventScroll:true});source.setSelectionRange(start,end);
  scheduler.jump(source,clamp((sourcePositions.get(start)||0)-source.clientHeight*.2,sourceMax));
  article.querySelectorAll('.linked-highlight').forEach(el=>el.classList.remove('linked-highlight'));block.classList.add('linked-highlight');clearTimeout(highlightTimer);highlightTimer=setTimeout(()=>block.classList.remove('linked-highlight'),2200);
  status.textContent='已定位原稿第 '+source.value.slice(0,start).split('\n').length+' 行';
 });
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(refresh);observer.observe(source);observer.observe(article);}else window.addEventListener('resize',refresh);
 article.addEventListener('load',refresh,true);toggle.addEventListener('change',()=>{scheduler.stop();if(toggle.checked){refresh();status.textContent='联动开启 · 点击预览段落定位原稿';}else status.textContent='独立滚动 · 点击预览仍可定位';});refresh();return {refresh};
}
