const GAME_STATE = {
  LOADING: "loading",
  GUIDE: "guide",
  HOME: "home",
  DRESS: "dress",
  RESULT: "result",
  STORY: "story",
  SHOP: "shop",
  COLLECTION: "collection",
  GACHA_RESULT: "gacha_result",
  SIGNIN: "signin",
  TASKS: "tasks",
  EVENT: "event",
  MAIL: "mail",
  PAY: "pay"
};

const categoryOrder = ["hair", "top", "bottom", "dress", "shoes", "accessory"];

const categoryLabels = {
  hair: "发型",
  top: "上衣",
  bottom: "下装",
  dress: "裙装",
  shoes: "鞋子",
  accessory: "饰品"
};

const suitThemes = [
  { id: "office", name: "都市通勤", tags: ["formal", "smart"], bonus: 8 },
  { id: "romance", name: "甜心约会", tags: ["sweet", "date"], bonus: 8 },
  { id: "spotlight", name: "星耀晚宴", tags: ["party", "luxury"], bonus: 10 },
  { id: "campus", name: "校园元气", tags: ["youth", "casual"], bonus: 8 },
  { id: "healing", name: "治愈软糯", tags: ["soft", "sweet"], bonus: 8 },
  { id: "street", name: "街头潮流", tags: ["cool", "street"], bonus: 10 },
  { id: "retro", name: "复古胶片", tags: ["retro", "elegant"], bonus: 10 }
];

const signInRewards = [
  { day: 1, label: "金币", amount: 100 },
  { day: 2, label: "体力", amount: 2 },
  { day: 3, label: "钻石", amount: 10 },
  { day: 4, label: "金币", amount: 180 },
  { day: 5, label: "体力", amount: 3 },
  { day: 6, label: "钻石", amount: 15 },
  { day: 7, label: "限定券", amount: 1 }
];

const eventTasks = [
  { id: "event_login", title: "登录庆典", desc: "活动期间首次登录即可领取 30 钻石", reward: "钻石 +30" },
  { id: "event_clear3", title: "剧情冲刺", desc: "累计通关 3 章领取限定造型券", reward: "限定券 +1" },
  { id: "event_gacha3", title: "心动试运", desc: "累计抽卡 3 次领取金币大礼包", reward: "金币 +300" }
];

const shopProducts = [
  { id: "first_recharge", title: "首充礼包", desc: "限定通勤套装 + 120 钻石", price: "￥6", color: "#FF9AB9" },
  { id: "month_card", title: "甜蜜月卡", desc: "每日钻石 + 体力，持续 30 天", price: "￥30", color: "#8ED0F5" },
  { id: "fashion_pass", title: "时尚战令", desc: "解锁活动任务双倍奖励", price: "￥68", color: "#B899F2" }
];

const mailTemplates = [
  { id: "mail_welcome", title: "开服欢迎礼", content: "欢迎来到心动都市，制作组为你准备了启动资源。", reward: { gold: 200, diamond: 20 } },
  { id: "mail_fix", title: "维护补偿", content: "感谢你的等待，本次版本更新附带维护补偿。", reward: { stamina: 3, diamond: 10 } }
];

