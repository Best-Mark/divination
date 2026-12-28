// 六维六十四型人格：以荣格心理类型与自我觉察框架为骨，原创中文情境题与类型画像
// 六个维度 = 传统四轴（EI / SN / TF / JP）+ 自处姿态（AO）+ 情志表达（CH）
// 16 基础型 × 4 扩展型 = 64 型，类型码形如 INTJ-AC；只作趣味自我参照，不作心理诊断

export const DIMENSIONS = [
  {
    key: 'EI', name: '能量方向', question: '精神从何处蓄养',
    left: { key: 'E', label: '外向', hint: '与人相交、行动之中更有生气' },
    right: { key: 'I', label: '内敛', hint: '独处沉吟、向内观照更易回神' },
  },
  {
    key: 'SN', name: '取象方式', question: '如何阅读眼前世事',
    left: { key: 'S', label: '写实', hint: '看重可触可验的细节与既成事实' },
    right: { key: 'N', label: '直觉', hint: '留意脉络、可能与未显的端倪' },
  },
  {
    key: 'TF', name: '决断依据', question: '取舍时以何为准',
    left: { key: 'T', label: '循理', hint: '先问逻辑、尺度与公平' },
    right: { key: 'F', label: '体情', hint: '先问价值、感受与关系' },
  },
  {
    key: 'JP', name: '处世节奏', question: '如何安顿步调',
    left: { key: 'J', label: '有序', hint: '偏好定案、章法与落定的踏实' },
    right: { key: 'P', label: '随宜', hint: '偏好留白、机动与临场的变化' },
  },
  {
    key: 'AO', name: '自处姿态', question: '面对压力与抉择',
    left: { key: 'A', label: '笃定', hint: '心志较稳，敢于拍板也扛得住波动' },
    right: { key: 'O', label: '审慎', hint: '反复权衡，对变数与环境更敏锐' },
  },
  {
    key: 'CH', name: '情志表达', question: '情绪与热忱如何流布',
    left: { key: 'C', label: '澄静', hint: '不轻易外露，留一分从容与距离' },
    right: { key: 'H', label: '热忱', hint: '喜怒分明，愿意投入并感染旁人' },
  },
];

export const OPTIONS = [
  { v: -2, label: '很不像' },
  { v: -1, label: '略不像' },
  { v: 0, label: '说不准' },
  { v: 1, label: '略像' },
  { v: 2, label: '很像' },
];

