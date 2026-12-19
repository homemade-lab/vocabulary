// WordYou 位图贴纸（水彩彩铅绘本风）的生图提示词。
// 把通用画风、主角设定、五官规则和每张的画面描述拼成可直接复制的完整提示词，
// 写到 outputs/WordYou-Art/位图提示词.md。要补其他单词，在 ITEMS 里加一条再运行：
//
//   node scripts/art-prompts.mjs

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const entries = JSON.parse(readFileSync(join(root, "lib/words.json"), "utf8")).words;
const numbers = entries.filter((w) => w.topic === "Numbers");

// ---------- 通用部分 ----------
const STYLE = {
  zh:
    "儿童绘本插画风格的单张贴纸：柔和通透的水彩平涂，色块边缘有自然的颜料沉积和轻微晕染，" +
    "叠加细细的彩色铅笔描边和轻柔排线，能看到淡淡的水彩纸纹理；造型圆润简洁、温暖可爱，适合 3 到 6 岁的幼儿。",
  en:
    "Children's picture-book illustration made as a single sticker: soft, translucent watercolor washes with natural " +
    "pigment pooling and gentle blooms at the edges, layered with fine colored-pencil outlines and light pencil hatching, " +
    "faint cold-press watercolor paper texture. Rounded, simple, warm and cute shapes for toddlers aged 3 to 6.",
};

const FRAME = {
  zh:
    "1:1 方形画面，只有一个主体，完整居中，四周留白约十分之一；主体用深棕色手绘线勾勒，外圈是厚实的奶油色模切贴纸边。边框外完全透明，不画纸面或场景。",
  en:
    "Square 1:1 image with a single subject, fully visible and centered, about 10% empty margin on every side; the illustration has a distinct dark chocolate brown hand-drawn contour and a thick cream die-cut border outside it. Transparent alpha outside the border, no paper surface or scenery.",
};

// 帽子单独拼：睡觉、游泳、骑车这几张换成别的帽子或不戴。
const HAT = {
  zh: "戴黄色草帽，帽檐浅黄，帽身有一圈绿色帽带；",
  en: "a yellow straw sun hat with a light-yellow brim and a green hat band; ",
};
const GIRL = (swimming = false) => ({
  zh:
    "主角是一个 4 岁左右的小女孩：大头短身的 Q 版比例，圆脸，暖米色皮肤，粉色腮红，黑色竖椭圆眼睛带白色高光，小嘴；" +
    (swimming ? "" : "深棕色头发，短刘海，两条麻花辫垂在肩旁，辫梢扎珊瑚红发圈；") + "{hat}" +
    "穿珊瑚橘色短袖上衣、绿色背带短裤（胸前两颗黄色纽扣）、白色短袜、黄色圆头玛丽珍鞋；小手圆润简洁。",
  en:
    "The main character is a little girl about 4 years old with chibi proportions (big head, short body): round face, " +
    "warm light-peach skin, rosy pink cheeks, black vertical-oval eyes with white highlights, a small mouth; " +
    (swimming ? "" : "dark brown hair with short bangs and two braids hanging by her shoulders, tied with coral-red hair ties; ") + "{hat}" +
    "a coral short-sleeve T-shirt, green overall shorts with two yellow " +
    "buttons on the bib, white ankle socks and yellow round-toe Mary Jane shoes; simple, rounded little hands.",
});

// 五官规则：只有女孩画五官；猫等动物和布娃娃保留本来的眼睛；其他物品不拟人化。
const RULE = {
  object: {
    zh: "物品本身不画眼睛、嘴巴和腮红，不拟人化。",
    en: "Do not draw eyes, a mouth or blush on the object; it is not anthropomorphic.",
  },
  props: {
    zh: "画面里的道具（球、杯子、门、自行车、枕头等）不画眼睛和嘴巴。",
    en: "Props such as balls, cups, doors, bicycles and pillows have no eyes or mouth.",
  },
  none: { zh: "", en: "" },
};

const NEGATIVE = {
  zh:
    "文字，字母，水印，签名，照片质感，3D 渲染，矢量扁平风，粗黑描边，物品上的眼睛和嘴巴，拟人化的物品，" +
    "多余或缺失的手指，变形的手脚，复杂背景，场景，主体被裁切，多个主体",
  en:
    "text, letters, watermark, signature, photorealistic, 3D render, flat vector style, thick black outlines, " +
    "eyes or mouth on objects, anthropomorphic objects, extra or missing fingers, deformed hands or feet, " +
    "busy background, scenery, cropped subject, multiple characters",
};

