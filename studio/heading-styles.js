/* 浅色底一律先与白底混合成不透明色再输出。
   原因：8 位带透明度色值（如 #e619190b）在开了「画布网格背景」时会透出网格线；
   另外部分安卓微信 WebView 不支持 8 位色值，会直接把背景丢掉。 */
export const tint=(hex,alphaHex)=>{
 if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;
 const a=parseInt(alphaHex,16)/255;
 const mix=n=>Math.round(parseInt(hex.slice(n,n+2),16)*a+255*(1-a)).toString(16).padStart(2,'0');
 return '#'+mix(1)+mix(3)+mix(5);
};
export const HEADING_STYLES={auto:'跟随主题',editorial:'大字刊物',splitlabel:'黑标拼贴',folio:'侧页索引',frame:'双框书签',ribbon:'折角色签',notch:'留白坐标',rail:'左侧竖线',underline:'细线分隔',card:'浅底卡片',number:'编号标签',center:'居中章节',tagline:'居中浅底',double:'双线强调',techplate:'科技刊头',sticker:'错位标签',sidenote:'章节侧签',magazine:'杂志横栏',marker:'重点荧光'};
/* 标题字号不再写死，一律按正文字号推：正文 16 时二级标题 19、三级 17，
   与「正文 15 / 二级 18」的舒服比例一致，正文调大调小标题跟着走。 */