// 题项规范：单句单维、无双重问句、无「不…而…」双向措辞；每维左右各 4 题平衡
// key 为「选『很像』时倾向的字母」；mode: quick=速测 24 题（每维 2+2），full=精测 48 题（每维 4+4）
export const QUESTIONS = [
  // EI 能量方向
  { id: 1, dim: 'EI', key: 'E', mode: 'quick', text: '参加聚会时，我常主动找人开启一段新对话。' },
  { id: 2, dim: 'EI', key: 'I', mode: 'quick', text: '连续社交后，我会找一段独处时间恢复精神。' },
  { id: 3, dim: 'EI', key: 'E', mode: 'quick', text: '讨论问题时，我习惯边说边把思路理清楚。' },
  { id: 4, dim: 'EI', key: 'I', mode: 'quick', text: '重要决定前，我更喜欢先独自安静想一想。' },
  { id: 5, dim: 'EI', key: 'E', mode: 'full', text: '在多人场合，我容易成为带动话题的人。' },
  { id: 6, dim: 'EI', key: 'I', mode: 'full', text: '与一大群人相处后，我常觉得需要安静一会儿。' },
  { id: 7, dim: 'EI', key: 'E', mode: 'full', text: '到陌生环境，我愿意先向在座的人自我介绍。' },
  { id: 8, dim: 'EI', key: 'I', mode: 'full', text: '比起同时和许多人闲聊，我更常与一两人深谈。' },

  // SN 取象方式
  { id: 9, dim: 'SN', key: 'S', mode: 'quick', text: '动手做事时，我会先确认具体步骤与可用材料。' },
  { id: 10, dim: 'SN', key: 'N', mode: 'quick', text: '听人介绍新项目时，我会先想它未来的可能走向。' },
  { id: 11, dim: 'SN', key: 'S', mode: 'quick', text: '我更信任亲自验证过的事实与数据。' },
  { id: 12, dim: 'SN', key: 'N', mode: 'quick', text: '我常在不相关的事之间看出隐含的关联。' },
  { id: 13, dim: 'SN', key: 'S', mode: 'full', text: '整理信息时，我偏好清楚的分类与明确的顺序。' },
  { id: 14, dim: 'SN', key: 'N', mode: 'full', text: '我容易对尚未成形的新构想产生兴趣。' },
  { id: 15, dim: 'SN', key: 'S', mode: 'full', text: '我更关注眼下可操作、可检查的细节。' },
  { id: 16, dim: 'SN', key: 'N', mode: 'full', text: '读一段文字时，我常留意字里行间的言外之意。' },

  // TF 决断依据
  { id: 17, dim: 'TF', key: 'T', mode: 'quick', text: '评估方案时，我先看逻辑是否自洽、依据是否充分。' },
  { id: 18, dim: 'TF', key: 'F', mode: 'quick', text: '做决定前，我会考虑它会怎样影响身边人的感受。' },
  { id: 19, dim: 'TF', key: 'T', mode: 'quick', text: '意见分歧时，我习惯把事实与标准摆明再讨论。' },
  { id: 20, dim: 'TF', key: 'F', mode: 'quick', text: '我常以这件事是否符合自己珍视的价值来定取舍。' },
  { id: 21, dim: 'TF', key: 'T', mode: 'full', text: '收到反馈时，我更关注其中指出的客观问题。' },
  { id: 22, dim: 'TF', key: 'F', mode: 'full', text: '团队气氛紧绷时，我会先想办法缓和情绪。' },
  { id: 23, dim: 'TF', key: 'T', mode: 'full', text: '我倾向用同一套尺度衡量相似的情形。' },
  { id: 24, dim: 'TF', key: 'F', mode: 'full', text: '别人遇到难处，我常先体贴他的处境再谈办法。' },

  // JP 处世节奏
  { id: 25, dim: 'JP', key: 'J', mode: 'quick', text: '出远门前，我会把行程与时间安排妥当。' },
  { id: 26, dim: 'JP', key: 'P', mode: 'quick', text: '行程留有余地时，我更能随兴调整安排。' },
  { id: 27, dim: 'JP', key: 'J', mode: 'quick', text: '任务确定后，我习惯列出明确的完成节点。' },
  { id: 28, dim: 'JP', key: 'P', mode: 'quick', text: '临时出现的新邀约，常让我觉得比原计划更有意思。' },
  { id: 29, dim: 'JP', key: 'J', mode: 'full', text: '事情有了结论，我便愿意按定好的方案执行。' },
  { id: 30, dim: 'JP', key: 'P', mode: 'full', text: '同时处理几件不同事，能让我保持兴致。' },
  { id: 31, dim: 'JP', key: 'J', mode: 'full', text: '我偏好提前把该做的准备做完，心里才踏实。' },
  { id: 32, dim: 'JP', key: 'P', mode: 'full', text: '我常临时起意改变安排，并享受这种灵活。' },

  // AO 自处姿态（扩展观察维度）
  { id: 33, dim: 'AO', key: 'A', mode: 'quick', text: '面对突发变化，我能较快稳住心神、定下应对。' },
  { id: 34, dim: 'AO', key: 'O', mode: 'quick', text: '重要抉择前，我会反复核对可能遗漏的风险。' },
  { id: 35, dim: 'AO', key: 'A', mode: 'quick', text: '决定之后，我很少长时间反复回想是否选错。' },
  { id: 36, dim: 'AO', key: 'O', mode: 'quick', text: '旁人提出不同意见时，我会重新审视自己的判断。' },
  { id: 37, dim: 'AO', key: 'A', mode: 'full', text: '压力集中时，我仍能按轻重缓急推进手头的事。' },
  { id: 38, dim: 'AO', key: 'O', mode: 'full', text: '我习惯先想好退路，再迈出关键一步。' },
  { id: 39, dim: 'AO', key: 'A', mode: 'full', text: '我对自己作出的选择通常比较笃定。' },
  { id: 40, dim: 'AO', key: 'O', mode: 'full', text: '环境变动越大，我越需要多收集信息才安心。' },

  // CH 情志表达（扩展观察维度）
  { id: 41, dim: 'CH', key: 'C', mode: 'quick', text: '情绪起伏时，我习惯先自己平复，再与人交谈。' },
  { id: 42, dim: 'CH', key: 'H', mode: 'quick', text: '认同某件事时，我会自然地把它讲给身边人听。' },
  { id: 43, dim: 'CH', key: 'C', mode: 'quick', text: '热闹场合里，我常保持一点安静的旁观。' },
  { id: 44, dim: 'CH', key: 'H', mode: 'quick', text: '投入热爱的事时，我的兴奋很容易被旁人察觉。' },
  { id: 45, dim: 'CH', key: 'C', mode: 'full', text: '我偏好平缓稳定的相处节奏。' },
  { id: 46, dim: 'CH', key: 'H', mode: 'full', text: '喜怒哀乐，我通常表现得比较分明。' },
  { id: 47, dim: 'CH', key: 'C', mode: 'full', text: '遇到争执，我倾向先让语气和场面缓和下来。' },
  { id: 48, dim: 'CH', key: 'H', mode: 'full', text: '有机会分享好消息时，我会带着饱满的热忱告诉别人。' },
];

