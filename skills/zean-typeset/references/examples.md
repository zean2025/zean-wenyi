# 自然语言 → spec 示例

这些示例用于校准选择，不要求逐字匹配。优先遵循用户明确说出的主题或标题名。

## 1. 高级、克制、留白多

> “排高级一点，留白多，标题安静，图片左右滑。”

```json
{
  "theme": "空山听墨",
  "headingStyle": "跟随主题",
  "leading": 2.05,
  "spacing": 24,
  "imgcarousel": "左右滑动",
  "bgstyle": "无背景"
}
```

## 2. 杂志社论、红白、观点强

> “像杂志社论，红白一点，标题要有编号，整体有力量。”

```json
{
  "theme": "朱栏社论",
  "headingStyle": "大字刊物",
  "leading": 1.85,
  "spacing": 18,
  "labels": true
}
```

## 3. 教程测评、清爽卡片

> “教程测评，清爽一点，标题用科技刊头，重点标黄，图片自动轮播。”

```json
{
  "theme": "苍梧快讯",
  "headingStyle": "科技刊头",
  "leading": 1.9,
  "spacing": 18,
  "imgcarousel": "自动轮播"
}
```

## 4. 票据 / 旅行手账

> “做成票据手账的感觉，标题像门票，文末加作者介绍。”

```json
{
  "theme": "月台手账",
  "headingStyle": "编号标签",
  "leading": 1.8,
  "spacing": 16,
  "brandtoggle": true,
  "bio": "我是泽安，持续分享实测过的 AI 工具和办公方法。"
}
```

## 5. 内刊 / 复盘 / 档案

> “内刊手记，橄榄色，复盘文章，标题用编号，整体信息密度高一点。”

```json
{
  "theme": "苔痕档案",
  "headingStyle": "编号标签",
  "leading": 1.9,
  "spacing": 19,
  "labels": true
}
```

## 6. 轻快教程 / 年轻化

> “轻松一点，青柠色，标题跟着主题走，不要太正式。”

```json
{
  "theme": "青柠气泡",
  "headingStyle": "跟随主题",
  "leading": 1.85,
  "spacing": 16
}
```

## 7. 品牌长文 / 深色夜航

> “品牌长文，深蓝夜色，标题要黑标，整体高级一点。”

```json
{
  "theme": "夜航蓝调",
  "headingStyle": "黑标拼贴",
  "leading": 1.95,
  "spacing": 20
}
```

## 8. 只改一个细节

> “还是刚才那套，标题小一点，段落再松一点。”

只改：

```json
{
  "font": 15,
  "leading": 2.0,
  "spacing": 22
}
```

保留原来的主题、标题样式和其他字段。