export function headingPresentation(kind,accent,level=2,gridOn=false,base=16){
 const small=level>=3;const b=Number(base)||16;const px=n=>Math.round(n)+'px';
 const resetBase={};
 // 开启画布网格时，去掉「整块填充底色」这一层，保留边框/标签/编号等装饰，避免底色块盖住网格。
 const noBg=s=>{if(gridOn&&s&&s.backgroundColor)delete s.backgroundColor;return s;};
 if(['editorial','splitlabel','folio','frame','ribbon','notch'].includes(kind)){
  if(small)return {color:accent,borderLeft:'2px solid '+accent,paddingLeft:'10px',fontSize:px(b+1)};
  const styles={
   editorial:{borderTop:'1px solid #27262b',borderBottom:'1px solid #27262b',padding:'14px 0 17px',fontSize:px(b+6),letterSpacing:'.5px'},
   splitlabel:noBg({backgroundColor:tint(accent,'0b'),borderBottom:'3px solid '+accent,padding:'0 17px 9px',fontSize:px(b+3),width:'100%',maxWidth:'100%'}),
   folio:{borderLeft:'1px solid '+accent+'66',padding:'0 0 8px 18px',fontSize:px(b+4)},
   frame:{border:'1px solid '+accent,padding:'6px',textAlign:'center',fontFamily:'Georgia,Songti SC,SimSun,serif',fontSize:px(b+4)},
   ribbon:{padding:'0 7px 6px 0',fontSize:px(b+3)},
   notch:{borderTop:'1px solid '+accent+'55',padding:'14px 0 4px',fontSize:px(b+4)}
  };return {color:accent,...styles[kind]};
 }
 if(kind==='tagline'){
  // 参考公众号里最常见的那种「居中浅底标签 + 一条硬色短线」
  if(small)return {fontSize:px(b+1),color:'#1f2329',fontWeight:'700',lineHeight:'1.55'};
  return {textAlign:'center',fontSize:px(b+(level===1?6:3)),color:'#1f2329',lineHeight:'1.45'};
 }
 if(kind==='rail')return {...resetBase,borderLeft:(small?'3px':'4px')+' solid '+accent,paddingLeft:small?'9px':'12px',color:accent};
 if(kind==='underline')return {...resetBase,borderBottom:(small?'1px':'2px')+' solid '+accent+'66',paddingBottom:small?'6px':'10px',color:accent};
 if(kind==='card')return noBg({...resetBase,backgroundColor:tint(accent,'0d'),border:'1px solid '+accent+'26',borderRadius:'6px',padding:small?'8px 11px':'11px 14px',color:accent});
 if(kind==='number')return {...resetBase,color:accent,paddingBottom:'10px',borderBottom:'1px solid '+accent+'33'};
 if(kind==='center')return {...resetBase,textAlign:'center',color:accent,borderTop:'1px solid '+accent+'33',borderBottom:'1px solid '+accent+'33',padding:small?'9px 0':'14px 0',letterSpacing:small?'0':'1px'};
 if(kind==='double')return {...resetBase,color:accent,borderBottom:'4px double '+accent+'80',paddingBottom:small?'6px':'10px'};
 if(kind==='techplate')return small?{color:accent,borderLeft:'2px solid '+accent,paddingLeft:'9px'}:{color:accent,borderTop:'3px solid #242333',borderBottom:'1px solid '+accent+'66',padding:'16px 0 13px',letterSpacing:'.5px'};
 if(kind==='sticker')return small?{color:accent,paddingLeft:'9px',borderLeft:'3px solid '+accent+'55'}:noBg({color:accent,display:'table',width:'auto',maxWidth:'100%',border:'2px solid '+accent,borderRadius:'2px',backgroundColor:'#ffffff',boxShadow:'5px 5px 0 '+accent+'24',padding:'10px 16px',marginBottom:'24px'});
 if(kind==='sidenote')return {color:accent,padding:small?'7px 0':'12px 0 14px',paddingLeft:level===2?'54px':'0',borderBottom:'1px solid '+accent+'33'};
 if(kind==='magazine')return small?{color:accent,borderBottom:'1px solid '+accent+'33',paddingBottom:'7px'}:noBg({color:accent,borderTop:'4px solid #252332',borderBottom:'2px solid '+accent,backgroundColor:'#f5f5f7',padding:'14px 16px',letterSpacing:'.5px'});
 if(kind==='marker')return {color:accent,padding:'7px 0',lineHeight:'1.75'};
 return resetBase;
}
export function applyHeadingStyle(node,kind,accent,index,gridOn=false,labels=true,base=16){
 if(kind==='auto'||!HEADING_STYLES[kind])return;
 const level=Number(node.tagName.slice(1));
 // Reset theme decoration before applying the independent heading choice.
 Object.assign(node.style,{display:'block',width:'auto',maxWidth:'100%',boxShadow:'none',border:'0',borderLeft:'0',borderTop:'0',borderBottom:'0',backgroundColor:'transparent',borderRadius:'0',padding:'0',paddingLeft:'0',paddingBottom:'0',textAlign:'left',letterSpacing:level===1?'-.5px':'0'});
 Object.assign(node.style,headingPresentation(kind,accent,level,gridOn,base));
 if(kind==='tagline'&&level<=2){
  // 主标题不做灰底标签，保持「一行字 + 居中」的干净感，只给章节标题套标签。
  // 微信只认内联样式，所以标签和短线都写成 inline-block，不靠 flex / 伪元素。
  const doc=node.ownerDocument;
  const tag=doc.createElement('span');
  tag.setAttribute('data-heading-decoration','true');
  Object.assign(tag.style,{display:'inline-block',fontSize:(Math.round((Number(base)||16)+(level===1?6:3)))+'px',fontWeight:'700',lineHeight:'1.45',color:'#1f2329'});
  if(level===2)Object.assign(tag.style,{padding:'7px 16px',backgroundColor:gridOn?'transparent':'#f6f3f6',borderRadius:'4px'});
  tag.append(...node.childNodes);
  node.replaceChildren(tag);
  node.style.textAlign='center';
  if(level===2){
    const rule=doc.createElement('span');
    rule.setAttribute('data-heading-decoration','true');
    Object.assign(rule.style,{display:'inline-block',padding:'3px 0 7px',borderBottom:'3px solid '+accent});
    node.replaceChildren(rule);
    rule.append(tag);
  }
  return;
}
 if(['editorial','splitlabel','folio','frame','ribbon','notch'].includes(kind)&&level<=2){applyEditorial(node,kind,accent,level,index,gridOn,labels);return;}
 if(kind==='techplate'&&level<=2){const bar=node.ownerDocument.createElement('span');bar.setAttribute('data-heading-decoration','true');Object.assign(bar.style,{display:'block',height:'4px',width:'30px',backgroundColor:accent,marginBottom:'11px',borderRight:'7px solid #242333'});node.prepend(bar);}
 if(kind==='marker'){const highlight=node.ownerDocument.createElement('span');highlight.setAttribute('data-heading-decoration','true');Object.assign(highlight.style,{backgroundColor:'#edff80',padding:'3px 5px',borderRadius:'2px',boxDecorationBreak:'clone',WebkitBoxDecorationBreak:'clone'});highlight.append(...node.childNodes);node.replaceChildren(highlight);}
 if((kind==='number'||kind==='sidenote')&&level===2){
  const numbered=/^\s*(?:\d{1,3}[.、．:：\s/]|第[\d一二三四五六七八九十百]+[章节部分])/u.test(node.textContent);
  const firstText=node.ownerDocument.createTreeWalker?.(node,4)?.nextNode();const prefix=firstText?.textContent.match(/^(\s*)(\d{1,3})(?=[.、．:：\s/])/);
  if(numbered&&!prefix)return;
  const badge=node.ownerDocument.createElement('span');badge.textContent=prefix?prefix[2]:String(index).padStart(2,'0');badge.setAttribute('data-heading-decoration','true');
  Object.assign(badge.style,{display:'inline-block',verticalAlign:'middle',backgroundColor:accent,color:'#fff',borderRadius:'4px',fontSize:'12px',lineHeight:'24px',fontWeight:'700',textAlign:'center',minWidth:'28px',marginRight:'9px',padding:'0 6px'});
  if(kind==='sidenote')Object.assign(badge.style,{backgroundColor:'transparent',color:accent,fontSize:'28px',fontWeight:'800',lineHeight:'30px',minWidth:'38px',marginLeft:'-54px',marginRight:'16px',padding:'0',borderRadius:'0',verticalAlign:'baseline',fontFamily:'Arial,Helvetica,sans-serif'});
  if(prefix){firstText.textContent=prefix[1]+firstText.textContent.slice(prefix[0].length);firstText.parentNode.insertBefore(badge,firstText);}else node.prepend(badge);
 }
}