// 16 基础型：荣格八维认知功能栈为公共心理学知识，文案为原创白话
export const ARCHETYPES = {
  INTJ: {
    name: '建筑师', motto: '先看全局，再落一子',
    core: '习惯在心里先搭出长远的骨架，再一步步把构想落成可执行的路径，不轻易为眼前声响改道。',
    strength: '抽丝剥茧、定方向、把复杂问题收束成清晰结构',
    blind: '容易低估人情与临场变数，也可能对他人的节奏要求过严',
    relation: '不擅寒暄却重然诺；认认真真交付一次，胜过百句热闹话',
    career: '策略规划、研究分析、体系建设、独立操盘类事务',
    growth: '给「还没想透」留一点时间，也允许别人用自己的步子抵达',
    stack: ['Ni', 'Te', 'Fi', 'Se'],
  },
  INTP: {
    name: '逻辑学家', motto: '把道理拆到最细处',
    core: '对概念与因果有天然的好奇，喜欢把一件事翻来覆去想透，结论未必急着交出去。',
    strength: '辨析概念、发现漏洞、从别人习以为常处看出新解',
    blind: '容易停在推演里，落地与收尾时略显随意',
    relation: '话不多却真，最怕被催着表态，最喜有人肯陪他慢慢辩',
    career: '理论研究、技术架构、推演设计、疑难排查',
    growth: '给想法定一个「够用就好」的交付点，别让推演无限延长',
    stack: ['Ti', 'Ne', 'Si', 'Fe'],
  },
  ENTJ: {
    name: '指挥官', motto: '把散势收成阵势',
    core: '面对混乱会本能地站出来理顺次序，敢定目标，也敢为目标调派人手与节奏。',
    strength: '统筹全局、果断推进、在阻力里开路',
    blind: '步子快时易忽略他人的顾虑，听不进慢半拍的意见',
    relation: '直来直去，重效率也重担当；被坦诚相待时最愿意托付',
    career: '项目管理、经营统筹、组织变革、对外谈判',
    growth: '下命令之前多问一句「你怎么看」，往往比直接给答案更有力',
    stack: ['Te', 'Ni', 'Se', 'Fi'],
  },
  ENTP: {
    name: '辩论家', motto: '换个角度，局就活了',
    core: '脑子转得快，最擅长在旧结论上打开新口子，喜欢用交锋把真意碰出来。',
    strength: '即兴思辨、跨界联想、把僵局谈出新路',
    blind: '容易兴尽而撤，定案与收尾的耐心稍欠',
    relation: '好不好玩比客套要紧，争辩未必是敌意，反倒常是亲近',
    career: '创意策划、商务拓展、产品探索、主持与谈判',
    growth: '挑起新局之后，留一半力气把最值得的那件做成',
    stack: ['Ne', 'Ti', 'Fe', 'Si'],
  },
  INFJ: {
    name: '提倡者', motto: '心里有一盏不灭的灯',
    core: '对人心与长远意义格外敏锐，外表平和，内里却揣着一份不肯轻易示人的坚持。',
    strength: '洞察动机、凝练愿景、在关键处给到妥帖的支持',
    blind: '太容易替别人担着情绪，也易因理想与现实落差而内耗',
    relation: '慢热而深交，一旦认定便长久；需要被懂得，不需要被催促',
    career: '咨询陪伴、内容立意、人文研究、组织文化建设',
    growth: '把「我扛」换成「我们一道」，先护住自己的心力',
    stack: ['Ni', 'Fe', 'Ti', 'Se'],
  },
  INFP: {
    name: '调停者', motto: '守住心里那点真',
    core: '以价值与真诚丈量世事，未必高声，却对不合本心的事很难将就。',
    strength: '共情体察、文字与意象表达、在细微处看见意义',
    blind: '面对硬碰硬的冲突易退让，决定时容易被「够不够真」绊住',
    relation: '温柔而有边界，最珍视被认真倾听、不被急着改造',
    career: '创作写作、设计审美、公益与陪伴、独立研究',
    growth: '真不必每次都做到满分，先迈出那一小步也算忠诚于自己',
    stack: ['Fi', 'Ne', 'Si', 'Te'],
  },
  ENFJ: {
    name: '主人公', motto: '把人聚成一股暖势',
    core: '善于看见每个人的位置与需要，愿意把关系织起来，也乐于推着大家往好处走。',
    strength: '凝聚人心、鼓舞带动、把分歧调成合力',
    blind: '太顾全体面而不忍取舍，容易把别人的课题揽到自己肩上',
    relation: '热忱而体贴，最怕被冷处理；一句真心的回应就能点亮一整天',
    career: '团队带领、教育陪伴、活动统筹、对外联络',
    growth: '先照顾好自己的边界，再去照亮别人，暖意才不会枯竭',
    stack: ['Fe', 'Ni', 'Se', 'Ti'],
  },
  ENFP: {
    name: '竞选者', motto: '每条路都可能有光',
    core: '对人与可能都抱有兴味，灵感来得快，愿意为认同的事倾注满腔热忱。',
    strength: '点燃气氛、串起资源、在看似无关处发现新机',
    blind: '兴趣铺得开却不易收拢，遇到琐碎执行容易失劲',
    relation: '真诚外放，喜新亦重情；被接住热情时格外亲近',
    career: '创意传播、品牌策划、社群运营、跨界合作',
    growth: '把闪光的念头挑出一两个，安稳地走完最后一程',
    stack: ['Ne', 'Fi', 'Te', 'Si'],
  },
  ISTJ: {
    name: '物流师', motto: '把承诺一件件办妥',
    core: '以事实、经验与责任为锚，答应过的事便按章法推进，少说空话。',
    strength: '严谨可靠、条理清晰、把重复的事做得稳定长久',
    blind: '对骤然变动和没有先例的事反应偏慢，有时过于拘守成规',
    relation: '不擅甜言，却把「说到做到」当作最重的情分',
    career: '财务管理、流程管控、档案与合规、精密执行',
    growth: '新路未必都是风险，偶尔先试半步再回看',
    stack: ['Si', 'Te', 'Fi', 'Ne'],
  },
  ISFJ: {
    name: '守卫者', motto: '护住眼前人的安稳',
    core: '细心记挂着身边人的习惯与需要，宁可自己多费些心，也不愿让局面失了温度。',
    strength: '体贴周全、耐心照拂、把日常琐碎打理得妥帖',
    blind: '不易拒绝，委屈常往心里收，改变来得太快时会不知所措',
    relation: '安静而长情，记得你说过的小事，也盼着被同样放在心上',
    career: '照护服务、行政支持、教育辅助、客户维系',
    growth: '先把「我愿意」说清楚，再决定要不要替别人兜底',
    stack: ['Si', 'Fe', 'Ti', 'Ne'],
  },
  ESTJ: {
    name: '总经理', motto: '有章法，便有底气',
    core: '信奉明明白白的规则与可交付的结果，乐于把秩序立起来、把责任分清楚。',
    strength: '执行有力、标准明确、把松散的队伍带成能打的阵',
    blind: '容易把「应当如此」看得太重，对慢节奏与不同做法容忍度低',
    relation: '直接、可靠，认定了便护到底；被爽快坦诚相待最舒服',
    career: '运营管理、现场统筹、制度落地、项目督导',
    growth: '规矩之外，也留一分「这次不妨例外」的余地',
    stack: ['Te', 'Si', 'Ne', 'Fi'],
  },
  ESFJ: {
    name: '执政官', motto: '人和了，事就顺了',
    core: '在意群体的和气与彼此的照应，愿意张罗、肯操心，把场面照看得热热闹闹。',
    strength: '联络协调、照顾周全、营造归属感与默契',
    blind: '怕扫兴而难下定断，也容易把旁人的评价看得过重',
    relation: '热情好客，重视礼数与回应；被主动惦记时最觉温暖',
    career: '社群组织、客户服务、活动执行、公关接待',
    growth: '不必让每个人都满意，守住自己那份善意就够了',
    stack: ['Fe', 'Si', 'Ne', 'Ti'],
  },
  ISTP: {
    name: '鉴赏家', motto: '动手一试，便知分晓',
    core: '冷静、利落，喜欢摸清事物的构造与机理，临场反倒比事前筹划更从容。',
    strength: '实作排障、临机应变、以最简路径解决问题',
    blind: '不惯长篇抒情与繁文缛节，计划性与承诺感偏淡',
    relation: '话少但实在，给足空间反而更愿意靠近',
    career: '技术实操、设备调试、应急处理、工艺与手工',
    growth: '把「我来了再说」稍微往前挪一点，给同路人一颗定心丸',
    stack: ['Ti', 'Se', 'Ni', 'Fe'],
  },
  ISFP: {
    name: '探险家', motto: '照自己的心意活',
    core: '对美感、质感与当下体验格外敏锐，不爱强加主张，却自有不可挪动的底线。',
    strength: '审美感知、细腻表达、在平凡处发现动人的一瞬',
    blind: '不喜被管束与争辩，长远规划与硬碰硬的对抗容易回避',
    relation: '温和自在，重感受不重说教；陪他安静待着便已很好',
    career: '视觉设计、手艺创作、影像与空间审美、体验类工作',
    growth: '心意值得被说出，别总把选择悄悄让给别人',
    stack: ['Fi', 'Se', 'Ni', 'Te'],
  },
  ESTP: {
    name: '企业家', motto: '局到手边，先落一招',
    core: '反应快、胆子大，最擅长在现场读出风向，抓住眼前那一闪而过的机会。',
    strength: '临场决断、资源撬动、把风险变成可试的一局',
    blind: '耐心有限，容易凭一时兴味忽略长远后果与细处',
    relation: '爽利直接、重义气，陪他痛快做事比慢慢谈心更合拍',
    career: '商务拓展、现场调度、交易谈判、应急与销售',
    growth: '出手之前多留半拍，看看这一招之后还会牵出什么',
    stack: ['Se', 'Ti', 'Fe', 'Ni'],
  },
  ESFP: {
    name: '表演者', motto: '把此刻过得有光',
    core: '鲜活、大方，擅长把气氛点亮，也愿意用实在的善意把身边的人拢到一起。',
    strength: '带动氛围、即时共情、把寻常日子过出滋味',
    blind: '不太耐得住冗长铺垫与独处沉潜，取舍时易随兴',
    relation: '热烈真诚，爱与被爱都坦荡；最怕冷淡与敷衍',
    career: '演艺表达、活动主持、体验服务、人际型岗位',
    growth: '热闹之外，也给自己留一段安静复盘的时间',
    stack: ['Se', 'Fi', 'Te', 'Ni'],
  },
};

