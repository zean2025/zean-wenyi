import {captionInfo,imageMarkdown} from './image-gallery.js?v=12';
export function replaceMediaNote(raw,{kind,alt='',src='',text='',visible=true}){
 const value='dg-caption:'+(visible?'on':'off')+':'+encodeURIComponent(text);
 if(kind==='image'&&!/^\s*</.test(raw))return imageMarkdown({alt,src,caption:text,visible});
 return raw.replace(new RegExp('<'+(kind==='video'?'video':'img')+'\\b[^>]*','i'),tag=>tag.replace(/\s+title\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,'')+' title="'+value+'"');
}
export function attachMediaEditor({root,source,onSave}){
 const media=[...root.querySelectorAll('img,video')];
 media.forEach((node,i)=>{
  const kind=node.tagName==='VIDEO'?'video':'image',name=(kind==='video'?'视频':'图片')+' '+(i+1),info=captionInfo(node.getAttribute('title')||'');
  const start=Number(node.dataset.sourceStart),end=Number(node.dataset.sourceEnd),raw=source.value.slice(start,end);const valid=node.hasAttribute('data-source-start')&&end>start;
  const open=()=>{
   const doc=root.ownerDocument,dialog=doc.createElement('dialog');dialog.className='media-note-dialog';const heading=doc.createElement('h2');heading.textContent=name+' · 备注';const label=doc.createElement('label');label.className='image-option';const check=doc.createElement('input');check.type='checkbox';check.checked=info.text?info.visible:true;label.append('在文章中显示这条备注',check);
   const input=doc.createElement('textarea');input.value=info.text;input.placeholder='输入这张图片或这段视频的备注，可留空';input.setAttribute('aria-label',name+'的备注');const hint=doc.createElement('p');hint.className='image-help';hint.textContent=valid?'备注仅属于当前媒体；关闭显示不会删除文字。':'无法定位原稿，请使用 Markdown 图片或 <video> 格式。';const actions=doc.createElement('div');actions.className='media-note-actions';const cancel=doc.createElement('button');cancel.textContent='取消';const save=doc.createElement('button');save.textContent='保存备注';save.className='primary';save.disabled=!valid;cancel.addEventListener('click',()=>dialog.close());save.addEventListener('click',()=>{if(source.value.slice(start,end)!==raw){hint.textContent='原稿已变化，请关闭并重新点击媒体。';return;}source.setRangeText(replaceMediaNote(raw,{kind,alt:node.alt,src:node.getAttribute('src'),text:input.value,visible:check.checked}),start,end,'preserve');dialog.close();onSave();const updated=root.querySelector('[data-source-start="'+start+'"]');const track=updated?.closest('[data-image-track]');const slide=updated?.closest('[data-image-slide]');if(track&&slide)track.scrollLeft=[...track.children].indexOf(slide)*track.clientWidth;});actions.append(cancel,save);dialog.append(heading,label,input,hint,actions);doc.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();input.focus();
  };
  node.addEventListener('click',event=>{event.stopPropagation();if(kind==='video'&&event.offsetY>node.clientHeight-44)return;event.preventDefault();open();});
  if(kind==='image'){node.style.cursor='pointer';node.tabIndex=0;node.setAttribute('aria-label',name+'，点击编辑备注');node.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();open();}});}
  if(kind==='video'){
   Object.assign(node.style,{display:'block',maxWidth:'100%',width:'100%',margin:'18px auto 8px',borderRadius:'5px'});
   const edit=root.ownerDocument.createElement('button');edit.type='button';edit.dataset.galleryUi='true';edit.className='media-note-entry';edit.textContent='编辑这段视频的备注';edit.addEventListener('click',e=>{e.stopPropagation();open();});node.after(edit);
   if(info.visible&&info.text.trim()){const note=root.ownerDocument.createElement('p');note.textContent=info.text;Object.assign(note.style,{fontSize:'13px',color:'#8a8094',lineHeight:'1.7',textAlign:'center',whiteSpace:'pre-wrap',margin:'8px 0 16px'});edit.after(note);}node.removeAttribute('title');
  }
 });
}