const wardrobe = {
  hair: [
    { id: "hair_short", name: "利落短发", color: "#7C5C47", style: ["formal", "smart"], rarity: "R", unlocked: true },
    { id: "hair_wave", name: "温柔卷发", color: "#A86A4A", style: ["sweet", "date"], rarity: "R", unlocked: true },
    { id: "hair_ponytail", name: "元气高马尾", color: "#5B4636", style: ["casual", "youth"], rarity: "R", unlocked: true },
    { id: "hair_bob", name: "校园短波波", color: "#3E3A36", style: ["youth", "casual"], rarity: "R", unlocked: true },
    { id: "hair_silver", name: "雾银长发", color: "#C8C8D2", style: ["cool", "street", "party"], rarity: "SR", unlocked: false },
    { id: "hair_retro", name: "复古港风卷", color: "#6B3E2B", style: ["retro", "elegant", "date"], rarity: "SR", unlocked: false },
    { id: "hair_gold", name: "鎏金长卷", color: "#B4865A", style: ["luxury", "party", "date"], rarity: "SSR", unlocked: false },
    { id: "hair_star", name: "星砂夜色长发", color: "#2C2F57", style: ["luxury", "party"], rarity: "SSR", unlocked: false }
  ],
  top: [
    { id: "top_shirt", name: "白衬衫", color: "#F7F7F7", style: ["formal", "smart"], rarity: "R", unlocked: true },
    { id: "top_knit", name: "奶油针织", color: "#F5D9C6", style: ["sweet", "soft"], rarity: "R", unlocked: true },
    { id: "top_hoodie", name: "宽松卫衣", color: "#B8D8FF", style: ["casual", "youth"], rarity: "R", unlocked: true },
    { id: "top_denim", name: "浅色牛仔外套", color: "#A6C7F2", style: ["casual", "street"], rarity: "R", unlocked: true },
    { id: "top_satin", name: "绸缎吊带上衣", color: "#F2A6B7", style: ["party", "luxury", "elegant"], rarity: "SR", unlocked: false },
    { id: "top_blazer", name: "香槟西装外套", color: "#D8C8B2", style: ["formal", "smart", "luxury"], rarity: "SR", unlocked: false },
    { id: "top_leather", name: "黑色机车皮衣", color: "#2D2E33", style: ["cool", "street"], rarity: "SR", unlocked: false },
    { id: "top_couture", name: "定制廓形外套", color: "#F1E6D7", style: ["luxury", "elegant", "formal"], rarity: "SSR", unlocked: false }
  ],
  bottom: [
    { id: "bottom_skirt", name: "包臀半裙", color: "#3C3F54", style: ["formal", "smart"], rarity: "R", unlocked: true },
    { id: "bottom_jean", name: "浅蓝牛仔裤", color: "#8FB8E8", style: ["casual", "youth"], rarity: "R", unlocked: true },
    { id: "bottom_plaid", name: "格纹短裙", color: "#C79DA7", style: ["sweet", "date"], rarity: "R", unlocked: true },
    { id: "bottom_pleated", name: "校园百褶裙", color: "#1F2E4A", style: ["youth", "casual"], rarity: "R", unlocked: true },
    { id: "bottom_short", name: "街头工装短裤", color: "#7A7E69", style: ["street", "cool"], rarity: "R", unlocked: true },
    { id: "bottom_silk", name: "流光长裙摆", color: "#BDA7D8", style: ["party", "luxury", "elegant"], rarity: "SR", unlocked: false },
    { id: "bottom_retro", name: "复古高腰长裙", color: "#A56B5A", style: ["retro", "elegant"], rarity: "SR", unlocked: false },
    { id: "bottom_glitter", name: "星河亮片短裙", color: "#F3D0EE", style: ["party", "luxury"], rarity: "SSR", unlocked: false }
  ],
  dress: [
    { id: "dress_none", name: "自由搭配", color: null, style: [], rarity: "N", unlocked: true },
    { id: "dress_black", name: "黑色通勤裙", color: "#2F3340", style: ["formal", "smart"], rarity: "R", unlocked: true },
    { id: "dress_pink", name: "樱粉约会裙", color: "#F7B2C7", style: ["sweet", "date"], rarity: "R", unlocked: true },
    { id: "dress_blue", name: "海盐清爽连衣裙", color: "#7EC6DA", style: ["casual", "youth", "soft"], rarity: "R", unlocked: true },
    { id: "dress_retro", name: "胶片复古连衣裙", color: "#C08C5A", style: ["retro", "elegant", "date"], rarity: "SR", unlocked: false },
    { id: "dress_red", name: "红毯晚宴裙", color: "#E65A78", style: ["party", "luxury", "date"], rarity: "SSR", unlocked: false },
    { id: "dress_blackstar", name: "黑曜星光礼服", color: "#242433", style: ["luxury", "party"], rarity: "SSR", unlocked: false }
  ],
  shoes: [
    { id: "shoes_heels", name: "通勤高跟鞋", color: "#4D4A52", style: ["formal", "smart"], rarity: "R", unlocked: true },
    { id: "shoes_flat", name: "甜心平底鞋", color: "#F2C6D6", style: ["sweet"], rarity: "R", unlocked: true },
    { id: "shoes_sneaker", name: "小白鞋", color: "#F4F4F4", style: ["casual", "youth"], rarity: "R", unlocked: true },
    { id: "shoes_loafers", name: "学院乐福鞋", color: "#2C2C35", style: ["youth", "smart"], rarity: "R", unlocked: true },
    { id: "shoes_boots", name: "街头短靴", color: "#3B2F2A", style: ["street", "cool"], rarity: "R", unlocked: true },
    { id: "shoes_crystal", name: "水晶细跟鞋", color: "#EAE5FF", style: ["party", "luxury"], rarity: "SR", unlocked: false },
    { id: "shoes_retro", name: "复古玛丽珍", color: "#7E3D3A", style: ["retro", "elegant", "date"], rarity: "SR", unlocked: false },
    { id: "shoes_diamond", name: "钻光高跟鞋", color: "#FFF0F8", style: ["party", "luxury"], rarity: "SSR", unlocked: false }
  ],
  accessory: [
    { id: "acc_watch", name: "简约腕表", color: "#D6C3A0", style: ["formal", "smart"], rarity: "R", unlocked: true },
    { id: "acc_pearl", name: "珍珠耳饰", color: "#F8F1E7", style: ["sweet", "date"], rarity: "R", unlocked: true },
    { id: "acc_bow", name: "蝴蝶结发夹", color: "#F59CB8", style: ["sweet", "youth"], rarity: "R", unlocked: true },
    { id: "acc_cap", name: "街头棒球帽", color: "#2C3E5E", style: ["street", "cool"], rarity: "R", unlocked: true },
    { id: "acc_camera", name: "胶片相机包", color: "#4B3A2B", style: ["retro", "elegant"], rarity: "R", unlocked: true },
    { id: "acc_star", name: "星芒项链", color: "#FFDB89", style: ["party", "luxury"], rarity: "SR", unlocked: false },
    { id: "acc_ribbon", name: "丝绒缎带颈饰", color: "#A34B6A", style: ["elegant", "date"], rarity: "SR", unlocked: false },
    { id: "acc_crown", name: "月辉小皇冠", color: "#F8E7FF", style: ["luxury", "party"], rarity: "SSR", unlocked: false }
  ]
};