// AO × CH 四种扩展姿态：每种都有独立称谓与语气，使 64 型各有面貌
export const MODIFIERS = {
  AC: {
    label: '笃静型', short: '笃静', axis: '笃定 × 澄静',
    tagline: '自定其盘，临事不惊',
    tone: '遇事不慌不喧，心里早有一杆秤，定了便稳稳走下去',
    strength: '稳压场面、守住节奏、不被外界的起落牵着走',
    blind: '情绪收得太紧时，旁人不易察觉你需要支持',
    relation: '给得出安稳的陪伴，却更习惯用行动而非言语表白',
    advice: '偶尔把心里的温度说出口，亲近的人会更踏实',
    keywords: ['稳盘', '自持', '澄定', '守序'],
  },
  AH: {
    label: '笃热型', short: '笃热', axis: '笃定 × 热忱',
    tagline: '明断而温，率众同行',
    tone: '拿定主意便坦然发力，既有拍板的果决，也有把人带起来的热度',
    strength: '在关键处扛起局面，又能让同行的人愿意跟着上',
    blind: '太快定案时，容易把还没说出口的顾虑一并略过',
    relation: '明确、有担当，热得坦荡，也盼着对方给个痛快回应',
    advice: '决断前留一小段给不同声音，队伍会走得更远',
    keywords: ['明断', '带队', '热诚', '扛局'],
  },
  OC: {
    label: '慎静型', short: '慎静', axis: '审慎 × 澄静',
    tagline: '三思后定，静水深流',
    tone: '先看风、再测水，不轻易表态，一旦落子便少有返工',
    strength: '察微知著、预留余地、把隐患消在起势之前',
    blind: '思量过久容易错过窗口，也不大擅长主动争取',
    relation: '不轻易许诺，许了便长久；需要被给足时间与安全感',
    advice: '把「再想一想」设个期限，别让谨慎变成迟疑',
    keywords: ['察微', '留白', '慎定', '深流'],
  },
  OH: {
    label: '慎热型', short: '慎热', axis: '审慎 × 热忱',
    tagline: '先察人情，再下决断',
    tone: '心里热，脚下却慢半拍，既顾得上众人的感受，也不肯草率落定',
    strength: '把人心与变数一并算进去，温厚而不失分寸',
    blind: '既想周全又想照顾，容易在取舍之间反复牵扯',
    relation: '体贴而留意细节，最能读懂没说出口的那一层',
    advice: '分清「要顾及」与「要负责」，别把所有人的情绪都揽下',
    keywords: ['体察', '温厚', '权衡', '周全'],
  },
};

