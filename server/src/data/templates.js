// 措辞模板库：L2–L7 各 3–5 套，避免每卦一个腔调
// 占位符由 interpret.js 按内容库填充，全部为中性"传统说法参考"口吻

export const TEMPLATES = {
  L1: [
    '卦象显示，本卦为「{name}」（{fullName}），隶属{palace}宫，{relation}，世爻在{shi}位、应爻在{ying}位，{movingText}。',
    '从卦画结构看，「{name}」由上{upper}下{lower}相叠而成，属{palace}宫，{relation}；世应分列{shi}、{ying}位，{movingText}。',
    '传统排盘以「{name}」为本卦，卦宫为{palace}，卦性{relation}，世居{shi}、应居{ying}，{movingText}。',
  ],
  L2: [
    '卦辞原文为「{ci}」。白话可理解为：{baihua}。三个主旨关键词为{keywords}。彖传要点提示：{tuan}',
    '传统命理认为，本卦卦辞记作「{ci}」，其大略为{baihua}；归纳其要，重在{keywords}。彖传曰：{tuan}',
    '就卦辞主旨而言，「{ci}」一句可白话作"{baihua}"，关键词可取{keywords}；彖传进一步申明：{tuan}',
    '卦象显示，卦辞「{ci}」强调的是{baihua}，主旨可概括为{keywords}。传统注疏中彖传记：{tuan}',
  ],
  L3: [
    '{movingSummary}。{yaoDetails}。就变卦走向而言，传统说法概括为：{changeNote}。',
    '动爻方面，{movingSummary}；各动爻爻辞与白话如下：{yaoDetails}。变卦走向一句话概括：{changeNote}。',
    '本卦{movingText}。{yaoDetails}。由动爻推演，变卦为「{changedName}」，传统说法对其走向记为：{changeNote}。',
  ],
  L4: [
    '结构力量上，{wangshuaiSummary}。用神取「{yongshen}」，{yongshenNote}；世应关系为{shiYingNote}。',
    '传统命理认为，{wangshuaiSummary}。就所问之事取用神为「{yongshen}」，{yongshenNote}；世应与动爻的生克参照如下：{shiYingNote}。',
    '从六亲旺衰与月建日辰看，{wangshuaiSummary}。用神「{yongshen}」{yongshenNote}，世应{shiYingNote}。',
  ],
  L5: [
    '就「{questionLabel}」一类问事，传统断法以「{yongshen}」为用神：{questionRef}以上仅为传统说法的结构化整理，供文化参考。',
    '若所问为「{questionLabel}」，传统易学取「{yongshen}」观其得失：{questionRef}此系传统取象，不构成对具体结果的判断。',
    '按「{questionLabel}」取用「{yongshen}」，传统说法记为：{questionRef}请结合实际情况理性看待。',
  ],
  L6: [
    '古籍引文可作对照：{quotes}。以上引文均出自传统典籍，供学习查阅。',
    '传统注疏中可参看：{quotes}。引文按古籍原文摘录，不作引申断言。',
    '为便于复核，列相关原文出处：{quotes}。',
  ],
  L7: [
    '行动建议（传统说法参考）：{advice}。卦象说的是当下节奏，不是结局，主动权始终在你手里；以上为文化内容整理，不构成人生决策依据。',
    '综合以上结构，可给出的参考行为有：{advice}。顺着自己的节奏来，结合自身实际与专业意见安排就好。',
    '若据传统说法作行为参考：{advice}。你已具备把日子过好的力量，理性看待，勿以之替代专业判断。',
  ],
};

export const DEFAULT_TEMPLATE_VERSION = 'v1';
