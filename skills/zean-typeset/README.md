# 泽安文译排版 Skill

把 Markdown 排成可直接粘贴进微信公众号编辑器的 HTML。

- 16 套主题
- 18 种标题样式
- 自然语言调整字号、行高、段距、背景、图片排布、作者介绍
- 复用 `studio/` 的确定性渲染引擎，不手写 HTML
- 不需要知识星球后端，不需要 token

## 目录

```text
skills/zean-typeset/
  SKILL.md
  references/
    theme-catalog.md
    heading-catalog.md
    spec-schema.md
    examples.md
  scripts/
    catalog.mjs
    render.mjs
  examples/
    sample.md
    sample.spec.json
    brand.spec.json
  output/              # 生成结果，已 gitignore
```

## 安装

在仓库根目录：

```bash
cd skills/zean-typeset
npm install
```

如果你已经装过 `studio/zsxq-sync` 的后端依赖，也可以直接运行，渲染器会回退使用那里的 Playwright。

系统需要 Chrome / Edge；如果都没有：

```bash
npx playwright install chromium
```

## 给 Claude Code 使用

把整个 `skills/zean-typeset` 链接或复制到：

```text
~/.claude/skills/zean-typeset
```

或项目级：

```text
<project>/.claude/skills/zean-typeset
```

SKILL.md 会自动描述触发条件和工作流。Codex / Cursor 也可以直接读取 `SKILL.md` 和 `references/`。

> 如果 skill 不在仓库里（例如复制到了全局 `~/.claude/skills`），设置 `ZEAN_STUDIO_ROOT` 指向仓库的 `studio/` 目录；推荐用软链接而不是复制。渲染器也会尝试从当前工作目录的 `studio/` 查找。

## 命令行测试

```bash
cd skills/zean-typeset
node scripts/render.mjs \
  --md examples/sample.md \
  --spec examples/sample.spec.json \
  --out output
```

会得到：

```text
output/把复杂的事，讲得简单一点.html
output/把复杂的事，讲得简单一点.spec.json
```

打开 HTML，右上角点「复制到公众号」即可粘贴到公众号编辑器。

## 自定义 spec

```json
{
  "theme": "空山听墨",
  "headingStyle": "跟随主题",
  "font": 16,
  "leading": 2.05,
  "spacing": 24,
  "bgstyle": "无背景",
  "imgcarousel": "左右滑动",
  "brandtoggle": false
}
```

字段说明见 `references/spec-schema.md`。

## 工作方式

```text
用户 Markdown + 自然语言
        ↓
Agent 选择主题 / 标题 / 参数
        ↓
spec.json
        ↓
render.mjs（Playwright 加载 studio 前端）
        ↓
内联样式 HTML + 预览 + 检查项
```

渲染器只启动本地静态页和无头浏览器，不调用 8787 后端，也不需要登录。

## 说明

- 主题和标题全部来自本项目；没有复制第三方主题名或组件代码。
- 生成结果在 `output/`，不会提交到 git。

## License

AGPL-3.0-or-later，Copyright (C) 2026 泽安。完整文本见本目录 [LICENSE](LICENSE)（与仓库根目录一致），版权与授权声明见 [NOTICE](NOTICE)。

如果把这个 Skill 单独分发，请保留这里的 LICENSE。
