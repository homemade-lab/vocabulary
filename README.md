# WordYou · 单词悠

给零基础孩子看图跟读的英语单词卡片网站。每个单词配一张绘本风插画和一段发音，点图片就能听，点按钮再看中文。

*A picture-card website that helps young children with no English background learn their first English words: tap the picture to hear the word, then reveal the Chinese meaning.*

## 功能

- **165 个入门单词**，选自剑桥少儿英语（Starters / Movers / Flyers）官方词表
- **三种浏览方式**：按主题（动物、水果、颜色……19 类）、按词性、按难度
- **单词卡片**：插画、英文、发音，中文默认隐藏，需要时再显示
- **适合孩子操作**：大按钮，支持手机左右滑动翻页，可全屏
- **键盘快捷键**：← / → 翻页，Enter 朗读，空格显示或隐藏中文，Esc 返回
- **PWA**：可以添加到手机主屏幕；第一次打开后会在后台下载全部插画和发音，之后离线也能用；右上角菜单里可以检查更新、发送建议反馈
- 每个分组都有自己的网址，可以分享，浏览器和手机的返回键都能用
- 纯静态网站：没有后端、账号和广告，也不收集数据

## Roadmap

- [x] **PWA**：可以添加到手机主屏幕，离线也能使用
- [ ] **单词测验**：从某个主题里挑选或随机抽取单词进行测验，题型由易到难：
  - [ ] 听音选图：听发音，从几张插画里选出对应的一张
  - [ ] 看图选词：看插画，从几个英文单词里选出对应的一个
  - [ ] 默写：看图或听音，点字母块拼出单词
- [ ] **扩充词表**：收录更多剑桥少儿英语官方词表里的单词
- [x] **用户反馈**：在网站里提供反馈入口

## 本地运行

需要 Node.js 20.9 或更高版本，以及 [pnpm](https://pnpm.io/)。

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3030>。

构建生产版本：

```bash
pnpm build
pnpm start
```

## 项目结构

```
app/           页面、路由、样式、启动动画和词表分组逻辑
components/ui/ 按钮、卡片、标签页组件
lib/words.json 词表数据（唯一数据源）
public/        插画、发音、字体、图标和 service worker
scripts/       生成插画提示词、试听 TTS 发音、生成图标的离线脚本
```

更详细的说明（数据字段、样式约定、键盘逻辑等）见 [AGENTS.md](AGENTS.md)。

## 新增单词

1. 在 `lib/words.json` 里加一条，`id` 取当前最大值加 1。
2. 把插画放到 `public/illustrations/<id>-<slug>.webp`，把发音放到 `public/audio/<单词>.mp3`，并分别填进 `imageFile` 和 `audioFile`。
3. 运行 `pnpm dev`，确认图片、发音和中文都显示正常。

如果新单词的中文用到了字体子集里没有的汉字，需要重新生成 `public/fonts/` 里的字体子集。完整步骤见 [AGENTS.md](AGENTS.md#新增一个单词)。

## 素材是怎么做的

- **插画**：根据 `scripts/art-prompts.mjs` 里的提示词用 AI 生成，再由作者挑选。运行 `pnpm art:prompts` 会把完整的双语提示词写到 `outputs/WordYou-Art/`。
- **发音**：用阿里云百炼 CosyVoice 语音合成。试听脚本 `pnpm voice:preview` 需要在项目根目录的 `.env.local` 里填写：

  ```
  DASHSCOPE_API_KEY=
  DASHSCOPE_WORKSPACE_ID=
  ```

  `.env*` 文件已被 git 忽略，请不要提交任何密钥。
- **词表**：来源于 [Cambridge English Pre A1 Starters, A1 Movers and A2 Flyers Word List](https://www.cambridgeenglish.org/images/506166-starters-movers-flyers-word-list-2025.pdf)，中文释义、主题和难度分级由作者整理。
- **字体**：[ChillRoundGothic](https://github.com/Warren2060/ChillRoundGothic)（中文）和 [Fredoka](https://fonts.google.com/specimen/Fredoka)（英文）。

## 技术栈

[Next.js](https://nextjs.org/)（App Router）、React、TypeScript、[Base UI](https://base-ui.com/)、Tailwind CSS。界面组件改编自 [coss ui](https://coss.com/ui)。

## 许可

- 代码和数据：[MIT](LICENSE)
- 插画、发音和图标（`public/illustrations/`、`public/audio/`、`app/icon.svg`）：[CC BY 4.0](LICENSE-ASSETS)，使用时请署名
- 字体：[SIL Open Font License 1.1](public/fonts/ChillRoundGothic-LICENSE.txt)

© 2026 Homemade Lab
