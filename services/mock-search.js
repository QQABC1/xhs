const MOCK_POSTS = [
  {
    xhs_id: 'xhs_t_001',
    title: '厦门三天两夜攻略｜人均1500玩遍鼓浪屿和沙坡尾',
    summary: '刚从厦门回来，整理了超详细攻略！南普陀寺看日出、沙坡尾拍文艺大片、鼓浪屿吃遍小吃街，住宿推荐曾厝垵民宿人均80一晚，交通出行都有详细说明…',
    likes: 12800,
    cover_url: 'https://picsum.photos/seed/xhst1/400/400',
    author: '旅行小达人',
    tags: ['旅行', '厦门', '攻略', '鼓浪屿', '沙坡尾'],
  },
  {
    xhs_id: 'xhs_t_002',
    title: '大理旅行避雷指南｜这些坑千万别踩',
    summary: '洱海环湖真的不用租跑车，50块的电瓶车更自由！大理古城内吃饭贵且难吃，推荐去北门菜市场。双廊拍照要收费的观景台都是智商税，免费的S湾更出片…',
    likes: 9200,
    cover_url: 'https://picsum.photos/seed/xhst2/400/400',
    author: '背包客小鹿',
    tags: ['旅行', '大理', '避雷', '洱海'],
  },
  {
    xhs_id: 'xhs_t_003',
    title: '成都宽窄巷子美食合集｜本地人推荐的10家苍蝇馆子',
    summary: '别再只去网红店排队了！奎星楼街的冒椒火辣串串香、吉祥街的纯阳馆鱼香排骨面、曹家巷的明婷饭店…这些开了20年以上的老店才是真正的成都味道。人均40吃到扶墙走…',
    likes: 15600,
    cover_url: 'https://picsum.photos/seed/xhst3/400/400',
    author: '吃货橘子',
    tags: ['旅行', '成都', '美食', '打卡'],
  },
  {
    xhs_id: 'xhs_t_004',
    title: '日本关西7日自由行｜京都奈良大阪超省钱攻略',
    summary: '人均8000玩转关西！京都和服体验预约避坑、岚山小火车票抢票技巧、奈良小鹿喂食注意事项、大阪心斋桥药妆比价清单，附完整交通卡使用指南和住宿推荐…',
    likes: 21000,
    cover_url: 'https://picsum.photos/seed/xhst4/400/400',
    author: '环球旅行家',
    tags: ['旅行', '日本', '攻略', '自由行'],
  },
  {
    xhs_id: 'xhs_t_005',
    title: '辞职去大理旅居的第30天，生活真的变慢了',
    summary: '在大理租了一个月的小院，每天睡到自然醒，去菜市场买新鲜蔬菜，下午在洱海边看云发呆。这里的慢生活治好了我的精神内耗。分享我的旅居开销和真实感受…',
    likes: 18700,
    cover_url: 'https://picsum.photos/seed/xhst5/400/400',
    author: '慢生活日记',
    tags: ['旅行', '大理', '旅居', '生活方式', '慢生活'],
  },
  {
    xhs_id: 'xhs_f_001',
    title: '上海最好吃的10家本帮菜馆｜浓油赤酱才是灵魂',
    summary: '作为土生土长上海人，这几家本帮菜馆从小吃到大。兰心餐厅的酱鸭、老正兴的油爆虾、德兴馆的焖蹄面…每道菜都有故事，附具体地址和必点菜单…',
    likes: 11300,
    cover_url: 'https://picsum.photos/seed/xhsf1/400/400',
    author: '上海老味道',
    tags: ['美食', '上海', '本帮菜', '打卡'],
  },
  {
    xhs_id: 'xhs_f_002',
    title: '在家做提拉米苏｜零失败配方分享',
    summary: '不用烤箱！不用吉利丁！只要5种材料就能做出和甜品店一样好吃的提拉米苏。关键是手指饼干蘸咖啡液的时间控制在2秒，马斯卡彭要提前回温到室温…',
    likes: 8900,
    cover_url: 'https://picsum.photos/seed/xhsf2/400/400',
    author: '烘焙日记',
    tags: ['美食', '烘焙', '甜点', '教程'],
  },
  {
    xhs_id: 'xhs_f_003',
    title: '减脂期外卖点单指南｜吃麦当劳也能瘦',
    summary: '营养师教你点外卖不踩雷！麦当劳的板烧鸡腿堡去皮居然只有350大卡，沙县小吃的鸡腿饭比水煮菜还好吃，711便利店减脂三明治搭配秘笈。附一周不重样减脂外卖清单…',
    likes: 22400,
    cover_url: 'https://picsum.photos/seed/xhsf3/400/400',
    author: '营养师小V',
    tags: ['美食', '减脂', '外卖', '健康'],
  },
  {
    xhs_id: 'xhs_f_004',
    title: '全网最全｜Costco必买清单（附价格对比）',
    summary: '每周逛Costco总结出的无限回购清单！烘焙区的牛角包性价比之王、冷冻区的蒜香虾仁秒杀餐厅、保健品区的鱼油比代购便宜一半。附与山姆、盒马的价格对比表…',
    likes: 19300,
    cover_url: 'https://picsum.photos/seed/xhsf4/400/400',
    author: '超市探店',
    tags: ['美食', '购物', 'Costco', '清单'],
  },
  {
    xhs_id: 'xhs_f_005',
    title: '学生党宿舍做饭指南｜一个小电锅搞定一日三餐',
    summary: '宿舍限电也能做的30道菜！番茄鸡蛋焖面5分钟搞定、电饭煲卤味一锅出、不用油的鸡胸肉蔬菜饼…每道菜都用最简单食材，附详细步骤和注意事项，宿舍党必收藏。',
    likes: 16500,
    cover_url: 'https://picsum.photos/seed/xhsf5/400/400',
    author: '宿舍美食家',
    tags: ['美食', '学生党', '宿舍', '简易食谱'],
  },
  {
    xhs_id: 'xhs_c_001',
    title: '小个子女生秋冬穿搭公式｜155cm显高10cm秘诀',
    summary: '155cm/45kg梨形身材的显高穿搭公式！上短下长拉比例、同色系纵向延伸、V领拉长颈部线条、高腰裤必备。附20套穿搭look和15家适合小个子的淘宝店铺推荐…',
    likes: 25100,
    cover_url: 'https://picsum.photos/seed/xhsc1/400/400',
    author: '小个子穿搭',
    tags: ['穿搭', '小个子', '显高', '女生'],
  },
  {
    xhs_id: 'xhs_c_002',
    title: '胶囊衣橱挑战｜30件单品穿出100种搭配',
    summary: '极简主义者的衣橱革命！精选30件基础款单品（含上装、下装、外套、鞋子、配饰），构建可互相搭配的胶囊衣橱。每件单品附购买链接和搭配思路，附100套look实拍。一年少买100件衣服…',
    likes: 14200,
    cover_url: 'https://picsum.photos/seed/xhsc2/400/400',
    author: '极简衣橱',
    tags: ['穿搭', '极简', '胶囊衣橱', '搭配'],
  },
  {
    xhs_id: 'xhs_c_003',
    title: '上班通勤穿搭｜一周五天不重样的气质搭配',
    summary: '金融打工人通勤穿搭实录！周一西装套装气场全开、周二针织衫+阔腿裤温柔知性、周三衬衫+半身裙气质满分、周四风衣+牛仔裤干练随性、周五连衣裙舒适自在。每套附带平价替代款…',
    likes: 9800,
    cover_url: 'https://picsum.photos/seed/xhsc3/400/400',
    author: '职场穿搭指南',
    tags: ['穿搭', '职场', '通勤', '气质'],
  },
  {
    xhs_id: 'xhs_c_004',
    title: '优衣库U系列新品测评｜哪些值得买哪些是雷',
    summary: 'U系列2024秋冬新款全线试穿！空气棉宽腿裤显瘦又舒服、精纺美利奴针织衫质感不输大牌、但风衣款连衣裙版型偏大不推荐。附每件单品试穿效果和洗涤保养建议…',
    likes: 17800,
    cover_url: 'https://picsum.photos/seed/xhsc4/400/400',
    author: '优衣库女孩',
    tags: ['穿搭', '优衣库', '测评', '购物'],
  },
  {
    xhs_id: 'xhs_c_005',
    title: '男生改造计划｜提升穿搭品味的5个关键',
    summary: '从程序员风到氛围感男神的改造秘诀！合身是第一要义（附量体教程）、基础色系不出错（黑白灰蓝卡其）、鞋子决定整体质感（三双鞋走天下）、配饰是点睛之笔（手表/眼镜/包）、找到适合的风格参考…',
    likes: 13500,
    cover_url: 'https://picsum.photos/seed/xhsc5/400/400',
    author: '型男穿搭',
    tags: ['穿搭', '男生', '改造', '品味'],
  },
  {
    xhs_id: 'xhs_l_001',
    title: '独居女生的治愈日常｜下班后的生活仪式感',
    summary: '30岁独居第三年，越来越享受一个人的生活。下班后先点一支香薰蜡烛，做一份简单的晚餐，看一集喜欢的剧，点上小夜灯看书到困…这些小小的仪式感让平凡的日子闪闪发光。附我的治愈好物清单…',
    likes: 31200,
    cover_url: 'https://picsum.photos/seed/xhsl1/400/400',
    author: '独居生活日记',
    tags: ['生活方式', '独居', '治愈', '仪式感'],
  },
  {
    xhs_id: 'xhs_l_002',
    title: '租房改造前后对比｜花500元把城中村变成温馨小家',
    summary: '深圳南山10㎡单间改造全记录！pdd买窗帘遮丑、自粘地板贴让地面焕然一新、免打孔置物架解决收纳问题、暖色灯串营造氛围。改造前vs改造后简直两套房！附所有购买链接和花费清单…',
    likes: 28900,
    cover_url: 'https://picsum.photos/seed/xhsl2/400/400',
    author: '租房改造家',
    tags: ['生活方式', '租房', '改造', '家居'],
  },
  {
    xhs_id: 'xhs_l_003',
    title: '月薪6000的省钱生活法则｜一年存下5w的极致消费观',
    summary: '不是扣，是清醒消费！奶茶咖啡改成自制（月省500）、外卖改成带饭（月省800）、护肤精简到3样（月省300）、取消所有视频会员改用免费资源。附记账表格模板和月度预算分配方案…',
    likes: 35600,
    cover_url: 'https://picsum.photos/seed/xhsl3/400/400',
    author: '省钱小能手',
    tags: ['生活方式', '省钱', '理财', '极简'],
  },
  {
    xhs_id: 'xhs_l_004',
    title: '早起的黄金2小时｜如何用早晨改变你的人生',
    summary: '坚持5:30起床的第100天，人生发生了翻天覆地的变化。晨跑让体重回到大学时期、阅读让认知不断提升、冥想消除了焦虑情绪。分享我的晨间流程和早起不困的3个小技巧…',
    likes: 20100,
    cover_url: 'https://picsum.photos/seed/xhsl4/400/400',
    author: '自律博主',
    tags: ['生活方式', '早起', '自律', '自我提升'],
  },
  {
    xhs_id: 'xhs_l_005',
    title: '周末才是生活｜不用出城的轻度假攻略',
    summary: '打工人周末正确打开方式！周六自然醒后去本地菜市场感受烟火气、下午找一家独立书店消磨时光、周日去城市公园野餐看书、晚上在家做一顿丰盛晚餐。不用去远方，身边就有诗意的生活…',
    likes: 16400,
    cover_url: 'https://picsum.photos/seed/xhsl5/400/400',
    author: '周末生活家',
    tags: ['生活方式', '周末', '放松', '治愈'],
  },
  {
    xhs_id: 'xhs_s_001',
    title: '大学生期末考试自救指南｜三天搞定一门课',
    summary: '期末周的救命贴！如何高效抱佛脚：先看往年试卷找到高频考点、用思维导图整理知识框架、费曼学习法讲给自己听、番茄钟25+5保持专注。附各科复习资料整理网站和免费网课资源…',
    likes: 43200,
    cover_url: 'https://picsum.photos/seed/xhss1/400/400',
    author: '学霸笔记',
    tags: ['学习', '考试', '大学生', '效率'],
  },
  {
    xhs_id: 'xhs_s_002',
    title: '英语口语从哑巴到流利｜我用了这3个方法',
    summary: '四六级过了但口语一塌糊涂，用了半年时间从不敢开口到能和外国人自然聊天。关键方法：影子跟读练发音、自言自语练思维、找语伴练实战。附免费口语练习App和YouTube博主推荐…',
    likes: 27800,
    cover_url: 'https://picsum.photos/seed/xhss2/400/400',
    author: '英语学习笔记',
    tags: ['学习', '英语', '口语', '提升'],
  },
  {
    xhs_id: 'xhs_s_003',
    title: '考研400+学姐的每日时间表｜高效学习的秘密',
    summary: '双非逆袭985的考研时间表大公开！6:30起床晨读、8:00-12:00专业课攻坚、14:00-17:00英语政治轮换、19:00-22:00复盘+刷题。关键是每周留半天休息日，拒绝无效堆时间…',
    likes: 31200,
    cover_url: 'https://picsum.photos/seed/xhss3/400/400',
    author: '考研上岸学姐',
    tags: ['学习', '考研', '时间管理', '自律'],
  },
  {
    xhs_id: 'xhs_s_004',
    title: '读书博主的年度书单｜这10本书改变了我',
    summary: '一年读了87本书，精选10本真正改变我的认知和生活的书。《原子习惯》让我养成了早起习惯、《被讨厌的勇气》治好了讨好型人格、《贫穷的本质》重塑了我的金钱观…每本附读书笔记和核心观点…',
    likes: 19800,
    cover_url: 'https://picsum.photos/seed/xhss4/400/400',
    author: '阅读者',
    tags: ['学习', '读书', '书单', '成长'],
  },
  {
    xhs_id: 'xhs_s_005',
    title: '零基础学编程｜前端开发学习路线图（2024最新版）',
    summary: '文科生转码成功的学习路线分享！HTML/CSS基础（2周）→ JavaScript核心（1个月）→ React框架（1个月）→ 项目实战（2周）。附免费学习资源、练习项目推荐和简历优化建议…',
    likes: 25300,
    cover_url: 'https://picsum.photos/seed/xhss5/400/400',
    author: '转码日记',
    tags: ['学习', '编程', '前端', '转行'],
  },
];

function searchByKeyword(keyword) {
  const kw = keyword.toLowerCase();
  return MOCK_POSTS
    .filter(p =>
      p.title.toLowerCase().includes(kw) ||
      p.summary.toLowerCase().includes(kw) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(kw)))
    )
    .sort((a, b) => b.likes - a.likes);
}

function searchByKeywords(keywords) {
  const seen = new Set();
  const all = [];
  for (const kw of keywords) {
    for (const r of searchByKeyword(kw)) {
      if (!seen.has(r.xhs_id)) {
        seen.add(r.xhs_id);
        all.push({ ...r, matched_keyword: kw });
      }
    }
  }
  return all.sort((a, b) => b.likes - a.likes).slice(0, 15);
}

module.exports = { searchByKeyword, searchByKeywords };