// ---------- 逐张画面 ----------
// girl：画面里有主角女孩，自动拼入主角设定；hat：换掉默认草帽；rule：五官规则；
// text：允许出现的文字（从负面提示词里去掉「文字」）；many / toyFace：见 negative()。
const ITEMS = [
  {
    en: "cat",
    rule: "none",
    zh_: "一只橘色虎斑小猫的正面大头像：圆圆的脸，额头和两颊有深橘色条纹，奶油色的嘴边，粉色耳朵内侧，黑色圆眼睛，小小的粉鼻子和 ω 形小嘴，两侧各三根胡须。",
    en_: "a front-facing head of an orange tabby kitten: round face, darker orange stripes on the forehead and cheeks, a cream-colored muzzle, pink inner ears, round black eyes, a tiny pink nose and a small ω-shaped mouth, three whiskers on each side.",
  },
  {
    en: "apple",
    rule: "object",
    zh_: "一个红苹果：饱满圆润，表面有一块浅浅的高光，顶上一根短短的棕色果柄和一片绿色叶子。",
    en_: "one red apple, plump and round, with a soft light highlight, a short brown stem and one green leaf on top.",
  },
  {
    en: "bus",
    rule: "object",
    zh_: "一辆黄色的小公共汽车，侧前方视角：圆角车身，三扇浅蓝色车窗，深灰色轮子配白色轮毂，车头有小小的车灯。",
    en_: "a small yellow bus in a three-quarter side view: rounded body, three light-blue windows, dark gray wheels with white hubs, small headlights at the front.",
  },
  {
    en: "chair",
    rule: "object",
    zh_: "一把木头小椅子，稍微斜侧的视角：浅棕色的木头靠背和椅腿，黄色的坐垫，四条腿稳稳着地。",
    en_: "a small wooden chair seen from a slight angle: light brown wooden backrest and legs, a yellow seat cushion, four legs standing firmly.",
  },
  {
    en: "cloud",
    rule: "object",
    zh_: "一朵蓬松的浅蓝色云朵：由三个圆圆的云团连在一起，底部平平的，带一点白色高光。",
    en_: "one fluffy light-blue cloud made of three round puffs joined together, with a flat bottom and soft white highlights.",
  },
  {
    en: "jump",
    girl: true,
    zh_: "主角女孩正面跳起来：双臂高高举过头顶，膝盖弯曲，两只脚离开地面，眼睛眯成弯弯的月牙，张大嘴开心地笑；身体两侧各有一个橙色向上的小箭头，脚下有几道短短的竖线表示弹跳。",
    en_: "the girl jumping, front view: both arms raised high above her head, knees bent, both feet off the ground, eyes closed in happy crescents, a big open smile; a small orange upward arrow on each side of her and a few short vertical lines under her feet showing the bounce.",
  },
  {
    en: "run",
    girl: true,
    zh_: "主角女孩向右奔跑，四分之三侧面：一条腿向前迈出，另一条腿向后抬起，两条手臂前后摆动，辫子向后飘，眼睛眯成月牙、张嘴笑；身后有几道青绿色的速度线，脚下有橙色的小尘土线。",
    en_: "the girl running to the right, three-quarter side view: one leg stepping forward and the other kicked up behind, arms swinging, braids flying back, eyes closed in happy crescents, an open-mouthed smile; teal speed lines behind her and small orange dust dashes at her feet.",
  },
  {
    en: "eat",
    girl: true,
    zh_: "主角女孩的半身像（头到腰），正面：双手捧着一个带绿叶的红苹果凑到嘴边，正咬下一口，眼睛睁着，表情很满足。",
    en_: "a half-body portrait of the girl (head to waist), front view: holding a red apple with a green leaf in both hands up to her mouth and taking a bite, eyes open, looking content.",
  },
  {
    en: "drink",
    girl: true,
    zh_: "主角女孩的半身像（头到腰），正面：双手捧着一个青绿色、印着黄色圆点的杯子，用红色吸管喝饮料，眼睛睁着。",
    en_: "a half-body portrait of the girl (head to waist), front view: holding a teal cup with a yellow dot in both hands, sipping through a red straw, eyes open.",
  },
  {
    en: "sleep",
    girl: true,
    hat: { zh: "这张不戴帽子；", en: "no hat in this picture; " },
    text: { zh: "字母 Z", en: "the letter Z" },
    zh_: "主角女孩侧躺着睡觉：头枕在浅蓝色的枕头上，盖着一条带黄色圆点的蓝色被子，只露出头和一只小手，眼睛闭着，嘴角带笑；这张不戴草帽，两条辫子散在枕头上；头顶上方飘着三个由小到大的深蓝色字母 Z。",
    en_: "the girl sleeping on her side: her head resting on a light-blue pillow, tucked under a blue blanket with yellow dots so only her head and one little hand show, eyes closed, a gentle smile; no straw hat in this picture, her two braids lying on the pillow; three dark blue letter Z's, growing from small to large, float above her head.",
  },
  {
    en: "clap",
    girl: true,
    zh_: "主角女孩的半身像（头到腰），正面：双手在胸前拍手，眼睛眯成月牙，张大嘴开心地笑，手边有几道橙色短线表示拍手的动作。",
    en_: "a half-body portrait of the girl (head to waist), front view: clapping her hands in front of her chest, eyes closed in happy crescents, a big open smile, a few short orange lines beside her hands showing the clapping motion.",
  },
  {
    en: "draw",
    girl: true,
    zh_: "主角女孩坐在一张浅木色的小桌子后面画画：一只手握着一支黄色铅笔，在白纸上画一个红色的小涂鸦，另一只手按着纸，微笑地看着画；画面只画到桌面为止。",
    en_: "the girl sitting behind a small light-wood table, drawing: one hand holding a yellow pencil and making a little red doodle on white paper, the other hand holding the paper, smiling at her drawing; the picture ends at the table top.",
  },
  {
    en: "walk",
    girl: true,
    zh_: "主角女孩向右散步，四分之三侧面：一只脚向前迈步，另一只脚在后，两条手臂自然前后摆动，微笑；后脚跟旁有一道小小的青绿色动作线。",
    en_: "the girl walking to the right, three-quarter side view: one foot stepping forward and the other behind, arms swinging naturally, smiling; a small teal motion line by her back heel.",
  },
  {
    en: "sit",
    girl: true,
    zh_: "主角女孩坐在一把橙色的木椅子上，侧面朝右：背靠着椅背，大腿平放，小腿自然垂下，双脚并拢，双手放在膝盖上，微笑。",
    en_: "the girl sitting on an orange wooden chair, side view facing right: leaning against the backrest, thighs level, lower legs hanging down naturally, feet together, hands resting on her knees, smiling.",
  },
  {
    en: "stand",
    girl: true,
    zh_: "主角女孩正面站立的全身像：身体站直，双臂自然垂在身体两侧，两脚并拢，微笑看着前方。",
    en_: "a full-body front view of the girl standing straight: arms relaxed at her sides, feet together, smiling and looking forward.",
  },
  {
    en: "swim",
    girl: true,
    hat: { zh: "这张戴黄色泳帽和深蓝色泳镜，不戴草帽；", en: "in this picture a yellow swim cap and dark blue goggles instead of the straw hat; " },
    zh_: "主角女孩在水里游自由泳，侧面朝右：戴着黄色泳帽和深蓝色泳镜（这张不戴草帽），一只手臂高高划出水面，泳帽前沿自然露出几缕深棕色短刘海，其余头发收在帽内，不画辫子，水面上只露出头和肩膀；下面是两层青绿色和蓝色的波浪，周围溅起几滴蓝色水花。",
    en_: "the girl swimming front crawl, side view facing right: wearing a yellow swim cap and dark blue goggles (no straw hat in this picture), one arm reaching high out of the water, a few short chestnut bangs peeking out under the front edge of the cap, other hair tucked inside, no braids, only her head and shoulders above the water; below her two layers of teal and blue waves, with a few blue splash drops around.",
  },
  {
    en: "sing",
    girl: true,
    zh_: "主角女孩的半身像（头到腰），正面：一只手拿着深蓝色的话筒放在嘴边，另一只手张开扬起，眼睛眯成月牙，张大嘴唱歌，身边飘着两个紫色的音符。",
    en_: "a half-body portrait of the girl (head to waist), front view: holding a dark blue microphone to her mouth with one hand, the other hand raised and open, eyes closed in happy crescents, singing with her mouth wide open, two purple music notes floating beside her.",
  },
  {
    en: "dance",
    girl: true,
    zh_: "主角女孩开心地跳舞，正面全身：一只手臂举过头顶，另一只手臂向外伸，一条腿抬起弯曲，头歪向一边，眯眼大笑，两侧飘着紫色的音符。",
    en_: "the girl dancing happily, full body, front view: one arm raised above her head, the other stretched out, one leg lifted and bent, head tilted to one side, laughing with her eyes closed, purple music notes floating on both sides.",
  },
  {
    en: "fly",
    girl: true,
    zh_: "主角女孩像小超人一样向右飞：身体几乎水平，一只手臂向前伸直，红色小披风在身后飘起，双腿向后，眯眼笑；身后和下方有几道青绿色的速度线。",
    en_: "the girl flying to the right like a little superhero: body almost horizontal, one arm stretched straight ahead, a small red cape fluttering behind her, legs trailing back, smiling with her eyes closed; a few teal speed lines behind and below her.",
  },
  {
    en: "ride",
    girl: true,
    hat: { zh: "这张戴红色自行车头盔，不戴草帽；", en: "in this picture a red bike helmet instead of the straw hat; " },
    zh_: "主角女孩向右骑一辆青绿色的自行车，侧面：戴红色自行车头盔（这张不戴草帽），双手握着车把，一只脚踩在踏板上，微笑；自行车有两个深蓝色轮胎和浅色辐条。",
    en_: "the girl riding a teal bicycle to the right, side view: wearing a red bike helmet (no straw hat in this picture), both hands on the handlebars, one foot on a pedal, smiling; the bicycle has two dark blue tires with light spokes.",
  },
  {
    en: "kick",
    girl: true,
    zh_: "主角女孩向右踢球，侧面：一条腿站稳，另一条腿向前上方踢出，脚尖碰到一个红黄条纹的小皮球，双臂张开保持平衡，微笑；脚下有两道橙黄色的弧线表示踢的动作。",
    en_: "the girl kicking a ball to the right, side view: standing firmly on one leg, the other leg kicking forward and up, her toe touching a small red-and-yellow striped ball, arms spread for balance, smiling; two orange-yellow arcs under her foot showing the kick.",
  },
  {
    en: "throw",
    girl: true,
    zh_: "主角女孩只有左右两条麻花辫，向右上方扔球，侧面：一只手臂从脑后高高挥出，一个红黄条纹的小皮球飞向右上角，另一只手臂向前伸，一条腿在前、一条腿在后，微笑；挥动的手臂后方有两道橙黄色的弧线。",
    en_: "the girl with exactly two braids, one on each side, throwing a ball up to the right, side view: one arm swinging high from behind her head, a small red-and-yellow striped ball flying toward the top right, the other arm reaching forward, one leg in front and one behind, smiling; two orange-yellow arcs behind the swinging arm.",
  },
  {
    en: "catch",
    girl: true,
    zh_: "主角女孩接球，四分之三侧面朝右：双手在胸前捧住一个红黄条纹的小皮球，膝盖微微弯曲，眼睛睁圆，嘴巴张成小小的「o」，有点惊讶；右上方有一个橙色的弯箭头表示球飞过来。",
    en_: "the girl catching a ball, three-quarter view facing right: holding a small red-and-yellow striped ball with both hands at her chest, knees slightly bent, eyes wide open and her mouth a small round \"o\", a little surprised; an orange curved arrow at the top right showing the ball flying in.",
  },
  {
    en: "open",
    girl: true,
    zh_: "主角女孩打开一扇橙色的木门，侧面朝右：一只手拉着门，门向外打开，露出里面深蓝色的门洞，门上有一个绿色的向左箭头表示开门的方向；女孩微笑。",
    en_: "the girl opening an orange wooden door, side view facing right: one hand pulling the door so it swings open and shows the dark blue doorway inside; a green arrow pointing left on the door shows the opening direction; the girl is smiling.",
  },
  {
    en: "close",
    girl: true,
    zh_: "主角女孩把一扇橙色的木门推上，侧面朝右：一只手推着门，门快要关上，门上有一个绿色的向右箭头表示关门的方向；女孩微笑。",
    en_: "the girl pushing an orange wooden door shut, side view facing right: one hand pushing the door, which is almost closed; a green arrow pointing right on the door shows the closing direction; the girl is smiling.",
  },
  {
    en: "happy",
    girl: true,
    zh_: "主角女孩的大头像（只画到脖子），开心地大笑：眼睛眯成弯弯的月牙，张着嘴露出小舌头，脸颊红扑扑，头微微歪向一边，两条辫子在脸的两侧。",
    en_: "a big head portrait of the girl (head and neck only) laughing happily: eyes closed into upward crescents, mouth open with a little tongue showing, rosy cheeks, head tilted slightly, her braids on both sides of her face.",
  },
  {
    en: "nose",
    girl: true,
    zh_: "主角女孩的胸像（头和肩膀），正面微笑；她的小鼻子周围有一圈淡黄色的光晕，一个珊瑚红色、带白边的粗箭头从右下方指向鼻子；其他五官保持正常。",
    en_: "a head-and-shoulders portrait of the girl, facing front and smiling; a soft pale-yellow glow circle around her small nose, and a thick coral-red arrow with a white outline pointing at the nose from the lower right; her other features look normal.",
  },
  ...numbers.map(({ en }, i) => ({
    en,
    rule: "none",
    text: { zh: `数字 ${i + 1}`, en: `the numeral ${i + 1}` },
    zh_: `画面正中只有一个蓝色、圆润的大数字「${i + 1}」，不加任何图案或装饰。`,
    en_: `ONLY the single big rounded blue number ${i + 1}, centered. No ladybugs, insects, dots, decorations or other objects.`,
  })),
  {
    en: "red",
    rule: "object",
    zh_: "一团红色的颜料：像刚挤出来的软软颜料团，下边缘有几滴往下流的颜料，旁边溅着两三个小圆点，表面有一点光泽。",
    en_: "a blob of red paint: a soft, freshly squeezed paint blob with a few drips running down along the bottom edge, two or three small splash dots beside it, and a slight glossy sheen.",
  },
  {
    en: "doll",
    rule: "none",
    toyFace: true,
    zh_: "坐着的柔软布娃娃，浅棕色短发，粉蝴蝶结，睁开的暖棕色刺绣眼睛带高光和短睫毛，小鼻子，张开微笑的小嘴，粉裙和蓝色软鞋。不要纽扣眼睛或明显缝线。",
    en_: "a cuddly seated plush doll with a honey brown bob, pink bow, open brown embroidered eyes with ivory highlights and short lashes, tiny nose and open happy smile, pink dress and blue booties. No button eyes or visible seams.",
  },
  {
    en: "robot",
    rule: "none",
    toyFace: true,
    zh_: "蓝色玩具机器人，圆角深蓝色屏幕上两条青色发光短竖线作为眼睛，一条青色弧线组成笑嘴，头顶天线，红色靴子。",
    en_: "blue toy robot with a rounded dark blue screen, two glowing cyan vertical bars for eyes and a simple cyan curved smile, antenna and red boots.",
  },
  {
    en: "eraser",
    rule: "object",
    zh_: "一块长方形粉色橡皮擦，蓝白条纹纸套包住中间三分之二，纸套正面有一颗黄色星星，两端露出粉色橡皮。",
    en_: "rectangular pink pencil eraser with a folded blue and white striped paper sleeve covering the middle two thirds, yellow star on the sleeve, pink ends exposed.",
  },
];

