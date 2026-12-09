---
name: zean-typeset
display_name: 泽安文译公众号排版
display_name_en: Zean Wenyi WeChat Typesetter
description: 把 Markdown 排成可直接粘贴进微信公众号编辑器的 HTML。支持 16 套主题、18 种标题样式，以及用自然语言调整字号、行高、段距、背景、图片排布和作者签名；适用于“帮我排版 / 换个风格 / 调标题 / 生成公众号文章”等请求。
description_zh: 用自然语言选择 16 套主题和 18 种标题样式，生成可粘贴到公众号的排版 HTML。
description_en: Typeset Markdown for WeChat Official Accounts with 16 themes and 18 heading styles.
version: 1.0.0
author: "泽安"
examples_zh:
  - "用空山听墨排版这篇文章，标题跟随主题，段落松一点。"
  - "把这篇教程排成苍梧快讯，标题用科技刊头，图片自动轮播。"
  - "换成朱栏社论，标题大字刊物，文末加作者介绍。"
examples_en:
  - "Typeset this article with 空山听墨, follow the theme headings, and add more spacing."
  - "Use 苍梧快讯 with the 科技刊头 heading style and auto carousel images."
  - "Switch to 朱栏社论 with 大字刊物 headings and an author bio."
---

# 泽安文译排版 Skill

这是一个“自然语言设计导演 + 确定性渲染器”的 Skill。

用户给 Markdown + 一句设计要求，你负责选择主题、标题样式和细节参数，然后调用本地渲染器生成**样式全内联**的 HTML 预览。不要自己手写整篇 HTML/CSS。

## 运行环境与安装

- Node.js 18+，以及 Chrome / Edge（或 Playwright Chromium）。
- 发布包里已经包含一份 `studio/` 前端；从本仓库运行时直接用仓库根目录的 `studio/`。
- 首次使用在技能目录执行一次 `npm install`，安装 Playwright；之后运行 `node scripts/render.mjs ...`。
- 如果所在平台不能执行 Node / 浏览器，直接使用在线版 <https://wenyi.zeanai.com/>，按本 Skill 选出的主题和参数手动排版。
- WorkBuddy、豆包工作、DeepSeek 的安装/导入方式见 `README.md`。

## 什么时候用

- 用户要把 Markdown、长文、笔记排成公众号文章
- 用户要用自然语言换风格：“高级一点 / 像杂志 / 留白多一点 / 标题不要太大”
- 用户要调标题、字号、行高、段距、背景、图片排布、作者签名
- 用户要生成可直接粘贴进公众号的排版，而不是普通网页

## 先读什么

按需读取，不要一次把所有参考塞进上下文：

- `references/theme-catalog.md`：16 套主题的完整目录（名字、key、气质、适用文章）
- `references/heading-catalog.md`：18 种标题样式
- `references/spec-schema.md`：设计参数 schema 与取值
- `references/examples.md`：自然语言 → spec 示例

## 16 套主题

用户可以直接说主题名，也可以说气质，由你映射：

| 中文名 | key | 一句话气质 |
|---|---|---|
| 温暖专栏 | warm | 暖纸、故事、长文 |
| 步骤教程 | guide | 清晰、步骤、教程 |
| 极简清单 | minimal | 冷静、留白、清单 |
| 雾蓝专栏 | mist | 雾蓝、理性、分析 |
| 青瓷手记 | forest | 青瓷、自然、生活手记 |
| 赤陶日落 | terracotta | 暖橙、力量、复盘 |
| 铅印黑白 | press | 报纸、事实、深度 |
| 墨韵朱砂 | ink | 东方、朱砂、文化 |
| 苍梧快讯 | emerald | 翡翠绿、卡片、教程测评 |
| 朱栏社论 | redwhite | 红白、社论、观点 |
| 砚灰秩序 | graphite | 灰阶、结构、极简 |
| 空山听墨 | zen | 衬线、留白、慢读 |
| 月台手账 | ticket | 票据、手账、体验 |
| 苔痕档案 | olive | 橄榄、内刊、复盘 |
| 青柠气泡 | lime | 青柠、轻快、轻教程 |
| 夜航蓝调 | nocturne | 深蓝、金色、长文 |

