/**
 * 知识星球扫码登录会话
 *
 * 后端用 Playwright 打开 wx.zsxq.com 登录页，截取微信登录二维码；
 * 前端展示二维码，用户用微信扫码后，后端读取 zsxq_access_token 并
 * 一次性返回给发起扫码的客户端。token 不落库，不共享。
 */

import crypto from 'node:crypto';
import { chromium } from 'playwright';

const LOGIN_URL = 'https://wx.zsxq.com/login';
const SESSION_TTL = 5 * 60 * 1000;
const MAX_SESSIONS = 4;
const sessions = new Map();

async function launchBrowser() {
  const channels = [process.env.PLAYWRIGHT_CHANNEL, 'chrome', 'msedge'].filter(Boolean);
  for (const channel of channels) {
    try {
      return await chromium.launch({ headless: true, channel });
    } catch {
      /* try next */
    }
  }
  return chromium.launch({ headless: true });
}

async function closeSession(id) {
  const session = sessions.get(id);
  if (!session) return false;
  sessions.delete(id);
  try {
    await session.browser.close();
  } catch {
    /* ignore */
  }
  return true;
}

async function closeOldestIfNeeded() {
  if (sessions.size < MAX_SESSIONS) return;
  const oldest = [...sessions.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
  if (oldest) await closeSession(oldest.id);
}

export async function createQrLoginSession() {
  await closeOldestIfNeeded();

  const browser = await launchBrowser();
  let context = null;
  try {
    context = await browser.newContext({
      viewport: { width: 520, height: 720 },
      deviceScaleFactor: 2,
      locale: 'zh-CN',
    });
    const page = await context.newPage();
    await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(900);

    // 登录页先展示「获取登录二维码」；点击后可能出现隐私协议确认。
    const qrButton = page.getByText('获取登录二维码', { exact: true });
    if (await qrButton.count()) {
      await qrButton.first().click({ timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(500);
    }

    const agree = page.getByText('同意', { exact: true });
    if (await agree.count()) {
      await agree.first().click({ timeout: 5000 }).catch(() => {});
    }

    const qrFrame = page.locator('iframe[src*="open.weixin.qq.com/connect/qrconnect"]').first();
    await qrFrame.waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(800);

    const box = await qrFrame.boundingBox();
    let buffer;
    if (box) {
      const pad = 6;
      buffer = await page.screenshot({
        type: 'png',
        clip: {
          x: Math.max(0, box.x - pad),
          y: Math.max(0, box.y - pad),
          width: Math.min(520, box.width + pad * 2),
          height: Math.min(720, box.height + pad * 2),
        },
      });
    } else {
      buffer = await page.screenshot({ type: 'png' });
    }

    const id = crypto.randomBytes(24).toString('hex');
    const session = {
      id,
      browser,
      context,
      page,
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL,
    };
    sessions.set(id, session);

    return {
      id,
      qr: 'data:image/png;base64,' + buffer.toString('base64'),
      expiresAt: session.expiresAt,
    };
  } catch (error) {
    try {
      if (context) await context.close();
    } catch {
      /* ignore */
    }
    try {
      await browser.close();
    } catch {
      /* ignore */
    }
    throw error;
  }
}

export async function getQrLoginStatus(id) {
  const session = sessions.get(id);
  if (!session) return { status: 'expired' };

  if (Date.now() > session.expiresAt || session.page.isClosed()) {
    await closeSession(id);
    return { status: 'expired' };
  }

  try {
    const cookies = await session.context.cookies();
    const token = cookies.find((cookie) => cookie.name === 'zsxq_access_token')?.value || '';
    if (token) {
      await closeSession(id);
      return { status: 'authorized', token };
    }
  } catch {
    /* keep pending */
  }

  return { status: 'pending', expiresAt: session.expiresAt };
}

export async function cancelQrLoginSession(id) {
  return closeSession(id);
}

const sweeper = setInterval(() => {
  for (const [id, session] of sessions) {
    if (Date.now() > session.expiresAt) closeSession(id);
  }
}, 30000);
if (typeof sweeper.unref === 'function') sweeper.unref();