// All ornaments use inline styles so the copy output carries the same composition.
function applyEditorial(node,kind,accent,level,index,gridOn=false,labels=true){
 const doc=node.ownerDocument;
 const span=(styles,text)=>{const n=doc.createElement('span');n.setAttribute('data-heading-decoration','true');Object.assign(n.style,styles);if(text!=null)n.textContent=text;return n;};
 let number=String(index).padStart(2,'0');
 // 关掉章节标签时，编号不再被摘走，原样留在标题正文里
 if(level===2&&labels){const first=doc.createTreeWalker?.(node,4)?.nextNode();const prefix=first?.textContent.match(/^\s*(\d{1,3})(?:[.、．:：/]\s*|\s+)/u);if(prefix){number=prefix[1].padStart(2,'0');first.textContent=first.textContent.slice(prefix[0].length);}else if(/^\s*第[\d一二三四五六七八九十百]+[章节部分]/u.test(node.textContent))number='';}
 const body=span({display:'block',lineHeight:'1.55',overflowWrap:'anywhere'});body.append(...node.childNodes);node.replaceChildren();
 const label=!labels?'':(level===2&&number?number:'');
 const meta={display:'block',fontFamily:'Arial,Helvetica,sans-serif',fontWeight:'700',letterSpacing:'2px',fontSize:'10px',lineHeight:'1.4',marginBottom:'10px',color:accent};
 if(kind==='editorial'){
  if(label)node.append(span({...meta,fontSize:'42px',lineHeight:'1',letterSpacing:'-2px',color:'#27262b',borderBottom:'4px solid '+accent,width:'64px',paddingBottom:'8px',marginBottom:'13px'},label));
  node.append(body);
 }else if(kind==='splitlabel'){
  if(label){const tag=span({...meta,display:'inline-block',backgroundColor:'#27262b',color:'#ffffff',padding:'6px 13px',marginLeft:'-17px',marginBottom:'10px',letterSpacing:'1.5px'},'SECTION / '+label);node.append(tag);}else node.style.paddingTop='9px';node.append(body);
 }else if(kind==='folio'){
  if(label)node.append(span({...meta,fontSize:'36px',fontWeight:'400',fontFamily:'Georgia,serif',letterSpacing:'-1px',lineHeight:'1',marginBottom:'15px'},label+'.'));
  Object.assign(body.style,{fontFamily:'Georgia,Songti SC,SimSun,serif'});node.append(body);
  node.append(span({display:'block',width:'30px',height:'3px',backgroundColor:accent,marginTop:'15px'}));
 }else if(kind==='frame'){
  const inner=span({display:'block',border:'1px solid '+accent+'66',padding:'15px 10px'});
  if(label)inner.append(span({...meta,letterSpacing:'4px',fontSize:'11px'},'— '+label+' —'));
  inner.append(body);node.append(inner);
 }else if(kind==='ribbon'){
  if(label)node.append(span({...meta,display:'inline-block',backgroundColor:accent,color:'#fff',padding:'4px 12px',marginBottom:'9px',letterSpacing:'2px'},label));
  const stripStyle={display:'block',borderLeft:'4px solid '+accent,padding:'11px 14px',borderRight:'7px solid '+accent+'55'};
  if(!gridOn)stripStyle.backgroundColor=tint(accent,'16');
  const strip=span(stripStyle);strip.append(body);node.append(strip);
 }else if(kind==='notch'){
  if(label)node.append(span({...meta,textAlign:'right',marginTop:'-24px',marginLeft:'auto',width:'46px',backgroundColor:'#fff',paddingLeft:'8px',fontSize:'13px',letterSpacing:'1px'},label+' /'));
  node.append(body);node.append(span({display:'block',width:'44px',height:'2px',backgroundColor:accent,marginTop:'13px'}));
 }
}
