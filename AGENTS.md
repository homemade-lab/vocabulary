# WordYou · 单词悠

给零基础孩子看图跟读的英语单词卡片网站。单页 Next.js（App Router）应用，没有后端、数据库和登录，所有内容都是静态文件。

## 常用命令

```bash
pnpm install
pnpm dev          # http://localhost:3030
pnpm build
pnpm typecheck    # 报 .next/types 里找不到旧路由时，先删掉 .next 再跑
pnpm voice:preview  # 试听 TTS 声音，需要 .env.local（见下文）
node scripts/art-prompts.mjs  # 生成插画提示词
```

包管理器固定用 pnpm（见 `package.json` 的 `packageManager`），不要提交 npm/yarn 的 lockfile。

## 目录

| 路径 | 内容 |
| --- | --- |
| `app/layout.tsx` | 根布局、页面标题和描述，`<html lang="zh-CN">` |
| `app/page.tsx` | 整个界面：首页分组 → 单词列表 → 单张卡片，全部状态都在这一个客户端组件里 |
| `app/words.ts` | 读取 `lib/words.json`，生成三种分组和每个单词的 `image`、`tone`、`groups` |
| `app/style.css` | 全局样式、Tailwind 入口、字体声明、响应式断点（950px、620px） |
| `app/book.css` | 绘本风主题，挂在 `.book` 上，覆盖 `style.css` 里的大部分颜色和卡片外观 |
| `components/ui/` | 改自 coss ui 的 Button、Card、Tabs（基于 `@base-ui/react`），外观主要靠 `style.css` 里的 `[data-slot=…]` 选择器覆盖 |
| `lib/words.json` | 唯一的词表数据源 |
| `public/illustrations/` | 单词插画 `<id>-<slug>.webp`，以及背景纹理 `paper.svg`、装饰 `sprig.svg` |
| `public/audio/` | 单词发音 `<en>.mp3` |
| `public/fonts/` | ChillRoundGothic 子集字体（OFL 许可） |
| `scripts/` | 离线工具脚本，不参与构建 |
| `outputs/` | 脚本产物和素材草稿，已被 gitignore |
| `LICENSE` | 代码和数据：MIT |
| `LICENSE-ASSETS` | `public/illustrations/`、`public/audio/`、`app/icon.svg`：CC BY 4.0 |

新增插画或音频时，它们默认按 `LICENSE-ASSETS` 授权；如果素材来自第三方或使用别的许可，要在 `LICENSE-ASSETS` 里单独列出。

## 数据：`lib/words.json`

```json
{
  "id": 1,                       // 唯一，插画文件名前缀
  "en": "cat", "zh": "猫",
  "topic": "Animals", "topicZh": "动物",
  "partOfSpeech": "Noun", "partOfSpeechZh": "名词",
  "level": 1,                    // 1–3，对应「难度」里的 Starter / Mover / Flyer
  "cambridgeLevel": "Pre A1 Starters",
  "sourcePage": 4,               // 剑桥词表 PDF（顶层 sourceUrl）中的页码
  "audioFile": "cat.mp3",        // public/audio/ 下的文件名
  "imageFile": "1-cat.webp",     // public/illustrations/ 下的文件名
  "status": "已有", "reviewStatus": "已通过"
}
```

- `en` 可能重复（例如水果和颜色的 `orange`），按单词查找时用 `id`，不要用 `en`。
- 分组顺序就是数据里第一次出现的顺序：主题按 `topic`，词性按 `partOfSpeech`（界面上会加 `s`，比如 `Nouns`）。
- `tone = 主题序号 % 6`，对应 CSS 里的 `.tone0`–`.tone5`。增减色板时两边要一起改。
- 「难度」模式的标签写死在 `app/words.ts` 的 `levels` 里。

### 新增一个单词

1. 在 `lib/words.json` 末尾加一条，`id` 取当前最大值加 1。
2. 放插画到 `public/illustrations/<id>-<slug>.webp`（slug 为小写，非字母数字的字符换成 `-`），并写进 `imageFile`。
3. 放发音到 `public/audio/<en>.mp3`，并写进 `audioFile`。
4. 如果 `zh`、`topicZh` 里有字体子集没有的汉字，需要重新生成 `public/fonts/` 的子集；否则这些字会回退到系统字体。
5. 跑 `pnpm dev`，检查首页分组、列表和卡片里图片、发音、中文是否都正常。

## 界面约定

- 界面文字用中文，英文单词和英文标签加 `lang="en"`（会切换成 Fredoka 字体）。
- 按钮的 `aria-label` 用中文。
- 键盘：卡片页 ←/→ 翻页，Enter 朗读，空格显示或隐藏中文；Esc 或 Backspace 返回上一级。焦点在按钮或链接上时，Enter 和空格交给该元素自己处理。快捷键在 `page.tsx` 的全局 `keydown` 里处理，改按钮或焦点逻辑时要一起检查。
- 手机上左右滑动翻页（阈值 55px）。
- 翻页动画会同时渲染离开和进入的两张卡片（`previous` 和 `index`），系统开启「减少动态效果」时不播放动画。
- 图片用普通 `<img>`，没有用 `next/image`。

## 样式

- `book.css` 由 `page.tsx` 引入，会覆盖 `style.css` 里的同名规则。改颜色或卡片外观前，先看 `book.css` 里是否有 `.book …` 版本，否则改了不会生效。
- 改了 `paper.svg` 后要更新 `book.css` 里 `--grain` 的 `?v=` 参数，避免读到缓存。
- Tailwind v4 只用来给 `components/ui/` 提供工具类；项目没有定义 `@theme` 颜色变量，页面样式都写在普通 CSS 里。

## 脚本

- `scripts/voice-preview.mjs`：用阿里云百炼 CosyVoice（`cosyvoice-v3-flash`，音色 `loongannie_v3`）把几个示例词合成到 `outputs/voice-preview/`，需要本机有 `ffprobe`，并在 `.env.local` 里填写：
  ```
  DASHSCOPE_API_KEY=
  DASHSCOPE_WORKSPACE_ID=
  ```
  不要把任何 `.env*` 文件提交进仓库。
- `scripts/art-prompts.mjs`：把画风、主角设定和每张图的描述拼成完整的双语生图提示词，写到 `outputs/WordYou-Art/位图提示词.md`。要给新单词出图，就在 `ITEMS` 里加一条。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
