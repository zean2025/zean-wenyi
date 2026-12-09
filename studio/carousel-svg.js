/* 图片轮播 SVG 生成器 —— 公众号自动轮播
 *
 * 背景：公众号编辑器粘贴时只保留「白名单内的 SMIL 动画标签」，
 *   不支持 CSS @keyframes / animation / transition，也不支持 JS。
 *   所以这里用纯 SMIL（<animateTransform type="translate">）实现图片自动横向循环轮播。
 *
 * 微信 SVG 白名单（查证自 WeChat md 仓库的 SKILL 约束）：
 *   允许：animateTransform(translate/scale/rotate)、animate(opacity/...)、set(visibility)
 *   禁止：id、class、defs、href/url(#id) 引用、外部 CSS、JS、foreignObject
 *
 * 因此这里刻意做到：
 *   1. 全部内联，不写 id / class / defs；
 *   2. 图片用 <image href="真实URL">，不用 <use> 或 <pattern>；
 *   3. 位移用 animateTransform，显隐用 set，透明度用 animate。
 */

/* 雾蓝主题观感色 */
const MIST = { bg: '#f4f7fa', border: '#4a7c9b', text: '#3d6a8a' };

/* 从已渲染的文章里提取画廊图片 URL（连续多图才算画廊）。
 * 依赖 image-gallery 打上的 data-image-group 结构：group > track > slide > img。 */
export function collectGalleryUrls(root) {
  const groups = [];
  for (const group of root.querySelectorAll('[data-image-group]')) {
    const urls = [];
    for (const img of group.querySelectorAll('img')) {
      const src = (img.getAttribute('src') || '').trim();
      if (src) urls.push(src);
    }
    if (urls.length >= 2) groups.push(urls);
  }
  return groups;
}

/* 对一组图片 URL 生成单张可循环轮播的 SVG。
 * 原理：把 N 张图横向排成一排，动画把整个画布从 0 平移到 -(N-1)*step，
 *   播放到最后再跳回第一帧，形成循环。
 * 用 animateTransform 的 values 列表实现「走到底 → 瞬间回到头」，
 *   并用 begin="0s" + dur 控制节奏，让最后一帧停留更久便于看清。 */
function buildCarouselSvg(urls, opts = {}) {
  const width = opts.width || 677;      // 公众号正文区近似宽度
  const height = opts.height || 380;    // 展示高度
  const gap = opts.gap || 8;            // 图片间距
  const holdMs = opts.holdMs || 2600;   // 每张停留毫秒
  const moveMs = opts.moveMs || 500;    // 滑动过渡毫秒
  const bg = opts.bg || '#f7f5f2';
  const border = opts.border || '#e3ddd3';
  const n = urls.length;
  const attr = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const step = width + gap;             // 每张占位宽度（含间距）

  // 时序设计：n 张图循环轮播。
  // 关键帧：起点(第0张) → 第0张停留结束 → 滑到第1张 → 第1张停留结束 → …… → 最后一张滑回第0张。
  // 共 2n+1 个关键帧。keyTimes 用累计时间/总时长精确算出，末位归一化到 1。
  const cycle = n * (holdMs + moveMs);  // 一轮总时长（毫秒）
  const values = [0];                    // 起点：第 0 张
  const keyTimes = [0];
  let t = 0;                             // 累计时间（毫秒）
  for (let i = 0; i < n; i++) {
    // 第 i 张停留结束（停留 holdMs）
    t += holdMs;
    values.push(-(step * i));
    keyTimes.push(t / cycle);
    // 滑到第 i+1 张（滑动 moveMs；最后一张滑回第 0 张）
    t += moveMs;
    values.push(-(step * ((i + 1) % n)));
    keyTimes.push(t / cycle);
  }
  // 末位归一化到 1（浮点误差），并确保最后一张滑回第 0 张与下轮起点一致
  keyTimes[keyTimes.length - 1] = 1;
  values[values.length - 1] = 0;

  const dur = ((holdMs + moveMs) * n) / 1000; // 总时长（秒）

  const imgs = urls.map((u, i) =>
    '<image href="' + attr(u) + '" x="' + (i * step) + '" y="0" width="' + width + '" height="' + height + '" preserveAspectRatio="xMidYMid meet" />'
  ).join('');

  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ' + width + ' ' + height + '" style="display:block;width:100%;max-width:' + width + 'px;height:auto;background:' + bg + ';border:1px solid ' + border + ';border-radius:10px;box-sizing:border-box;overflow:hidden;">' +
      '<g>' +
        '<animateTransform attributeName="transform" type="translate" values="' + values.join(';') + '" keyTimes="' + keyTimes.join(';') + '" dur="' + dur + 's" repeatCount="indefinite" calcMode="linear" />' +
        imgs +
      '</g>' +
    '</svg>';

  return svg;
}

/* 对一篇文章生成所有画廊的轮播 SVG 列表。
 * @param {Element} root 已渲染的 article
 * @param {Function} proxyFn 图片 URL 改写函数（走平台图片代理），返回改写后的 URL
 * @returns {string[]} 每段画廊一个 SVG 字符串 */
export function buildCarousels(root, proxyFn) {
  const groups = collectGalleryUrls(root);
  return groups.map(urls => {
    const mapped = urls.map(u => (proxyFn ? proxyFn(u) : u));
    return buildCarouselSvg(mapped);
  });
}

/* 生成「竖排图 + 序号标注」的图集 HTML（公众号复制输出用）。
 *
 * 背景：订阅号正文里「点序号切换」的三条技术路线全部被微信堵死——
 *   JS 交互被剥、SVG <set>/事件触发不在白名单、正文 <a href="#锚点"> 超链接被剥。
 *   所以这里不追求「点击切换」，只做最稳的「竖排多图 + 每张图下方序号标注」，
 *   读者往下滚动逐张看，序号清晰、层次分明，100% 不失效。
 *
 * 结构：每张图一个容器，图下方标「图 N / 总数」，雾蓝配色。
 */
function buildClickCarouselSvg(urls, opts = {}) {
  const n = urls.length;

  const figures = urls.map((u, i) => {
    return (
      '<section style="margin:14px 0;">' +
        '<img src="' + u + '" style="display:block;width:100%;height:auto;border-radius:8px;" />' +
        '<p style="text-align:center;font-size:13px;color:' + MIST.text + ';margin:6px 0 0;">图 ' + (i + 1) + ' / ' + n + '</p>' +
      '</section>'
    );
  }).join('');

  const html =
    '<section style="margin:16px 0;">' +
      figures +
    '</section>';

  return html;
}

export { buildCarouselSvg, buildClickCarouselSvg };
