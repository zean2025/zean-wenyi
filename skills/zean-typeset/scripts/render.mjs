#!/usr/bin/env node
/**
 * Zean Typeset skill renderer.
 *
 * Loads the local studio front end in headless Chrome, calls the app's
 * deterministic render bridge, then writes:
 *   - a preview HTML page with a rich-copy button
 *   - the resolved design spec
 *
 * No web backend or ZSXQ token is needed for typesetting.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  BACKGROUNDS,
  HEADINGS,
  IMAGE_MODES,
  IMAGE_PROXIES,
  THEMES,
  resolveHeading,
  resolveTheme,
} from './catalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(__dirname, '..');
const studioCandidates = [
  process.env.ZEAN_STUDIO_ROOT,
  path.resolve(skillDir, 'studio'),
  path.resolve(skillDir, 'templates', 'studio'),
  path.resolve(skillDir, '..', '..', 'studio'),
  path.resolve(process.cwd(), 'studio'),
  path.resolve(process.cwd(), '..', 'studio'),
].filter(Boolean);
const studioDir =
  studioCandidates.find((candidate) =>
    fs.existsSync(path.join(candidate, 'index.html')),
  ) || studioCandidates[0];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function fail(message) {
  const error = new Error(message);
  error.isSkillError = true;
  throw error;
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    const name = key.slice(2);
    const next = argv[i + 1];
    if (next == null || next.startsWith('--')) {
      args[name] = true;
    } else {
      args[name] = next;
      i += 1;
    }
  }
  return args;
}

function readText(file) {
  if (file === '-') {
    return fs.readFileSync(0, 'utf8');
  }
  return fs.readFileSync(file, 'utf8');
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(value, fallback) {
  const text = String(value || '')
    .replace(/[\\/:*?"<>|#%{}$!'@+`=~,;]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return text || fallback;
}

function numberIn(value, fallback, min, max, label) {
  if (value == null || value === '') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    fail(`${label} 需要在 ${min}–${max} 之间，收到 ${value}`);
  }
  return number;
}

function boolOr(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

function optionalNumber(value, min, max, label) {
  if (value == null || value === '') return undefined;
  return numberIn(value, 0, min, max, label);
}

function resolveOption(catalog, value, fallback, label) {
  if (value == null || value === '') return fallback;
  const text = String(value).trim();
  if (Object.prototype.hasOwnProperty.call(catalog, text)) return text;
  for (const [key, name] of Object.entries(catalog)) {
    if (String(name) === text) return key;
  }
  fail(`未知${label}「${text}」。可选：${Object.keys(catalog).join(' / ')}`);
}

function validateSpec(raw) {
  const spec = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const wantedTheme = spec.theme || spec['主题'] || 'warm';
  const theme = resolveTheme(wantedTheme);
  if (!theme) {
    fail(`未知主题「${wantedTheme}」。可选：${Object.values(THEMES).map((t) => t.name).join(' / ')}`);
  }

  const wantedHeading = spec.headingStyle || spec.heading || spec['标题样式'] || 'auto';
  const headingStyle = resolveHeading(wantedHeading);
  if (!headingStyle) {
    fail(`未知标题样式「${wantedHeading}」。可选：${Object.values(HEADINGS).map((h) => h.name).join(' / ')}`);
  }

  const backgroundInput = spec.bgstyle || spec.background;
  const bgstyle = resolveOption(BACKGROUNDS, backgroundInput, 'none', '背景');
  const imageInput = spec.imgcarousel || spec.images || spec.imageMode;
  const imgcarousel = resolveOption(IMAGE_MODES, imageInput, 'swipe', '图片排布');
  const proxyInput = spec.imgproxy || spec.imageProxy;
  const imgproxy = resolveOption(IMAGE_PROXIES, proxyInput, 'auto', '图片代理');

  const accent = spec.accent == null ? '' : String(spec.accent).trim();
  if (accent && !/^#[0-9a-f]{6}$/i.test(accent)) {
    fail(`强调色需要是六位十六进制，例如 #059669，收到 ${accent}`);
  }

  const config = {
    theme,
    headingStyle,
    bgstyle,
    labels: boolOr(spec.labels, false),
    showtitle: boolOr(spec.showtitle, true),
    imgborder: boolOr(spec.imgborder, true),
    brandtoggle: boolOr(spec.brandtoggle, false),
    footnotes: boolOr(spec.footnotes, true),
    imgcarousel,
    imgproxy,
  };
  const font = optionalNumber(spec.font, 14, 20, '字号');
  const leading = optionalNumber(spec.leading, 1.5, 2.4, '行高');
  const spacing = optionalNumber(spec.spacing, 0, 48, '段间距');
  const padx = optionalNumber(spec.padx, 0, 40, '左右边距');
  const gridsize = optionalNumber(spec.gridsize, 8, 80, '图案间距');
  if (font != null) config.font = font;
  if (leading != null) config.leading = leading;
  if (spacing != null) config.spacing = spacing;
  if (padx != null) config.padx = padx;
  if (gridsize != null) config.gridsize = gridsize;
  if (accent) config.accent = accent;

  return {
    config,
    theme,
    headingStyle,
    bio: typeof spec.bio === 'string' ? spec.bio : '',
    title: typeof spec.title === 'string' ? spec.title : '',
  };
}

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    /* Fall back to the Playwright already installed by the sync backend. */
  }
  const fallback = path.join(
    studioDir,
    'zsxq-sync',
    'node_modules',
    'playwright',
    'index.mjs',
  );
  if (fs.existsSync(fallback)) {
    return await import(pathToFileURL(fallback).href);
  }
  fail(
    '没有找到 Playwright。请在技能目录运行 npm install，或先安装 studio/zsxq-sync 的后端依赖。',
  );
}

