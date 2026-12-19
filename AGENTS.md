# WordYou · 单词悠

给零基础孩子看图跟读的英语单词卡片网站。Next.js（App Router）静态站：所有页面在构建时预渲染，共用一个客户端组件；没有后端、数据库和登录。可以装成 PWA，离线使用。

## 常用命令

```bash
pnpm install
pnpm dev          # http://localhost:3030
pnpm build        # 先跑字体缺字检查（pnpm check:fonts），缺字就失败
pnpm typecheck    # 报 .next/types 里找不到旧路由时，先删掉 .next 再跑
pnpm voice:preview  # 试听 TTS 声音，需要 .env.local（见下文）
node scripts/art-prompts.mjs  # 生成插画提示词
pnpm icons        # 从 app/icon.svg 重新生成 PNG 图标和分享图
uv run scripts/font-subset.py <原字体目录>  # 重新生成中文字体子集（见下文「脚本」）
```

包管理器固定用 pnpm（见 `package.json` 的 `packageManager`），不要提交 npm/yarn 的 lockfile。

## 目录

| 路径 | 内容 |
| --- | --- |
| `app/layout.tsx` | 根布局、站点级元数据、`<html lang="zh-CN">`，挂载启动动画和 SW 注册 |
| `app/[[...path]]/page.tsx` | 唯一的路由：生成全部静态路径和每页的元数据，页面只渲染 `<Home />`；其他路径返回 404 |
| `app/home.tsx` | 整个界面：首页分组 → 单词列表 → 单张卡片，客户端组件；当前分组来自网址，卡片状态在组件里 |
| `app/words.ts` | 读取 `lib/words.json`，生成三种分组和每个单词的 `image`、`tone`、`groups`；网址和页面标题、描述也在这里 |
| `app/site.ts` | 域名 `SITE_URL`、站点名 `SITE_NAME`（单词悠）、默认描述和关键词、Open Graph、主题色 |
| `app/splash.tsx`、`app/splash.css` | 启动动画 |
| `app/pwa.tsx`、`public/sw.js` | Service worker 的注册和本体（见下文「PWA」） |
| `app/menu.tsx`、`app/menu.css` | 右上角菜单：全屏、建议反馈、检查更新 |
| `app/version.json/route.ts` | 构建版本号，给「检查更新」用（见下文「PWA」） |
| `app/manifest.ts`、`app/sitemap.ts`、`app/robots.ts` | Web App Manifest、sitemap、robots.txt |
| `app/not-found.tsx` | 404 页面 |
| `app/icon.svg`、`app/apple-icon.png`、`public/icons/`、`public/og.jpg` | 网站图标、iOS 主屏幕图标、PWA 图标、分享图；PNG 和 JPG 都由 `pnpm icons` 生成 |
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
| `LICENSE-ASSETS` | 插画、发音、图标和分享图：CC BY 4.0（文件清单见该文件） |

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
4. 如果用到了字体子集里没有的字，`pnpm build` 会失败并列出缺的字。这时运行 `uv run scripts/font-subset.py <原字体目录>` 补上这些字，再把 `style.css` 里两个字体网址的 `?v=` 加一；否则新字会回退到系统字体。脚本会列出新增了哪些字，没有新增就不用改 `?v=`。
5. 跑 `pnpm dev`，检查首页分组、列表和卡片里图片、发音、中文是否都正常。

新主题或新词性会自动得到分组页、sitemap 条目和页面元数据；新单词的插画和发音也会自动进入离线下载列表，不需要改别处。

## 界面约定