// 64 个独立四字题名：16 基础型 × 4 扩展型，避免同型复用
const TITLES = {
  INTJ: ['定盘谋远', '挥麾开域', '潜筹观势', '秉烛量局'],
  INTP: ['析理归真', '辩机启悟', '静推万象', '叩问微言'],
  ENTJ: ['整阵定邦', '振臂开疆', '持衡定策', '识势驭局'],
  ENTP: ['破局生新', '纵横论道', '探隙寻机', '借风起势'],
  INFJ: ['照心守灯', '引路成林', '观微知著', '怀光待晓'],
  INFP: ['守真自照', '以心映物', '藏锋蓄意', '随光成诗'],
  ENFJ: ['聚暖成炬', '率众向明', '织和定心', '春风化阵'],
  ENFP: ['逐光启程', '漫引星河', '逐梦留白', '燃情聚友'],
  ISTJ: ['履信笃行', '按部承责', '守章致远', '积微成山'],
  ISFJ: ['护暖安隅', '细照周全', '谨守寸心', '默守常安'],
  ESTJ: ['立规定序', '督实见效', '持法秉公', '率众践约'],
  ESFJ: ['睦众成和', '张罗满堂', '温言聚契', '照拂人间'],
  ISTP: ['拆机见道', '临机落手', '静观其隙', '一击中的'],
  ISFP: ['随性成境', '以手写意', '静赏风物', '守心自适'],
  ESTP: ['先手夺势', '当场破局', '乘风逐利', '快意临关'],
  ESFP: ['点亮此刻', '携欢入席', '随兴生辉', '烘暖四座'],
};
export const BASE_CODES = Object.keys(ARCHETYPES);
export const MODIFIER_CODES = Object.keys(MODIFIERS);

