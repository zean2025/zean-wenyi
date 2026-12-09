<div align="center">

# 泽安文译

**公众号排版工作室 + AI 排版 Skill**

把 Markdown 变成可以直接粘贴进微信公众号编辑器的精致排版。

**在线版（SaaS）**：<https://wenyi.zeanai.com/>

![License](https://img.shields.io/badge/license-AGPL--3.0-blue)
![Themes](https://img.shields.io/badge/themes-16-059669)
![Headings](https://img.shields.io/badge/headings-18-c8452f)
![Local first](https://img.shields.io/badge/local--first-yes-8b6f47)
[![GitHub](https://img.shields.io/badge/GitHub-zean2025%2Fzean--wenyi-181717?logo=github)](https://github.com/zean2025/zean-wenyi)

</div>

---

![泽安文译排版工作室](./docs/studio.png)

## 这是什么

泽安文译是一个**本地优先**的公众号排版工具：

- 左边写 Markdown，右边实时看公众号效果
- 16 套主题、18 种标题样式，标题、引用、强调、留白都能单独调
- 一键复制**样式全内联**的富文本到公众号编辑器
- 多图自动分组，支持左右滑动 / 自动轮播 / 竖排
- 可选：知识星球一键同步、微信扫码登录、访问统计
- 配套一个 AI Skill：用自然语言说风格，直接生成排版 HTML

核心排版不依赖后端；草稿和设置保存在当前浏览器。

## 快速开始

不想本地安装？直接打开在线版：<https://wenyi.zeanai.com/>。

扫码进群领取：

<p align="center">
  <img src="./docs/wechat-group.png" alt="微信交流群二维码" width="280"><br>
  <strong>扫码进群领取预览账号</strong><br>
  微信号：<code>zzling2024</code>
</p>

> 如果二维码失效，直接加微信号：zzling2024。

### 环境

- Python 3.9+（只用于本地静态服务器）
- Node.js 18+（知识星球同步后端和 AI Skill 需要）
- Chrome / Edge（或 Playwright Chromium）

### 启动网页版

```bash
git clone https://github.com/zean2025/zean-wenyi.git
cd zean-wenyi/studio
python serve.py
```

也可以直接下载仓库 ZIP，解压后进入 `studio/` 启动。

打开 <http://127.0.0.1:8123>。


### 可选：启动知识星球同步后端

只有使用「同步到星球」、扫码登录或访问统计时才需要。

```bash
cd studio/zsxq-sync
npm ci
npm start
```

后端默认监听 `http://127.0.0.1:8787`，只绑定本机。

### 可选：使用 AI Skill

```bash
cd skills/zean-typeset
npm install
node scripts/render.mjs \
  --md examples/sample.md \
  --spec examples/sample.spec.json \
  --out output
```

详见 [skills/zean-typeset/README.md](skills/zean-typeset/README.md)。

## 怎么用

### 1. 写原稿

左侧直接写 Markdown，或者从飞书 / Notion / 备忘录粘贴富文本。工具会尽量保留加粗、颜色、对齐和图片。

### 2. 选主题

左侧「主题」里有 16 套：

- 温暖专栏 / 步骤教程 / 极简清单 / 雾蓝专栏
- 青瓷手记 / 赤陶日落 / 铅印黑白 / 墨韵朱砂
- 苍梧快讯 / 朱栏社论 / 砚灰秩序 / 空山听墨
- 月台手账 / 苔痕档案 / 青柠气泡 / 夜航蓝调

主题卡可以直接看到各自的标题、配色和版式方向。

![16 套主题](./docs/themes.png)

### 3. 选标题

「标题」里有 18 种标题设计，例如黑标拼贴、大字刊物、侧页索引、居中章节、编号标签、左侧竖线、浅底卡片等。

> 想看到主题自己的 H2/H3，把标题样式切到「跟随主题」；否则会使用你当前选中的标题样式。

### 4. 调细节

「细节」可以调：

- 字号、行高、段间距、左右边距
- 强调色
- 画布背景：无背景 / 细网格 / 点阵 / 横线纸 / 竖线纸 / 纸纹 / 暖色渐变 / 雾蓝渐变
- 多图排布：左右滑动 / 自动轮播 / 竖排显示
- 图片边框、外链转参考资料、章节标签
- 作者介绍：开启后把作者签名放在文末
- 图片代理：自动 / 全部 / 不改写

### 5. 预览

预览区支持：

- 手机版：375 / 390 / 430 px
- 电脑版：浏览器窗口 + 宽屏阅读栏，编辑区仍然保留
- 手机 / 电脑切换会记住上次选择

### 6. 复制到公众号

点右上角「复制到公众号」，然后到公众号编辑器粘贴。

复制的是内联样式富文本，不依赖公众号的 CSS。粘贴后建议：

- 逐张检查图片是否显示
- 检查引用、表格、代码块
- 多图确认左右滑动 / 自动轮播效果
- 背景类样式如被平台过滤，改用「导出排版 HTML」

### 7. 备份

文章自动保存在当前浏览器 `localStorage`。换设备或清理浏览器前，使用「导出」保存 Markdown，或在左侧导出排版 HTML。

## 知识星球同步

每个客户端使用**自己的** `zsxq_access_token`：

1. 启动 `studio/zsxq-sync` 后端
2. 点「同步到星球 → 同步设置」
3. 点「微信扫码登录」，用微信扫码
4. 后端读取 token 后自动填入当前浏览器
5. 选择默认星球，保存

特点：

- 每个浏览器各自扫码 / 各自 token，互不覆盖
- 后端不保存统一 token，也没有全局登录态
- 没有 token 的请求返回 401
- 星球列表动态读取；「我管理的」置顶
- 长文章发布使用 Playwright，需要后端和 Chrome / Edge

扫码只用于知识星球账号，不是本工具的登录门禁。

## 访问统计

页面底部有「访问统计」：

- 今日浏览 / 今日访客
- 累计浏览 / 累计访客
- 最近 7 天柱状图

数据由同步后端写入 `zsxq-sync/data/visits.json`，不引入第三方统计脚本；访客只在本机保存随机 ID，不记录 IP。

## AI 排版 Skill

`skills/zean-typeset/` 是一个 Agent Skill，工作方式是：

```text
Markdown + 自然语言
      ↓
Agent 选择主题 / 标题 / 细节
      ↓
spec.json
      ↓
调用 studio 的确定性渲染引擎
      ↓
内联样式 HTML + 预览 + 检查项
```

用户可以直接说：

> “用空山听墨，标题跟随主题，段落松一点，图片左右滑动，文末加作者介绍。”

Agent 会把它转成 spec，生成带「复制到公众号」按钮的预览页。

Skill 不需要知识星球后端，也不需要 token。

### 安装到 WorkBuddy / 豆包工作 / DeepSeek

统一发布包：[zean-typeset-1.0.0.zip](./skills/zean-typeset/zean-typeset-1.0.0.zip)（zip 根目录直接是 `SKILL.md`）。

- **WorkBuddy**：在 [WorkBuddy 开放平台](https://open.workbuddy.cn/) 完成登录、实名认证和开发者信息后，进入技能发布，上传上面的 zip，提交审核；审核通过后可在 WorkBuddy 技能市场搜索「泽安文译公众号排版」。
- **豆包工作**：切到「工作模式」→「技能 · 连接器 · 伙伴」→「新建 / 上传技能」→ 选择 zip；安装后新建任务或重启，在输入框输入 `/` 调用。
- **DeepSeek**：官方 DeepSeek 对话 / API 没有原生 Skill 安装入口。用 DeepSeek Harness（DSH）时，把解压后的 `zean-typeset/` 放到 `~/.dsh/skills/` 或项目的 `.dsh/skills/`，然后 `/skills`、`/skill zean-typeset`。也可以把同一个文件夹装到 Claude Code / Codex / Cursor，再让它们使用 DeepSeek 模型。

这三种方式都需要 Node.js 18+ 和 Chrome / Edge；首次使用在技能目录运行一次 `npm install`。如果平台不能执行 Node / 浏览器，直接用[在线版](https://wenyi.zeanai.com/)手工排版。详细的平台路径和排错见 [Skill README](./skills/zean-typeset/README.md)。

## 项目结构

```text
.
├─ studio/                  网页版排版工作室
│  ├─ index.html
│  ├─ app.js                渲染 / 复制引擎
│  ├─ style.css             设计系统
│  ├─ serve.py              本地静态服务器（仅前端）
│  └─ zsxq-sync/            可选：知识星球同步后端
├─ skills/zean-typeset/     AI 排版 Skill
│  └─ zean-typeset-1.0.0.zip  可直接上传 WorkBuddy / 豆包
├─ docs/                    README 截图
├─ LICENSE
└─ README.md
```

## 部署说明

- 网页版本身是静态文件，可以部署到任意静态托管
- 需要同步 / 扫码 / 统计时，再单独部署 `zsxq-sync` 后端
- 不要把 `zsxq-sync/data/` 放进网站根目录；里面可能有 token 和统计
- 不要把后端 `8787` 直接裸露到公网；至少放在 nginx 后并加访问控制
- 当前登录门禁是前端校验，不能替代服务端鉴权；如果要按群/账号限制访问，需要另加服务端 auth
- 本 README 提供源码入口；登录页按产品要求不显示源码链接。公开网络部署时请自行保留符合 AGPL 第 13 条的源码提供方式

## 常见问题

**复制后图片不显示？**  
公众号会用自己的服务端抓图。源站防盗链、飞书图床、知乎/头条图床等可能失败。用「图片代理」或在公众号后台上传原图。

**视频能复制过去吗？**  
不能。公众号正文不支持通过剪贴板接收视频。工具会保留「请在公众号后台上传」提示和原地址，视频需要在公众号后台 / 视频号上传。

**为什么主题的 H2 没变化？**  
标题样式选了具体设计，会覆盖主题 H2。切到「跟随主题」即可看到主题自带标题。

**草稿会同步到云端吗？**  
不会。草稿在浏览器 `localStorage`；换设备请先导出备份。

**可以多人同时用吗？**  
可以多人各自打开使用，但草稿各自独立，不是云端协作；知识星球同步也是每个浏览器自己的 token。

**主题和 Skill 收费吗？**  
不收费。项目按 AGPL-3.0 开源。

## 源码

<https://github.com/zean2025/zean-wenyi>

## License

本项目采用 **GNU Affero General Public License v3.0（AGPL-3.0-or-later）**。

Copyright (C) 2026 泽安。

完整协议见 [LICENSE](LICENSE)，版权与授权声明见 [NOTICE](NOTICE)。修改版或衍生作品需要继续按 AGPL-3.0 开源；把修改版部署成公开网络服务时，需要向使用者提供 Corresponding Source（源码）入口。

第三方依赖继续遵循各自许可证，例如 `marked`（MIT）、Playwright（Apache-2.0）、Express（MIT）；`marked.js` 文件内的版权头请保留。
