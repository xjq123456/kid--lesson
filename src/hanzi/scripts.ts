import type {HanziScript} from "./types";

/**
 * 12 个字的教案
 *
 * ## 编排逻辑
 *
 * 这批字里有一半是会意字（尖、尘、众、双、森、林），
 * 它们的字形就是一幅画，是识字教学里最好讲的一类。
 * 所以 `origin` 这一章对会意字写得最重——不是补充说明，而是主要讲法。
 *
 * 非会意字（力、不、条、心、金、教）不硬编字形故事，转而讲：
 * - 象形来源（心、力、金确有象形来源，讲得通）
 * - 或纯结构提示（不、条、教按笔画结构讲，不编故事）
 *
 * **编不出来就不编。** 给孩子讲一个假的字形故事，比不讲更糟：
 * 他会把它当知识记住，以后很难纠正。
 *
 * ## 关于「力」的字源
 *
 * 《说文》释「力」为「筋也，象人筋之形」，一说像耒（翻土的农具）。
 * 两种说法都有依据但未定论，所以教案里取「像人用力时绷起来的筋」这一说，
 * 并且用「用力」这个动作来教含义，不把字源当结论讲。
 */
export const HANZI_SCRIPTS: readonly HanziScript[] = [
  {
    char: "力",
    slug: "li",
    pinyin: "lì",
    strokes: ["横折钩", "撇"],
    strokeGroups: [
      {
        label: "先写横折钩",
        count: 1,
        say: "第一笔，横折钩。先往右写一小横，再往下折，最后向左上钩起来。",
      },
      {
        label: "再写一撇",
        count: 1,
        say: "第二笔，撇。从右上往左下，轻轻地撇出去。",
      },
    ],
    meaning: "力，就是用劲的意思。",
    meaningDetail: "你搬东西、推门、跑得快，都要用到力气。",
    origin: "古人用力的时候，手臂上会绷起一条筋。",
    originDetail: "「力」这个字，就是照着那条绷紧的筋画下来的。",
    words: [
      {
        word: "力气",
        pinyin: "lì qi",
        meaning: "力气就是身体能使出的劲，比如大力士的力气很大。",
      },
      {
        word: "用力",
        pinyin: "yòng lì",
        meaning: "用力就是把劲使出来，比如用力推门，门就开了。",
      },
    ],
  },

  {
    char: "尖",
    slug: "jian",
    pinyin: "jiān",
    strokes: ["竖", "撇", "点", "横", "撇", "捺"],
    strokeGroups: [
      {
        label: "先写上面的「小」",
        count: 3,
        say: "先写上面。中间一竖，左边一撇，右边一点。这是一个「小」字。",
      },
      {
        label: "再写下面的「大」",
        count: 3,
        say: "再写下面。一横，一撇，一捺。这是一个「大」字。",
      },
    ],
    meaning: "尖，就是又细又利的意思。",
    meaningDetail: "铅笔的头是尖的，针的头也是尖的。",
    origin: "这个字很好玩：上面是「小」，下面是「大」。",
    originDetail: "底下大，上面小，越往上越小，最后变成一个尖——所以「尖」就是小在上面。",
    words: [
      {
        word: "笔尖",
        pinyin: "bǐ jiān",
        meaning: "笔尖就是笔最前面写字的那一小点，它又细又尖。",
      },
      {
        word: "尖叫",
        pinyin: "jiān jiào",
        meaning: "尖叫就是声音又高又尖地叫出来，比如看到蜘蛛的时候。",
      },
    ],
  },

  {
    char: "尘",
    slug: "chen",
    pinyin: "chén",
    strokes: ["竖", "撇", "点", "横", "竖", "横"],
    strokeGroups: [
      {
        label: "先写上面的「小」",
        count: 3,
        say: "先写上面。中间一竖，左边一撇，右边一点。又是一个「小」字。",
      },
      {
        label: "再写下面的「土」",
        count: 3,
        say: "再写下面。一横，一竖，一横。这是一个「土」字。",
      },
    ],
    meaning: "尘，就是很小很小的土。",
    meaningDetail: "桌子几天不擦，上面就会落一层灰,那就是尘土。",
    origin: "上面是「小」，下面是「土」。",
    originDetail: "小小的土，就是尘土。「尘」这个字，把「很小」和「土」放在了一起。",
    words: [
      {
        word: "灰尘",
        pinyin: "huī chén",
        meaning: "灰尘就是飘在空气里、落在东西上的细细的土。",
      },
      {
        word: "尘土",
        pinyin: "chén tǔ",
        meaning: "尘土就是被风刮起来、飞扬在空中的土。",
      },
    ],
  },

  {
    char: "众",
    slug: "zhong",
    pinyin: "zhòng",
    strokes: ["撇", "捺", "撇", "捺", "撇", "捺"],
    strokeGroups: [
      {
        label: "先写上面一个「人」",
        count: 2,
        say: "先写最上面。一撇，一捺。这是一个「人」字。",
      },
      {
        label: "再写左下的「人」",
        count: 2,
        say: "再写下面左边。一撇，一捺，又是一个「人」。",
      },
      {
        label: "最后写右下的「人」",
        count: 2,
        say: "最后写下面右边。一撇，一捺，这是第三个「人」。",
      },
    ],
    meaning: "众，就是很多人。",
    meaningDetail: "一个人是「人」，三个人站在一起，就是「众」。",
    origin: "你看这个字，上面一个「人」，下面两个「人」。",
    originDetail: "三个人凑在一起，就是一群——所以「众」表示人多。",
    words: [
      {
        word: "众人",
        pinyin: "zhòng rén",
        meaning: "众人就是很多人，大家。",
      },
      {
        word: "观众",
        pinyin: "guān zhòng",
        meaning: "观众就是看表演、看比赛的那些人。",
      },
    ],
  },

  {
    char: "双",
    slug: "shuang",
    pinyin: "shuāng",
    strokes: ["横撇", "点", "横撇", "捺"],
    strokeGroups: [
      {
        label: "先写左边的「又」",
        count: 2,
        say: "先写左边。一横撇，一点。这是一个「又」字。",
      },
      {
        label: "再写右边的「又」",
        count: 2,
        say: "再写右边。一横撇，一捺。这又是一个「又」字。",
      },
    ],
    meaning: "双，就是两个，成对的意思。",
    meaningDetail: "一双鞋是两只，一双筷子是两根。",
    origin: "左边一个「又」，右边一个「又」，两个一样的放在一起。",
    originDetail: "古人写「又」是手的意思,两只手就是一双。所以「双」就是成对。",
    words: [
      {
        word: "双手",
        pinyin: "shuāng shǒu",
        meaning: "双手就是两只手。我们用双手拿东西、抱人。",
      },
      {
        word: "一双",
        pinyin: "yì shuāng",
        meaning: "一双就是两个配成一对,比如一双袜子、一双眼睛。",
      },
    ],
  },

  {
    char: "森",
    slug: "sen",
    pinyin: "sēn",
    strokes: [
      "横",
      "竖",
      "撇",
      "点",
      "横",
      "竖",
      "撇",
      "点",
      "横",
      "竖",
      "撇",
      "捺",
    ],
    strokeGroups: [
      {
        label: "先写上面一个「木」",
        count: 4,
        say: "先写最上面。一横，一竖，一撇，一点。这是一个「木」字。",
      },
      {
        label: "再写左下的「木」",
        count: 4,
        say: "再写下面左边。一横，一竖，一撇，一点，又是一个「木」。",
      },
      {
        label: "最后写右下的「木」",
        count: 4,
        say: "最后写下面右边。一横，一竖，一撇，一捺，这是第三个「木」。",
      },
    ],
    meaning: "森，就是树非常多。",
    meaningDetail: "很多很多树长在一起，密得走不进去，就叫森林。",
    origin: "一个「木」是一棵树，两个「木」是「林」。",
    originDetail: "三个「木」放在一起，就是「森」——树多得数不清了。",
    words: [
      {
        word: "森林",
        pinyin: "sēn lín",
        meaning: "森林就是一大片长满树的地方，里面有各种动物。",
      },
      {
        word: "阴森",
        pinyin: "yīn sēn",
        meaning: "阴森就是又暗又静，让人有点害怕，像夜里的大树林。",
      },
    ],
  },

  {
    char: "林",
    slug: "lin",
    pinyin: "lín",
    strokes: ["横", "竖", "撇", "点", "横", "竖", "撇", "捺"],
    strokeGroups: [
      {
        label: "先写左边的「木」",
        count: 4,
        say: "先写左边。一横，一竖，一撇，一点。这是一个「木」字。",
      },
      {
        label: "再写右边的「木」",
        count: 4,
        say: "再写右边。一横，一竖，一撇，一捺。这也是一个「木」字。",
      },
    ],
    meaning: "林，就是很多树长在一起。",
    meaningDetail: "比一棵树多，但还没有「森」那么多。",
    origin: "左边一棵树，右边一棵树，两个「木」并排站着。",
    originDetail: "两棵树靠在一起就成了「林」；再加一棵就是「森」。树越多，字里的「木」就越多。",
    words: [
      {
        word: "树林",
        pinyin: "shù lín",
        meaning: "树林就是一片长着很多树的地方，比森林小一些。",
      },
      {
        word: "竹林",
        pinyin: "zhú lín",
        meaning: "竹林就是一大片竹子长在一起的地方。",
      },
    ],
  },

  {
    char: "不",
    slug: "bu",
    pinyin: "bù",
    strokes: ["横", "撇", "竖", "点"],
    strokeGroups: [
      {
        label: "先写上面一横",
        count: 1,
        say: "第一笔，横。从左往右，平平地写一横。",
      },
      {
        label: "再写撇和竖",
        count: 2,
        say: "第二笔，撇，从中间往左下撇。第三笔，竖，从中间直直地往下。",
      },
      {
        label: "最后一笔点",
        count: 1,
        say: "第四笔，点。在右边轻轻点一下。",
      },
    ],
    meaning: "不，就是否定。",
    meaningDetail: "说「不」，就是这件事不行、不要、没有。",
    origin: "这个字不好拆成小字，我们记它的样子：上面一横，下面像一只张开的手。",
    originDetail: "写的时候注意：上面那横要平，中间那竖要直，最后一点别丢掉。",
    words: [
      {
        word: "不是",
        pinyin: "bú shì",
        meaning: "不是就是否定，比如「这不是我的书」。",
      },
      {
        word: "不要",
        pinyin: "bú yào",
        meaning: "不要就是告诉别人别这么做。",
      },
    ],
  },

  {
    char: "条",
    slug: "tiao",
    pinyin: "tiáo",
    strokes: ["撇", "横撇", "捺", "横", "竖钩", "撇", "点"],
    strokeGroups: [
      {
        label: "先写上面的「夂」",
        count: 3,
        say: "先写上面。一撇，一横撇，一捺。",
      },
      {
        label: "再写下面的「木」",
        count: 4,
        say: "再写下面。一横，一竖钩，一撇，一点。",
      },
    ],
    meaning: "条，是量词，用来数长长的东西。",
    meaningDetail: "一条鱼、一条路、一条河——都是长长的、弯弯的东西。",
    origin: "上面像一个人张开的腿，下面是一棵树。",
    originDetail: "古时候「条」指树上细长的枝条，所以后来用来数细长的东西。",
    words: [
      {
        word: "一条",
        pinyin: "yì tiáo",
        meaning: "一条用来数细长的东西，比如一条河、一条鱼。",
      },
      {
        word: "条件",
        pinyin: "tiáo jiàn",
        meaning: "条件就是做一件事需要的前提，比如「下雨」是「带伞」的条件。",
      },
    ],
  },

  {
    char: "心",
    slug: "xin",
    pinyin: "xīn",
    strokes: ["点", "斜钩", "点", "点"],
    strokeGroups: [
      {
        label: "先写左边的点",
        count: 1,
        say: "第一笔，点。在左边轻轻点一下。",
      },
      {
        label: "再写中间的斜钩",
        count: 1,
        say: "第二笔，斜钩。从左上往右下弯过去，最后往上钩。",
      },
      {
        label: "最后两个点",
        count: 2,
        say: "第三笔、第四笔，都是点。一个在中间，一个在右边。",
      },
    ],
    meaning: "心，就是身体里管感情和想法的地方。",
    meaningDetail: "开心、难过、害怕，都是心里感觉到的。",
    origin: "古时候的人画「心」，画的是心脏的样子。",
    originDetail: "你看中间那道弯钩，像一颗心的形状，旁边三个点是血管。",
    words: [
      {
        word: "开心",
        pinyin: "kāi xīn",
        meaning: "开心就是高兴，心里很舒服。",
      },
      {
        word: "小心",
        pinyin: "xiǎo xīn",
        meaning: "小心就是注意一点，别受伤、别出错。",
      },
    ],
  },

  {
    char: "金",
    slug: "jin",
    pinyin: "jīn",
    strokes: ["撇", "捺", "横", "横", "竖", "点", "撇", "横"],
    strokeGroups: [
      {
        label: "先写上面的「人」",
        count: 2,
        say: "先写上面。一撇，一捺，像一个「人」字盖在上面。",
      },
      {
        label: "再写中间的两横一竖",
        count: 3,
        say: "再写中间。一横，一横，一竖。",
      },
      {
        label: "最后写下面两点一横",
        count: 3,
        say: "最后写下面。一点，一撇，一横。",
      },
    ],
    meaning: "金，就是金子，一种黄黄的、很贵重的金属。",
    meaningDetail: "钱、首饰、奖牌，很多都用金子做。",
    origin: "古时候的「金」，画的是土里埋着几块闪闪发亮的金属。",
    originDetail: "上面像盖子，下面那几个点，就是土里的金块。",
    words: [
      {
        word: "金子",
        pinyin: "jīn zi",
        meaning: "金子就是一种黄颜色、亮闪闪的贵重金属。",
      },
      {
        word: "金色",
        pinyin: "jīn sè",
        meaning: "金色就是像金子一样的黄颜色，比如秋天的稻田。",
      },
    ],
  },

  {
    char: "教",
    slug: "jiao",
    pinyin: "jiāo",
    strokes: [
      "横",
      "竖",
      "横",
      "撇",
      "竖弯钩",
      "竖",
      "横",
      "撇",
      "撇",
      "横",
      "捺",
    ],
    strokeGroups: [
      {
        label: "先写左上",
        count: 5,
        say: "先写左上。一横，一竖，一横，一撇，一竖弯钩。这是一个「孝」字的上半部分。",
      },
      {
        label: "再写「子」",
        count: 3,
        say: "接着写「子」。一横撇，一弯钩，一横。",
      },
      {
        label: "最后写右边的「攵」",
        count: 3,
        say: "最后写右边。一撇，一撇，一捺。",
      },
    ],
    meaning: "教，就是把知道的东西告诉别人，让别人也学会。",
    meaningDetail: "老师教我们写字，妈妈教我系鞋带,都是「教」。",
    origin: "这个字由左边的「孝」和右边的「攵」组成。",
    originDetail: "「攵」像一只手拿着小棍，古时候表示教导。所以「教」就是手把手地教。",
    words: [
      {
        word: "教书",
        pinyin: "jiāo shū",
        meaning: "教书就是把知识教给学生，老师的工作就是教书。",
      },
      {
        word: "教室",
        pinyin: "jiào shì",
        meaning: "教室就是学校里上课的房间。",
      },
    ],
  },
];