// ---------- 拼接 ----------
// text：只允许这几个字；many：画面本来就有多个同样的小东西，去掉「多个主体」。
function negative(item, lang) {
  let n = NEGATIVE[lang];
  if (item.text) {
    const allow = lang === "zh" ? `除${item.text.zh} 以外的文字` : `any text other than ${item.text.en}`;
    n = n.replace(lang === "zh" ? "文字，字母" : "text, letters", allow);
  }
  if (item.many) n = n.replace(lang === "zh" ? "，多个主体" : ", multiple characters", "");
  // 布娃娃本身就是带脸的玩具，不能用「物品不要脸」去压它。
  if (item.toyFace) n = n.replace(lang === "zh" ? "物品上的眼睛和嘴巴，拟人化的物品，" : "eyes or mouth on objects, anthropomorphic objects, ", "");
  return n;
}

function prompt(item, lang) {
  const rule = RULE[item.rule ?? (item.girl ? "props" : "object")][lang];
  const noText =
    lang === "zh"
      ? item.text ? `除${item.text.zh} 外没有任何文字。` : "没有任何文字。"
      : item.text ? `No text other than ${item.text.en}.` : "No text.";
  const subject = lang === "zh" ? `画面内容：${item.zh_}` : `Subject: ${item.en_}`;
  const girl = item.girl ? GIRL(item.en === "swim")[lang].replace("{hat}", (item.hat ?? HAT)[lang]) : "";
  return [STYLE[lang], subject, girl, rule, FRAME[lang], noText].filter(Boolean).join("\n");
}