async function launchBrowser(chromium) {
  const channels = [process.env.PLAYWRIGHT_CHANNEL, 'chrome', 'msedge'].filter(Boolean);
  for (const channel of channels) {
    try {
      return await chromium.launch({ headless: true, channel });
    } catch {
      /* try next */
    }
  }
  try {
    return await chromium.launch({ headless: true });
  } catch (error) {
    fail(
      `无法启动浏览器：${error.message}。请安装 Chrome / Edge，或在 skills/zean-typeset 运行 npx playwright install chromium。`,
    );
  }
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    try {
      const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(requestUrl.pathname);
      const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const target = path.resolve(studioDir, relative);
      if (!target.startsWith(studioDir + path.sep) && target !== path.join(studioDir, 'index.html')) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(target).pipe(res);
    } catch (error) {
      res.writeHead(500);
      res.end(String(error.message || error));
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, port: address.port });
    });
  });
}

function buildPreview({ result, title, themeName, headingName }) {
  const safeTitle = escapeHtml(title || result.title || '公众号排版');
  const safeTheme = escapeHtml(themeName);
  const safeHeading = escapeHtml(headingName);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle} · 排版预览</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #f2efe8;
    color: #171614;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  .z-bar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 13px 20px;
    border-bottom: 1px solid #ddd7ca;
    background: rgba(246, 243, 236, 0.94);
    backdrop-filter: blur(10px);
  }
  .z-bar strong { display: block; font-family: Georgia, "Songti SC", serif; font-size: 17px; }
  .z-bar small { display: block; margin-top: 2px; font-size: 10px; color: #8b8578; letter-spacing: .04em; }
  .z-bar button {
    height: 34px;
    padding: 0 14px;
    border: 1px solid #171614;
    border-radius: 7px;
    background: #171614;
    color: #fff;
    font-size: 12px;
    cursor: pointer;
  }
  .z-bar button:hover { opacity: .86; }
  .z-page {
    width: min(760px, calc(100% - 28px));
    margin: 24px auto 40px;
    background: #fff;
    box-shadow: 0 20px 60px -30px rgba(23, 20, 15, .42);
  }
  #article { padding: 38px 42px 44px; }
  #article > *:first-child { margin-top: 0 !important; }
  .z-note { margin: 0 0 40px; text-align: center; font-size: 11px; color: #8b8578; }
  @media (max-width: 560px) {
    #article { padding: 26px 20px 32px; }
    .z-bar { padding: 10px 12px; }
    .z-bar small { display: none; }
  }
</style>
</head>
<body>
  <div class="z-bar">
    <div>
      <strong>${safeTitle}</strong>
      <small>${safeTheme} · ${safeHeading} · 泽安文译排版</small>
    </div>
    <button id="z-copy" type="button">复制到公众号</button>
  </div>
  <main class="z-page"><article id="article">${result.html}</article></main>
  <p class="z-note">复制按钮会写入富文本和纯文本。若浏览器限制剪贴板，请全选正文后手动复制。</p>
  <script>
    (function () {
      var button = document.getElementById('z-copy');
      var article = document.getElementById('article');
      async function copyRich() {
        var html = article.innerHTML;
        var text = article.innerText;
        try {
          if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([
              new ClipboardItem({
                'text/html': new Blob([html], { type: 'text/html' }),
                'text/plain': new Blob([text], { type: 'text/plain' })
              })
            ]);
          } else {
            var range = document.createRange();
            range.selectNodeContents(article);
            var selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            if (!document.execCommand('copy')) throw new Error('execCommand copy failed');
            selection.removeAllRanges();
          }
          button.textContent = '已复制 ✓';
          setTimeout(function () { button.textContent = '复制到公众号'; }, 1800);
        } catch (error) {
          var range = document.createRange();
          range.selectNodeContents(article);
          var selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          button.textContent = '已全选，请按 Ctrl/Cmd+C';
        }
      }
      button.addEventListener('click', copyRich);
    })();
  </script>
</body>
</html>`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.md && !args.markdown) {
    fail('缺少 --md 文章文件。示例：node scripts/render.mjs --md examples/sample.md --spec examples/sample.spec.json');
  }
  if (!fs.existsSync(path.join(studioDir, 'index.html'))) {
    fail(`找不到 studio 前端：${studioDir}。请设置 ZEAN_STUDIO_ROOT 指向 studio 目录。`);
  }

  const markdown = readText(args.md || args.markdown);
  if (!markdown.trim()) fail('Markdown 是空的。');

  let rawSpec = {};
  if (args.spec && args.spec !== true) {
    rawSpec = JSON.parse(readText(args.spec));
  }
  const prepared = validateSpec(rawSpec);
  const headingName = HEADINGS[prepared.headingStyle]?.name || prepared.headingStyle;
  const themeName = THEMES[prepared.theme]?.name || prepared.theme;
  const h1 = (markdown.match(/^#\s+(.+)$/m) || [])[1] || '';
  const title = String(args.title || prepared.title || h1 || path.basename(args.md || 'article', path.extname(args.md || ''))).trim();

  const { chromium } = await loadPlaywright();
  const { server, port } = await startStaticServer();
  let browser;
  try {
    browser = await launchBrowser(chromium);
    const page = await browser.newPage({
      viewport: { width: 1200, height: 900 },
      locale: 'zh-CN',
    });
    await page.goto(`http://127.0.0.1:${port}/?skill=1`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForFunction(
      () => window.ZeanTypeset && typeof window.ZeanTypeset.render === 'function',
      { timeout: 15000 },
    );
    const result = await page.evaluate(
      ({ markdownText, titleText, bioText, config }) =>
        window.ZeanTypeset.render({
          markdown: markdownText,
          title: titleText,
          bio: bioText,
          config,
        }),
      {
        markdownText: markdown,
        titleText: title,
        bioText: prepared.bio,
        config: prepared.config,
      },
    );
    if (!result || !result.ok || typeof result.html !== 'string') {
      fail('渲染引擎没有返回 HTML。');
    }

    const outDir = path.resolve(args.out || path.join(skillDir, 'output'));
    fs.mkdirSync(outDir, { recursive: true });
    const slug = slugify(title, 'article');
    const previewPath = path.join(outDir, `${slug}.html`);
    const specPath = path.join(outDir, `${slug}.spec.json`);
    fs.writeFileSync(
      previewPath,
      buildPreview({ result, title, themeName, headingName }),
      'utf8',
    );
    fs.writeFileSync(
      specPath,
      JSON.stringify(
        {
          title,
          markdownFile: path.resolve(args.md || args.markdown),
          theme: prepared.theme,
          themeName,
          headingStyle: prepared.headingStyle,
          headingName,
          config: result.config,
          issues: result.issues || [],
        },
        null,
        2,
      ),
      'utf8',
    );

    console.log(
      JSON.stringify(
        {
          ok: true,
          preview: previewPath,
          spec: specPath,
          title,
          theme: themeName,
          themeKey: prepared.theme,
          heading: headingName,
          headingKey: prepared.headingStyle,
          issues: result.issues || [],
          config: result.config,
        },
        null,
        2,
      ),
    );
  } finally {
    if (browser) await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 2000))]);
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(
    JSON.stringify(
      { ok: false, error: error && error.message ? error.message : String(error) },
      null,
      2,
    ),
  );
  process.exitCode = 1;
});
