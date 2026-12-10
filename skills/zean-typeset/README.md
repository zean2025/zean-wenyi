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
  zean-typeset-1.0.1.zip   # WorkBuddy / 豆包发布包
  dist/                    # 打包中间目录，已 gitignore
  output/                  # 生成结果，已 gitignore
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

## 构建发布包

```bash
cd skills/zean-typeset
python scripts/package.py
```

会生成 `zean-typeset-1.0.1.zip`。zip 根目录直接是 `SKILL.md`，并包含：

- `references/`：主题、标题、spec、示例
- `scripts/`：目录解析和渲染器
- `templates/studio/`：自带一份前端，不依赖本仓库
- `package.json`：Playwright 依赖
- `LICENSE` / `NOTICE`

发布包不会包含 `node_modules`、`dist/` 或生成结果。

## WorkBuddy 上架

1. 打开 <https://open.workbuddy.cn/>，登录并完成实名认证。
2. 补齐开发者信息（头像、昵称、简介），否则发布入口不会解锁。
3. 进入技能发布管理，创建技能，上传 `zean-typeset-1.0.1.zip`。
4. 填写展示名「泽安文译公众号排版」、简介、示例和分类，提交审核。
5. 审核通过并发布后，用户可在 WorkBuddy 技能市场搜索并添加。

WorkBuddy 的技能脚本通过 Bash 执行。用户机器需要 Node.js 18+、Chrome / Edge，并在技能目录执行一次：

```bash
npm install
```

如果 WorkBuddy 的运行环境不允许 Node / Bash，或没有浏览器，直接用[在线版](https://wenyi.zeanai.com/)排版。

## 豆包工作安装

### 最短方法：上传 zip

1. 打开豆包工作，切到「工作模式」，先新建一个任务。
2. 左侧进入「技能 · 连接器 · 伙伴」。
3. 点「新建 / 上传技能」，选择 `zean-typeset-1.0.1.zip`。
4. 新建任务或重启豆包，在输入框输入 `/`，选择「泽安文译公众号排版」。

### 备用方法：复制到用户技能目录

Windows PowerShell：

```powershell
$zip = "$HOME\Downloads\zean-typeset-1.0.1.zip"
$dst = "$env:LOCALAPPDATA\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.user_skills\zean-typeset"
New-Item -ItemType Directory -Force $dst | Out-Null
Expand-Archive $zip -DestinationPath $dst -Force
```

macOS：

```text
~/Library/Application Support/DoubaoWork/<profile>/.doubaowork/agent_mode/workspace/.user_skills/zean-typeset/
```

把 zip 解压到这里，确保目录第一层直接是 `SKILL.md`，然后新建任务或重启豆包。若客户端是内置工作模式，Windows 路径可能改成：

```text
%LOCALAPPDATA%\Doubao\User Data\Default\.doubao\agent_mode\workspace\.user_skills\zean-typeset\
```

## DeepSeek 安装

官方 DeepSeek 对话 / API **没有原生 Skill 安装入口**，不要把 `.zip` 直接发给普通 DeepSeek 对话。可选三种方式：

### 方式一：DeepSeek Harness（DSH）

DSH 是 DeepSeek 官方的开发者预览版 Agent 框架：<https://github.com/deepseek-ai/deepseek-harness>。

Windows PowerShell：

```powershell
# 先安装 Node.js 18+；把 zip 放到 Downloads
$zip = "$HOME\Downloads\zean-typeset-1.0.1.zip"
$dst = "$HOME\.dsh\skills\zean-typeset"
New-Item -ItemType Directory -Force $dst | Out-Null
Expand-Archive $zip -DestinationPath $dst -Force
cd $dst
npm install
npx @deepseek-ai/dsh web
```

macOS / Linux：

```bash
npx @deepseek-ai/dsh web
mkdir -p ~/.dsh/skills
unzip zean-typeset-1.0.1.zip -d ~/.dsh/skills/zean-typeset
cd ~/.dsh/skills/zean-typeset
npm install
```

也可以放到项目的 `.dsh/skills/zean-typeset/`。进入 DSH 后：

```text
/skills
/skill zean-typeset
```

### 方式二：Claude Code / Codex / Cursor + DeepSeek 模型

这些 Agent 本身支持 `SKILL.md`。把 `zean-typeset/` 放进对应 skills 目录，再在模型设置里选择 DeepSeek 即可。

### 方式三：不执行脚本

如果平台不能运行 Node / Playwright，直接把 Markdown 粘贴到[在线版](https://wenyi.zeanai.com/)，按本 Skill 给出的主题、标题和参数手动选择。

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

> 从仓库直接使用时，渲染器会找根目录的 `studio/`；发布包内已经自带 `templates/studio/`，复制到全局 skills 目录也能独立渲染。只有把仓库源码单独拆开时，才需要设置 `ZEAN_STUDIO_ROOT`。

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