/** 生成全部 64 型画像；每型有独立题名与由基础型 + 扩展姿态合成的专属白话 */
export function allProfiles() {
  const out = [];
  for (const base of BASE_CODES) {
    const a = ARCHETYPES[base];
    for (const mod of MODIFIER_CODES) {
      const m = MODIFIERS[mod];
      const code = `${base}-${mod}`;
      const title = TITLES[base][MODIFIER_CODES.indexOf(mod)];
      out.push({
        code,
        base,
        mod,
        name: `${a.name} · ${m.label}`,
        title,
        tagline: `${a.motto}，${m.tagline}`,
        summary: `${a.core}${m.tone}。`,
        strengths: [`${a.strength}`, `${m.strength}`],
        blindspots: [`${a.blind}`, `${m.blind}`],
        relation: `${a.relation}；${m.relation}。`,
        career: a.career,
        growth: `${a.growth}；${m.advice}。`,
        keywords: [...m.keywords, a.motto].slice(0, 5),
        stack: a.stack,
      });
    }
  }
  return out;
}

export const PROFILES = allProfiles();
export const PROFILE_BY_CODE = Object.fromEntries(PROFILES.map(p => [p.code, p]));

// 流行的 I 人 / E 人快测：10 道社交情境题，拆成四个细分子轴，避免只给一个字母
export const IE_AXES = [
  { key: 'spark', name: '破冰胆量', hint: '陌生场合先开口的自然度' },
  { key: 'circle', name: '群体热度', hint: '人多时越聊越起劲的程度' },
  { key: 'recharge', name: '独处回血', hint: '安静独处恢复心力的需要' },
  { key: 'stamina', name: '社交续航', hint: '连续往来之后还能撑多久' },
];