const levels = [
  {
    id: "interview",
    title: "第一章 面试逆袭",
    description: "第一次去时尚公司面试，要显得专业、自信、可靠。",
    targetTags: ["formal", "smart"],
    passingScore: 72,
    reward: { gold: 120, diamond: 5 },
    staminaCost: 1,
    hero: "顾言",
    story: [
      { speaker: "旁白", text: "你踩着通勤高跟鞋走进会议室，整个房间安静了一秒。" },
      { speaker: "顾言", text: "简洁、专业，而且很适合你。你的审美比简历更有说服力。", affection: 2 },
      {
        speaker: "选择",
        text: "你会怎么回应顾言？",
        choices: [
          { text: "谢谢，我会尽快证明自己。", affection: 2 },
          { text: "那你要准备好被我惊艳了。", affection: 3 }
        ]
      },
      { speaker: "顾言", text: "那就留下来。下一个项目，我要你亲自跟。", affection: 3 }
    ]
  },
  {
    id: "date",
    title: "第二章 初次约会",
    description: "下班后和陆川一起去看夜景，风格要温柔、甜美、让人放松。",
    targetTags: ["sweet", "date"],
    passingScore: 74,
    reward: { gold: 160, diamond: 6 },
    staminaCost: 1,
    hero: "陆川",
    story: [
      { speaker: "旁白", text: "夜风吹起你的裙摆，陆川手里还提着给你的热牛奶。" },
      { speaker: "陆川", text: "你今天看起来很适合这个夜晚，让人一下就平静下来。", affection: 3 },
      {
        speaker: "选择",
        text: "你会如何回应陆川？",
        choices: [
          { text: "那是因为你本来就很会照顾人。", affection: 3 },
          { text: "只要你喜欢，我就不算白准备。", affection: 4 }
        ]
      },
      { speaker: "陆川", text: "不会。你认真准备的样子，本身就很动人。", affection: 3 }
    ]
  },
  {
    id: "party",
    title: "第三章 发布会焦点",
    description: "和沈星野一起参加品牌发布会，需要华丽、闪耀、具有明星感。",
    targetTags: ["party", "luxury"],
    passingScore: 78,
    reward: { gold: 220, diamond: 8 },
    staminaCost: 2,
    hero: "沈星野",
    story: [
      { speaker: "旁白", text: "镁光灯亮起的瞬间，整个会场都朝你看了过来。" },
      { speaker: "沈星野", text: "完了，今天的热搜可能不是我，是你。", affection: 4 },
      {
        speaker: "选择",
        text: "你会怎么接沈星野的话？",
        choices: [
          { text: "那你最好站近一点，别抢我镜头。", affection: 4 },
          { text: "可以，但今晚主角必须是双人份。", affection: 5 }
        ]
      },
      { speaker: "沈星野", text: "行，我站你旁边。今晚你负责惊艳，我负责心动。", affection: 4 }
    ]
  },
  {
    id: "travel",
    title: "第四章 海边心动",
    description: "品牌团建来到海边，穿搭需要清爽、轻松、青春又自然。",
    targetTags: ["casual", "youth"],
    passingScore: 76,
    reward: { gold: 260, diamond: 10 },
    staminaCost: 2,
    hero: "陆川",
    story: [
      { speaker: "旁白", text: "海风把你的发尾吹得微微卷起，沙滩边的灯串也亮了起来。" },
      { speaker: "陆川", text: "你今天很像假期本身，站在那里就让人想靠近。", affection: 4 },
      {
        speaker: "选择",
        text: "你会怎么回应这句夸奖？",
        choices: [
          { text: "那你可以靠近一点，我不收费。", affection: 4 },
          { text: "如果你在的话，假期确实会更值得期待。", affection: 5 }
        ]
      },
      { speaker: "陆川", text: "那我就不客气了，下一段路我陪你慢慢走。", affection: 4 }
    ]
  },
  {
    id: "nightshoot",
    title: "第五章 夜景街拍",
    description: "摄影师临时约你去街头取景，穿搭要酷、利落、有镜头感。",
    targetTags: ["cool", "street"],
    passingScore: 78,
    reward: { gold: 300, diamond: 12 },
    staminaCost: 2,
    hero: "沈星野",
    story: [
      { speaker: "旁白", text: "霓虹灯在雨后的路面反光，你的影子被拉得很长。" },
      { speaker: "沈星野", text: "这套很危险。不是危险在衣服，是危险在你太上镜。", affection: 4 },
      {
        speaker: "选择",
        text: "你会怎么回？",
        choices: [
          { text: "那就把镜头给我，我会负责出片。", affection: 4 },
          { text: "你站我旁边就行，热度我分你一半。", affection: 5 }
        ]
      },
      { speaker: "沈星野", text: "成交。今晚我们一起把城市拍成我们的舞台。", affection: 4 }
    ]
  },
  {
    id: "officecrisis",
    title: "第六章 会议室反击",
    description: "项目突发危机，你要在会议室稳住全场：专业、聪明、气场在线。",
    targetTags: ["formal", "smart", "elegant"],
    passingScore: 80,
    reward: { gold: 360, diamond: 14 },
    staminaCost: 2,
    hero: "顾言",
    story: [
      { speaker: "旁白", text: "投影幕上数据跳动，空气里全是紧张。" },
      { speaker: "顾言", text: "你别怕。你站在这里，就像答案本身。", affection: 4 },
      {
        speaker: "选择",
        text: "你会怎么说？",
        choices: [
          { text: "我不怕，我只是想赢得漂亮一点。", affection: 4 },
          { text: "那你就看着我把局面翻过来。", affection: 5 }
        ]
      },
      { speaker: "顾言", text: "好。你开口那刻，我就知道我们赢了。", affection: 4 }
    ]
  },
  {
    id: "retroday",
    title: "第七章 复古展映",
    description: "老电影主题展映，穿搭要复古、优雅、像一张胶片。",
    targetTags: ["retro", "elegant", "date"],
    passingScore: 81,
    reward: { gold: 420, diamond: 16 },
    staminaCost: 3,
    hero: "陆川",
    story: [
      { speaker: "旁白", text: "影院灯光暗下，你的耳饰在微光里轻轻闪。" },
      { speaker: "陆川", text: "你像从电影里走出来的女主角。让我有点不敢眨眼。", affection: 4 },
      {
        speaker: "选择",
        text: "你会怎么回应？",
        choices: [
          { text: "那你就别眨了，我陪你看完整场。", affection: 4 },
          { text: "你可以眨，但记得每次都把我放在画面中心。", affection: 5 }
        ]
      },
      { speaker: "陆川", text: "好。今晚的镜头感，全部留给你。", affection: 4 }
    ]
  },
  {
    id: "softmorning",
    title: "第八章 早安咖啡",
    description: "清晨的咖啡馆偶遇，穿搭要软糯、温柔、治愈。",
    targetTags: ["soft", "sweet"],
    passingScore: 80,
    reward: { gold: 480, diamond: 18 },
    staminaCost: 3,
    hero: "顾言",
    story: [
      { speaker: "旁白", text: "咖啡香气里，你听见有人在身后喊你的名字。" },
      { speaker: "顾言", text: "没想到会在这里遇见你。今天的你，很适合被慢慢喜欢。", affection: 5 },
      {
        speaker: "选择",
        text: "你会怎么回？",
        choices: [
          { text: "那你要有耐心，我不太好哄。", affection: 4 },
          { text: "那你要认真一点，我很容易心动。", affection: 6 }
        ]
      },
      { speaker: "顾言", text: "我会认真到，让你觉得每一天都值得。", affection: 4 }
    ]
  },
  {
    id: "runway",
    title: "第九章 压轴走秀",
    description: "品牌秀场临时换压轴，你要华丽、奢耀、像聚光灯本身。",
    targetTags: ["party", "luxury", "elegant"],
    passingScore: 84,
    reward: { gold: 560, diamond: 22 },
    staminaCost: 3,
    hero: "沈星野",
    story: [
      { speaker: "旁白", text: "后台忙成一团，你只听见自己的心跳很稳。" },
      { speaker: "沈星野", text: "压轴不是谁都能扛。你能。因为你走上去那刻，台下会安静。", affection: 5 },
      {
        speaker: "选择",
        text: "你会怎么说？",
        choices: [
          { text: "那就让他们安静，听我把舞台走完。", affection: 5 },
          { text: "你别紧张，我会把光也分你一点。", affection: 6 }
        ]
      },
      { speaker: "沈星野", text: "不用分我。你发光就够了，我只负责看着你。", affection: 4 }
    ]
  },
  {
    id: "finale",
    title: "第十章 心动定格",
    description: "年度盛典红毯，你要用最完整的风格，把故事写到最亮的结尾。",
    targetTags: ["luxury", "party", "date", "elegant"],
    passingScore: 86,
    reward: { gold: 700, diamond: 30 },
    staminaCost: 4,
    hero: "全员",
    story: [
      { speaker: "旁白", text: "红毯尽头是闪光灯，也是你一路走来的答案。" },
      { speaker: "顾言", text: "你把自己活成了标准。以后，别人会学你。", affection: 6 },
      { speaker: "陆川", text: "我一直知道你会走到这里。现在，我只想站在你身边。", affection: 6 },
      { speaker: "沈星野", text: "今天的热搜我不抢。主角就该是你。", affection: 6 },
      {
        speaker: "选择",
        text: "你会把这一刻交给谁？",
        choices: [
          { text: "握住顾言的手，像握住未来。", affection: 6 },
          { text: "靠近陆川，像靠近温柔。", affection: 6 },
          { text: "走向沈星野，像走向光。", affection: 6 }
        ]
      },
      { speaker: "旁白", text: "镜头定格。你知道，从此以后，心动不再是偶然。", affection: 0 }
    ]
  }
];

const guideSteps = [
  "欢迎来到《少女心装扮物语》。",
  "每一章先完成穿搭挑战，再进入恋爱剧情。",
  "通关可获得钻石，去衣橱抽取更稀有的服装。",
  "体力会随时间自动恢复，月卡也能每天领取资源。",
  "签到第 7 天会送限定券，可用于限定抽卡。"
];

module.exports = {
  GAME_STATE,
  categoryOrder,
  categoryLabels,
  suitThemes,
  signInRewards,
  eventTasks,
  shopProducts,
  mailTemplates,
  wardrobe,
  levels,
  guideSteps
};
