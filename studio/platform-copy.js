/* 多平台复制输出
 *
 * 三个平台的编辑器对粘贴内容各自清洗，所以不能一套 HTML 走天下：
 *   公众号   —— 完整内联样式，微信编辑器按 style 渲染，保留主题观感
 *   知乎     —— 会清掉自定义样式，只留语义标签，避免残留样式把字号搞乱
 *   CSDN     —— 富文本编辑器保留度较高，给一档精简样式（字号 / 行高 / 强调色 / 引用条）
 *   掘金     —— 与 CSDN 同档；若用 Markdown 模式，改走「Markdown 原文」
 *
 * 说明：清洗强度是按其编辑器的公开行为推断的，真实粘贴效果仍需在平台侧实测。
 */

/* 保留的样式属性：只留影响阅读、且各家编辑器普遍不拦的。
   注意 CSSStyleDeclaration 迭代时会把简写拆成长写（margin → margin-top…），
   所以边框、圆角必须逐个长写列出，只写 border 简写会被整段丢掉。 */
const KEEP = new Set([
  'font-size', 'line-height', 'color', 'font-weight', 'font-style',
  'text-decoration', 'text-align', 'text-indent', 'letter-spacing', 'vertical-align',
  'margin', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right',
  'padding', 'padding-left', 'padding-right', 'padding-top', 'padding-bottom',
  'border-width', 'border-style', 'border-color', 'border-radius',
  'border-top-width', 'border-top-style', 'border-top-color',
  'border-bottom-width', 'border-bottom-style', 'border-bottom-color',
  'border-left-width', 'border-left-style', 'border-left-color',
  'border-right-width', 'border-right-style', 'border-right-color',
  'border-top-left-radius', 'border-top-right-radius',
  'border-bottom-left-radius', 'border-bottom-right-radius',
  'background-color', 'display', 'width', 'max-width',
  'white-space', 'white-space-collapse', 'text-wrap-mode', 'overflow-wrap', 'word-break', 'box-sizing',
  'font-family', 'height', 'min-height', 'max-height',
  'overflow', 'overflow-y', 'overflow-x', '-webkit-overflow-scrolling',
  'flex-shrink', 'align-items', 'flex-direction',
]);

/* 直接丢掉的标签：粘贴后只会带来风险 */
const DROP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'SVG', 'MATH', 'BUTTON']);

function filterStyle(el, semantic) {
  if (semantic) return el.removeAttribute('style');
  const kept = [];
  for (const prop of el.style) {
    if (!KEEP.has(prop)) continue;
    const value = el.style.getPropertyValue(prop);
    // 无边框的三件套（0px / none / currentcolor）留着只是噪声，各编辑器还会拿它去拼样式
    if (prop.startsWith('border') && (value === '0px' || value === 'none' || value === '0' || value === 'currentcolor')) continue;
    kept.push(prop + ':' + value);
  }
  if (kept.length) el.setAttribute('style', kept.join(';'));
  else el.removeAttribute('style');
}

function tidyAttrs(el) {
  for (const name of [
    'data-source-start', 'data-source-end', 'data-gallery-ui',
    'data-image-group', 'data-image-track', 'data-image-slide',
    'data-heading-decoration', 'data-code-card', 'tabindex', 'aria-label', 'contenteditable', 'class',
  ]) el.removeAttribute(name);
  if (el.tagName === 'IMG') {
    el.setAttribute('referrerpolicy', 'no-referrer');
    // 图注编码只在本工具内部有意义，带出去只会变成看不懂的悬浮文字
    if (/^dg-caption:/.test(el.getAttribute('title') || '')) el.removeAttribute('title');
  }
}

/* 视频在公众号 / 知乎 / 掘金都要重新上传，替换成一行提示。
   若原本是独占一段的 <p><video></p>，要连父段一起换，否则会生成嵌套 <p>。 */
function replaceVideo(video) {
  const label = video.ownerDocument.createElement('p');
  label.textContent = '[视频：请在平台后台上传]';
  const parent = video.parentElement;
  const onlyChild = parent && parent.tagName === 'P'
    && !parent.textContent.trim()
    && parent.querySelectorAll('img,video').length === 1;
  (onlyChild ? parent : video).replaceWith(label);
}

/* 语义模式下样式会被全部丢掉，原本靠 display:block 分行的标题装饰会与标题粘连
   （「SECTION / 01」＋「从真实问题开始」变成一整串），这里补一个 <br> 断行。 */