// 单句单维、四个子轴各 2 题 E + 2 题 I，消除双向措辞与极性偏差
export const IE_QUESTIONS = [
  { id: 101, axis: 'spark', key: 'E', text: '走进全是陌生人的场合，我能主动向人打招呼。' },
  { id: 102, axis: 'spark', key: 'I', text: '在陌生场合，我通常等别人先开口再搭话。' },
  { id: 103, axis: 'circle', key: 'E', text: '一圈人聊得热闹时，我常越说越起劲。' },
  { id: 104, axis: 'circle', key: 'I', text: '人多的场面里，我更愿意安静听大家说。' },
  { id: 105, axis: 'recharge', key: 'I', text: '独处静养之后，我会明显觉得精神恢复。' },
  { id: 106, axis: 'recharge', key: 'E', text: '与人相聚之后，我常觉得精神更足。' },
  { id: 107, axis: 'stamina', key: 'E', text: '连着参加几场聚会，我仍能保持交谈的兴致。' },
  { id: 108, axis: 'stamina', key: 'I', text: '社交一两个小时后，我就盼望回到安静环境。' },
  { id: 109, axis: 'spark', key: 'E', text: '群里冷场时，我愿意先抛个话题暖场。' },
  { id: 110, axis: 'spark', key: 'I', text: '需要主动发言的陌生场合，我会先犹豫一下。' },
  { id: 111, axis: 'circle', key: 'E', text: '在多人活动中，我乐于担任张罗或带节奏的角色。' },
  { id: 112, axis: 'circle', key: 'I', text: '一大桌人同时交谈，会让我觉得有点招架不住。' },
  { id: 113, axis: 'recharge', key: 'I', text: '一段不被打扰的独处，是我恢复心力的主要方式。' },
  { id: 114, axis: 'recharge', key: 'E', text: '心情低落时，我更想找人聊聊把状态带起来。' },
  { id: 115, axis: 'stamina', key: 'E', text: '忙碌一天后，我还有余力约人吃顿饭或续一场局。' },
  { id: 116, axis: 'stamina', key: 'I', text: '密集社交之后，我需要较长时间才重新有兴致见人。' },
];

