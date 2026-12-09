/* 泽安文译 · 登录门禁
 * 账号密码由管理员提供；纯前端校验，通过后存一个 session 标记。
 */
(function () {
  'use strict';

  // 凭据的 sha256(用户名 + ':' + 密码)。不存明文账号或密码。
  var CREDENTIAL_HASHES = [
    '7e8404ccb39bc21e7ce1823db2caafd43344d3431f5f52cf655ad02309641376',
    '3931c2f9752f8deba0d3d20e1b6b390ddf1105171b893bf188369194ad2e7269'
  ];
  var SESSION_KEY = 'zean-typeset-auth';
  var SESSION_TTL = 1000 * 60 * 60 * 24; // 24 小时

  function hash(u, p) {
    var s = u + ':' + p;
    var buf = new TextEncoder().encode(s);
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    });
  }

  function authed() {
    try {
      var v = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (v && v.ts && Date.now() - v.ts < SESSION_TTL) return true;
    } catch (e) {}
    return false;
  }

  function unlock() {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ts: Date.now() }));
    } catch (e) {}
    var layer = document.getElementById('login-gate');
    if (layer) layer.remove();
    document.documentElement.classList.remove('locked');
    document.body.classList.remove('locked');
  }

  function showError(msg) {
    var el = document.getElementById('login-err');
    if (el) { el.textContent = msg; el.style.opacity = '1'; }
  }

  function buildGate() {
    var layer = document.createElement('div');
    layer.id = 'login-gate';
    layer.innerHTML =
      '<div class="gate-card">' +
        '<div class="gate-brand"><span class="mark">Z<span></span></span><strong>\u6cfd\u5b89\u6587\u8bd1</strong></div>' +
        '<p class="gate-sub">\u8bf7\u767b\u5f55\u540e\u4f7f\u7528</p>' +
        '<form id="gate-form" autocomplete="off">' +
          '<label class="gate-field"><span>\u8d26\u53f7</span><input id="gate-user" type="text" placeholder="\u8bf7\u8f93\u5165\u8d26\u53f7" autocapitalize="off" /></label>' +
          '<label class="gate-field"><span>\u5bc6\u7801</span><input id="gate-pass" type="password" placeholder="\u8bf7\u8f93\u5165\u5bc6\u7801" /></label>' +
          '<p class="gate-err" id="login-err"></p>' +
          '<button type="submit" class="gate-btn">\u767b\u5f55</button>' +
        '</form>' +
        '<div class="gate-group">' +
          '<a class="gate-group-qr" href="wechat-group.png" target="_blank" rel="noopener" aria-label="\u6253\u5f00\u5fae\u4fe1\u4ea4\u6d41\u7fa4\u4e8c\u7ef4\u7801">' +
            '<img src="wechat-group.png" alt="\u5fae\u4fe1\u4ea4\u6d41\u7fa4\u4e8c\u7ef4\u7801">' +
          '</a>' +
          '<div class="gate-group-info">' +
            '<strong>\u626b\u7801\u8fdb\u7fa4\u9886\u53d6\u9884\u89c8\u8d26\u53f7</strong>' +
            '<span>\u5fae\u4fe1\u53f7\uff1azzling2024</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.documentElement.classList.add('locked');
    document.body.classList.add('locked');
    document.body.insertBefore(layer, document.body.firstChild);

    var form = layer.querySelector('#gate-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = (layer.querySelector('#gate-user').value || '').trim();
      var p = layer.querySelector('#gate-pass').value || '';
      if (!u || !p) { showError('\u8bf7\u8f93\u5165\u8d26\u53f7\u548c\u5bc6\u7801'); return; }
      hash(u, p).then(function (got) {
        if (CREDENTIAL_HASHES.indexOf(got) !== -1) { unlock(); }
        else { showError('\u8d26\u53f7\u6216\u5bc6\u7801\u4e0d\u5bf9'); }
      }).catch(function () {
        showError('\u6821\u9a8c\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5');
      });
    });
  }

  if (authed()) {
    return; // 已登录，直接放行，不拦截
  }
  buildGate();
})();