function splitHeadingDecorations(root) {
  for (const el of [...root.querySelectorAll('[data-heading-decoration]')]) {
    const display = el.style.display;
    if (display !== 'block' && display !== 'inline-block') continue;
    let next = el.nextSibling;
    while (next && next.nodeType === 3 && !next.textContent.trim()) next = next.nextSibling;
    if (next && next.textContent.trim()) el.after(root.ownerDocument.createElement('br'));
  }
}

/* 图组在预览里是 section(组) > section(轨道) > section(滑块) 三层壳。
   公众号靠内联样式撑住，但知乎 / CSDN 会把没有文字的空块当成空段落，
   粘过去就是图片上方下方各一大片空白。这里把三层壳拍平成一个 <p>。 */
function flattenGallery(root, semantic) {
  const doc = root.ownerDocument;
  for (const group of [...root.querySelectorAll('[data-image-group]')]) {
    const blocks = [];
    for (const slide of group.querySelectorAll('[data-image-slide]')) {
      const img = slide.querySelector('img');
      if (!img) continue;
      const anchor = img.closest('a');
      const holder = doc.createElement('p');
      if (!semantic) holder.style.margin = '18px 0';
      holder.append(anchor && slide.contains(anchor) ? anchor : img);
      blocks.push(holder);
      for (const note of slide.querySelectorAll('span,p')) {
        const text = note.textContent.trim();
        if (!text || note.contains(img)) continue;
        const caption = doc.createElement('p');
        if (!semantic) { caption.style.margin = '0 0 18px'; caption.style.fontSize = '13px'; caption.style.color = '#8a8094'; caption.style.textAlign = 'center'; }
        caption.textContent = text;
        blocks.push(caption);
      }
    }
    if (blocks.length) group.replaceWith(...blocks);
    else group.remove();
  }
}

/* 终端代码卡片：知乎会剥掉全部样式，卡片壳和圆点会变成空块，
   拍平成裸 <pre> 交给知乎自己的代码块接管；CSDN / 掘金保留卡片。 */
function flattenCodeCard(root, semantic) {
  if (!semantic) return;
  for (const card of [...root.querySelectorAll('[data-code-card]')]) {
    const pre = card.querySelector('pre');
    if (pre) card.replaceWith(pre);
    else card.remove();
  }
}

/* 收掉清洗后剩下的纯空块，避免平台把它们渲染成空白行 */
const BLOCK = new Set(['SECTION', 'DIV', 'P']);
const MEDIA = 'img,video,br,hr,table,iframe,audio,source';

function removeEmptyBlocks(root) {
  for (const el of [...root.querySelectorAll('section,div,p')]) {
    if (!BLOCK.has(el.tagName)) continue;
    if (!el.isConnected) continue;
    if (el.textContent.trim() || el.querySelector(MEDIA)) continue;
    el.remove();
  }
}

/**
 * 原地清洗一份已 prepareGalleryOutput 过的文章节点。
 * @param {Element} root 容器（其子节点为文章内容）
 * @param {'zhihu'|'csdn'|'juejin'} target
 */
export function preparePlatform(root, target) {
  const semantic = target === 'zhihu';
  if (semantic) splitHeadingDecorations(root);
  flattenGallery(root, semantic);
  flattenCodeCard(root, semantic);
  for (const el of [...root.querySelectorAll('*')]) {
    if (DROP.has(el.tagName)) { el.remove(); continue; }
    if (el.tagName === 'VIDEO') { replaceVideo(el); continue; }
    tidyAttrs(el);
    filterStyle(el, semantic);
  }
  // 空的强调标签（原本只靠样式撑出的装饰）在语义模式下会变成空跑，一并收掉
  if (semantic) {
    for (const el of [...root.querySelectorAll('span')]) {
      if (!el.textContent.trim() && !el.querySelector('img,video')) el.remove();
    }
  }
  removeEmptyBlocks(root);
  return root;
}

/* ===== 图片外链代理 =====
 *
 * 公众号 / CSDN / 掘金粘图时都不是「引用外链」，而是平台服务端去把原图下载下来另存
 * （CSDN 的「转存」）。源站只要带防盗链、要登录态、或者地址里带临时 token，
 * 服务端就会拉失败，前端看到的就是「转存图片地址不存在」「转存失败」。
 *
 * 这里把 <img src> 换成公共图片代理直链：平台去拉代理，代理再不带 Referer 地取原图。
 * 代理返回 Access-Control-Allow-Origin: *，所以本地预览和导出也不受影响。
 */
