# 设计 spec

`spec.json` 是自然语言和渲染器之间的唯一契约。只写需要覆盖的字段；未写的字段使用主题默认值或工作室默认值。

```json
{
  "theme": "空山听墨",
  "headingStyle": "跟随主题",
  "font": 16,
  "leading": 2.05,
  "spacing": 24,
  "padx": 0,
  "accent": "#4a5d52",
  "bgstyle": "无背景",
  "gridsize": 24,
  "labels": false,
  "showtitle": true,
  "imgborder": true,
  "brandtoggle": false,
  "bio": "",
  "footnotes": true,
  "imgcarousel": "左右滑动",
  "imgproxy": "自动",
  "title": "文章标题"
}
```

## 字段

| 字段 | 取值 | 说明 |
|---|---|---|
| `theme` | 16 个主题中文名或 key | 见 `theme-catalog.md` |
| `headingStyle` | 18 个标题中文名或 key；`auto` / `跟随主题` | 见 `heading-catalog.md` |
| `font` | 14–20 | 正文字号，默认跟随主题（通常 16） |
| `leading` | 1.5–2.4 | 行高，默认跟随主题 |
| `spacing` | 0–48 | 段间距 px，默认跟随主题 |
| `padx` | 0–40 | 正文左右边距 px |
| `accent` | `#rrggbb` | 覆盖主题强调色；不写则用主题色 |
| `bgstyle` | 无背景 / 细网格 / 点阵 / 横线纸 / 竖线纸 / 纸纹 / 暖色渐变 / 雾蓝渐变 | 背景样式 |
| `gridsize` | 8–80 | 网格 / 点阵 / 线纸的图案间距 |
| `labels` | boolean | 显示章节标签 / 编号 |
| `showtitle` | boolean | 正文显示 H1 |
| `imgborder` | boolean | 图片细边和柔和阴影 |
| `brandtoggle` | boolean | 文末加入作者介绍 |
| `bio` | string | 作者介绍正文；`brandtoggle: true` 时生效 |
| `footnotes` | boolean | 外链收拢为文末参考资料 |
| `imgcarousel` | 左右滑动 / 自动轮播 / 竖排显示 | 连续多图的输出方式 |
| `imgproxy` | 自动 / 全部 / 不改写 | 外链图片代理 |
| `title` | string | 预览页标题；不写则取 Markdown H1 |

## 默认策略

- 未指定 `theme`：`温暖专栏`（`warm`）
- 未指定 `headingStyle`：`跟随主题`（`auto`）
- 未指定字号 / 行高 / 段距 / 强调色：使用主题默认
- 未指定背景：无背景
- 未指定图片排布：左右滑动
- 未指定作者介绍：不加入

## 覆盖与重跑

用户说“标题再小一点”“换成空山听墨”“段落松一点”时，只改对应字段并重跑。不要改 Markdown 原文，也不要在 spec 里塞任意 CSS。
