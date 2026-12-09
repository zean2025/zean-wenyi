/* ============================================================
   泽安文译 · Atelier shell
   UI chrome only. The rendering / copy engine lives in app.js.
   ============================================================ */
(function () {
  "use strict";

  var $ = function (id) {
    return document.getElementById(id);
  };
  var root = document.documentElement;

  /* ------------------------------------------------------------
     1. Appearance (light / dark UI)
     ------------------------------------------------------------ */

  var THEME_KEY = "zean-studio-ui-theme";
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function currentUiTheme() {
    return root.getAttribute("data-ui-theme") === "dark" ? "dark" : "light";
  }

  function applyUiTheme(mode, persist) {
    root.setAttribute("data-ui-theme", mode);
    if (metaTheme) metaTheme.setAttribute("content", mode === "dark" ? "#0D0D0F" : "#F3F0E9");
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, mode);
      } catch (e) {}
    }
  }

  applyUiTheme(currentUiTheme(), false);

  var themeToggle = $("ui-theme");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyUiTheme(currentUiTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* ------------------------------------------------------------
     2. Inspector tabs
     ------------------------------------------------------------ */

  var TAB_KEY = "zean-studio-inspector-tab";
  var tabButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-panel-target]")
  );
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));

  function showPanel(name, persist) {
    var valid = tabButtons.some(function (button) {
      return button.getAttribute("data-panel-target") === name;
    });
    if (!valid) name = "theme";

    tabButtons.forEach(function (button) {
      var active = button.getAttribute("data-panel-target") === name;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.setAttribute("tabindex", active ? "0" : "-1");
    });

    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-panel") !== name;
    });

    if (persist) {
      try {
        localStorage.setItem(TAB_KEY, name);
      } catch (e) {}
    }
  }

  tabButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      showPanel(button.getAttribute("data-panel-target"), true);
    });
    button.addEventListener("keydown", function (event) {
      var index = tabButtons.indexOf(button);
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        var next = (index + (event.key === "ArrowRight" ? 1 : -1) + tabButtons.length) % tabButtons.length;
        tabButtons[next].focus();
        tabButtons[next].click();
      }
    });
  });

  var savedTab = null;
  try {
    savedTab = localStorage.getItem(TAB_KEY);
  } catch (e) {}
  showPanel(savedTab || "theme", false);

  /* ------------------------------------------------------------
     3. Inspector drawer (small screens)
     ------------------------------------------------------------ */

  function closeDrawer() {
    document.body.classList.remove("settings-open");
    var toggle = $("settings-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  var closeBtn = $("inspector-close");
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);

  var scrim = $("settings-scrim");
  if (scrim) scrim.addEventListener("click", closeDrawer);

  function openPanel(name) {
    showPanel(name, true);
    if (window.matchMedia("(max-width: 1120px)").matches) {
      document.body.classList.add("settings-open");
      var toggle = $("settings-toggle");
      if (toggle) toggle.setAttribute("aria-expanded", "true");
    }
  }

  /* ------------------------------------------------------------
     4. Range sliders — filled track + accent readout
     ------------------------------------------------------------ */

  var rangeIds = ["font", "leading", "spacing", "padx", "gridsize"];

  function syncRange(range) {
    if (!range) return;
    var min = Number(range.min || 0);
    var max = Number(range.max || 100);
    var value = Number(range.value);
    var pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
    range.style.setProperty("--fill", pct.toFixed(2) + "%");
  }

  function syncAccent() {
    var accent = $("accent");
    var output = $("accentvalue");
    if (accent && output) output.textContent = accent.value;
  }

  function syncControls() {
    rangeIds.forEach(function (id) {
      syncRange($(id));
    });
    syncAccent();
  }

  rangeIds.forEach(function (id) {
    var range = $(id);
    if (!range) return;
    syncRange(range);
    range.addEventListener("input", function () {
      syncRange(range);
    });
    range.addEventListener("change", function () {
      syncRange(range);
    });
  });

  var accentInput = $("accent");
  if (accentInput) {
    accentInput.addEventListener("input", syncAccent);
    accentInput.addEventListener("change", syncAccent);
  }

  // app.js writes values programmatically on theme change / reset / restore.
  document.querySelectorAll("[data-theme], #reset").forEach(function (button) {
    button.addEventListener("click", function () {
      setTimeout(syncControls, 0);
      setTimeout(syncControls, 80);
    });
  });

  // Saved draft is restored by app.js (a module, runs right after this file).
  window.addEventListener("load", function () {
    syncControls();
    setTimeout(syncControls, 120);
  });

  /* ------------------------------------------------------------
     5. Resizable editor / preview split
     ------------------------------------------------------------ */

  var SPLIT_KEY = "zean-studio-split";
  var grid = document.querySelector(".edit-grid");
  var handle = $("split-handle");

  function setSplit(pct, persist) {
    if (!grid) return;
    var value = Math.max(32, Math.min(68, pct));
    grid.style.setProperty("--split", value.toFixed(2) + "%");
    if (handle) handle.setAttribute("aria-valuenow", Math.round(value));
    if (persist) {
      try {
        localStorage.setItem(SPLIT_KEY, String(value));
      } catch (e) {}
    }
  }

  if (grid) {
    var storedSplit = null;
    try {
      storedSplit = Number(localStorage.getItem(SPLIT_KEY));
    } catch (e) {}
    if (storedSplit && storedSplit >= 32 && storedSplit <= 68) setSplit(storedSplit, false);
  }

  if (grid && handle) {
    var dragging = false;

    handle.addEventListener("pointerdown", function (event) {
      if (window.matchMedia("(max-width: 860px)").matches) return;
      dragging = true;
      handle.classList.add("dragging");
      handle.setPointerCapture(event.pointerId);
      document.body.style.userSelect = "none";
      document.body.style.cursor = "col-resize";
      event.preventDefault();
    });

    handle.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      var rect = grid.getBoundingClientRect();
      if (!rect.width) return;
      setSplit(((event.clientX - rect.left) / rect.width) * 100, false);
    });

    function stopDrag(event) {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove("dragging");
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      if (event && handle.hasPointerCapture(event.pointerId)) {
        handle.releasePointerCapture(event.pointerId);
      }
      var current = parseFloat(grid.style.getPropertyValue("--split")) || 50;
      setSplit(current, true);
    }

    handle.addEventListener("pointerup", stopDrag);
    handle.addEventListener("pointercancel", stopDrag);

    handle.addEventListener("dblclick", function () {
      setSplit(50, true);
    });

    handle.addEventListener("keydown", function (event) {
      var current = parseFloat(grid.style.getPropertyValue("--split")) || 50;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSplit(current - 2, true);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setSplit(current + 2, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        setSplit(50, true);
      }
    });
  }

  /* ------------------------------------------------------------
     6. Mobile editor / preview switch
     ------------------------------------------------------------ */

  var mobileButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-mobile-view]")
  );

  function setMobileView(view) {
    document.body.classList.toggle("mobile-view-preview", view === "preview");
    mobileButtons.forEach(function (button) {
      var active = button.getAttribute("data-mobile-view") === view;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    // Give the newly visible pane a chance to measure before scroll-link recalibrates.
    setTimeout(function () {
      window.dispatchEvent(new Event("resize"));
    }, 40);
  }

  mobileButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setMobileView(button.getAttribute("data-mobile-view"));
    });
  });

  /* ------------------------------------------------------------
     6b. Mobile / desktop preview device
     ------------------------------------------------------------ */

  var DEVICE_KEY = "zean-studio-preview-device";
  var previewPane = document.querySelector(".preview-pane");
  var deviceButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-preview-device]")
  );
  var captionText = $("preview-caption-text");
  var previewNote = $("preview-note");

  function previewNoteFor(desktop) {
    if (!desktop) return "点击图片或视频编辑备注 · 多图按「细节 → 图片排布」输出";
    return window.matchMedia("(max-width: 860px)").matches
      ? "电脑版预览 · 点上方「原稿」查看原稿"
      : "电脑版预览 · 原稿保持可见，可继续编辑";
  }

  function setPreviewDevice(device, persist) {
    var desktop = device === "desktop";
    document.body.classList.toggle("preview-desktop", desktop);
    if (previewPane) {
      previewPane.classList.toggle("desktop-preview", desktop);
    }
    deviceButtons.forEach(function (button) {
      var active = button.getAttribute("data-preview-device") === device;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (captionText) {
      captionText.textContent = desktop
        ? "DESKTOP WEB PREVIEW"
        : "WECHAT MOBILE PREVIEW";
    }
    if (previewNote) {
      previewNote.textContent = previewNoteFor(desktop);
    }
    if (persist) {
      try {
        localStorage.setItem(DEVICE_KEY, desktop ? "desktop" : "mobile");
      } catch (e) {}
    }
    // The desktop frame is wider than the phone; let scroll-link recalibrate.
    setTimeout(function () {
      window.dispatchEvent(new Event("resize"));
    }, 40);
  }

  deviceButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setPreviewDevice(button.getAttribute("data-preview-device"), true);
    });
  });

  var savedDevice = null;
  try {
    savedDevice = localStorage.getItem(DEVICE_KEY);
  } catch (e) {}
  setPreviewDevice(savedDevice === "desktop" ? "desktop" : "mobile", false);

  window.addEventListener("resize", function () {
    if (previewNote && document.body.classList.contains("preview-desktop")) {
      previewNote.textContent = previewNoteFor(true);
    }
  });

  /* ------------------------------------------------------------
     7. Command palette
     ------------------------------------------------------------ */

  var palette = $("command-palette");
  var cmdInput = $("cmd-input");
  var cmdList = $("cmd-list");
  var cmdOpen = $("cmd-open");

  var commands = [
    {
      icon: "▣",
      title: "复制到公众号",
      desc: "保留完整排版，粘贴进公众号编辑器",
      key: "⌘↵",
      run: function () { $("copy").click(); }
    },
    {
      icon: "Md",
      title: "复制 Markdown 原文",
      desc: "适合掘金 / CSDN 的 Markdown 编辑器",
      run: function () {
        var item = document.querySelector('[data-copy="markdown"]');
        if (item) item.click();
      }
    },
    {
      icon: "↓",
      title: "导出 Markdown 原稿",
      desc: "保存为 .md 文件",
      run: function () { $("export").click(); }
    },
    {
      icon: "↥",
      title: "导入文章",
      desc: "读取本地的 Markdown / 文本文件",
      run: function () { $("import").click(); }
    },
    {
      icon: "</>",
      title: "导出排版 HTML",
      desc: "生成独立的、所见即所得的网页",
      run: function () { $("html").click(); }
    },
    {
      icon: "✓",
      title: "检查输出",
      desc: "预检图片、链接与平台兼容性",
      run: function () { $("check").click(); }
    },
    {
      icon: "◻",
      title: "打开主题面板",
      desc: "在 8 套刊物主题之间切换",
      run: function () { openPanel("theme"); }
    },
    {
      icon: "Aa",
      title: "打开标题样式",
      desc: "19 种标题设计，点击即应用全文",
      run: function () { openPanel("heading"); }
    },
    {
      icon: "◎",
      title: "同步到知识星球",
      desc: "按已保存的默认星球一键发布",
      run: function () { $("zsxq-sync").click(); }
    },
    {
      icon: "⌨",
      title: "聚焦 Markdown 原稿",
      desc: "把光标放回编辑器",
      run: function () { $("source").focus(); }
    },
    {
      icon: "✧",
      title: "整理格式",
      desc: "清理标题空格与多余的 Markdown 包装",
      run: function () { $("normalize").click(); }
    },
    {
      icon: "◐",
      title: "切换明暗外观",
      desc: "界面主题，不影响文章排版",
      run: function () { applyUiTheme(currentUiTheme() === "dark" ? "light" : "dark", true); }
    },
    {
      icon: "✦",
      title: "载入示例文章",
      desc: "用示例内容快速体验整套排版",
      run: function () { $("sample").click(); }
    }
  ];

  var paletteIndex = 0;
  var paletteResults = [];

  function renderPalette(query) {
    if (!cmdList) return;
    var keyword = String(query || "").trim().toLowerCase();
    paletteResults = commands.filter(function (command) {
      return (
        !keyword ||
        command.title.toLowerCase().indexOf(keyword) >= 0 ||
        command.desc.toLowerCase().indexOf(keyword) >= 0
      );
    });

    cmdList.replaceChildren();
    paletteIndex = 0;

    if (!paletteResults.length) {
      var empty = document.createElement("div");
      empty.className = "cmd-empty";
      empty.textContent = "没有找到相关命令";
      cmdList.append(empty);
      return;
    }

    paletteResults.forEach(function (command, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "cmd-item" + (index === 0 ? " active" : "");
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(index === 0));

      var icon = document.createElement("span");
      icon.className = "cmd-icon";
      icon.textContent = command.icon;

      var text = document.createElement("span");
      text.className = "cmd-text";
      var title = document.createElement("b");
      title.textContent = command.title;
      var desc = document.createElement("small");
      desc.textContent = command.desc;
      text.append(title, desc);

      button.append(icon, text);

      if (command.key) {
        var key = document.createElement("span");
        key.className = "cmd-key";
        key.textContent = command.key;
        button.append(key);
      }

      button.addEventListener("click", function () {
        closePalette();
        setTimeout(command.run, 30);
      });

      cmdList.append(button);
    });
  }

  function highlightPaletteItem(index) {
    if (!cmdList) return;
    var items = Array.prototype.slice.call(cmdList.querySelectorAll(".cmd-item"));
    if (!items.length) return;
    paletteIndex = (index + items.length) % items.length;
    items.forEach(function (item, i) {
      item.classList.toggle("active", i === paletteIndex);
      item.setAttribute("aria-selected", String(i === paletteIndex));
    });
    var active = items[paletteIndex];
    active.scrollIntoView({ block: "nearest" });
  }

  function openPalette() {
    if (!palette) return;
    if (root.classList.contains("locked") || document.getElementById("login-gate")) return;
    if (document.querySelector("dialog[open]")) return;
    renderPalette("");
    if (cmdInput) cmdInput.value = "";
    palette.showModal();
    if (cmdInput) {
      cmdInput.focus();
      cmdInput.select();
    }
  }

  function closePalette() {
    if (palette && palette.open) palette.close();
  }

  if (cmdOpen) cmdOpen.addEventListener("click", openPalette);

  if (cmdInput) {
    cmdInput.addEventListener("input", function () {
      renderPalette(cmdInput.value);
    });
    cmdInput.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        highlightPaletteItem(paletteIndex + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        highlightPaletteItem(paletteIndex - 1);
      } else if (event.key === "Enter") {
        event.preventDefault();
        var command = paletteResults[paletteIndex];
        if (command) {
          closePalette();
          setTimeout(command.run, 30);
        }
      }
    });
  }

  if (palette) {
    palette.addEventListener("click", function (event) {
      if (event.target === palette) closePalette();
    });
  }

  document.addEventListener("keydown", function (event) {
    var meta = event.metaKey || event.ctrlKey;
    if (meta && !event.shiftKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (palette && palette.open) closePalette();
      else openPalette();
    }
    if (event.key === "Escape") {
      closeDrawer();
      var openDialog = document.querySelector("dialog[open]");
      if (openDialog && openDialog === palette) closePalette();
    }
  });

  /* ------------------------------------------------------------
     8. Small conveniences
     ------------------------------------------------------------ */

  // Clicking the dimmed page behind any modal closes it (native dialogs only).
  document.querySelectorAll("dialog").forEach(function (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
  });

  // Keep the drawer/toggle state understandable if the viewport grows.
  window.addEventListener("resize", function () {
    if (!window.matchMedia("(max-width: 1120px)").matches) {
      document.body.classList.remove("settings-open");
    }
  });
})();
