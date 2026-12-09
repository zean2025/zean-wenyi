/**
 * 知识星球 API 封装 + 路由
 *
 * API 基址：https://api.zsxq.com
 * 认证：Cookie: zsxq_access_token={token}
 *
 * 官方 API 能力（可走接口）：
 *  - 星球列表：GET /v2/groups   （注意：旧版 /v1.10/groups 已弃用）
 *  - 发话题/问答/作业：POST /v2/groups/{group_id}/topics
 *  - 图片上传：POST /v2/files/{group_id}/images  → 返回 upload_key
 *
 * 长文章（article）无官方 API，需 Playwright 浏览器模拟（见 publish.js）。
 */

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'https://api.zsxq.com';

// 关键：知识星球对非官方工具做了风控，必须带完整浏览器头，否则 code:1059 拦截
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Origin: 'https://wx.zsxq.com',
  Referer: 'https://wx.zsxq.com/',
};

/** 每个客户端随请求带来的 token，后端不保存统一 token */
function tokenOf(req) {
  return String(req.headers['x-zsxq-token'] || '').trim();
}

/** 访问统计：按天存浏览量 / 去重访客。数据只留在本地 data/visits.json。 */
function visitDayKey(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
}

function readVisits(dataDir) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(dataDir, 'visits.json'), 'utf8'));
    return {
      total: Number(data.total) || 0,
      visitors: data.visitors && typeof data.visitors === 'object' ? data.visitors : {},
      days: data.days && typeof data.days === 'object' ? data.days : {},
    };
  } catch {
    return { total: 0, visitors: {}, days: {} };
  }
}

function writeVisits(dataDir, data) {
  fs.writeFileSync(path.join(dataDir, 'visits.json'), JSON.stringify(data));
}

function visitSummary(data) {
  const todayKey = visitDayKey();
  const today = data.days[todayKey] || { views: 0, visitors: [] };
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const key = visitDayKey(new Date(Date.now() - i * 86400000));
    const item = data.days[key] || { views: 0, visitors: [] };
    days.push({
      date: key,
      views: Number(item.views) || 0,
      visitors: Array.isArray(item.visitors) ? item.visitors.length : 0,
    });
  }
  return {
    total: {
      views: Number(data.total) || 0,
      visitors: Object.keys(data.visitors || {}).length,
    },
    today: {
      views: Number(today.views) || 0,
      visitors: Array.isArray(today.visitors) ? today.visitors.length : 0,
    },
    days,
  };
}