- 界面文字用中文，英文单词和英文标签加 `lang="en"`（会切换成 Fredoka 字体）。
- 按钮的 `aria-label` 用中文。
- 键盘：卡片页 ←/→ 翻页，Enter 朗读，空格显示或隐藏中文；Esc 或 Backspace 返回上一级。焦点在按钮或链接上时，Enter 和空格交给该元素自己处理。快捷键在 `home.tsx` 的全局 `keydown` 里处理，改按钮或焦点逻辑时要一起检查。右上角菜单打开时，焦点在菜单里，按键交给菜单自己处理（`keydown` 会跳过 `[role="menu"]` 里的按键）。
- 右上角菜单用 `@base-ui/react/menu`，弹出层渲染在 `<body>` 下、不在 `.book` 里，所以 `menu.css` 里的颜色是直接写的，没有用 `.book` 的变量。iPhone 的 Safari 不支持全屏，菜单里就不显示「全屏」。
- 手机上左右滑动翻页（阈值 55px）。
- 翻页动画会同时渲染离开和进入的两张卡片（`previous` 和 `index`），系统开启「减少动态效果」时不播放动画。
- 图片用普通 `<img>`，没有用 `next/image`。

## 路由

- 网址：`/`、`/parts`、`/levels` 是首页的三个标签；`/topics/<slug>`、`/parts/<slug>`、`/levels/<slug>` 是分组的单词列表。slug 由 `app/words.ts` 的 `slug()` 从英文名生成（小写，非字母数字换成 `-`）。单张卡片没有自己的网址。
- 页面全部由 `generateStaticParams` 预渲染（`dynamicParams = false`）。网址规则、页面标题和描述都在 `words.ts` 的 `pathFor`、`parsePath`、`describe` 里，服务端元数据和客户端的 `document.title` 共用它们。
- 站内跳转不请求服务器：用 `history.pushState` / `replaceState`，Next 会同步更新 `usePathname()`（见 `node_modules/next/dist/docs/app/guides/single-page-applications.md` 的 Shallow routing 一节）。不要换成 `<Link>` 或 `router.push`，否则每次切换都会去取 RSC，离线时就切换不了。
- 历史记录约定（写在 `home.tsx` 顶部）：站内压入的记录带 `wy: 1`，返回时有它就调用 `history.back()`，没有（直接打开的分组链接）就 `replaceState` 到上一级。打开卡片会压入一条网址不变、带 `card: <id>` 的记录，让安卓返回键能关掉卡片；翻页只替换这条记录；刷新后会重新打开这张卡片。`y` 记录每条记录的滚动位置。
- 首页的分组卡片是 `<a href>`，方便爬虫跟进；普通点击被拦截成 `pushState`，按住修饰键或中键点击时交给浏览器。

## SEO 元数据

- 标题、描述、关键词和 Open Graph 都不提「剑桥」，也不写单词数量（词表会一直增加）。改了文案要先请维护者审核。
- 描述里举的例词只写英文（cat、dog、bird……），不带中文释义。
- 元数据里的站名只写「单词悠」，不出现 WordYou：标题、og:site_name、应用名、PWA 名称都用 `site.ts` 的 `SITE_NAME`。
- 页面的 `openGraph` 会整个替换布局里的那份，所以要用 `site.ts` 的 `openGraph()` 生成完整的一份（包括分享图）。

## PWA

- `public/sw.js` 是手写的 service worker，只在生产构建里由 `app/pwa.tsx` 注册，`pnpm dev` 不受影响。要在本地测试，就 `pnpm build` 后再 `pnpm start`。
- 缓存策略：页面网络优先（3 秒没响应或离线时用缓存，没缓存过的路径重定向到 `/`）；`/_next/static` 缓存优先；插画、发音、字体、图标 stale-while-revalidate，并且会把 `<audio>` 的 Range 请求切片成 206 响应（Safari 要求这样）。
- 页面加载完、空闲时，`pwa.tsx` 会把全部页面、插画、发音和已加载的静态文件发给 SW 下载；开了省流量模式时只发已加载的文件。SW 发现 `/_next/static` 的文件列表变了（说明有新部署）时，会重新下载所有页面，再删掉旧文件。
- 改 `sw.js` 的缓存逻辑（缓存的名字、存什么、怎么存）时，把顶部的 `VERSION` 加一，激活时会删除旧版本的缓存，所有插画和发音会重新下载一遍。只改内容（新单词、新部署），或者加一种不碰已有缓存的消息，都不需要改版本号。
- 检查更新：`next.config.mjs` 在每次构建时生成一个北京时间的版本号（例如 `2026.12.19 14:30`），放进 `process.env.WORDYOU_VERSION`。菜单里显示它，`/version.json` 也返回它。点「检查更新」时，`menu.tsx` 用 `cache: "no-store"` 取 `/version.json` 来比较：一样就显示「已是最新版本」；不一样就先发 `refresh` 消息，让 SW 重新下载当前页面，再刷新页面。刷新后 `pwa.tsx` 照常发 `precache`，SW 发现是新部署，会更新其余页面，补下新单词的插画和发音。联网时打开网站本来就会拿到最新页面（网络优先），所以检查更新主要给一直开着、没有重新打开的 PWA 用。
- 启动动画 `splash.tsx` 是 `app/icon.svg` 拆开分组后的副本。改了 `icon.svg` 后，要同步更新 `splash.tsx` 里的 SVG，并重新运行 `pnpm icons`。