## 工作流

1. **读正文**：保留用户 Markdown 原文，不改写内容，除非用户明确要求。
2. **选主题**：
   - 用户指定了主题名，直接用。
   - 用户只给气质（“高级克制”“像杂志”“票据感”），从 16 套里选最贴近的 1 套。
   - 真的犹豫时只问 1 个问题，不要连续追问。
3. **选标题**：
   - 默认 `跟随主题`（`auto`），让主题自己的 H2/H3 出来。
   - 用户说“黑标 / 大字 / 编号 / 居中 / 侧签 / 荧光 / 竖线 / 卡片”等，按 `heading-catalog` 映射。
4. **写 spec**：只写需要覆盖的字段；主题默认的字号、行高、强调色由主题自动带出。
5. **调用渲染器**：

```bash
node scripts/render.mjs \
  --md path/to/article.md \
  --spec path/to/spec.json \
  --out output
```

6. **交付**：
   - 预览 HTML 路径（带「复制到公众号」按钮）
   - 主题 + 标题样式 + 关键参数
   - 检查项（图片/表格/链接风险）
7. 用户说“再松一点 / 标题小一点 / 换成红白”，只改 spec 重跑，不要重写正文。

## spec 示例

```json
{
  "theme": "空山听墨",
  "headingStyle": "跟随主题",
  "font": 16,
  "leading": 2.05,
  "spacing": 24,
  "bgstyle": "无背景",
  "imgcarousel": "左右滑动",
  "labels": false,
  "showtitle": true,
  "imgborder": true,
  "brandtoggle": false
}
```

主题和标题都可以用中文名或 key；背景、图片排布、代理也支持中文值。

## 自然语言映射

- “高级、克制、留白多、标题安静” → `空山听墨` + `跟随主题`，行高 2.05、段距 24
- “杂志感、红白、观点强” → `朱栏社论` + `大字刊物` 或 `黑标拼贴`
- “教程、测评、清爽卡片、重点标黄” → `苍梧快讯` + `科技刊头`
- “票据、旅行手账、标题像门票” → `月台手账` + `编号标签` 或 `浅底卡片`
- “内刊、复盘、档案感” → `苔痕档案` + `编号标签` 或 `左侧竖线`
- “少装饰、结构清楚、灰阶” → `砚灰秩序` + `细线分隔` 或 `左侧竖线`
- “轻松、年轻、轻教程” → `青柠气泡` + `跟随主题`
- “深色、品牌稿、夜航” → `夜航蓝调` + `黑标拼贴`

细节词：

- “标题小一点 / 大一点” → 调 `font`，或换更轻的 `headingStyle`
- “段落松一点 / 紧凑一点” → 调 `leading` 和 `spacing`
- “两边留白多一点” → 调 `padx`
- “图片左右滑 / 自动轮播 / 竖排” → `imgcarousel`
- “加作者介绍 / 文末签名” → `brandtoggle: true` + `bio`
- “不要章节编号” → `labels: false`
- “加浅网格 / 点阵 / 纸纹” → `bgstyle`

## 输出说明

渲染器会生成：

- `output/<标题>.html`：预览页，右上角「复制到公众号」
- `output/<标题>.spec.json`：解析后的主题、标题、参数和检查项

复制按钮会同时写入富文本和纯文本；如果浏览器限制剪贴板，会全选正文让用户手动复制。

## 约束

- 不手写整篇 HTML/CSS；所有样式必须走渲染器，保证和网页端一致。
- 不擅自改写用户正文；只做排版。
- 不复制第三方主题的组件代码；本 Skill 使用本项目的主题与渲染实现。
- 没有后端也能排版；渲染器只启动本地静态页 + 无头浏览器，不调用知识星球。
- 首次使用需要 Playwright 和 Chrome/Edge；详见 `README.md`。

## 失败处理

- `未知主题` / `未知标题样式`：从 catalog 里选一个合法值重试，不要猜。
- 浏览器启动失败：提示安装 Chrome/Edge，或执行 `npx playwright install chromium`。
- 预览页复制失败：让用户全选正文后手动复制，或打开 `studio` 网页版复制。
- 图片/表格检查有警告：在交付时明确提醒用户粘贴后核验。
