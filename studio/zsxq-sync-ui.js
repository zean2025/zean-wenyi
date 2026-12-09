/**
 * 泽安文译 · 知识星球同步 UI
 *
 * 配置项（由用户在「同步设置」里填写）：
 *  1. 同步服务地址：本地默认 http://127.0.0.1:8787；部署到站点可填 /zsxq
 *  2. zsxq_access_token：微信扫码自动获取，或登录 wx.zsxq.com 后从 Cookie 复制
 *  3. 默认星球：连接后从星球列表里选择
 *
 * 每个客户端自己的 token 存在当前浏览器 localStorage，并随请求发送；
 * 后端不保存统一 token。
 */
(function () {
  'use strict';

  var CONFIG_KEY = 'zean-zsxq-config';
  var DEFAULT_ENDPOINT = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
    ? 'http://127.0.0.1:8787'
    : '/zsxq';
  var resolvedEndpoint = '';
  var activeToken = '';
  var toastTimer = 0;

  var qrDialog = null;
  var qrSessionId = '';
  var qrPollTimer = 0;
  var qrPolling = false;
  var qrFinished = false;
  var qrBase = '';
  var qrRequestSeq = 0;
  var qrSuccess = null;
  var qrCancel = null;

  function $(id) {
    return document.getElementById(id);
  }

  function toast(message) {
    var el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('visible');
    }, 4200);
  }

  function loadConfig() {
    try {
      return JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function saveConfig(patch) {
    var cfg = Object.assign({}, loadConfig(), patch);
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
    } catch (e) {}
    return cfg;
  }

  function normalizeEndpoint(value) {
    var v = String(value || '').trim();
    if (!v) return DEFAULT_ENDPOINT;
    if (v.charAt(0) === '/') return v.replace(/\/+$/, '') || '/';
    if (!/^https?:\/\//i.test(v)) v = 'http://' + v;
    return v.replace(/\/+$/, '');
  }

  function currentEndpoint() {
    return resolvedEndpoint || normalizeEndpoint(loadConfig().endpoint || DEFAULT_ENDPOINT);
  }

  async function request(base, path, options) {
    var opts = Object.assign({ cache: 'no-store' }, options || {});
    if (path.indexOf('/api/') === 0) {
      var headers = Object.assign({}, opts.headers || {});
      var token = (activeToken || loadConfig().token || '').trim();
      if (token) headers['X-ZSXQ-Token'] = token;
      opts.headers = headers;
    }
    var res = await fetch(base + path, opts);
    var data = null;
    try {
      data = await res.json();
    } catch (e) {}
    return { res: res, data: data };
  }

  async function checkHealth(base) {
    try {
      var res = await fetch(base + '/health', { cache: 'no-store' });
      if (!res.ok) return false;
      var data = await res.json();
      return !!(data && data.ok);
    } catch (e) {
      return false;
    }
  }

  /** 从排版结果里提取标题、纯文本正文、图片地址列表 */
  function collectArticleData() {
    var titleInput = $('title');
    var title = (titleInput && titleInput.value.trim()) || '未命名文章';

    var article = $('article');
    var text = '';
    var images = [];

    if (article) {
      var copy = article.cloneNode(true);

      for (var i = 0; i < copy.querySelectorAll('img').length; i++) {
        var img = copy.querySelectorAll('img')[i];
        var src = img.getAttribute('src') || img.getAttribute('data-src') || '';
        if (src && images.indexOf(src) < 0) images.push(src);
      }

      var blocks = [];
      var nodes = copy.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,pre');
      for (var j = 0; j < nodes.length; j++) {
        var t = nodes[j].textContent.trim();
        if (t) blocks.push(t);
      }
      text = blocks.join('\n');
    }

    return { title: title, text: text, images: images };
  }

  function fillGroups(select, groups, selectedId) {
    select.innerHTML = '';
    if (!groups.length) {
      var empty = document.createElement('option');
      empty.value = '';
      empty.textContent = '— 还没有读取到星球 —';
      select.append(empty);
      return;
    }

    function addOptions(parent, list) {
      list.forEach(function (group) {
        var option = document.createElement('option');
        option.value = group.group_id;
        option.textContent =
          group.name + (!group.managed && group.owner ? '（' + group.owner + '）' : '');
        if (String(group.group_id) === String(selectedId)) option.selected = true;
        parent.append(option);
      });
    }

    var hasFlags = groups.some(function (group) {
      return typeof group.managed === 'boolean';
    });
    if (!hasFlags) {
      addOptions(select, groups);
      return;
    }

    var managed = groups.filter(function (group) {
      return group.managed;
    });
    var joined = groups.filter(function (group) {
      return !group.managed;
    });

    if (managed.length) {
      var managedGroup = document.createElement('optgroup');
      managedGroup.label = '我管理的 · ' + managed.length;
      addOptions(managedGroup, managed);
      select.append(managedGroup);
    }
    if (joined.length) {
      var joinedGroup = document.createElement('optgroup');
      joinedGroup.label = '我加入的 · ' + joined.length;
      addOptions(joinedGroup, joined);
      select.append(joinedGroup);
    }
  }

  function setStatus(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.classList.remove('ok', 'err');
    if (type) el.classList.add(type);
  }

  /* ------------------------------------------------------------
     同步设置
     ------------------------------------------------------------ */

  var configState = { thenSync: false, groups: [] };

  function buildConfigDialog() {
    var dialog = $('zsxq-config-dialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'zsxq-config-dialog';
    dialog.className = 'zsxq-config-dialog';
    dialog.innerHTML =
      '<div class="zsxq-dialog-head">' +
        '<h3>同步设置</h3>' +
        '<button class="zsxq-close" type="button" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="zsxq-dialog-body">' +
        '<label class="zsxq-field">' +
          '<span>同步服务地址</span>' +
          '<input id="zsxq-endpoint" type="text" placeholder="http://127.0.0.1:8787" autocomplete="off">' +
        '</label>' +
        '<p class="zsxq-hint">本地使用 http://127.0.0.1:8787；部署到站点且已配置 nginx 时填 /zsxq。</p>' +
        '<label class="zsxq-field">' +
          '<span>zsxq_access_token</span>' +
          '<input id="zsxq-token" type="password" placeholder="粘贴 Cookie 里的 zsxq_access_token" autocomplete="off">' +
        '</label>' +
        '<p class="zsxq-hint">每个客户端用自己的账号。可以直接微信扫码，或打开 <a href="https://wx.zsxq.com/" target="_blank" rel="noopener">wx.zsxq.com</a> 后从 Cookie 复制 <code>zsxq_access_token</code>。Token 只保存在当前浏览器，并随请求发送。</p>' +
        '<div class="zsxq-scan-row"><button class="zsxq-scan" type="button">微信扫码登录</button><span>扫码后自动填入 token</span></div>' +
        '<div class="zsxq-config-status" id="zsxq-config-status">未连接</div>' +
        '<label class="zsxq-field">' +
          '<span>默认星球</span>' +
          '<select id="zsxq-config-group"></select>' +
        '</label>' +
      '</div>' +
      '<div class="zsxq-dialog-actions">' +
        '<button class="zsxq-cancel" type="button">取消</button>' +
        '<button class="zsxq-test" type="button">连接并读取星球</button>' +
        '<button class="zsxq-save primary" type="button">保存</button>' +
      '</div>';

    document.body.append(dialog);
    dialog.querySelector('.zsxq-close').addEventListener('click', function () {
      dialog.close();
    });
    dialog.querySelector('.zsxq-cancel').addEventListener('click', function () {
      dialog.close();
    });
    return dialog;
  }


  /* ------------------------------------------------------------
     微信扫码登录
     ------------------------------------------------------------ */

  function buildQrDialog() {
    if (qrDialog) return qrDialog;
    qrDialog = document.createElement('dialog');
    qrDialog.id = 'zsxq-qr-dialog';
    qrDialog.className = 'zsxq-qr-dialog';
    qrDialog.innerHTML =
      '<div class="zsxq-dialog-head">' +
        '<h3>微信扫码登录</h3>' +
        '<button class="zsxq-qr-close" type="button" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="zsxq-qr-body">' +
        '<div class="zsxq-qr-frame"><img id="zsxq-qr-image" alt="知识星球登录二维码" hidden></div>' +
        '<p class="zsxq-qr-status" id="zsxq-qr-status">正在生成二维码…</p>' +
        '<p class="zsxq-qr-note">请用微信扫一扫登录知识星球。扫码成功后会自动把 token 填入当前客户端的同步设置，token 只保存在本浏览器。<br>扫码即表示你同意知识星球的《用户协议》和《隐私政策》。</p>' +
      '</div>' +
      '<div class="zsxq-dialog-actions">' +
        '<button class="zsxq-qr-cancel" type="button">取消</button>' +
        '<button class="zsxq-qr-refresh" type="button">刷新二维码</button>' +
      '</div>';
    document.body.append(qrDialog);
    qrDialog.querySelector('.zsxq-qr-close').addEventListener('click', cancelQrLogin);
    qrDialog.querySelector('.zsxq-qr-cancel').addEventListener('click', cancelQrLogin);
    qrDialog.querySelector('.zsxq-qr-refresh').addEventListener('click', function () {
      if (!qrFinished) newQrSession();
    });
    qrDialog.addEventListener('close', function () {
      if (!qrFinished) cancelQrLogin();
    });
    return qrDialog;
  }

  function stopQrSession() {
    if (qrPollTimer) {
      clearInterval(qrPollTimer);
      qrPollTimer = 0;
    }
    var id = qrSessionId;
    qrSessionId = '';
    if (id && qrBase) {
      fetch(qrBase + '/api/qr-login/' + encodeURIComponent(id), { method: 'DELETE' }).catch(function () {});
    }
  }

  function finishQr(token) {
    if (qrFinished) return;
    qrFinished = true;
    stopQrSession();
    if (qrDialog && qrDialog.open) qrDialog.close();
    var callback = qrSuccess;
    qrSuccess = null;
    qrCancel = null;
    if (callback) callback(token);
  }

  function cancelQrLogin() {
    if (qrFinished) return;
    qrFinished = true;
    stopQrSession();
    if (qrDialog && qrDialog.open) qrDialog.close();
    var callback = qrCancel;
    qrSuccess = null;
    qrCancel = null;
    if (callback) callback();
  }

  async function newQrSession() {
    if (qrFinished || !qrDialog) return;
    var seq = ++qrRequestSeq;
    stopQrSession();

    var img = qrDialog.querySelector('#zsxq-qr-image');
    var status = qrDialog.querySelector('#zsxq-qr-status');
    var refresh = qrDialog.querySelector('.zsxq-qr-refresh');
    if (img) {
      img.removeAttribute('src');
      img.hidden = true;
    }
    if (status) {
      status.textContent = '正在打开知识星球登录页…';
      status.classList.remove('ok', 'err');
    }
    if (refresh) refresh.disabled = true;

    try {
      var response = await fetch(qrBase + '/api/qr-login', { method: 'POST' });
      var data = null;
      try {
        data = await response.json();
      } catch (e) {}
      if (!response.ok || !data || !data.ok) {
        throw new Error((data && data.error) || '无法生成登录二维码');
      }
      if (qrFinished || seq !== qrRequestSeq) {
        if (data.id) {
          fetch(qrBase + '/api/qr-login/' + encodeURIComponent(data.id), { method: 'DELETE' }).catch(function () {});
        }
        return;
      }
      qrSessionId = data.id;
      if (img) {
        img.src = data.qr;
        img.hidden = false;
      }
      if (status) {
        status.textContent = '请用微信扫码登录知识星球';
        status.classList.add('ok');
      }
      if (refresh) refresh.disabled = false;
      qrPollTimer = setInterval(pollQrLogin, 1500);
    } catch (error) {
      if (qrFinished || seq !== qrRequestSeq) return;
      if (status) {
        status.textContent = '生成二维码失败：' + (error.message || error);
        status.classList.add('err');
      }
      if (refresh) refresh.disabled = false;
    }
  }

  async function pollQrLogin() {
    if (qrFinished || qrPolling || !qrSessionId) return;
    qrPolling = true;
    var id = qrSessionId;
    var status = qrDialog && qrDialog.querySelector('#zsxq-qr-status');
    var refresh = qrDialog && qrDialog.querySelector('.zsxq-qr-refresh');
    try {
      var response = await fetch(qrBase + '/api/qr-login/' + encodeURIComponent(id), { cache: 'no-store' });
      var data = null;
      try {
        data = await response.json();
      } catch (e) {}
      if (qrFinished || id !== qrSessionId) return;
      if (!response.ok || !data || !data.ok) {
        throw new Error((data && data.error) || '读取扫码状态失败');
      }
      if (data.status === 'authorized' && data.token) {
        finishQr(data.token);
        return;
      }
      if (data.status === 'expired') {
        clearInterval(qrPollTimer);
        qrPollTimer = 0;
        qrSessionId = '';
        if (status) {
          status.textContent = '二维码已过期，请点「刷新二维码」';
          status.classList.add('err');
        }
        if (refresh) refresh.disabled = false;
      }
    } catch (error) {
      if (!qrFinished && status) {
        status.textContent = '等待扫码中…（暂时无法连接后端）';
        status.classList.add('err');
      }
    } finally {
      qrPolling = false;
    }
  }

  function startQrLogin(base, onSuccess, onCancel) {
    qrBase = normalizeEndpoint(base);
    qrSuccess = onSuccess;
    qrCancel = onCancel;
    qrFinished = false;
    qrRequestSeq = 0;
    stopQrSession();
    var dialog = buildQrDialog();
    var img = dialog.querySelector('#zsxq-qr-image');
    var status = dialog.querySelector('#zsxq-qr-status');
    var refresh = dialog.querySelector('.zsxq-qr-refresh');
    if (img) {
      img.removeAttribute('src');
      img.hidden = true;
    }
    if (status) {
      status.textContent = '正在生成二维码…';
      status.classList.remove('ok', 'err');
    }
    if (refresh) refresh.disabled = true;
    if (!dialog.open) dialog.showModal();
    newQrSession();
  }

  async function openConfig(options) {
    options = options || {};
    configState.thenSync = !!options.thenSync;
    var cfg = loadConfig();
    configState.groups = Array.isArray(cfg.groups) ? cfg.groups : [];

    var dialog = buildConfigDialog();
    var endpointInput = dialog.querySelector('#zsxq-endpoint');
    var tokenInput = dialog.querySelector('#zsxq-token');
    var status = dialog.querySelector('#zsxq-config-status');
    var groupSelect = dialog.querySelector('#zsxq-config-group');
    var testBtn = dialog.querySelector('.zsxq-test');
    var saveBtn = dialog.querySelector('.zsxq-save');
    var scanBtn = dialog.querySelector('.zsxq-scan');

    endpointInput.value = cfg.endpoint || DEFAULT_ENDPOINT;
    activeToken = cfg.token || '';
    tokenInput.value = activeToken;
    tokenInput.addEventListener('input', function () {
      activeToken = tokenInput.value.trim();
    });
    fillGroups(groupSelect, configState.groups, cfg.groupId);
    setStatus(status, options.message || '未连接');

    if (scanBtn) {
      scanBtn.onclick = function () {
        var base = normalizeEndpoint(endpointInput.value);
        endpointInput.value = base;
        saveConfig({ endpoint: base });
        dialog.close();
        startQrLogin(
          base,
          function (token) {
            saveConfig({ endpoint: base, token: token });
            openConfig({ message: '扫码成功，正在读取星球…' });
          },
          function () {
            openConfig({ message: '扫码已取消。' });
          }
        );
      };
    }

    testBtn.onclick = async function () {
      var base = normalizeEndpoint(endpointInput.value);
      endpointInput.value = base;
      activeToken = tokenInput.value.trim();
      testBtn.disabled = true;
      setStatus(status, '正在连接…');

      try {
        if (!(await checkHealth(base))) {
          setStatus(status, '无法连接同步服务。请先在 zsxq-sync 目录运行 npm start。', 'err');
          return;
        }
        if (!activeToken) {
          setStatus(status, '请先填写自己的 zsxq_access_token。', 'err');
          return;
        }

        var result = await request(base, '/api/groups');
        if (result.res.status === 401) {
          setStatus(status, (result.data && result.data.error) || 'token 无效或已过期，请重新获取。', 'err');
          return;
        }
        if (!result.res.ok || !result.data || !result.data.ok) {
          setStatus(status, (result.data && result.data.error) || '读取星球失败', 'err');
          return;
        }

        resolvedEndpoint = base;
        configState.groups = result.data.groups || [];
        fillGroups(groupSelect, configState.groups, loadConfig().groupId);
        saveConfig({ endpoint: base, token: activeToken, groups: configState.groups });
        setStatus(status, '已连接 · 共 ' + configState.groups.length + ' 个星球', 'ok');
      } catch (e) {
        setStatus(status, '连接失败：' + (e.message || e), 'err');
      } finally {
        testBtn.disabled = false;
      }
    };

    saveBtn.onclick = function () {
      var base = normalizeEndpoint(endpointInput.value);
      var option = groupSelect.selectedOptions[0];
      if (!option || !option.value) {
        setStatus(status, '请先连接并选择一个星球。', 'err');
        return;
      }
      resolvedEndpoint = base;
      saveConfig({
        endpoint: base,
        token: tokenInput.value.trim(),
        groupId: option.value,
        groupName: option.textContent,
        groups: configState.groups,
      });
      dialog.close();
      toast('同步设置已保存');
      if (configState.thenSync) setTimeout(startSync, 60);
    };

    dialog.showModal();

    // 打开时静默探测一次：服务在线且当前客户端已有 token 就刷新星球列表。
    (async function () {
      var base = normalizeEndpoint(endpointInput.value);
      var token = tokenInput.value.trim();
      try {
        if (!(await checkHealth(base))) {
          if (!options.message) {
            setStatus(status, '同步服务未连接，请先启动 zsxq-sync 后端。', 'err');
          }
          return;
        }
        if (!token) {
          setStatus(status, '服务在线，请粘贴你自己的 token 后连接。', 'ok');
          return;
        }
        var result = await request(base, '/api/groups');
        if (result.res.status === 401) {
          setStatus(status, (result.data && result.data.error) || 'token 无效或已过期，请更新。', 'err');
          return;
        }
        if (!result.res.ok || !result.data || !result.data.ok) {
          setStatus(status, (result.data && result.data.error) || '读取星球失败', 'err');
          return;
        }
        resolvedEndpoint = base;
        configState.groups = result.data.groups || [];
        fillGroups(groupSelect, configState.groups, loadConfig().groupId);
        saveConfig({ endpoint: base, token: token, groups: configState.groups });
        setStatus(status, '已连接 · 共 ' + configState.groups.length + ' 个星球', 'ok');
      } catch (e) {}
    })();
  }

  /* ------------------------------------------------------------
     同步文章
     ------------------------------------------------------------ */

  function buildSyncDialog() {
    var dialog = $('zsxq-dialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'zsxq-dialog';
    dialog.innerHTML =
      '<div class="zsxq-dialog-head">' +
        '<h3>同步到知识星球</h3>' +
        '<button class="zsxq-close" type="button" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="zsxq-dialog-body">' +
        '<label class="zsxq-field">' +
          '<span>目标星球</span>' +
          '<select id="zsxq-group"></select>' +
        '</label>' +
        '<label class="zsxq-field">' +
          '<span>文章标题</span>' +
          '<input id="zsxq-title" type="text">' +
        '</label>' +
        '<div class="zsxq-meta" id="zsxq-meta"></div>' +
        '<div class="zsxq-warn">长文章通过浏览器模拟发布，需要十几秒到几十秒。请保持同步后端运行，不要关闭本页。</div>' +
      '</div>' +
      '<div class="zsxq-dialog-actions">' +
        '<button class="zsxq-settings-link" type="button">同步设置</button>' +
        '<button class="zsxq-cancel" type="button">取消</button>' +
        '<button class="zsxq-go primary" type="button">发布到星球</button>' +
      '</div>';

    document.body.append(dialog);
    dialog.querySelector('.zsxq-close').addEventListener('click', function () {
      dialog.close();
    });
    dialog.querySelector('.zsxq-cancel').addEventListener('click', function () {
      dialog.close();
    });
    dialog.querySelector('.zsxq-settings-link').addEventListener('click', function () {
      dialog.close();
      openConfig({ thenSync: true });
    });
    return dialog;
  }

  function openSyncDialog(groups, data, selectedId, base) {
    var dialog = buildSyncDialog();
    var select = dialog.querySelector('#zsxq-group');
    var titleInput = dialog.querySelector('#zsxq-title');
    var meta = dialog.querySelector('#zsxq-meta');
    var goBtn = dialog.querySelector('.zsxq-go');

    fillGroups(select, groups, selectedId || loadConfig().groupId);
    titleInput.value = data.title;
    meta.textContent = '正文约 ' + data.text.length + ' 字 · 图片 ' + data.images.length + ' 张';

    goBtn.disabled = false;
    goBtn.textContent = '发布到星球';

    goBtn.onclick = async function () {
      var groupId = select.value;
      var title = titleInput.value.trim();
      if (!groupId) {
        toast('请先选择目标星球');
        return;
      }
      if (!title) {
        toast('标题不能为空');
        return;
      }

      goBtn.disabled = true;
      goBtn.textContent = '发布中…';
      toast('开始同步，请稍候…');

      try {
        var result = await request(base, '/api/publish-article', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            group_id: groupId,
            title: title,
            content: data.text,
            images: data.images,
          }),
        });

        if (result.res.ok && result.data && result.data.ok) {
          toast('已同步到知识星球');
          dialog.close();
        } else if (result.res.status === 401) {
          var errorMessage = (result.data && result.data.error) || '知识星球登录已过期，请更新 token';
          toast(errorMessage);
          dialog.close();
          openConfig({ thenSync: true, message: errorMessage });
        } else {
          toast('同步失败：' + ((result.data && result.data.error) || '未知错误'));
        }
      } catch (e) {
        toast('同步失败：' + (e.message || e));
      } finally {
        goBtn.disabled = false;
        goBtn.textContent = '发布到星球';
      }
    };

    dialog.showModal();
  }

  async function startSync() {
    var cfg = loadConfig();
    if (!cfg.token) {
      openConfig({ thenSync: true, message: '先填写自己的 zsxq_access_token。' });
      return;
    }
    if (!cfg.groupId) {
      openConfig({ thenSync: true, message: '先配置同步服务和默认星球。' });
      return;
    }

    var data = collectArticleData();
    if (!data.text.trim()) {
      toast('正文还是空的，先写点内容再同步。');
      return;
    }

    var btn = $('zsxq-sync');
    var label = btn && btn.querySelector('.zsxq-label');
    if (btn) btn.disabled = true;
    if (label) label.textContent = '连接中…';

    var base = currentEndpoint();
    try {
      if (!(await checkHealth(base))) {
        openConfig({ thenSync: true, message: '同步服务未连接，请先启动 zsxq-sync 后端。' });
        return;
      }

      var result = await request(base, '/api/groups');
      if (result.res.status === 401) {
        openConfig({ thenSync: true, message: (result.data && result.data.error) || 'token 已过期，请更新后再试。' });
        return;
      }

      var groups =
        result.res.ok && result.data && result.data.ok && Array.isArray(result.data.groups)
          ? result.data.groups
          : cfg.groups || [];

      if (!groups.length) {
        openConfig({ thenSync: true, message: '没有读到星球，请检查 token。' });
        return;
      }

      if (result.res.ok && result.data && result.data.ok) {
        saveConfig({ endpoint: base, groups: groups });
      }

      var selected = groups.find(function (group) {
        return String(group.group_id) === String(cfg.groupId);
      }) || groups[0];

      if (String(selected.group_id) !== String(cfg.groupId)) {
        saveConfig({ groupId: selected.group_id, groupName: selected.name });
      }

      resolvedEndpoint = base;
      openSyncDialog(groups, data, selected.group_id, base);
    } catch (e) {
      openConfig({ thenSync: true, message: '同步服务未连接：' + (e.message || e) });
    } finally {
      if (btn) btn.disabled = false;
      if (label) label.textContent = '同步到星球';
    }
  }

  function init() {
    var btn = $('zsxq-sync');
    if (!btn) return;
    btn.addEventListener('click', startSync);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
