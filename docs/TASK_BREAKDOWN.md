# 需求—任务拆解清单

标记：✅ 已落地 ｜ 🟡 部分落地（框架/数据就绪，进阶能力待补） ｜ ⬜ 待办

## 1. 合规与基础（横切）

| 需求 | 落地位置 | 状态 |
|---|---|---|
| 固定免责声明（首页/结果页/海报） | `server/src/compliance/guard.js` `DISCLAIMER_LINE`，H5 App.vue 全局条 + 结果页，小程序每页 | ✅ |
| 禁用语表与命中替换 | `server/src/data/banwords.js` + `guard.sanitizeText`；全局抽检 72 对象 / 98561 字 0 命中 | ✅ |
| 三档表述（偏吉/偏中/偏弱） | `guard.toTier`、`guard.sanitizeText` | ✅ |
| 敏感话题追加"请咨询专业人士" | `guard.sensitiveHints`、`liuyao.castLiuyao`、双端表单 | ✅ |
| 隐私脱敏/加密/一键清空 | `compliance/privacy.js` + `store/db.js` + `/api/records` + 隐私政策页 | ✅ |

## 2. 六爻起卦（V1.0 主打）

| 需求 | 落地位置 | 状态 |
|---|---|---|
| 填写所问之事（60 字、可跳过、一事一卦提示） | `engine/liuyao.js` + 双端表单 | ✅ |
| 铜钱摇卦（字阳背阴、少阳/少阴/老阳/老阴、动爻） | `engine/liuyao.js` `coinsToYao` + 双端摇卦动画 | ✅ |
| 时间起卦 / 数字起卦 / 手动排卦 | `engine/liuyao.js` + 双端表单 | ✅ |
| 逐爻进度、撤销、重摇、中断恢复 | 双端本地缓存（localStorage / wx.setStorageSync）+ 恢复弹层 | ✅ |
| 装卦（卦名/纳甲/六亲/六神/世应/变卦/旬空/旺衰） | `engine/liuyao.js` `zhuangGua` | ✅ |
| 结果页（本卦/变卦对齐、爻辞弹层、七层解读折叠） | H5 Liuyao.vue + 小程序 liuyao 页 | ✅ |
| 保存/长图/分享/历史 | `/api/records` + `/api/poster` + 双端长图/复制 | ✅ |

## 3. 七层解读与内容库

| 需求 | 落地位置 | 状态 |
|---|---|---|
| 64 卦基础库 | `data/hexagrams.js`（卦序/卦画/卦辞/彖传/象传/白话/关键词/六类问事） | ✅ |
| 384 爻辞库 | `data/yao.js`（原文/白话/逐爻要点） | ✅ |
| 八宫纳甲库 | `data/nagjia.js`（纳甲/六亲/世应/六神/旬空/旺衰） | ✅ |
| 用神取法库（6 类） | `data/nagjia.js` `YONGSHEN` | ✅ |
| 措辞模板库（L2–L7 各 3–5 套） | `data/templates.js` | ✅ |
| 七层解读生成（800–1200 字、缺数据降级） | `engine/interpret.js`；实测 862–933 字 | ✅ |

## 4. 其余八模块

| 模块 | 引擎 | H5 页面 | 小程序页面 | 状态 |
|---|---|---|---|---|
| 梅花易数 | `engine/meihua.js` | QuickModule | quick 页 | ✅ |
| 生辰八字排盘 | `engine/bazi.js` | Bazi.vue | bazi 页 | ✅ |
| 起名 | `engine/naming.js` | Naming.vue | naming 页 | ✅ |
| 姓名分析 | `engine/nameAnalyze.js`→合入 `naming.js` | Naming.vue | naming 页 | ✅ |
| 号码测评 | `engine/number.js`→合入 `misc.js` | QuickModule | quick 页 | ✅ |
| 星座配对 | `engine/zodiacMatch.js`→合入 `misc.js` | QuickModule | quick 页 | ✅ |
| 生肖流年 | `engine/shengxiao.js`→合入 `misc.js` | QuickModule | quick 页 | ✅ |
| 痣相解读 | `engine/mole.js`→合入 `misc.js` | QuickModule | quick 页 | ✅ |

> V1.2 进阶项（月亮/上升、照片识别、384 爻辞后台编辑多版本）按版本规划留待后续。

## 5. 工具与后台

| 需求 | 落地位置 | 状态 |
|---|---|---|
| 六十四卦文库（列表/网格/检索/解读示例） | `/api/meta/hexagrams` + H5 Hexagrams.vue + 小程序 hexagrams 页 | ✅ |
| 干支日历与辅助对照表 | `/api/meta/ganzhi` + H5 Hexagrams.vue | ✅ |
| 历史记录（分类/筛选/删除/清空/同步） | `/api/records` + 双端历史页 | ✅ |
| 后台：卦爻编辑 / 模板配置 / 字库 / 释义库 / 禁用语审核 / 数据看板 / 配置 | `/api/admin/*` + H5 Admin.vue | ✅ |

## 6. 接口（需求文档第 8 节）

全部 8 个核心接口 + 扩展接口见 `docs/ARCHITECTURE.md` 第 5 节，统一在 `server/src/routes/api.js` 实现。状态：✅

## 7. 验证记录

- 算法单测 `node --test server/test/*.test.js`：13/13 通过（铜钱六种组合、八宫世应、六神、旬空、节气边界、真太阳时、四柱、七层字数与确定性、合规过滤）。
- H5 `npm run build`：39 模块，0 错，产物 162.76 kB JS / 6.28 kB CSS。
- 小程序：7 页 JS 语法 + JSON + 页面文件完整性校验通过。
- API 全链路冒烟：九模块 + 七层解读 + 64 卦文库 + 历史 + 后台 + 隐私，全部返回 ok。
- 真实浏览器联调：Vite dev + API 代理，六爻时间起卦 → 本卦/变卦 → 七层解读渲染成功，console 零错误。
- 全局禁用语抽检：72 对象 / 98561 字，0 命中。