## 样式

- `book.css` 由 `home.tsx` 和 `not-found.tsx` 引入，会覆盖 `style.css` 里的同名规则。改颜色或卡片外观前，先看 `book.css` 里是否有 `.book …` 版本，否则改了不会生效。
- 改了 `paper.svg` 后要更新 `book.css` 里 `--grain` 的 `?v=` 参数，避免读到缓存。
- Tailwind v4 只用来给 `components/ui/` 提供工具类；项目没有定义 `@theme` 颜色变量，页面样式都写在普通 CSS 里。

## 脚本

- `scripts/voice-preview.mjs`：用阿里云百炼 CosyVoice（`cosyvoice-v3-flash`，音色 `loongannie_v3`）把几个示例词合成到 `outputs/voice-preview/`，需要本机有 `ffprobe`，并在 `.env.local` 里填写：
  ```
  DASHSCOPE_API_KEY=
  DASHSCOPE_WORKSPACE_ID=
  ```
  不要把任何 `.env*` 文件提交进仓库。
- `scripts/font-subset.py`：重新生成 `public/fonts/` 下的 ChillRoundGothic 子集。会收进 `lib/words.json` 中文字段里的所有字，以及 `app/`、`components/` 源码里的所有中文和全角标点；其他目录里的中文扫不到。需要 [uv](https://docs.astral.sh/uv/)，会自动装 fonttools；还要先从 <https://github.com/Warren2060/ChillRoundGothic> 的 `ttf/` 目录下载 `ChillRoundGothic_Medium.ttf` 和 `ChillRoundGothic_Bold.ttf`（各约 12 MB，不要放进仓库），把它们所在的目录作为参数。改了界面文案或加了新单词，都要重新跑一次；跑完后把 `style.css` 里字体网址的 `?v=` 加一，让浏览器和 SW 换掉旧缓存。
- `scripts/check-fonts.mjs`（`pnpm check:fonts`，`pnpm build` 会先跑它）：按和 `font-subset.py` 相同的规则收集文字，检查两个子集里有没有这些字；缺字就列出是哪个文件用到的，并以失败退出，让构建停下来。只用 Node 自带模块，不需要原字体。两个脚本收集文字的规则要保持一致。
- `scripts/icons.mjs`（`pnpm icons`）：用 sharp 从 `app/icon.svg` 渲染 `public/icons/` 下的 PWA 图标（包括 maskable 那张）、`app/apple-icon.png`，再生成分享图 `public/og.jpg`：小女孩加下方的「单词悠」。生成的文件要提交。
- `scripts/og-title.py`（`uv run scripts/og-title.py`）：从 `public/fonts/` 的 Bold 子集里取出「单词悠」的字形轮廓，写成 `scripts/og-title.svg`，供 `icons.mjs` 拼进分享图。sharp 在 macOS 上只能用系统里装了的字体，传字体文件进去会悄悄换成系统字体，所以分享图上的字用轮廓，不用 sharp 的文字功能。改了分享图标题或字体后，先跑它，再跑 `pnpm icons`。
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
