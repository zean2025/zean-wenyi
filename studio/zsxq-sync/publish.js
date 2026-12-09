/**
 * 长文章发布（Playwright 浏览器模拟）
 *
 * 知识星球长文章无官方 API，只能浏览器模拟。核心流程：
 *  1. 打开 wx.zsxq.com，注入 zsxq_access_token
 *  2. 进入目标星球，点「写文章」
 *  3. 填标题 + 正文
 *  4. 下载排版结果里的图片 → 用编辑器「插入图片」上传
 *  5. 点发布
 *
 * ⚠️ 知识星球前端 DOM 会改版，选择器集中在这里维护。
 */

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

// 选择器集中管理（改版时只改这里）
// 优先使用系统已安装的 Chrome / Edge，避免必须下载 Playwright 自带 Chromium。
// 可用 PLAYWRIGHT_CHANNEL=chrome 或 msedge 指定；都没有时再回落到 Playwright 浏览器。
async function launchBrowser() {
  const candidates = [process.env.PLAYWRIGHT_CHANNEL, 'chrome', 'msedge'].filter(Boolean);
  for (const channel of candidates) {
    try {
      return await chromium.launch({ headless: true, channel });
    } catch {
      /* try the next channel */
    }
  }
  return chromium.launch({ headless: true });
}

const SEL = {
  // 写文章入口按钮（常见文案）
  writeArticleBtn:
    'button:has-text("写文章"), a:has-text("写文章"), [class*="write"]:has-text("文章")',
  // 标题输入框
  titleInput: 'input[placeholder*="标题"], [contenteditable="true"][data-placeholder*="标题"]',
  // 正文富文本编辑区（知识星球长文编辑器基于 quill / contenteditable）
  editor: '.ql-editor, [contenteditable="true"]',
  // 插入图片按钮
  insertImageBtn: 'button:has-text("图片"), [class*="image"]:has-text("图片")',
  // 发布按钮
  publishBtn: 'button:has-text("发布"), button:has-text("发表")',
};

/**
 * 下载图片到本地临时文件
 * @returns {string|null} 本地路径
 */
async function downloadImage(url) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      },
    });
    if (!res.ok) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    const ext = (res.headers.get('content-type') || '').includes('png') ? 'png' : 'jpg';
    const tmp = path.join(os.tmpdir(), `zsxq_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`);
    fs.writeFileSync(tmp, buf);
    return tmp;
  } catch {
    return null;
  }
}

/**
 * 从 HTML 中提取图片地址（排版工具产出的 <img src>）
 */
function extractImages(html) {
  const urls = [];
  const re = /<img[^>]+src=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] && !urls.includes(m[1])) urls.push(m[1]);
  }
  return urls;
}

/**
 * 发布长文章
 * @param {object} opts
 * @param {string} opts.token        zsxq_access_token
 * @param {string} opts.groupId      星球 ID
 * @param {string} opts.title        标题
 * @param {string} opts.content      正文（纯文本，保留换行）
 * @param {string[]} [opts.images]   图片 URL 列表（后端会下载再重传）
 * @param {function} [opts.onProgress] 进度回调
 */
export async function publishArticle(opts) {
  const { token, groupId, title, content, images = [], onProgress } = opts;
  const report = (msg) => {
    console.log('[publish]', msg);
    if (onProgress) onProgress(msg);
  };

  const browser = await launchBrowser();
  const context = await browser.newContext();
  await context.addCookies([
    { name: 'zsxq_access_token', value: token, domain: '.zsxq.com', path: '/' },
  ]);

  const page = await context.newPage();
  const downloaded = []; // 本地临时图片，最后清理

  try {
    report(`进入星球 ${groupId}`);
    await page.goto(`https://wx.zsxq.com/group/${groupId}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForTimeout(2500);

    report('点击「写文章」');
    await page.click(SEL.writeArticleBtn, { timeout: 15000 });
    await page.waitForTimeout(2000);

    report('填写标题');
    const titleLoc = page.locator(SEL.titleInput).first();
    await titleLoc.waitFor({ timeout: 10000 });
    await titleLoc.click();
    await page.keyboard.type(title, { delay: 30 });

    report('填写正文');
    const editor = page.locator(SEL.editor).first();
    await editor.waitFor({ timeout: 10000 });
    await editor.click();

    // 逐段填入（保留换行）
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim() === '') {
        await page.keyboard.press('Enter');
      } else {
        await page.keyboard.type(line, { delay: 15 });
        if (i < lines.length - 1) await page.keyboard.press('Enter');
      }
    }

    // 上传图片
    if (images.length) {
      report(`开始上传 ${images.length} 张图片`);
      for (let i = 0; i < images.length; i++) {
        const url = images[i];
        report(`下载图片 ${i + 1}/${images.length}`);
        const local = await downloadImage(url);
        if (!local) {
          report(`图片下载失败，跳过: ${url}`);
          continue;
        }
        downloaded.push(local);

        report(`上传图片 ${i + 1}/${images.length} 到星球`);
        try {
          // 点插入图片，弹出文件选择
          await page.click(SEL.insertImageBtn, { timeout: 5000 });
          const [chooser] = await Promise.all([
            page.waitForEvent('filechooser', { timeout: 8000 }),
          ]);
          await chooser.setFiles(local);
          await page.waitForTimeout(1500);
        } catch (e) {
          report(`图片上传异常: ${e.message}`);
        }
      }
    }

    report('点击发布');
    await page.click(SEL.publishBtn, { timeout: 15000 });
    await page.waitForTimeout(4000);

    return { ok: true, url: page.url(), title };
  } catch (e) {
    report(`发布失败: ${e.message}`);
    return { ok: false, error: e.message };
  } finally {
    // 清理临时图片
    for (const f of downloaded) {
      try {
        fs.unlinkSync(f);
      } catch {
        /* ignore */
      }
    }
    await browser.close();
  }
}

export { extractImages };