/** 带认证的请求 */
async function apiRequest(pathname, { token, method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${API_BASE}${pathname}`, {
    method,
    headers: {
      Cookie: `zsxq_access_token=${token}`,
      'Content-Type': 'application/json',
      ...BROWSER_HEADERS,
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const status = res.status;
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }

  return { status, data };
}

export function createApiRouter(dataDir) {
  const router = express.Router();

  /** 记录一次访问（公开接口，不存 IP） */
  router.post('/visit', (req, res) => {
    const visitorId = String(req.body?.visitor_id || '').trim().slice(0, 80) || 'anonymous';
    const data = readVisits(dataDir);
    const today = visitDayKey();
    const day = data.days[today] || { views: 0, visitors: [] };

    data.total = (Number(data.total) || 0) + 1;
    data.visitors = data.visitors || {};
    data.visitors[visitorId] = true;
    data.days = data.days || {};
    day.views = (Number(day.views) || 0) + 1;
    day.visitors = Array.isArray(day.visitors) ? day.visitors : [];
    if (!day.visitors.includes(visitorId)) day.visitors.push(visitorId);
    data.days[today] = day;

    // 只保留最近 30 天，避免文件无限增长。
    const keys = Object.keys(data.days).sort();
    if (keys.length > 30) {
      for (const key of keys.slice(0, keys.length - 30)) delete data.days[key];
    }

    writeVisits(dataDir, data);
    res.json({ ok: true, ...visitSummary(data) });
  });

  /** 读取访问统计（公开接口，只有汇总数据） */
  router.get('/visits', (req, res) => {
    res.json({ ok: true, ...visitSummary(readVisits(dataDir)) });
  });

  /** 健康 + token 状态（token 由每个客户端自己携带） */
  router.get('/status', (req, res) => {
    res.json({
      loggedIn: !!tokenOf(req),
      groups: [],
    });
  });

  /** 读星球列表（用 token 调官方接口） */
  router.get('/groups', async (req, res) => {
    const token = tokenOf(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: '请先填写自己的 zsxq_access_token' });
    }

    const [groupsResult, selfResult] = await Promise.all([
      apiRequest('/v2/groups', { token }),
      apiRequest('/v2/users/self', { token }),
    ]);
    if (groupsResult.status === 401) {
      return res.status(401).json({ ok: false, error: 'token 已过期，请重新扫码' });
    }
    if (groupsResult.status !== 200) {
      return res.status(groupsResult.status).json({ ok: false, error: '读取星球列表失败', raw: groupsResult.data });
    }

    const selfId = selfResult.data?.resp_data?.user?.user_id;
    // 抽取有用字段；把我作为星主 / 管理员的星球标记出来并置顶，方便在长列表里找到。
    const groups = (groupsResult.data?.resp_data?.groups || []).map((g) => {
      const ownerId = g.owner?.user_id;
      const isOwner = selfId != null && String(ownerId) === String(selfId);
      const isAdmin = selfId != null && (g.admin_ids || []).map(String).includes(String(selfId));
      return {
        group_id: g.group_id,
        name: g.name,
        owner: g.owner?.name || '',
        owner_id: ownerId ?? null,
        avatar: g.avatar_url || g.background_url || '',
        is_owner: isOwner,
        is_admin: isAdmin,
        managed: isOwner || isAdmin,
      };
    });
    groups.sort((a, b) => Number(b.managed) - Number(a.managed));

    res.json({ ok: true, groups });
  });

  /** 发话题（talk）。已实测可用。支持纯文字 + 图片 upload_key */
  router.post('/publish-topic', async (req, res) => {
    const token = tokenOf(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: '请先填写自己的 zsxq_access_token' });
    }
    const { group_id, text, type = 'talk', title, images } = req.body || {};
    if (!group_id || !text) {
      return res.status(400).json({ ok: false, error: '缺少 group_id 或 text' });
    }

    const reqData = {
      type,
      text,
    };
    if (title) reqData.title = title;
    // images: [{upload_key, width, height}]
    if (Array.isArray(images) && images.length) {
      reqData.image_count = images.length;
      reqData.images = images.map((i) => ({
        upload_key: i.upload_key,
        width: i.width || 800,
        height: i.height || 600,
      }));
    }

    const { status, data } = await apiRequest(`/v2/groups/${group_id}/topics`, {
      token,
      method: 'POST',
      body: { req_data: reqData },
    });

    if (status === 401) {
      return res.status(401).json({ ok: false, error: 'token 已过期，请重新扫码' });
    }
    if (status !== 200) {
      return res.status(status).json({ ok: false, error: '发布失败', raw: data });
    }

    res.json({
      ok: true,
      topic_id: data?.resp_data?.topic?.topic_id,
    });
  });

  /** 图片上传：返回 upload_key，供发帖/发长文引用 */
  router.post('/upload-image', async (req, res) => {
    const token = tokenOf(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: '请先填写自己的 zsxq_access_token' });
    }
    const { group_id, base64 } = req.body || {};
    if (!group_id || !base64) {
      return res.status(400).json({ ok: false, error: '缺少 group_id 或 base64 图片' });
    }

    // base64 → buffer
    const mimeMatch = base64.match(/^data:(image\/[a-zA-Z+]+);base64,(.*)$/);
    let buf;
    let mime = 'image/png';
    if (mimeMatch) {
      mime = mimeMatch[1];
      buf = Buffer.from(mimeMatch[2], 'base64');
    } else {
      buf = Buffer.from(base64, 'base64');
    }

    const ext = mime.split('/')[1] || 'png';
    const filename = `upload_${Date.now()}.${ext}`;

    const form = new FormData();
    form.append('file', new Blob([buf], { type: mime }), filename);

    const res2 = await fetch(`${API_BASE}/v2/files/${group_id}/images`, {
      method: 'POST',
      headers: {
        Cookie: `zsxq_access_token=${token}`,
        ...BROWSER_HEADERS,
      },
      body: form,
    });

    const status = res2.status;
    let data = null;
    try {
      data = await res2.json();
    } catch {
      /* ignore */
    }

    if (status === 401) {
      return res.status(401).json({ ok: false, error: 'token 已过期' });
    }
    if (status !== 200) {
      return res.status(status).json({ ok: false, error: '图片上传失败', raw: data });
    }

    res.json({
      ok: true,
      upload_key: data?.resp_data?.upload_key,
      width: data?.resp_data?.width,
      height: data?.resp_data?.height,
    });
  });

  return router;
}
