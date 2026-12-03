import type { BaseQuestion } from '@/domain/types';

/**
 * 36 道通用生活行为基准情景题：
 * - 每维度严格 9 题：1..3 权重 3，4..6 权重 2，7..9 权重 1（单维权重和 18，满基数 36）
 * - 每维度 poleA 极性交替分布（奇数题正向 E/S/T/J，偶数题反向 I/N/F/P），消除固定位置偏差
 * - 所有基准题均为跨年龄、跨职业通用的具体行为两难场景，无抽象概念自评
 */
export const BASE_QUESTIONS: readonly BaseQuestion[] = [
  // ===================== E / I =====================
  {
    id: 'ei-1',
    dimension: 'EI',
    weight: 3,
    poleA: 'E',
    poleB: 'I',
    baseScenario: {
      prompt: '忙完一整个星期，周六终于完全属于自己，你更想怎么度过这一天？',
      optionA: '约上三两熟人出门吃饭逛街，在热闹聊天里把疲惫聊散',
      optionB: '关掉多余消息提醒，独自待在安静空间里看书、听歌或放空',
    },
  },
  {
    id: 'ei-2',
    dimension: 'EI',
    weight: 3,
    poleA: 'I',
    poleB: 'E',
    baseScenario: {
      prompt: '走进一个大多是陌生人的聚会或活动现场，前十五分钟你通常会怎么做？',
      optionA: '先找个边角位置坐下观察环境，等遇到熟悉的人或自然契机再开口',
      optionB: '顺手拿杯饮品主动和身旁的人搭话，借闲聊快速熟悉现场氛围',
    },
  },
  {
    id: 'ei-3',
    dimension: 'EI',
    weight: 3,
    poleA: 'E',
    poleB: 'I',
    baseScenario: {
      prompt: '心里有个拿不准主意的想法，想尽快把它理顺时，你更习惯：',
      optionA: '拉个信任的人直接边说边碰撞，在对话里把思路越聊越清楚',
      optionB: '先自己一个人安静想透甚至写下来，成形之后再开口和别人讨论',
    },
  },
  {
    id: 'ei-4',
    dimension: 'EI',
    weight: 2,
    poleA: 'I',
    poleB: 'E',
    baseScenario: {
      prompt: '和一大群人连续相处了大半天，回到家推开门的那一刻，你的感受更接近：',
      optionA: '明显觉得电量见底，需要一段不被打扰的安静时间才能缓过来',
      optionB: '兴致还在延续，顺手还会翻看照片或在群里继续聊刚才的趣事',
    },
  },
  {
    id: 'ei-5',
    dimension: 'EI',
    weight: 2,
    poleA: 'E',
    poleB: 'I',
    baseScenario: {
      prompt: '去一家新开的餐厅或咖啡馆，发现需要拼桌或吧台就座时，你的第一反应是：',
      optionA: '无所谓，甚至觉得坐在热闹的区域更能感受到店里的烟火气',
      optionB: '宁愿多等几分钟，也想换到视野偏安静、不被旁人紧挨的角落座位',
    },
  },
  {
    id: 'ei-6',
    dimension: 'EI',
    weight: 2,
    poleA: 'I',
    poleB: 'E',
    baseScenario: {
      prompt: '遇到一件让你特别高兴的好消息，你通常会如何分享？',
      optionA: '只发给最亲近的一两个人细说，不怎么在人多的群里或动态里广播',
      optionB: '忍不住立刻分享给好几个朋友或在常用群里冒泡，大家一起开心更有感觉',
    },
  },
  {
    id: 'ei-7',
    dimension: 'EI',
    weight: 1,
    poleA: 'E',
    poleB: 'I',
    baseScenario: {
      prompt: '手机里突然弹出朋友的语音通话邀请，且没有提前打字说明来意，你一般会：',
      optionA: '顺手接起来直接问怎么了，觉得打电话比打字省事又直接',
      optionB: '心里先顿一下，倾向先发文字问清什么事再决定要不要通话',
    },
  },
  {
    id: 'ei-8',
    dimension: 'EI',
    weight: 1,
    poleA: 'I',
    poleB: 'E',
    baseScenario: {
      prompt: '参加一次半天的兴趣体验或手工活动，结束后大家提议续摊吃晚饭，你更可能：',
      optionA: '礼貌道谢后先回家休息，觉得今天的社交分量已经刚刚好',
      optionB: '欣然答应一起去，觉得刚玩熟正适合借晚饭再多聊聊',
    },
  },
  {
    id: 'ei-9',
    dimension: 'EI',
    weight: 1,
    poleA: 'E',
    poleB: 'I',
    baseScenario: {
      prompt: '在多人围坐讨论一个轻松话题时，你往往扮演哪种角色？',
      optionA: '很容易接过话头抛新梗或补充例子，让场子自然热起来',
      optionB: '多数时候微笑倾听，只在聊到自己真有想法的点时插上一两句',
    },
  },

  // ===================== S / N =====================
  {
    id: 'sn-1',
    dimension: 'SN',
    weight: 3,
    poleA: 'S',
    poleB: 'N',
    baseScenario: {
      prompt: '买回一台功能较多的新电子设备或小家电，开箱后你通常会怎么上手？',
      optionA: '对照说明书或操作指引一步步试，先把每个基础按键和参数弄踏实',
      optionB: '先大概扫一眼核心原理，直接按直觉摸索，遇到卡壳再反查说明',
    },
  },
  {
    id: 'sn-2',
    dimension: 'SN',
    weight: 3,
    poleA: 'N',
    poleB: 'S',
    baseScenario: {
      prompt: '听别人讲述一段旅行见闻或一部电影时，什么内容最容易让你听得入迷？',
      optionA: '背后的隐喻、不同文化的奇妙联想，以及这件事带来的新视角',
      optionB: '具体去了哪条街、吃了什么特色菜、当时真实发生的细节画面',
    },
  },
  {
    id: 'sn-3',
    dimension: 'SN',
    weight: 3,
    poleA: 'S',
    poleB: 'N',
    baseScenario: {
      prompt: '要学做一道从未尝试过的菜，拿到食谱后你的实际做法更接近：',
      optionA: '尽量按标注的克数、火候和步骤来，确认做出稳定成品再考虑改动',
      optionB: '看懂大致风味逻辑就行，中途常会顺手换配料或试着加点新花样',
    },
  },
  {
    id: 'sn-4',
    dimension: 'SN',
    weight: 2,
    poleA: 'N',
    poleB: 'S',
    baseScenario: {
      prompt: '逛博物馆、展览或陌生街区时，你的注意力更容易被什么吸走？',
      optionA: '不同展品或建筑之间的时代脉络，脑中会联想到很多延伸问题',
      optionB: '眼前物件的材质纹路、工艺精度、说明牌上的确切年代与数据',
    },
  },
  {
    id: 'sn-5',
    dimension: 'SN',
    weight: 2,
    poleA: 'S',
    poleB: 'N',
    baseScenario: {
      prompt: '需要给朋友指明一条去某家店的路，你更自然的描述方式是：',
      optionA: '按先后路标讲清楚：直走两百米，过红绿灯看到蓝色便利店右转',
      optionB: '先画个大致方位图景：就在公园北边那片老街区里，顺着人流往里走就能看见',
    },
  },
  {
    id: 'sn-6',
    dimension: 'SN',
    weight: 2,
    poleA: 'N',
    poleB: 'S',
    baseScenario: {
      prompt: '面对一个需要解决的日常麻烦，你脑海里最先冒出的通常是：',
      optionA: '跳出惯例想几种全新的解决路径，看看有没有更巧妙的替代方式',
      optionB: '先复盘以前用过哪些靠谱办法，把现有条件和限制一条条摆出来',
    },
  },
  {
    id: 'sn-7',
    dimension: 'SN',
    weight: 1,
    poleA: 'S',
    poleB: 'N',
    baseScenario: {
      prompt: '读完一篇长文章或一本书，过了一周后你记得最牢的往往是：',
      optionA: '里面几个具体的真实案例、确切数字或让人印象深刻的场景描写',
      optionB: '全篇的核心论点框架，以及它和你之前读过的内容产生的某种呼应',
    },
  },
  {
    id: 'sn-8',
    dimension: 'SN',
    weight: 1,
    poleA: 'N',
    poleB: 'S',
    baseScenario: {
      prompt: '挑选一件平时要经常用的随身物品（如水杯、背包），除了实用，你更在意：',
      optionA: '整体设计理念是否独特、有没有让人眼前一亮的巧思或风格感',
      optionB: '拉链手感、隔层尺寸、重量耐久度这些摸得着的具体细节',
    },
  },
  {
    id: 'sn-9',
    dimension: 'SN',
    weight: 1,
    poleA: 'S',
    poleB: 'N',
    baseScenario: {
      prompt: '坐车看窗外发呆的十几分钟里，你的思绪通常会落在哪里？',
      optionA: '留意沿途路况、街边新开的招牌、天气变化或等会儿要办的具体事',
      optionB: '不知不觉飘到很远的地方，设想某个未来画面或天马行空的“如果”',
    },
  },

  // ===================== T / F =====================
  {
    id: 'tf-1',
    dimension: 'TF',
    weight: 3,
    poleA: 'T',
    poleB: 'F',
    baseScenario: {
      prompt: '一位很熟的朋友做了一个明显有风险的决定，来问你的意见，你通常会怎么回应？',
      optionA: '先把利弊和最容易踩坑的地方坦诚拆开讲清，怕说得太委婉反而误事',
      optionB: '先接住对方的期待和顾虑，挑柔和的方式把担心带出来，顾及对方的接受度',
    },
  },
  {
    id: 'tf-2',
    dimension: 'TF',
    weight: 3,
    poleA: 'F',
    poleB: 'T',
    baseScenario: {
      prompt: '几个人一起商量出行方案，效率最高的选项会让其中一人很不方便，你更倾向：',
      optionA: '调整一下方案，宁可大家多花点时间，也让每个人都感到被照顾到',
      optionB: '先按整体成本和时间最优定方案，再单独给不方便的那位想补救办法',
    },
  },
  {
    id: 'tf-3',
    dimension: 'TF',
    weight: 3,
    poleA: 'T',
    poleB: 'F',
    baseScenario: {
      prompt: '朋友向你吐槽最近遇到的一件糟心事，听完之后你的第一反应往往是：',
      optionA: '下意识开始梳理前因后果，帮对方找问题卡在哪、下一步该怎么解决',
      optionB: '先顺着对方的情绪表达理解与站队，等心情平复了再谈要不要想办法',
    },
  },
  {
    id: 'tf-4',
    dimension: 'TF',
    weight: 2,
    poleA: 'F',
    poleB: 'T',
    baseScenario: {
      prompt: '遇到一场气氛有点僵的争论，双方其实都各执一词，你更容易在意：',
      optionA: '大家的语气是不是伤到彼此了，能不能先把场子缓和下来再沟通',
      optionB: '究竟哪一方的论据更站得住脚，事实没辨明前含糊和稀泥解决不了问题',
    },
  },
  {
    id: 'tf-5',
    dimension: 'TF',
    weight: 2,
    poleA: 'T',
    poleB: 'F',
    baseScenario: {
      prompt: '给一件自己花了不少心思做的作品征求评价时，你更希望听到哪种反馈？',
      optionA: '直接指出哪一处逻辑有漏洞或效果不够好，越具体客观越有帮助',
      optionB: '先肯定做得用心的部分，再用温和、带鼓励的口吻提出可以改进的地方',
    },
  },
  {
    id: 'tf-6',
    dimension: 'TF',
    weight: 2,
    poleA: 'F',
    poleB: 'T',
    baseScenario: {
      prompt: '要选一家餐厅请几位口味不同的朋友吃饭，你做决定的主要标尺是：',
      optionA: '脑中挨个过一遍每个人的忌口和偏好，优先选让大家都能吃得舒心的店',
      optionB: '对比评分、人均价位、距离和排队时间，选综合指标最稳妥的一家',
    },
  },
  {
    id: 'tf-7',
    dimension: 'TF',
    weight: 1,
    poleA: 'T',
    poleB: 'F',
    baseScenario: {
      prompt: '发现某项事先约定好的规则执行起来对某个特例不太通融，你的直觉偏向：',
      optionA: '尽量守住统一标准，轻易开口子会让规则失去公平性',
      optionB: '具体情况具体体谅，规则原本就是为了服务人而不是卡死人',
    },
  },
  {
    id: 'tf-8',
    dimension: 'TF',
    weight: 1,
    poleA: 'F',
    poleB: 'T',
    baseScenario: {
      prompt: '拒绝一个不太想答应的请求时，让你感到最耗费心力的部分通常是：',
      optionA: '担心对方会失落或觉得关系生分，反复斟酌怎么把拒绝说得不生硬',
      optionB: '只需要把不能答应的客观原因说清楚，对方应该也能理解界限',
    },
  },
  {
    id: 'tf-9',
    dimension: 'TF',
    weight: 1,
    poleA: 'T',
    poleB: 'F',
    baseScenario: {
      prompt: '看一部人物关系复杂的剧集，剧情出现反转冲突时，你更常冒出的念头是：',
      optionA: '分析这个角色的选择合不合理、伏笔前后能不能自圆其说',
      optionB: '代入角色的处境感受他的委屈或挣扎，很容易跟着一起揪心',
    },
  },

  // ===================== J / P =====================
  {
    id: 'jp-1',
    dimension: 'JP',
    weight: 3,
    poleA: 'J',
    poleB: 'P',
    baseScenario: {
      prompt: '计划一次三天的短途出游，出发前一周你的准备状态通常是：',
      optionA: '交通、住宿和每天大致路线都已敲定妥当，心里有底才觉得踏实',
      optionB: '只定好往返和第一晚落脚点，具体每天去哪到了当地看天气和心情再定',
    },
  },
  {
    id: 'jp-2',
    dimension: 'JP',
    weight: 3,
    poleA: 'P',
    poleB: 'J',
    baseScenario: {
      prompt: '手头有一项两周后截止的个人事务，你的推进节奏往往更接近：',
      optionA: '前期先收集想法、偶尔动一动，临近截止日期时专注度飙升一口气收尾',
      optionB: '提前拆成几个小节点稳步推进，最好比截止时间早一两天彻底了结',
    },
  },
  {
    id: 'jp-3',
    dimension: 'JP',
    weight: 3,
    poleA: 'J',
    poleB: 'P',
    baseScenario: {
      prompt: '原本敲定好的周末安排，在出发前一小时突然被临时提议改去完全不同的地方，你会：',
      optionA: '心里明显有点别扭，需要重新盘算时间和衔接，更喜欢按原计划走',
      optionB: '觉得挺有新鲜感，只要新提议有意思，随时改道反而像意外惊喜',
    },
  },
  {
    id: 'jp-4',
    dimension: 'JP',
    weight: 2,
    poleA: 'P',
    poleB: 'J',
    baseScenario: {
      prompt: '看看自己平时常用的书桌或手机桌面，它多数时候呈现什么样貌？',
      optionA: '随手顺着当前在做的事摆放，外表看着略随意但自己知道东西在哪',
      optionB: '东西都有固定归位区，用完习惯放回原处，乱了会忍不住先收拾齐整',
    },
  },
  {
    id: 'jp-5',
    dimension: 'JP',
    weight: 2,
    poleA: 'J',
    poleB: 'P',
    baseScenario: {
      prompt: '要买一件价格不算低的大件用品，面对三个都不错的备选时，你会：',
      optionA: '定好几个硬指标快速筛掉两款并果断下单，不想一直悬着耗神',
      optionB: '先放进收藏夹再多看两天评测，保留切换余地直到实在需要才拍板',
    },
  },
  {
    id: 'jp-6',
    dimension: 'JP',
    weight: 2,
    poleA: 'P',
    poleB: 'J',
    baseScenario: {
      prompt: '一天当中同时冒出三件不紧急的待办小事，你通常会怎么处理？',
      optionA: '哪件此刻顺手或最有兴致就先做哪件，中间穿插着来也不介意',
      optionB: '先在脑中或清单里排个顺序，勾掉一件再做下一件会更有掌控感',
    },
  },
  {
    id: 'jp-7',
    dimension: 'JP',
    weight: 1,
    poleA: 'J',
    poleB: 'P',
    baseScenario: {
      prompt: '出门前整理随身物品，你的常见习惯是：',
      optionA: '前一晚就把要带的东西收好放门口，第二天出门前从容检查一遍',
      optionB: '临出门前十分钟顺手往包里装，觉得常用的东西随手拿齐就够了',
    },
  },
  {
    id: 'jp-8',
    dimension: 'JP',
    weight: 1,
    poleA: 'P',
    poleB: 'J',
    baseScenario: {
      prompt: '打开一本书或一部剧，看到一半发现另一部更吸引你时，你更常：',
      optionA: '顺着当下兴趣切过去看新的，手里同时并行开着两三个坑很正常',
      optionB: '习惯先把眼前这部看完画上句号，再开下一部以免心里总惦记着未完结',
    },
  },
  {
    id: 'jp-9',
    dimension: 'JP',
    weight: 1,
    poleA: 'J',
    poleB: 'P',
    baseScenario: {
      prompt: '和朋友约好下午三点在某处碰面，你的时间掌控习惯更像：',
      optionA: '习惯把路程缓冲算足，宁愿早到五到十分钟等人也不想踩点赶路',
      optionB: '按理想通行时间估算出发，偶尔路上耽搁几分钟也觉得在正常弹性内',
    },
  },
] as const;