// 按常模参照百分位落档（压缩映射后满分为 87、最低 13）：两极各两档，中间给「社交开关型」
export const IE_LABELS = [
  {
    min: 70, code: 'E+', letter: 'E', name: '全场燃点型 E 人', tag: '人气发光体',
    catchphrase: '人一到齐，场子就热了',
    summary: '你从人群与互动里直接取电，破冰、接话、带气氛都来得自然；热闹不是消耗，反倒像充电。',
    tip: '记得偶尔给旁人留一句插话的空档，也给自己留一段不用一直发光的松弛。',
    relation: '朋友多、联络勤，谁有局都愿意叫上你；你的热忱常是关系里最先点亮的那盏灯。',
    keywords: ['自带气氛', '主动破冰', '续航够长', '越聊越亮'],
  },
  {
    min: 56, code: 'E', letter: 'E', name: '悦群有度型 E 人', tag: '合群不喧哗',
    catchphrase: '愿意热闹，也懂得收放',
    summary: '你乐在与人往来，能顺畅地开启话题、接住场面，但不必时时刻刻站在中央；热闹与分寸都在手。',
    tip: '不必为了「像个 E 人」硬撑场子，按自己的电量舒服地进退就好。',
    relation: '好相处、好约，既给得出热度，也容得下别人的安静，是圈子里让人放松的那种存在。',
    keywords: ['自在往来', '接得住话', '有度有界', '亲和'],
  },
  {
    min: 44, code: 'X', letter: 'X', name: '社交开关型 · 可 I 可 E', tag: '随境切换',
    catchphrase: '该热闹时热闹，该静时静',
    summary: '你的能量并不死守一头：熟了、投缘了可以很放得开，累了、生疏时又很乐意退回自己的小世界。',
    tip: '别被一个字母框住，把「今天想开出哪一档」当成自己的自由。',
    relation: '既能陪朋友尽兴，也能享受两个人安安静静待着，适应力正是你最舒服的地方。',
    keywords: ['可 I 可 E', '看心情切换', '不设限', '松弛'],
  },
  {
    min: 30, code: 'I', letter: 'I', name: '静水有度型 I 人', tag: '安静有光',
    catchphrase: '不抢话，却句句有分量',
    summary: '你更习惯先观察、再开口，偏爱真切的深聊与稳定的小圈子；独处不是回避，而是让心神回稳的方式。',
    tip: '想拒绝局就坦然拒绝，不必把「安静」解释成不合群。',
    relation: '话不多却记得住细节，能陪人把一件事聊到深处，是被信任的那类朋友。',
    keywords: ['先听后说', '深聊优先', '小圈子', '有分寸'],
  },
  {
    min: 0, code: 'I+', letter: 'I', name: '深度回血型 I 人', tag: '低噪蓄能',
    catchphrase: '安静，是我给自己留的充电桩',
    summary: '独处与低刺激的环境最能让你恢复光采；人多嘈杂会很快耗电，但一旦认准了人或事，投入得格外深。',
    tip: '给社交提前设个「电量上限」，到点就体面收场，比硬撑更体面也更舒服。',
    relation: '不轻易铺开很多关系，却把有限的几段处得很真；一份不被打扰的理解，比一堆热闹更珍贵。',
    keywords: ['独处回血', '低噪偏好', '深度投入', '守静'],
  },
];

// 方法与依据：结果页与「方法与依据」弹层共用，如实说明理论来源与局限
export const METHOD_NOTE = {
  title: '方法与依据',
  basis: [
    'Ⅰ / E 与四项社交指数：参照荣格《心理类型》(1921) 的内外倾态度，以及大五人格（Big Five）外向性维度的社交性、活力与正向情绪三个侧面命题。',
    '六维六十四型：前四轴取自荣格心理类型与迈尔斯-布里格斯四轴（E/I、S/N、T/F、J/P）；认知功能次序为公共心理学知识。',
    'A/O（笃定/审慎）与 C/H（澄静/热忱）：为本测试增设的扩展观察维度，用于细描面对压力与表达情绪的方式，非 MBTI 官方轴，解释力应谨慎看待。',
  ],
  scoring: [
    '题项均为单句单维的自陈式陈述，每个维度左右极性等量配置，以抵消默认作答偏差。',
    '得分采用常模参照压缩映射（双曲正切曲线），把极端作答收束在 13%–87% 之间，避免把「全选很像」误读为绝对类型。',
    '系统同时检查同维反向题的矛盾率与直线作答，作答一致性偏低时会提示重测，而非强行给出确定结论。',
  ],
  boundary: [
    '本测试用于自我觉察与趣味交流，不构成心理诊断、医学评估或职业决策依据。',
    '自陈结果会受当下心境、具体情境与自我认知影响；倾向居中或稳定度偏低时，不宜据单个字母给自己贴标签。',
    '内部一致性（Cronbach α）与题总相关为设计期校准样本的自检指标，非真实人群常模；题项与计分随版本迭代公开可查。',
  ],
};
