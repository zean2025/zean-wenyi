/* 访问统计 · 轻量计数
   数据来自同步后端的 /api/visit 和 /api/visits；
   后端不可用时不影响编辑，只显示“访问统计”。 */
(function () {
  'use strict';

  var CONFIG_KEY = 'zean-zsxq-config';
  var VISITOR_KEY = 'zean-visitor-id';
  var DEFAULT_LOCAL = 'http://127.0.0.1:8787';
  var dialog;
  var lastSummary = null;
  var loading = false;

  function $(id) {
    return document.getElementById(id);
  }

  function normalizeEndpoint(value) {
    var v = String(value || '').trim();
    if (!v) return '';
    if (v.charAt(0) === '/') return v.replace(/\/+$/, '') || '/';
    if (!/^https?:\/\//i.test(v)) v = 'http://' + v;
    return v.replace(/\/+$/, '');
  }

  function endpoint() {
    try {
      var cfg = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}') || {};
      if (cfg.endpoint) return normalizeEndpoint(cfg.endpoint);
    } catch (e) {}
    var host = location.hostname;
    var local = host === '127.0.0.1' || host === 'localhost' || host === '[::1]';
    return local ? DEFAULT_LOCAL : '/zsxq';
  }

  function visitorId() {
    try {
      var saved = localStorage.getItem(VISITOR_KEY);
      if (saved) return saved;
      var id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(VISITOR_KEY, id);
      return id;
    } catch (e) {
      return 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }
  }

  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function setStatText(summary) {
    var stat = $('visit-stat-text');
    if (!stat) return;
    if (!summary) {
      stat.textContent = '访问统计';
      return;
    }
    stat.textContent =
      '今日 ' + num(summary.today && summary.today.views) + ' · 总 ' + num(summary.total && summary.total.views);
  }

  function render(summary) {
    lastSummary = summary;
    setStatText(summary);
    var fields = {
      'visit-today': summary.today && summary.today.views,
      'visit-today-unique': summary.today && summary.today.visitors,
      'visit-total': summary.total && summary.total.views,
      'visit-total-unique': summary.total && summary.total.visitors,
    };
    Object.keys(fields).forEach(function (id) {
      var el = $(id);
      if (el) el.textContent = num(fields[id]).toLocaleString();
    });

    var daysEl = $('visit-days');
    if (!daysEl) return;
    daysEl.innerHTML = '';
    var days = Array.isArray(summary.days) ? summary.days : [];
    var max = Math.max(1, Math.max.apply(null, days.map(function (day) { return num(day.views); })));
    days.forEach(function (day) {
      var item = document.createElement('div');
      item.className = 'visit-day';
      item.title = day.date + ' · ' + num(day.views) + ' 次浏览 · ' + num(day.visitors) + ' 位访客';

      var count = document.createElement('b');
      count.textContent = num(day.views);
      var bar = document.createElement('span');
      bar.className = 'visit-bar';
      bar.style.height = Math.max(3, Math.round((num(day.views) / max) * 54)) + 'px';
      var label = document.createElement('small');
      label.textContent = String(day.date || '').slice(5).replace('-', '/');

      item.append(count, bar, label);
      daysEl.append(item);
    });
  }

  function setNote(text) {
    var note = $('visit-note');
    if (note) note.textContent = text;
  }

  async function api(path, options) {
    var res = await fetch(endpoint() + path, Object.assign({ cache: 'no-store' }, options || {}));
    var data = null;
    try {
      data = await res.json();
    } catch (e) {}
    if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || '统计服务不可用');
    return data;
  }

  async function record() {
    try {
      var data = await api('/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_id: visitorId() }),
      });
      render(data);
    } catch (e) {
      setStatText(null);
    }
  }

  function buildDialog() {
    dialog = $('visit-dialog');
    if (!dialog) return;
    var close = $('visit-close');
    if (close) close.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
  }

  async function openDialog() {
    buildDialog();
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    if (lastSummary) render(lastSummary);
    if (loading) return;
    loading = true;
    setNote('正在读取访问统计…');
    try {
      var data = await api('/api/visits');
      render(data);
      setNote('统计来自同步后端；只有能连接该后端的访问会被计入。访客 ID 只保存在本机浏览器。');
    } catch (e) {
      setNote('无法连接统计后端。请确认 zsxq-sync 后端已启动，或在同步设置里配置正确的服务地址。');
    } finally {
      loading = false;
    }
  }

  function init() {
    var button = $('visit-stat');
    if (!button) return;
    button.addEventListener('click', openDialog);
    record();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
