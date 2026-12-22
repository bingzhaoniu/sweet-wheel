// 5大惩罚类型与全部72条原版惩罚题库
window.DEFAULT_CATEGORIES = [
  {
    id: 'money',
    name: '破财型',
    emoji: '💸',
    subtitle: '花钱 花在我身上',
    badgeColor: '#E11D48',
    accent: '#FB7185',
    glow: 'rgba(244, 63, 94, 0.45)',
    sliceColors: ['#E11D48', '#FFF1F2', '#F43F5E', '#FFE4E6', '#BE123C', '#FECDD3'],
    textColors: ['#FFFFFF', '#9F1239', '#FFFFFF', '#9F1239', '#FFFFFF', '#881337'],
    confetti: ['💸', '💰', '💎', '🛍️', '💄', '💐', '🧧'],
    items: [
      { id: 'm1', short: '🛒 清空购物车', text: '清空我的购物车', stars: 5 },
      { id: 'm2', short: '💄 猜口红色号', text: '猜我的口红色号 猜错了买三只', stars: 4 },
      { id: 'm3', short: '💰 上交零花钱', text: '零花钱全部上交 我说什么时候还才还', stars: 5 },
      { id: 'm4', short: '🍽️ 指定吃大餐', text: '请我吃一顿我指定的大餐', stars: 3 },
      { id: 'm5', short: '🎁 买提过的礼', text: '给我买一样我提过但你没上心的东西', stars: 4 },
      { id: 'm6', short: '🧋 包一周奶茶', text: '接下来一周所有奶茶零食你买单', stars: 3 },
      { id: 'm7', short: '💐 买花说情话', text: '买一束花 现在就去买 回来还要说情话', stars: 3 },
      { id: 'm8', short: '👗 按预算买衣', text: '按我说的预算给我买一件衣服', stars: 4 },
      { id: 'm9', short: '💳 今日全买单', text: '今天所有消费你出 我不带钱包', stars: 4 },
      { id: 'm10', short: '🏦 存认错基金', text: '罚你给我存一笔基金 每犯一次加一笔', stars: 4 },
      { id: 'm11', short: '✈️ 去嫌贵地方', text: '带我去一次我一直想去但你说贵的地方', stars: 5 },
      { id: 'm12', short: '💝 盲选心仪礼', text: '给我买一样你觉得我一定喜欢的', stars: 3 },
      { id: 'm13', short: '👜 包鞋进待办', text: '帮我把想要的那个包/鞋加进你的待办 限期完成', stars: 5 },
      { id: 'm14', short: '🧧 自想花钱哄', text: '你自己想一个花钱哄我的方式 我满意才算过', stars: 4 }
    ]
  },
  {
    id: 'wulitou',
    name: '无厘头型',
    emoji: '🤪',
    subtitle: '纯整活 没有道理可讲',
    badgeColor: '#7C3AED',
    accent: '#A78BFA',
    glow: 'rgba(139, 92, 246, 0.45)',
    sliceColors: ['#7C3AED', '#F5F3FF', '#8B5CF6', '#EDE9FE', '#6D28D9', '#DDD6FE'],
    textColors: ['#FFFFFF', '#5B21B6', '#FFFFFF', '#5B21B6', '#FFFFFF', '#4C1D95'],
    confetti: ['🤪', '🎭', '📜', '😜', '💫', '🎪', '✍️'],
    items: [
      { id: 'w1', short: '✍️ 罚抄99遍', text: '罚抄"老婆我错了"99遍', stars: 4 },
      { id: 'w2', short: '📺 跪遥控器', text: '跪在遥控器上 不许换台', stars: 4 },
      { id: 'w3', short: '🚫 禁亲亲抱抱', text: '一整天不许亲亲抱抱 主动碰我算违规', stars: 4 },
      { id: 'w4', short: '📜 写押韵夸诗', text: '写一首夸我的打油诗 每句都要押韵', stars: 3 },
      { id: 'w5', short: '🎮 禁游戏陪我', text: '全天禁止打游戏刷视频 只准陪我', stars: 4 },
      { id: 'w6', short: '⏱️ 夸我三分钟', text: '夸我三分钟不带重复 卡壳重来', stars: 4, timerSec: 180 },
      { id: 'w7', short: '💬 绝不再犯事', text: '说出一件"如果重来一次绝对不会对你做的事"', stars: 2 },
      { id: 'w8', short: '🖋️ 十种字写名', text: '把我的名字用十种字体写一遍', stars: 3 },
      { id: 'w9', short: '🤚 左手写检讨', text: '用左手写一段认错小作文', stars: 3 },
      { id: 'w10', short: '🦩 单脚念检讨', text: '单脚站立念完整篇检讨', stars: 4 },
      { id: 'w11', short: '🫡 报告老婆词', text: '一整天说话必须以"报告老婆"开头', stars: 4 },
      { id: 'w12', short: '🏷️ 改名听我的', text: '从现在开始你叫什么我说了算 持续一周', stars: 4 },
      { id: 'w13', short: '📱 最丑照壁纸', text: '把手机壁纸换成你最丑的一张照片 保留三天', stars: 5 },
      { id: 'w14', short: '😜 全天表情包', text: '一整天只能用表情包跟我聊天', stars: 3 },
      { id: 'w15', short: '😖 讨厌腔示爱', text: '用你最讨厌的语气说十遍"我爱你"', stars: 3 }
    ]
  },
  {
    id: 'labor',
    name: '苦力型',
    emoji: '🧹',
    subtitle: '干活 干到我满意为止',
    badgeColor: '#0D9488',
    accent: '#2DD4BF',
    glow: 'rgba(20, 184, 166, 0.45)',
    sliceColors: ['#0D9488', '#F0FDFA', '#14B8A6', '#CCFBF1', '#0F766E', '#99F6E4'],
    textColors: ['#FFFFFF', '#115E59', '#FFFFFF', '#115E59', '#FFFFFF', '#134E4A'],
    confetti: ['🧹', '🫧', '✨', '🧽', '💆', '🍳', '💪'],
    items: [
      { id: 'l1', short: '🔌 擦全屋开关', text: '擦干净家里所有的开关面板和插座外壳', stars: 3 },
      { id: 'l2', short: '🍎 削兔子苹果', text: '给我削一个苹果 切成兔子形状', stars: 2 },
      { id: 'l3', short: '🥚 鸡蛋画表情', text: '冰箱里所有鸡蛋画上表情 画完才能睡', stars: 3 },
      { id: 'l4', short: '🌻 剥一碗瓜子', text: '给我剥一碗瓜子仁', stars: 4 },
      { id: 'l5', short: '🍳 做一周早餐', text: '连续一周每天早上给我做早餐', stars: 5 },
      { id: 'l6', short: '🚽 刷厕所验收', text: '打扫卫生间 我验收 不合格重做', stars: 4 },
      { id: 'l7', short: '👚 按色理衣柜', text: '把我的衣柜按颜色重新整理一遍', stars: 4 },
      { id: 'l8', short: '💆 按摩十五分', text: '全身按摩十五分钟', stars: 3, timerSec: 900 },
      { id: 'l9', short: '🧹 包全屋家务', text: '包揽全屋家务 拖地洗碗收拾杂物', stars: 5 },
      { id: 'l10', short: '🔌 理好充电线', text: '把所有充电线理好绑好 分类放进盒子', stars: 3 },
      { id: 'l11', short: '🍵 单膝跪端水', text: '给我泡一杯温水 单膝跪地端过来', stars: 2 },
      { id: 'l12', short: '🪟 擦玻璃反光', text: '把家里所有玻璃擦到能反光', stars: 5 },
      { id: 'l13', short: '🖼️ 删相册糊照', text: '帮我整理手机相册 删掉所有糊掉的照片', stars: 3 },
      { id: 'l14', short: '💇 洗头加吹头', text: '给我洗头发吹头发', stars: 3 }
    ]
  },
  {
    id: 'cute',
    name: '卖萌型',
    emoji: '🐷',
    subtitle: '在家扮可爱 拍照留证',
    badgeColor: '#EC4899',
    accent: '#F472B6',
    glow: 'rgba(236, 72, 153, 0.45)',
    sliceColors: ['#EC4899', '#FDF2F8', '#F472B6', '#FCE7F3', '#DB2777', '#FBCFE8'],
    textColors: ['#FFFFFF', '#9D174D', '#FFFFFF', '#9D174D', '#FFFFFF', '#831843'],
    confetti: ['🐷', '🎀', '💗', '🌸', '🍭', '🥰', '📸'],
    items: [
      { id: 'c1', short: '💄 化妆设锁屏', text: '用我的化妆品自己画一个妆 拍照设成锁屏', stars: 5 },
      { id: 'c2', short: '💃 学跳抖音舞', text: '跟着抖音学一支舞 完整跳给我看', stars: 4 },
      { id: 'c3', short: '🎀 夹子音半时', text: '用可爱夹子音跟我对话半小时', stars: 4, timerSec: 1800 },
      { id: 'c4', short: '😉 夸好看wink', text: '说三遍"我最好看" 每遍配一个wink', stars: 2 },
      { id: 'c5', short: '🐸 蛙跳喊青蛙', text: '在房间蛙跳一圈 每跳一下喊"我是小青蛙"', stars: 4 },
      { id: 'c6', short: '🎙️ 萝莉音认错', text: '用变声器的萝莉音说"老婆我错了" 录下来', stars: 4 },
      { id: 'c7', short: '🐢 脸上画乌龟', text: '在脸上用口红画一只小乌龟 拍照设壁纸', stars: 5 },
      { id: 'c8', short: '🐾 学三种兽叫', text: '学三种动物叫 我来评分 不及格重学', stars: 3 },
      { id: 'c9', short: '🌍 九语说爱你', text: '用九种语言说"我爱你" 不会的现查', stars: 3 },
      { id: 'c10', short: '💦 含水唱首歌', text: '嘴里含一口水 唱完一整首歌', stars: 4 },
      { id: 'c11', short: '🥺 模仿我撒娇', text: '学我平时撒娇的样子 演到我满意', stars: 4 },
      { id: 'c12', short: '✏️ 鼻夹笔一分', text: '用鼻子夹住一支笔 坚持一分钟', stars: 3, timerSec: 60 },
      { id: 'c13', short: '🎪 演不擅长活', text: '表演一段你最不擅长的才艺 我来鼓掌', stars: 3 },
      { id: 'c14', short: '📝 认错贴满墙', text: '把"我错了"写在便利贴上 贴满一整面墙', stars: 5 },
      { id: 'c15', short: '📹 录夸张夸片', text: '录一段你用最夸张的语气夸我的视频', stars: 4 }
    ]
  },
  {
    id: 'social',
    name: '社死型',
    emoji: '🙈',
    subtitle: '出门在外执行 越多人看到越好',
    badgeColor: '#EA580C',
    accent: '#FB923C',
    glow: 'rgba(234, 88, 12, 0.45)',
    sliceColors: ['#EA580C', '#FFF7ED', '#F97316', '#FFEDD5', '#C2410C', '#FED7AA'],
    textColors: ['#FFFFFF', '#9A3412', '#FFFFFF', '#9A3412', '#FFFFFF', '#7C2D12'],
    confetti: ['🙈', '🔥', '💥', '📢', '🍉', '🫣', '⚡'],
    items: [
      { id: 's1', short: '🍭 买糖献女王', text: '去便利店买一根棒棒糖 对收银员说"这是给我女王大人的"', stars: 5 },
      { id: 's2', short: '🌴 冲天辫出门', text: '用我的发圈在头上扎一个冲天辫出门', stars: 5 },
      { id: 's3', short: '🧋 娃娃音点茶', text: '点奶茶的时候用娃娃音说"珍珠奶茶去冰三分糖"', stars: 5 },
      { id: 's4', short: '📢 喊我小笨蛋', text: '在小区花园对着天空喊三声"我是小笨蛋"', stars: 4 },
      { id: 's5', short: '🛗 电梯喊老婆', text: '电梯里有人的时候 大声对我说"老婆说得对"', stars: 4 },
      { id: 's6', short: '🍉 问瓜有我甜', text: '去水果摊问老板"这个西瓜有我女朋友甜吗"', stars: 5 },
      { id: 's7', short: '🏷️ 取餐报外号', text: '在奶茶店取餐时报我给你起的外号', stars: 4 },
      { id: 's8', short: '📲 发受罚动态', text: '发一条朋友圈："我刚刚被惩罚了 但我很开心"', stars: 5 },
      { id: 's9', short: '🗑️ 单脚扔垃圾', text: '下楼扔垃圾必须单脚跳着去', stars: 4 },
      { id: 's10', short: '🙇 点菜用敬语', text: '在餐厅点菜时全程用敬语称呼我', stars: 3 },
      { id: 's11', short: '🗑️ 见桶就鞠躬', text: '路过每个垃圾桶都要鞠个躬', stars: 5 },
      { id: 's12', short: '🎵 外放土情歌', text: '用外放放一首土味情歌 从小区门口走到家', stars: 5 },
      { id: 's13', short: '🏪 问店员咋哄', text: '问陌生店员"请问哄女朋友的东西在哪里"', stars: 4 },
      { id: 's14', short: '📸 外面认错照', text: '拍一张你在外面认错的照片 我来发朋友圈', stars: 5 }
    ]
  }
];

// 宿命第一轮（定刑种）专属配色
window.STAGE1_PALETTE = [
  { bg: '#E11D48', fg: '#FFFFFF' }, // 破财型
  { bg: '#7C3AED', fg: '#FFFFFF' }, // 无厘头型
  { bg: '#0D9488', fg: '#FFFFFF' }, // 苦力型
  { bg: '#EC4899', fg: '#FFFFFF' }, // 卖萌型
  { bg: '#EA580C', fg: '#FFFFFF' }, // 社死型
  { bg: '#F59E0B', fg: '#451A03' }  // 免死金牌彩蛋
];
