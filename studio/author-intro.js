const escapeHtml=text=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
/* 行首缩进改用 &nbsp; 保留，这样不必再用 white-space:pre-wrap：
   pre-wrap 会把微信粘帖时补进来的换行符渲染成真正的空行（就是「最后一个字后面多一行」的来源）。 */
const keepIndent=line=>{
 const lead=/^[ \t\u3000]*/.exec(line)[0];
 return lead.replace(/\t/g,'    ').replace(/[ \u3000]/g,'&nbsp;')+escapeHtml(line.slice(lead.length));
};
export function authorIntroHtml(text,accent='#e61919'){
 if(!String(text).trim())return '';
 const hex=/^#[0-9a-f]{6}$/i.test(accent)?accent:'#e61919';
 const border='#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.2+255*.8).toString(16).padStart(2,'0')).join('');
 const typography='font-family:-apple-system,BlinkMacSystemFont,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;font-size:13px;line-height:1.9;color:#81758f;font-weight:400;text-align:left;';
 /* 行尾空白一律裁掉，再多也裁；零宽字符一并清掉，避免粘贴后看不见却占一行 */
 const lines=String(text).replace(/\r\n?/g,'\n').split('\n').map(line=>line.replace(/[\s\u200B\uFEFF]+$/,''));
 /* 首尾空白行整行丢弃：末尾空行会变成空段落/多余的 <br>，粘贴到公众号后多出一行空白 */
 while(lines.length&&!lines[0].trim())lines.shift();
 while(lines.length&&!lines[lines.length-1].trim())lines.pop();
 if(!lines.length)return '';
 /* 整块只保留一层 <section>＋纯内联内容（用 <br> 断行），不再嵌套 <p>+<span>：
   微信公众号会把块级结构重建成它自己的段落，嵌套越深越容易在末尾多补一个空段落。 */
 const body=lines.map(keepIndent).join('<br>');
 return '<section style="margin:30px 0 0;padding:18px 0 0;border-top:1px solid '+border+';'+typography+'">'+body+'</section>';
}