export const IMAGE_PROXY = 'https://wsrv.nl/?url=';

/* 微信自家图床：公众号编辑器原生认，不需要也不能代理；但换到 CSDN / 掘金，
   mmbiz 会被微信的防盗链挡住，必须走代理。 */
const WECHAT_HOST = /(^|\.)(qpic\.cn|qlogo\.cn)$/i;

/* 已知会对第三方服务端拉图设拦的图床：公众号这条出口即便不换代理，也救不回来，只能换地址。 */
const HOTLINK_HOST = /(^|\.)(feishucdn\.com|feishu\.cn|larksuitecdn\.com|larksuite\.com|zhimg\.com|zhihu\.com|byteimg\.com|toutiaoimg\.com|pstatp\.com|douyinpic\.com|ixigua\.com|snssdk\.com|sinaimg\.cn|hdslb\.com|weibo\.com|bilibili\.com|csdnimg\.cn|juejin\.cn|xhscdn\.com|xiaohongshu\.com|doubanio\.com|meitudata\.com|hulunote\.com)$/i;

/* 本机地址：平台服务端当然读不到，直接送给它只会换来一串「转存图片地址不存在」 */
const LOCAL_HOST = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[?::1\]?)$/i;

function proxiedUrl(src) {
  return IMAGE_PROXY + encodeURIComponent(src);
}

function shouldProxy(host, target, mode) {
  if (mode === 'off') return false;
  if (mode === 'all') return true;
  if (WECHAT_HOST.test(host)) return target !== 'wechat';
  if (target === 'wechat') return HOTLINK_HOST.test(host);
  return true;
}

/* 单张图片 URL 的代理改写（供轮播 SVG 等非 <img> 场景复用）。
 * 返回改写后的 URL；若图片无法被平台拉到（本地/相对/base64），返回空串。 */
export function proxyImageUrl(src, target, mode = 'auto') {
  if (!src || !/^https?:\/\//i.test(src)) return '';
  let host = '';
  try { host = new URL(src).hostname.toLowerCase(); } catch { return ''; }
  if (LOCAL_HOST.test(host)) return '';
  if (src.startsWith(IMAGE_PROXY)) return src;
  if (shouldProxy(host, target, mode)) return proxiedUrl(src);
  return src;
}

/**
 * 把待复制内容里的图片地址改写成代理直链，规避平台转存被防盗链拦截；
 * 顺手清掉平台必然拉不到的图（base64、blob、相对路径、本机地址），
 * 这些留在原文里只会让平台每张弹一次「转存图片地址不存在」。
 * @param {Element} root 容器
 * @param {'wechat'|'zhihu'|'csdn'|'juejin'} target
 * @param {'auto'|'all'|'off'} mode
 * @returns {{rewritten:number, removed:number, hosts:string[], unfetchable:string[]}}
 */
export function applyImageProxy(root, target, mode = 'auto') {
  const stats = { rewritten: 0, removed: 0, hosts: [], unfetchable: [] };
  for (const img of [...root.querySelectorAll('img')]) {
    const src = (img.getAttribute('src') || '').trim();
    const drop = () => {
      if (src && !stats.unfetchable.includes(src)) stats.unfetchable.push(src);
      img.remove();
      stats.removed++;
    };
    if (!src || !/^https?:\/\//i.test(src)) { drop(); continue; }
    let host = '';
    try { host = new URL(src).hostname.toLowerCase(); } catch { drop(); continue; }
    if (LOCAL_HOST.test(host)) { drop(); continue; }
    if (target === 'zhihu' || mode === 'off') continue;
    if (src.startsWith(IMAGE_PROXY)) continue;
    if (!shouldProxy(host, target, mode)) continue;
    img.setAttribute('src', proxiedUrl(src));
    stats.rewritten++;
    if (!stats.hosts.includes(host)) stats.hosts.push(host);
  }
  return stats;
}

/** 各平台的容器样式：知乎不加（交给知乎自己的字体），CSDN / 掘金给基础字号行高和字体栈 */
export function platformWrapper(target, font, leading) {
  if (target === 'zhihu') return '<section>';
  return '<section style="font-family:-apple-system,BlinkMacSystemFont,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;font-size:' + font + 'px;line-height:' + leading + ';color:#37333f;">';
}

export const PLATFORM_LABEL = {
  wechat: '公众号',
  zhihu: '知乎',
  csdn: 'CSDN',
  juejin: '掘金',
  markdown: 'Markdown 原文',
};
