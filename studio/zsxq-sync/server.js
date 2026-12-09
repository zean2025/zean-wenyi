/**
 * 泽安文译 - 知识星球同步后端
 *
 * 职责：
 *  1. 每个客户端随请求携带自己的 zsxq_access_token
 *  2. 调用知识星球 API：读星球列表、图片上传、发话题
 *  3. 长文章（图片+文字）通过 Playwright 浏览器模拟发布
 *
 * 注意：长文章无官方 API，只能走浏览器；话题/图片可走 API。
 */

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createApiRouter } from './api.js';
import { publishArticle } from './publish.js';
import { createQrLoginSession, getQrLoginStatus, cancelQrLoginSession } from './qr-login.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json({ limit: '20mb' }));

// 本地静态页（如 127.0.0.1:8123）和同步服务（8787）是跨域关系。
// 只放行 localhost / 127.0.0.1 的本地页面，避免把 token 接口暴露给任意站点；
// 部署到站点时通过 nginx 的 /zsxq 同源访问，不需要 CORS。
app.use((req, res, next) => {
  const origin = req.headers.origin || '';
  const localOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
  if (localOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-ZSXQ-Token');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const PORT = process.env.PORT || 8787;

// 每个客户端在请求头里带自己的 zsxq_access_token；后端不保存统一 token。
// 这样不同浏览器可以各自同步自己的知识星球账号，互不覆盖。
function userToken(req) {
  return String(req.headers['x-zsxq-token'] || '').trim();
}

function requireUserToken(req, res, next) {
  if (!userToken(req)) {
    return res.status(401).json({
      ok: false,
      error: '请先填写自己的 zsxq_access_token',
    });
  }
  next();
}

// 数据目录：存访问统计等本地数据；客户端 token 不落库
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 访问统计接口保持公开；其余 API 必须带当前客户端自己的 token。
app.use('/api', (req, res, next) => {
  if (req.path === '/visit' || req.path === '/visits' || req.path.startsWith('/qr-login')) return next();
  return requireUserToken(req, res, next);
});

// 扫码登录：公开接口，每个客户端生成自己的微信二维码，扫码后一次性取回 token。
app.post('/api/qr-login', async (req, res) => {
  try {
    const session = await createQrLoginSession();
    res.json({ ok: true, ...session });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || '无法生成登录二维码' });
  }
});

app.get('/api/qr-login/:id', async (req, res) => {
  try {
    const status = await getQrLoginStatus(req.params.id);
    res.json({ ok: true, ...status });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || '读取扫码状态失败' });
  }
});

app.delete('/api/qr-login/:id', async (req, res) => {
  await cancelQrLoginSession(req.params.id);
  res.json({ ok: true });
});

// 统一挂 API
app.use('/api', createApiRouter(DATA_DIR));

/** 发布长文章（Playwright 浏览器模拟） */
app.post('/api/publish-article', async (req, res) => {
  const token = userToken(req);
  const { group_id, title, content, images = [] } = req.body || {};
  if (!group_id || !title || !content) {
    return res.status(400).json({ ok: false, error: '缺少 group_id / title / content' });
  }

  // 同步执行发布（长文章发布耗时较长，直接同步返回结果）
  const result = await publishArticle({
    token,
    groupId: group_id,
    title,
    content,
    images,
  });

  if (!result.ok) {
    return res.status(500).json(result);
  }
  res.json(result);
});

// 健康检查
app.get('/health', (_req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[zsxq-sync] listening on http://127.0.0.1:${PORT}`);
});
