# 周易易学线上工具

> **定位声明**：本产品是传统文化与民俗知识的学习、查阅工具，不做算命、改运、断吉凶、预测祸福。各页首屏固定免责说明，全部解读按"传统说法参考"表述。

依据《周易易学线上工具产品需求文档 V1.0》从零搭建。目标是用一个入口覆盖九类常用传统文化测算，统一算法口径与解读结构，结果可保存、可导出长图、可分享。

## 技术栈

| 层 | 选型 | 说明 |
|---|---|---|
| 排盘计算服务 | Node.js 纯函数（ESM，零外部运行依赖） | 确定性、可单测，H5 与小程序共用 |
| HTTP API | Node.js `node:http` | 覆盖需求文档第 8 节全部接口 + 历史 + 后台 |
| 数据存储 | JSON 文件（可平滑替换 SQLite） | 内容库为代码内建数据源，运行态数据落 `server/data/` |
| H5 前端 | Vue 3 + Vite | 移动端优先（375–430px），PC 宽屏重排 |
| 微信小程序 | 原生小程序（WXML/WXSS/JS） | 复用同一套 Node 排盘 API |

## 目录结构

```
divination/
├── 周易易学线上工具产品需求文档.docx   # 需求原文
├── docs/                              # 架构方案 / 开发计划 / 任务清单
├── server/                            # 排盘引擎 + 内容库 + HTTP API + 后台
│   ├── src/data/                      # 内容库（64卦、384爻辞、纳甲、字库、释义库…）
│   ├── src/engine/                    # 九模块纯函数排盘 + 七层解读
│   ├── src/compliance/                # 禁用语过滤、三档表述、免责声明
│   ├── src/routes/                    # HTTP 接口
│   ├── src/store/                     # 历史记录 / 配置持久化
│   └── test/                          # 算法单测与合规校验
├── h5/                                # Vue3 + Vite 前端
└── miniapp/                           # 微信原生小程序
```

## 快速启动

```bash
# 1. 启动排盘与 API 服务（默认 3000 端口）
node server/src/app.js

# 2. 运行算法单测与合规校验
node --test server/test/*.test.js

# 3. 启动 H5 开发服务
cd h5 && npm install && npm run dev
```

小程序用微信开发者工具导入 `miniapp/` 目录，开发期把请求地址指向本机 API（见 `miniapp/utils/request.js`）。

## 宝塔一键部署（Linux）

前置条件：宝塔已安装 nginx、Node.js ≥ 18（软件商店 → Node.js 版本管理器）。

把仓库放到目标目录（例如 `/www/wwwroot/divination.microeco.net/`），在宝塔终端执行一条命令：

```bash
cd /www/wwwroot/divination.microeco.net && bash deploy/install.sh
```

脚本自带环境预检与自动避让，不会破坏服务器上其它项目：

- 自动寻找 Node ≥ 18（宝塔 Node 管理器 / nvm / 常见安装路径），端口被占用时自动从 3000 顺延挑空闲端口，PM2 进程名与 nginx 配置标记均按域名隔离；
- 改 nginx 前备份并在 `nginx -t` 失败时自动回滚；检测到其它项目的 `/api/` 反代或 `index.html` 会中止并提示，不静默覆盖；
- 前端构建失败且有仓库自带 `dist` 时自动回落。

先只读预检（不修改任何文件）：`bash deploy/install.sh --check`。确认无误后执行安装；重复执行即为更新，不会覆盖 `data/` 与已有站点配置。

也可从空目录按仓库地址安装：`REPO_URL=<仓库地址> bash deploy/install.sh`；自定义端口用 `API_PORT=3000`。部署后首次在登录页注册即自动成为管理员，进入 `#/admin` 配置公众号与快捷登录；启用微信登录需申请 SSL 并在公众号后台配置网页授权域名。

## 广告位接入

多类型广告适配层见 `h5/src/utils/adReward.js`（H5）与 `miniapp/utils/ad.js`（小程序流量主）。支持 `rewarded`（激励视频）、`banner`（横幅）、`interstitial`（插屏）、`feed`（信息流／原生模板）四类。**仅激励视频完整观看可解锁「进阶注解包」文化内容；排盘结果、三档参考分与签等始终免费，任何广告类型都不得作为其解锁条件。**

- **H5 广告联盟**：在页面加载前注入 `window.divinationAdAdapter`（`supportedTypes`、`showRewarded()`、`mountBanner(el, opts)`、`mountFeed(el, opts)`、`showInterstitial()`），也可仅注入旧接口 `window.rewardAdProvider = () => Promise<boolean>`。广告位 ID 通过 `window.divinationAdConfig = { units: { banner, feed, interstitial } }` 传入，源码零写死凭据。未注入时自动展示内置文化短片，不阻塞功能。
- **小程序流量主**：在小程序管理后台创建广告位后，把 ID 写入本地缓存 `divination_ad_units`（`{ rewarded, banner, feed, interstitial }`）；`rewarded` 走 `wx.createRewardedVideoAd`（仅 `res.isEnded` 发放权益），`banner`/`feed` 由 `miniapp/pages/liuyao/liuyao.wxml` 的 `<ad>` / `<ad-custom>` 声明式渲染，未配置则不占位。

## 合规红线（开发与运营共同约束）

1. 每个结果页首屏固定一行：**"本工具为传统文化与民俗知识学习用途，无预测效力，请勿迷信"**。
2. 解读统一以"传统命理认为…""民间相术中记为…""卦象显示…"开头，不写祈使式断言。
3. 健康内容只给作息、体检提醒，异常一律建议就医。
4. 分数统一三档（偏吉／偏中／偏弱），标注"传统学说参考分"。
5. 生成文案过禁用语表（必凶、必破财、克夫、短命、改运、化解、开光、消灾、转运、招财符），命中即替换，抽检命中数为 0 才允许发布。
6. 首页、结果页、海报三处免责声明缺一不可。

## 版本规划

| 版本 | 范围 |
|---|---|
| V1.0 | H5 + 微信小程序；六爻全流程、七层解卦（64 卦基础库）、梅花、六十四卦文库、干支日历、历史记录 |
| V1.1 | 八字排盘（含大运流年）、起名、姓名分析、号码测评、星座配对、生肖流年、痣相点选版 |
| V1.2 | 384 条爻辞补齐与模板多套配置、后台内容与禁用语管理、进阶注解包、合盘、星座进阶 |
| V1.3 | 奇门、小六壬扩展，抖音小程序渠道适配 |

> 本仓库当前已把九模块计算引擎、内容库、七层解读与合规过滤一并落地，前端页面按版本优先级逐批完善。详细拆分见 `docs/TASK_BREAKDOWN.md`。