// 设定图不是贴纸，而且一张里有三个姿势：去掉「单张贴纸」和「多个主体」。
const sheet = {
  zh: [
    STYLE.zh.replace("的单张贴纸：", "："),
    "画面内容：主角女孩的角色设定图，同一张图里并排画三个姿势：正面站立、四分之三侧面朝右站立、背面站立（能看到两条麻花辫）。三个姿势的长相、发型、服装和配色完全一致，不加贴纸白边。",
    GIRL().zh.replace("{hat}", HAT.zh),
    "横版 3:2 画面，纯浅灰色背景（#E6E6E6），没有任何文字。",
  ].join("\n"),
  en: [
    STYLE.en.replace(" made as a single sticker:", ":"),
    "Subject: a character turnaround sheet of the girl, three poses side by side in one image: standing front view, standing three-quarter view facing right, and standing back view (showing both braids). Face, hair, outfit and colors are identical in all three poses; no sticker border.",
    GIRL().en.replace("{hat}", HAT.en),
    "Landscape 3:2 image, plain flat light gray background (#E6E6E6), no text.",
  ].join("\n"),
};

const block = (text) => "```text\n" + text + "\n```";
let md =
  `# WordYou 位图贴纸 · 生图提示词（水彩彩铅绘本风）\n\n` +
  `包含 ${ITEMS.length} 张卡片的双语提示词。` +
  `每条都是完整提示词，中文和英文各一份，挑生图工具更擅长的语言直接复制即可。` +
  `本文件由 \`node scripts/art-prompts.mjs\` 生成，要改措辞或补单词请改脚本再运行。\n\n` +
  `## 怎么用\n\n` +
  `1. **先画主角设定图**：用下面的「主角设定图」提示词生成几张，挑一张最满意的作为参考图。\n` +
  `2. **画有女孩的图时附上参考图**：上传设定图，并在提示词最前面加一句「保持参考图里女孩的长相、发型、服装和配色完全一致。」` +
  `（英文：Keep the girl exactly as in the reference image: same face, hair, outfit and colors.）。不支持参考图的工具，就固定同一个 seed。\n` +
  `3. **想让构图和现在的 SVG 一样**：把对比页里 SVG 新版的图截下来，作为第二张参考图，再加一句「构图和动作参考图 2」（英文：Follow the composition and pose of image 2.）。\n` +
  `4. **参数**：1:1，1024×1024 或更大；工具有负面提示词输入框时，填对应条目下的负面提示词。每条建议出 2–4 张再挑。\n` +
  `5. **保存**：保留奶油色边框，导出透明背景 PNG。\n` +
  `6. **命名**：按 \`public/illustrations\` 里对应的文件名保存（扩展名换成 .png），例如 \`38-clap.png\`，方便以后替换。\n\n` +
  `**五官规则**：人物、动物、布娃娃和机器人可以有五官；苹果、公共汽车、椅子、云、颜料团子，以及动作图里的球、杯子、门、自行车等道具，都不画眼睛和嘴巴。\n\n` +
  `## 主角设定图\n\n**中文**\n\n${block(sheet.zh)}\n\n**English**\n\n${block(sheet.en)}\n\n` +
  `**负面提示词**：${negative({ many: true }, "zh")}\n\n**Negative prompt**: ${negative({ many: true }, "en")}\n\n## 逐张提示词\n\n`;

for (const item of ITEMS) {
  const e = entries.find((x) => x.en === item.en);
  if (!e?.imageFile) throw new Error(`lib/words.json 里找不到 ${item.en} 的 imageFile`);
  const file = e.imageFile.replace(/\.webp$/, ".png");
  md +=
    `### ${e.zh} · ${e.en}\n\n文件：\`${file}\`\n\n**中文**\n\n${block(prompt(item, "zh"))}\n\n` +
    `负面提示词：${negative(item, "zh")}\n\n**English**\n\n${block(prompt(item, "en"))}\n\n` +
    `Negative prompt: ${negative(item, "en")}\n\n`;
}

const out = join(root, "outputs/WordYou-Art/位图提示词.md");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, md);
console.log(`已写入 ${ITEMS.length} 条提示词 → outputs/WordYou-Art/位图提示词.md`);
