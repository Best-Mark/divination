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

// 每题 key 为「选『很像』时倾向的字母」；mode: quick=速测 18 题，full=精测 36 题（含全部速测）
export const QUESTIONS = [
  // EI 能量方向
  { id: 1, dim: 'EI', key: 'E', mode: 'quick', text: '连日与人往来之后，我反而更觉精神饱满，而非急着躲开人群。' },
  { id: 2, dim: 'EI', key: 'I', mode: 'quick', text: '一段无人打扰的独处，常比热闹的聚会更能让我把心绪理顺。' },
  { id: 3, dim: 'EI', key: 'E', mode: 'quick', text: '遇到新问题时，我更愿意边说边想，借对话把念头摊开。' },
  { id: 4, dim: 'EI', key: 'I', mode: 'full', text: '重要的话题，我通常要先在心里过几遍，才愿意开口。' },
  { id: 5, dim: 'EI', key: 'E', mode: 'full', text: '换到陌生场合，我往往很快就能和在座的人搭上话。' },
  { id: 6, dim: 'EI', key: 'I', mode: 'full', text: '接连几场应酬之后，我需要安静一段时间才能重新回到状态。' },

  // SN 取象方式
  { id: 7, dim: 'SN', key: 'S', mode: 'quick', text: '我更信亲眼所见、亲手验过的具体事实，不爱凭空推演。' },
  { id: 8, dim: 'SN', key: 'N', mode: 'quick', text: '听人说话时，我常会不自觉地去想他没说出口的那一层意思。' },
  { id: 9, dim: 'SN', key: 'S', mode: 'quick', text: '做一件事，我更在意步骤是否扎实、细节是否落得到位。' },
  { id: 10, dim: 'SN', key: 'N', mode: 'full', text: '比起重复熟悉的老路，我更被尚未尝试的可能性吸引。' },
  { id: 11, dim: 'SN', key: 'S', mode: 'full', text: '我容易记住实际的场景、数目与顺序，而不是抽象的印象。' },
  { id: 12, dim: 'SN', key: 'N', mode: 'full', text: '看一件事，我往往先想到它往后会牵出怎样的连锁变化。' },

  // TF 决断依据
  { id: 13, dim: 'TF', key: 'T', mode: 'quick', text: '评判一份方案时，我先看它是否合乎逻辑与客观尺度。' },
  { id: 14, dim: 'TF', key: 'F', mode: 'quick', text: '若决定会伤及某人的体面或感受，我很难只按效率拍板。' },
  { id: 15, dim: 'TF', key: 'T', mode: 'quick', text: '意见相左时，我更愿意把是非摆到台面上讲清楚。' },
  { id: 16, dim: 'TF', key: 'F', mode: 'full', text: '我常以「这件事对彼此意味着什么」来衡量值不值得。' },
  { id: 17, dim: 'TF', key: 'T', mode: 'full', text: '被夸奖时，我更在意自己是否真的做对了，而非话好不好听。' },
  { id: 18, dim: 'TF', key: 'F', mode: 'full', text: '团队气氛不和，会比进度落后更让我难以安心。' },

  // JP 处世节奏
  { id: 19, dim: 'JP', key: 'J', mode: 'quick', text: '出门远行或办要事，我习惯先把安排定下来才踏实。' },
  { id: 20, dim: 'JP', key: 'P', mode: 'quick', text: '计划留得越松，我越能在临场时生出更好的应对。' },
  { id: 21, dim: 'JP', key: 'J', mode: 'quick', text: '事情有了结论，我便会收束心思，不太愿意反复翻案。' },
  { id: 22, dim: 'JP', key: 'P', mode: 'full', text: '手头同时开着几件事，对我而言并不算负担，反倒更有兴致。' },
  { id: 23, dim: 'JP', key: 'J', mode: 'full', text: '看到日程表上留着空白，我总会下意识想把它填满。' },
  { id: 24, dim: 'JP', key: 'P', mode: 'full', text: '临时起意的邀约或转向，常比按部就班更合我心意。' },

  // AO 自处姿态
  { id: 25, dim: 'AO', key: 'A', mode: 'quick', text: '风声再杂，我也能守住自己的判断，不轻易被旁人带偏。' },
  { id: 26, dim: 'AO', key: 'O', mode: 'quick', text: '越是关键的抉择，我越会多留一分余地，怕有没看顾到的变数。' },
  { id: 27, dim: 'AO', key: 'A', mode: 'quick', text: '事后回望，我较少长久反刍「当初若换个做法会怎样」。' },
  { id: 28, dim: 'AO', key: 'O', mode: 'full', text: '别人一句未尽的提醒，也会让我重新检视自己的决定。' },
  { id: 29, dim: 'AO', key: 'A', mode: 'full', text: '压力压下来时，我反而容易定住心神，先把最要紧的一件做了。' },
  { id: 30, dim: 'AO', key: 'O', mode: 'full', text: '我常提前想好退路，才敢真正踏出那一步。' },

  // CH 情志表达
  { id: 31, dim: 'CH', key: 'C', mode: 'quick', text: '心里起了波澜，我多半先自己消化，不急着让人看出。' },
  { id: 32, dim: 'CH', key: 'H', mode: 'quick', text: '遇到真心认同的事，我会忍不住把那股兴奋说出来、带动旁人。' },
  { id: 33, dim: 'CH', key: 'C', mode: 'quick', text: '哪怕场面热闹，我也常保留一点旁观者的清醒与距离。' },
  { id: 34, dim: 'CH', key: 'H', mode: 'full', text: '欢喜或不满都写得比较明白，不大习惯把情绪严严收住。' },
  { id: 35, dim: 'CH', key: 'C', mode: 'full', text: '我更喜欢平稳和缓的相处，太浓烈的情绪会让我有些疲于应对。' },
  { id: 36, dim: 'CH', key: 'H', mode: 'full', text: '投入热爱的事时，我愿意把热情点燃到旁人也看得见。' },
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

export const IE_QUESTIONS = [
  { id: 101, axis: 'spark', key: 'E', text: '走进一间全是陌生人的房间，我能比较自然地先找人搭话。' },
  { id: 102, axis: 'spark', key: 'I', text: '陌生场合里，我更愿意先找个角落坐定，等人来和我说话。' },
  { id: 103, axis: 'circle', key: 'E', text: '一圈人热热闹闹聊起来时，我常常越说越有精神。' },
  { id: 104, axis: 'circle', key: 'I', text: '人一多、声音一杂，我反而容易想退到边上安静听。' },
  { id: 105, axis: 'recharge', key: 'I', text: '忙完一整天，最让我舒服的犒赏是关上门独自待着。' },
  { id: 106, axis: 'recharge', key: 'E', text: '忙完一整天，我更想约人吃顿饭或找点热闹把劲儿续上。' },
  { id: 107, axis: 'stamina', key: 'E', text: '连着几场聚会下来，我通常还能保持兴致，不太急着撤。' },
  { id: 108, axis: 'stamina', key: 'I', text: '社交超过一两个小时，我就开始明显觉得电量见底。' },
  { id: 109, axis: 'spark', key: 'E', text: '群里冷场的时候，我常忍不住先抛个话题把气氛带起来。' },
  { id: 110, axis: 'circle', key: 'I', text: '比起在一大桌人面前发言，我更喜欢和一两个人深聊。' },
];

// 按 E 倾向百分比落档：两极各两档，中间给「社交开关型」
export const IE_LABELS = [
  {
    min: 78, code: 'E+', letter: 'E', name: '全场燃点型 E 人', tag: '人气发光体',
    catchphrase: '人一到齐，场子就热了',
    summary: '你从人群与互动里直接取电，破冰、接话、带气氛都来得自然；热闹不是消耗，反倒像充电。',
    tip: '记得偶尔给旁人留一句插话的空档，也给自己留一段不用一直发光的松弛。',
    relation: '朋友多、联络勤，谁有局都愿意叫上你；你的热忱常是关系里最先点亮的那盏灯。',
    keywords: ['自带气氛', '主动破冰', '续航够长', '越聊越亮'],
  },
  {
    min: 58, code: 'E', letter: 'E', name: '悦群有度型 E 人', tag: '合群不喧哗',
    catchphrase: '愿意热闹，也懂得收放',
    summary: '你乐在与人往来，能顺畅地开启话题、接住场面，但不必时时刻刻站在中央；热闹与分寸都在手。',
    tip: '不必为了「像个 E 人」硬撑场子，按自己的电量舒服地进退就好。',
    relation: '好相处、好约，既给得出热度，也容得下别人的安静，是圈子里让人放松的那种存在。',
    keywords: ['自在往来', '接得住话', '有度有界', '亲和'],
  },
  {
    min: 42, code: 'X', letter: 'X', name: '社交开关型 · 可 I 可 E', tag: '随境切换',
    catchphrase: '该热闹时热闹，该静时静',
    summary: '你的能量并不死守一头：熟了、投缘了可以很放得开，累了、生疏时又很乐意退回自己的小世界。',
    tip: '别被一个字母框住，把「今天想开出哪一档」当成自己的自由。',
    relation: '既能陪朋友尽兴，也能享受两个人安安静静待着，适应力正是你最舒服的地方。',
    keywords: ['可 I 可 E', '看心情切换', '不设限', '松弛'],
  },
  {
    min: 22, code: 'I', letter: 'I', name: '静水有度型 I 人', tag: '安静有光',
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
