<template>
  <div class="page page-admin">
    <div class="page-title">后台管理</div>
    <div class="row" style="margin-bottom:12px">
      <button v-for="t in tabs" :key="t.k" class="chip" :class="{ active: tab === t.k }" @click="tab = t.k; loadTab(t.k)">{{ t.l }}</button>
    </div>

    <!-- 数据看板 -->
    <template v-if="tab === 'overview'">
      <div class="card">
        <div class="section-title" style="margin-top:0">核心指标</div>
        <div class="grid-menu" style="grid-template-columns:repeat(2,1fr)">
          <div class="menu-item"><span class="nm">{{ overview.visits || 0 }}</span><span class="ds">累计访问量</span></div>
          <div class="menu-item"><span class="nm">{{ overview.shareRate || 0 }}%</span><span class="ds">海报/分享率</span></div>
        </div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">各模块使用频次</div>
        <div v-for="(v, k) in overview.moduleCounts || {}" :key="k" class="yao-row"><b style="flex:1">{{ k }}</b><span>{{ v }}</span></div>
        <div v-if="!Object.keys(overview.moduleCounts || {}).length" class="muted">暂无数据</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">禁用语命中记录</div>
        <div class="muted">命中总数：{{ overview.banwordHitCount || 0 }}（发布前抽检命中数须为 0）</div>
        <div v-for="(h, i) in overview.recentBanwordHits || []" :key="i" class="muted" style="font-size:12px">{{ h.at }} {{ h.word || '命中 ' + h.count + ' 次' }}</div>
      </div>
    </template>

    <!-- 内容编辑器 -->
    <template v-else-if="tab === 'content'">
      <div class="card">
        <div class="field"><label>内容类型</label><BottomSelect v-model="contentForm.kind" label="内容类型" :options="[{value:'hexagrams',label:'卦辞文稿'},{value:'yaos',label:'爻辞文稿'},{value:'templates',label:'措辞模板'}]" /></div>
        <div class="field"><label>条目键（如卦序 1、爻 1-1、L2）</label><input v-model="contentForm.key" class="input" placeholder="如 1 / 1-1 / L2" /></div>
        <div class="field"><label>文稿内容</label><textarea v-model="contentForm.text" class="textarea" style="min-height:100px"></textarea></div>
        <button class="btn primary block" @click="saveContent">保存草稿并留痕</button>
        <div class="tip">支持按卦、按爻逐条录入与校对，保存即记录版本留痕。</div>
      </div>
      <div class="card"><div class="section-title" style="margin-top:0">版本留痕（最近 {{ contentData.versions?.length || 0 }} 条）</div>
        <div v-for="(v, i) in (contentData.versions || []).slice().reverse().slice(0,10)" :key="i" class="muted" style="font-size:12px">{{ v.at.slice(0,19).replace('T',' ') }} · {{ v.kind }} · {{ v.key }} · {{ v.length }}字</div>
      </div>
    </template>

    <!-- 禁用语审核 -->
    <template v-else-if="tab === 'banwords'">
      <div class="card">
        <div class="section-title" style="margin-top:0">内置禁用语表（{{ banwords.builtin?.length || 0 }} 条）</div>
        <div class="row"><span v-for="b in banwords.builtin || []" :key="b.word" class="tag weak">{{ b.word }} → {{ b.replacement }}</span></div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">自定义追加词表（逗号分隔）</div>
        <textarea v-model="extraBanwords" class="textarea"></textarea>
        <div class="row" style="margin-top:8px">
          <button class="btn primary" @click="saveBanwords">保存词表</button>
          <button class="btn" @click="checkSample">抽检示例文案</button>
        </div>
        <div v-if="checkResult" class="tip">{{ checkResult }}</div>
      </div>
    </template>

    <!-- 配置管理 -->
    <template v-else-if="tab === 'config'">
      <div class="card">
        <div class="section-title" style="margin-top:0">呈现管理</div>
        <div class="field"><label>语言管理（简繁）</label><div class="row">
          <button v-for="o in LANG_OPTIONS" :key="o.value" class="chip" :class="{ active: cfg.uiLanguage === o.value }" @click="cfg.uiLanguage = o.value">{{ o.label }}</button>
        </div></div>
        <div class="field"><label>字体管理</label>
          <BottomSelect v-model="cfg.uiFont" label="字体管理" :options="FONT_OPTIONS" />
        </div>
        <div class="field"><label>配色方案</label><div class="row">
          <button v-for="o in COLOR_THEME_OPTIONS" :key="o.value" class="chip" :class="{ active: cfg.colorTheme === o.value }" @click="cfg.colorTheme = o.value">{{ o.label }}</button>
        </div></div>
        <div class="field"><label>PC 布局风格</label><div class="row">
          <button v-for="o in LAYOUT_OPTIONS" :key="o.value" class="chip" :class="{ active: cfg.uiLayout === o.value }" @click="cfg.uiLayout = o.value">{{ o.label }}</button>
        </div></div>
        <div class="field"><label>复古呈现</label><div class="row">
          <button class="chip" :class="{ active: cfg.retroEnabled }" @click="cfg.retroEnabled = true">开启</button>
          <button class="chip" :class="{ active: !cfg.retroEnabled }" @click="cfg.retroEnabled = false">关闭</button>
        </div></div>
        <div class="pres-preview" data-notrad :data-font="cfg.uiFont" :data-color-theme="cfg.colorTheme" :data-layout="cfg.uiLayout" :class="{ 'retro-preview': cfg.retroEnabled }">
          <div class="pres-preview-title">{{ previewTitle }}</div>
          <div class="card" style="margin:0;padding:10px">
            <div class="page-title" style="margin:0 0 6px;font-size:16px">六爻算尽天下事</div>
            <div class="muted" style="font-size:12px">{{ previewText }}</div>
          </div>
        </div>
        <div class="tip">保存后立即生效，作用于网页端；小程序沿用原生呈现。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">基础配置</div>
        <div class="field"><label>免费额度</label><input v-model.number="cfg.freeQuota" type="number" class="input" /></div>
        <div class="field"><label>渠道标识</label><input v-model="cfg.channel" class="input" /></div>
        <div class="field"><label>免责文案版本</label><input v-model="cfg.disclaimerVersion" class="input" /></div>
        <div class="field"><label>免责文案</label><textarea v-model="cfg.disclaimer" class="textarea"></textarea></div>
        <div class="field"><label>进阶内容开关</label><div class="row">
          <button class="chip" :class="{ active: cfg.advancedEnabled }" @click="cfg.advancedEnabled = true">开启</button>
          <button class="chip" :class="{ active: !cfg.advancedEnabled }" @click="cfg.advancedEnabled = false">关闭</button>
        </div></div>
        <button class="btn primary block" @click="saveConfig">保存配置</button>
      </div>
    </template>
    <!-- 站点管理 -->
    <template v-else-if="tab === 'site'">
      <div class="card">
        <div class="section-title" style="margin-top:0">站点品牌</div>
        <div class="field"><label>站点名称</label><input v-model="siteForm.siteName" class="input" maxlength="40" placeholder="周易易学工具" /></div>
        <div class="field"><label>站点副标语</label><input v-model="siteForm.siteSubtitle" class="input" maxlength="80" /></div>
        <div class="field"><label>站点印章字（1 字）</label><input v-model="siteForm.siteSeal" class="input" maxlength="2" /></div>
        <button class="btn primary block" :disabled="savingSite" @click="saveSite">{{ savingSite ? '保存中…' : '保存站点设置' }}</button>
        <div class="tip">保存后 H5 顶栏、PC 桌面壳品牌位、站点图标与页面标题即时更新；小程序沿用原生呈现。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">SEO 优化</div>
        <div class="field"><label>默认标题（首页）</label><input v-model="siteForm.seoTitle" class="input" maxlength="120" /></div>
        <div class="field"><label>站点描述</label><textarea v-model="siteForm.seoDescription" class="textarea" maxlength="300"></textarea></div>
        <div class="field"><label>关键词（逗号分隔）</label><input v-model="siteForm.seoKeywords" class="input" maxlength="300" /></div>
        <div class="field"><label>抓取规则</label><BottomSelect v-model="siteForm.seoRobots" label="抓取规则" :options="ROBOTS_OPTIONS" /></div>
        <div class="field"><label>自定义规范链接（留空自动取当前访问域名）</label><input v-model="siteForm.seoCanonical" class="input" placeholder="https://…" /></div>
        <div class="field"><label>分享封面图 URL（留空用内置玄门封面）</label><input v-model="siteForm.seoOgImage" class="input" placeholder="https://…/og.png" /></div>
        <div class="field"><label>结构化数据（JSON-LD）</label><div class="row">
          <button class="chip" :class="{ active: siteForm.seoJsonLd }" @click="siteForm.seoJsonLd = true">开启</button>
          <button class="chip" :class="{ active: !siteForm.seoJsonLd }" @click="siteForm.seoJsonLd = false">关闭</button>
        </div></div>
        <button class="btn primary block" :disabled="savingSite" @click="saveSite">{{ savingSite ? '保存中…' : '保存 SEO 设置' }}</button>
        <div class="tip">域名绝不写死：未填自定义规范链接时，canonical、og:url、分享封面与结构化数据中的网址均按当前访问域名推导；后台与登录页自动 noindex。分享卡片标题、描述、封面图随当前页面更新，微信内接入公众号参数后自动定制好友与朋友圈卡片；结构化数据输出 Organization、WebSite、WebPage、BreadcrumbList。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">收录预览</div>
        <div class="muted" style="font-size:12px;line-height:1.8">
          <div>标题：{{ seoPreview.title }}</div>
          <div>描述：{{ seoPreview.description }}</div>
          <div>规范链接：{{ seoPreview.canonical || '—（按当前访问域名）' }}</div>
          <div>分享封面：{{ seoPreview.image }}</div>
          <div>抓取：{{ seoPreview.robots }} · 结构化数据：{{ siteForm.seoJsonLd ? '已开启' : '已关闭' }}</div>
        </div>
        <div class="seo-preview-title">JSON-LD 结构化数据预览</div>
        <textarea class="textarea" style="min-height:150px;font-size:11px" readonly :value="seoPreview.jsonLd"></textarea>
      </div>
    </template>
    <!-- 微信公众号 -->
    <template v-else-if="tab === 'wechat'">
      <div class="card">
        <div class="section-title" style="margin-top:0">微信公众号参数</div>
        <div class="field"><label>启用微信登录</label><div class="row">
          <button class="chip" :class="{ active: wxForm.wxLoginEnabled }" @click="wxForm.wxLoginEnabled = true">开启</button>
          <button class="chip" :class="{ active: !wxForm.wxLoginEnabled }" @click="wxForm.wxLoginEnabled = false">关闭</button>
        </div></div>
        <div class="field"><label>AppID</label><input v-model="wxForm.wxAppId" class="input" placeholder="wx 开头的公众号 AppID" /></div>
        <div class="field"><label>AppSecret</label><input v-model="wxForm.wxAppSecret" class="input" type="password" autocomplete="new-password" :placeholder="wxSecretPlaceholder" /></div>
        <div class="field"><label>授权回调路径</label><input v-model="wxForm.wxCallbackPath" class="input" placeholder="/api/auth/wechat/callback" /></div>
        <div class="field"><label>授权作用域</label><div class="row">
          <button class="chip" :class="{ active: wxForm.wxScope === 'snsapi_userinfo' }" @click="wxForm.wxScope = 'snsapi_userinfo'">获取昵称（snsapi_userinfo）</button>
          <button class="chip" :class="{ active: wxForm.wxScope === 'snsapi_base' }" @click="wxForm.wxScope = 'snsapi_base'">静默授权（snsapi_base）</button>
        </div></div>
        <div class="field"><label>微信内自动登录</label><div class="row">
          <button class="chip" :class="{ active: wxForm.wxAutoLogin }" @click="wxForm.wxAutoLogin = true">开启</button>
          <button class="chip" :class="{ active: !wxForm.wxAutoLogin }" @click="wxForm.wxAutoLogin = false">关闭</button>
        </div></div>
        <div class="field"><label>浏览器扫码登录</label><div class="row">
          <button class="chip" :class="{ active: wxForm.wxQrLogin }" @click="wxForm.wxQrLogin = true">开启</button>
          <button class="chip" :class="{ active: !wxForm.wxQrLogin }" @click="wxForm.wxQrLogin = false">关闭</button>
        </div></div>
        <div class="row" style="margin-top:10px;gap:8px">
          <button class="btn primary" :disabled="savingWx" @click="saveWxConfig">{{ savingWx ? '保存中…' : '保存公众号配置' }}</button>
          <button v-if="wxStatus.appSecretSet" class="btn ghost" :disabled="savingWx" @click="clearWxSecret">清除 AppSecret</button>
        </div>
        <div class="tip">回调地址由当前站点域名自动推导：{{ wxStatus.callbackUrl || '—' }}。请在微信公众平台配置网页授权域名为当前站点域名，并将服务器 IP 加入白名单；AppSecret 仅写入保存，不回显明文。微信内自动登录使用 snsapi_base 静默授权，不弹确认页，主动退出后不再自动登录；浏览器扫码登录通过公众号 OAuth 一次性票据完成，无需微信开放平台网站应用。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">当前状态</div>
        <div class="muted">登录开关：{{ wxStatus.enabled ? '已开启' : '未开启' }} · 参数就绪：{{ wxStatus.ready ? '是' : '否' }}</div>
        <div class="muted">AppID：{{ wxStatus.appId || '未配置' }} · AppSecret：{{ wxStatus.appSecretSet ? '已配置（指纹 ' + wxStatus.appSecretFingerprint + '）' : '未配置' }}</div>
        <div class="muted">回调路径：{{ wxStatus.callbackPath }} · 授权作用域：{{ wxStatus.scope }} · 微信内自动登录：{{ wxStatus.autoLoginEnabled ? '已开启' : '未开启' }} · 浏览器扫码登录：{{ wxStatus.qrLoginEnabled ? '已开启' : '未开启' }}</div>
        <div class="muted" style="margin-top:6px">分享卡片签名：{{ wxShareSign.enabled ? '已就绪（微信内按标题/描述/封面定制）' : '未就绪' }}<span v-if="wxShareSign.reason"> · {{ wxShareSign.reason }}</span></div>
        <div class="tip">微信分享卡片由公众号 JS-SDK 定制，不读取网页 OG 标签；需在微信公众平台把当前域名加入「JS 接口安全域名」，否则微信里分享只会显示一条裸网址。签名按当前页面地址实时生成，失败时自动回落默认分享。</div>
      </div>
    </template>
    <!-- 本地快捷登录 -->
    <template v-else-if="tab === 'login'">
      <div class="card">
        <div class="section-title" style="margin-top:0">本地手机号 / 邮箱验证码登录</div>
        <div class="field"><label>启用本地验证码登录</label><div class="row">
          <button class="chip" :class="{ active: loginForm.localLoginEnabled }" @click="loginForm.localLoginEnabled = true">开启</button>
          <button class="chip" :class="{ active: !loginForm.localLoginEnabled }" @click="loginForm.localLoginEnabled = false">关闭</button>
        </div></div>
        <div class="field"><label>手机号登录</label><div class="row">
          <button class="chip" :class="{ active: loginForm.localPhoneEnabled }" @click="loginForm.localPhoneEnabled = true">开启</button>
          <button class="chip" :class="{ active: !loginForm.localPhoneEnabled }" @click="loginForm.localPhoneEnabled = false">关闭</button>
        </div></div>
        <div class="field"><label>邮箱登录</label><div class="row">
          <button class="chip" :class="{ active: loginForm.localEmailEnabled }" @click="loginForm.localEmailEnabled = true">开启</button>
          <button class="chip" :class="{ active: !loginForm.localEmailEnabled }" @click="loginForm.localEmailEnabled = false">关闭</button>
        </div></div>
        <div class="field"><label>验证码下发方式</label><div class="row">
          <button class="chip" :class="{ active: loginForm.localCodeMode === 'local' }" @click="loginForm.localCodeMode = 'local'">本地验证码（页面回显）</button>
          <button class="chip" :class="{ active: loginForm.localCodeMode === 'gateway' }" @click="loginForm.localCodeMode = 'gateway'">短信 / 邮件网关</button>
        </div></div>
        <button class="btn primary block" :disabled="savingLogin" @click="saveLoginConfig">{{ savingLogin ? '保存中…' : '保存快捷登录与网关配置' }}</button>
        <div class="tip">本地验证码模式无需短信或邮件服务，验证码在登录页回显，适合本地与个人部署；网关模式按手机号或邮箱自动选择下方短信 / 邮件通道，验证码不回显。验证码 5 分钟内有效、一次一用，账号与会话与其他登录方式共用。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">邮件 SMTP 网关</div>
        <div class="field"><label>SMTP 服务器</label><input v-model="loginForm.smtpHost" class="input" placeholder="如 smtp.qq.com / smtp.exmail.qq.com" /></div>
        <div class="field"><label>端口与加密</label><div class="row">
          <input v-model.number="loginForm.smtpPort" class="input" style="width:110px" type="number" min="1" max="65535" />
          <button class="chip" :class="{ active: loginForm.smtpSecure }" @click="loginForm.smtpSecure = true">SSL / TLS（465）</button>
          <button class="chip" :class="{ active: !loginForm.smtpSecure }" @click="loginForm.smtpSecure = false">STARTTLS（587）</button>
        </div></div>
        <div class="field"><label>发件账号</label><input v-model="loginForm.smtpUser" class="input" placeholder="SMTP 登录用户名" /></div>
        <div class="field"><label>密码 / 授权码</label><input v-model="loginForm.smtpPass" class="input" type="password" autocomplete="new-password" :placeholder="smtpPassPlaceholder" /></div>
        <div class="field"><label>发件人地址</label><input v-model="loginForm.smtpFrom" class="input" placeholder="如 no-reply@example.com" /></div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn primary" :disabled="savingLogin" @click="saveLoginConfig">{{ savingLogin ? '保存中…' : '保存网关配置' }}</button>
          <button v-if="loginStatus.smtpPassSet" class="btn ghost" :disabled="savingLogin" @click="clearLoginSecret('smtpPass')">清除邮件密码</button>
        </div>
        <div class="tip">邮件密码 / 授权码仅写入保存、绝不回显明文，留空或掩码保持原值，填入新值即覆盖；主题与正文自动带站点名称与 5 分钟有效提示。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">短信 HTTP 网关</div>
        <div class="field"><label>接口地址</label><input v-model="loginForm.smsEndpoint" class="input" placeholder="https://sms.example.com/send?sign={sign}" /></div>
        <div class="field"><label>请求方式</label><div class="row">
          <button class="chip" :class="{ active: loginForm.smsMethod === 'POST' }" @click="loginForm.smsMethod = 'POST'">POST（JSON）</button>
          <button class="chip" :class="{ active: loginForm.smsMethod === 'GET' }" @click="loginForm.smsMethod = 'GET'">GET</button>
        </div></div>
        <div class="field"><label>AppKey</label><input v-model="loginForm.smsAppKey" class="input" placeholder="网关应用标识" /></div>
        <div class="field"><label>AppSecret</label><input v-model="loginForm.smsAppSecret" class="input" type="password" autocomplete="new-password" :placeholder="smsSecretPlaceholder" /></div>
        <div class="field"><label>短信签名</label><input v-model="loginForm.smsSignName" class="input" placeholder="如 周易易学" /></div>
        <div class="field"><label>短信模板编号</label><input v-model="loginForm.smsTemplateCode" class="input" placeholder="如 SMS_000001" /></div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn primary" :disabled="savingLogin" @click="saveLoginConfig">{{ savingLogin ? '保存中…' : '保存短信配置' }}</button>
          <button v-if="loginStatus.smsAppSecretSet" class="btn ghost" :disabled="savingLogin" @click="clearLoginSecret('smsAppSecret')">清除 AppSecret</button>
        </div>
        <div class="tip">适配通用 REST 短信接口：请求体携带 appkey、appsecret、phone、code、sign、template；接口地址支持 {code}、{phone}、{sign}、{template} 占位符，成功响应为 HTTP 2xx 且 code 为 0/200/ok/success（或 success=true）。AppSecret 只写不读。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">防浪费限频（按手机号 / 邮箱）</div>
        <div class="field"><label>同号码冷却秒数（0 = 不限）</label><input v-model.number="loginForm.smsRateWindowSec" class="input" type="number" min="0" max="86400" /></div>
        <div class="field"><label>同号码每日上限（0 = 不限）</label><input v-model.number="loginForm.smsRateDailyMax" class="input" type="number" min="0" max="1000" /></div>
        <button class="btn primary" :disabled="savingLogin" @click="saveLoginConfig">{{ savingLogin ? '保存中…' : '保存限频设置' }}</button>
        <div class="tip">按目标号码独立计数，避免共享 IP 误伤；仅在实际发送成功后占用配额，上游短信商或 SMTP 报错不消耗用户今日额度。上游天级流控 / 频繁请求自动转译为可操作提示。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">当前登录方式</div>
        <div class="muted">账号密码：始终可用 · 微信公众号：{{ wxStatus.enabled ? '已开启' : '未开启' }} · 手机号：{{ loginStatus.localLoginEnabled && loginStatus.localPhoneEnabled ? '已开启' : '未开启' }} · 邮箱：{{ loginStatus.localLoginEnabled && loginStatus.localEmailEnabled ? '已开启' : '未开启' }}</div>
        <div class="muted">验证码下发：{{ loginStatus.localCodeMode === 'gateway' ? '短信 / 邮件网关' : '本地验证码（页面回显）' }} · 邮件网关：{{ loginStatus.smtpConfigured ? '已配置' : '未配置' }} · 短信网关：{{ loginStatus.smsConfigured ? '已配置' : '未配置' }}</div>
        <div class="muted">限频：同号码 {{ loginStatus.smsRateWindowSec }} 秒 1 次，每日上限 {{ loginStatus.smsRateDailyMax }} 次</div>
      </div>
    </template>
    <!-- 自动更新 -->
    <template v-else-if="tab === 'update'">
      <div class="card">
        <div class="section-title" style="margin-top:0">版本与检测</div>
        <template v-if="isGitDeploy">
          <div class="row" style="justify-content:space-between;align-items:center">
            <b>线上版本状态</b>
            <span v-if="updateCheck.upToDate === true" style="color:var(--ok);font-size:12px;font-weight:600">✅ 已是最新版本</span>
            <span v-else-if="updateCheck.upToDate === false" style="color:#b46a12;font-size:12px;font-weight:600">⬆️ 有新版本可升级</span>
            <span v-else-if="updateCheck.current" class="muted" style="font-size:12px">未能核对远程</span>
          </div>
          <div class="muted" style="font-size:12px;line-height:1.9;margin-top:8px">
            <div>当前：<code>{{ updateCheck.current?.hash || '—' }}</code> {{ updateCheck.current?.subject || '' }} · V{{ versionInfo.version || '1.0.0' }}</div>
            <div>时间：{{ fmtDeployTime(updateCheck.current?.time) }}</div>
            <template v-if="updateCheck.remote">
              <div>最新：<code>{{ updateCheck.remote.hash }}</code> {{ updateCheck.remote.subject }}</div>
              <div>发布：{{ fmtDeployTime(updateCheck.remote.time) }}</div>
            </template>
            <div v-if="updateCheck.fetchErr" style="color:#b43b2c">⚠️ 远程检查失败：{{ updateCheck.fetchErr }}</div>
          </div>
          <div v-if="checkingUpd || updating" style="margin-top:10px">
            <div class="upd-bar"><div class="upd-bar-in" :style="{ width: (checkingUpd ? 20 : updateState.percent) + '%' }"></div></div>
            <div class="muted" style="font-size:12px;margin-top:4px">{{ checkingUpd ? '正在核对远端提交…' : updateState.message }}</div>
          </div>
          <div class="row" style="margin-top:10px;gap:8px;align-items:center">
            <button class="btn primary" :disabled="checkingUpd || updating" @click="detectUpdate">{{ checkingUpd ? '检测中…' : '🔍 检测更新' }}</button>
            <button class="btn" :disabled="updating || !updateCheck.hasUpdate" @click="applyUpdate">{{ updating ? '升级中…' : '立即自动更新' }}</button>
            <span v-if="updateCheck.hasUpdate && !updating" style="font-size:12px;color:#b46a12">发现新版本——重新点「检测更新」可再次核对</span>
            <span v-else-if="!updateCheck.checkedAt && !checkingUpd" class="muted" style="font-size:12px">点「检测更新」手动核对远端提交</span>
          </div>
          <div class="muted" style="font-size:12px;margin-top:8px">
            更新源：Git 仓库{{ updateCheck.repo || versionInfo.repo ? '（' + (updateCheck.repo || versionInfo.repo) + '）' : '' }} · 分支 {{ updateCheck.branch || 'main' }} · 进程 {{ versionInfo.runtime?.pm2Name || 'divination-api' }}:{{ versionInfo.runtime?.apiPort || 3000 }}
            <template v-if="deploySync.enabled"> · 自动上线已开启（每 {{ deploySync.intervalMinutes }} 分钟），有新版本通常无需手动点</template>
          </div>
          <div v-if="updateCheck.checkedAt" class="muted" style="font-size:12px;margin-top:4px">最近检测：{{ fmtDeployTime(Date.parse(updateCheck.checkedAt)) }}</div>
          <div class="tip">{{ updateHint }}</div>
        </template>
        <template v-else>
          <div class="upd-versions">
            <div><span class="muted">当前版本</span><b>V{{ versionInfo.version || '1.0.0' }}</b></div>
            <div><span class="muted">最新版本</span><b :class="{ newer: updateCheck.hasUpdate }">{{ latestLabel }}</b></div>
          </div>
          <div class="muted" style="font-size:12px">更新源：{{ sourceLabel }} · 更新文件 {{ updateCheck.files?.length || 0 }} 个</div>
          <div v-if="updateCheck.message" class="tip" style="margin-top:8px" :class="{ warn: updateCheck.noSource || updateCheck.reachable === false }">{{ updateCheck.message }}</div>
          <div v-if="updateCheck.releaseNotes" class="tip" style="margin-top:8px">更新说明：{{ updateCheck.releaseNotes }}</div>
          <div v-if="updateCheck.checkedAt" class="muted" style="font-size:12px;margin-top:6px">最近检测：{{ fmtDeployTime(Date.parse(updateCheck.checkedAt)) }}</div>
          <div class="row" style="margin-top:10px;gap:8px">
            <button class="btn primary" :disabled="checkingUpd" @click="detectUpdate">{{ checkingUpd ? '检测中…' : '检测版本号' }}</button>
            <button class="btn" :disabled="updating || !updateCheck.hasUpdate" @click="applyUpdate">{{ updating ? '执行中…' : '立即自动更新' }}</button>
          </div>
          <div class="tip">{{ updateHint }}</div>
        </template>
      </div>
      <div class="card" v-if="!isGitDeploy && updateState.status !== 'idle'">
        <div class="section-title" style="margin-top:0">更新进度</div>
        <div class="upd-bar"><div class="upd-bar-in" :style="{ width: updateState.percent + '%' }"></div></div>
        <div class="row" style="justify-content:space-between;font-size:12px;margin-top:6px">
          <span>{{ updateState.message }}</span><b>{{ updateState.percent }}%</b>
        </div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">自动上线设置（Git 拉取）</div>
        <div class="muted" style="font-size:12px;line-height:1.7">推送到发布分支后，服务器计划任务按下面的间隔自动拉取、同步静态页面、按需安装依赖并重启；关闭后推送仍会进入仓库，但线上不再自动更新。</div>
        <div class="muted" style="font-size:12px;line-height:1.8;margin-top:8px">
          部署状态：静态页面 {{ (updateCheck.deploy?.static?.synced ?? versionInfo.staticDist?.synced) ? '已同步' : '待同步' }} ·
          自动上线脚本 {{ updateCheck.deploy?.deployScriptReady ? '已就绪' : '待准备' }} ·
          计划任务 {{ updateCheck.deploy?.cronInstalled ? '已注册' : '未注册' }}
        </div>
        <div class="row" style="margin-top:8px;gap:8px;align-items:center;flex-wrap:wrap">
          <button class="btn" :disabled="provisioning" @click="runProvision">{{ provisioning ? '接入中…' : '一键接入 / 同步部署' }}</button>
          <span class="muted" style="font-size:12px">同步静态页面、准备部署脚本与每分钟计划任务，全部在后台完成</span>
        </div>
        <div class="field"><label>自动上线</label><div class="row">
          <button class="chip" :class="{ active: deploySync.enabled }" @click="deploySync.enabled = true">开启</button>
          <button class="chip" :class="{ active: !deploySync.enabled }" @click="deploySync.enabled = false">关闭</button>
        </div></div>
        <div class="field"><label>检查间隔（分钟，1–1440）</label><input v-model.number="deploySync.intervalMinutes" class="input" type="number" min="1" max="1440" :disabled="!deploySync.enabled" /></div>
        <template v-if="!isGitDeploy">
          <div class="field"><label>远程版本清单 URL（留空使用本地 updates/）</label><input v-model="versionInfo.updateSourceUrl" class="input" placeholder="https://…/manifest.json" /></div>
        </template>
        <button class="btn primary block" :disabled="savingUpd" @click="saveUpdateConfig">{{ savingUpd ? '保存中…' : '💾 保存同步设置' }}</button>
      </div>
      <div class="card" v-if="versionInfo.history?.length">
        <div class="section-title" style="margin-top:0">更新历史</div>
        <div v-for="(h, i) in versionInfo.history" :key="i" class="muted" style="font-size:12px">{{ h.at.slice(0,19).replace('T',' ') }} · V{{ h.from }} → V{{ h.to }} · {{ h.files?.length || 0 }} 个文件</div>
      </div>
    </template>
    <!-- 自愈状态 -->
    <template v-else-if="tab === 'selfheal'">
      <div class="card">
        <div class="section-title" style="margin-top:0">运行态自愈</div>
        <div class="muted">累计修复 {{ serverHeal.repairs || 0 }} 次 · 数据文件 {{ (serverHeal.files || []).filter(f => f.exists).length }}/{{ (serverHeal.files || []).length }} 就绪</div>
        <div class="row" style="margin-top:10px">
          <button class="btn primary" :disabled="healing" @click="runHealAll">{{ healing ? '正在自检…' : '立即自检修复' }}</button>
        </div>
        <div v-if="serverHeal.recent?.length" class="heal-log">
          <div v-for="(h, i) in serverHeal.recent" :key="i" class="heal-row">{{ h.at.slice(0,19).replace('T',' ') }} · {{ h.file || 'process' }} · {{ h.action }}<span v-if="h.message" class="muted">（{{ h.message }}）</span></div>
        </div>
        <div v-else class="tip" style="margin-top:10px">配置文件结构正常，暂无待修复项。</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-top:0">网页端自愈</div>
        <div class="muted">捕获 {{ clientHeal.total || 0 }} 次 · 已恢复 {{ clientHeal.recovered || 0 }} 次 · 状态：{{ clientHeal.healthy ? '正常' : '存在待关注异常' }}</div>
        <div class="row" style="margin-top:10px">
          <button class="btn" @click="refreshHeal">刷新状态</button>
          <button class="btn ghost" @click="clearHeal">清空日志</button>
        </div>
        <div v-if="clientHeal.recent?.length" class="heal-log">
          <div v-for="(h, i) in clientHeal.recent" :key="i" class="heal-row">{{ h.at.slice(0,19).replace('T',' ') }} · {{ h.kind }} · {{ h.action }}<span class="muted">（{{ h.message }}）</span></div>
        </div>
      </div>
    </template>
    <div v-if="msg" class="tip ok" style="color:var(--ok)">{{ msg }}</div>
  </div>
</template>
<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { apiGet, apiPost } from '../utils/api.js';
import BottomSelect from '../components/BottomSelect.vue';
import { LANG_OPTIONS, FONT_OPTIONS, COLOR_THEME_OPTIONS, LAYOUT_OPTIONS, sanitizePresentation } from '../config/presentation.js';
import { applyPresentation } from '../utils/presentation.js';
import { toTraditional } from '../utils/trad.js';
import { runSelfHeal, selfHealStatus, clearHealLog } from '../utils/selfHeal.js';
import { healStorage } from '../utils/storage.js';
import { applySite } from '../utils/site.js';
import { DEFAULT_SITE, ROBOTS_OPTIONS, SEO_FIELDS, sanitizeSite, titleOf, descriptionOf, canonicalOf, robotsOf, structuredDataOf, shareImageOf } from '../config/site.js';
const tabs = [{k:'overview',l:'数据看板'},{k:'site',l:'站点管理'},{k:'content',l:'内容编辑器'},{k:'banwords',l:'禁用语审核'},{k:'config',l:'配置管理'},{k:'wechat',l:'微信公众号'},{k:'login',l:'快捷登录'},{k:'update',l:'自动更新'},{k:'selfheal',l:'自愈状态'}];
const tab = ref('overview'), msg = ref(''), healing = ref(false);
const overview = ref({}), contentData = ref({}), banwords = ref({}), checkResult = ref('');
const serverHeal = ref({}), clientHeal = ref({});
const versionInfo = ref({ version: '1.0.0', history: [], updateSourceUrl: '', mode: 'git' });
const deploySync = reactive({ enabled: true, intervalMinutes: 1 });
const updateCheck = ref({}), updateState = ref({ status: 'idle', percent: 0, message: '' });
const checkingUpd = ref(false), updating = ref(false), savingUpd = ref(false), provisioning = ref(false);
const wxStatus = ref({}), wxShareSign = ref({}), savingWx = ref(false);
const wxForm = reactive({ wxLoginEnabled: false, wxAppId: '', wxAppSecret: '', wxCallbackPath: '/api/auth/wechat/callback', wxScope: 'snsapi_userinfo', wxAutoLogin: false, wxQrLogin: true });
const loginStatus = ref({});
const savingLogin = ref(false);
const loginForm = reactive({
  localLoginEnabled: true, localPhoneEnabled: true, localEmailEnabled: true, localCodeMode: 'local',
  smtpHost: '', smtpPort: 465, smtpSecure: true, smtpUser: '', smtpPass: '', smtpFrom: '',
  smsEndpoint: '', smsMethod: 'POST', smsAppKey: '', smsAppSecret: '', smsSignName: '', smsTemplateCode: '',
  smsRateWindowSec: 60, smsRateDailyMax: 10,
});
let pollTimer = null;
const contentForm = reactive({ kind: 'hexagrams', key: '', text: '' });
const extraBanwords = ref('');
const cfg = reactive({ freeQuota: 10, channel: 'default', disclaimerVersion: 'v1', disclaimer: '', advancedEnabled: true, uiLanguage: 'simplified', uiFont: 'default', colorTheme: 'purple-vision', uiLayout: 'vision', retroEnabled: false });
const siteForm = reactive({ ...DEFAULT_SITE });
const savingSite = ref(false);
const seoPreview = computed(() => {
  const c = sanitizeSite(siteForm);
  const origin = typeof location !== 'undefined' ? location.origin : '';
  return {
    title: titleOf(c, '/'),
    description: descriptionOf(c, '/'),
    canonical: canonicalOf(c, origin, '/'),
    image: shareImageOf(c, origin, '/'),
    robots: robotsOf(c, '/'),
    jsonLd: JSON.stringify(structuredDataOf(c, '/', origin), null, 2),
  };
});
const previewTitle = computed(() => cfg.uiLanguage === 'traditional' ? toTraditional('呈现预览') : '呈现预览');
const latestLabel = computed(() => {
  if (updateCheck.value.latest) return 'V' + updateCheck.value.latest;
  return updateCheck.value.checkedAt ? '未检测到' : '待检测';
});
const sourceLabel = computed(() => {
  const s = updateCheck.value.source || versionInfo.value.mode;
  if (s === 'remote') return '远程版本清单';
  if (s === 'git') return 'Git 仓库' + (updateCheck.value.repo || versionInfo.value.repo ? '（' + (updateCheck.value.repo || versionInfo.value.repo) + '）' : '');
  if (s === 'local') return '本地 updates/ 发布目录';
  return '未配置发布源';
});
const isGitDeploy = computed(() => (updateCheck.value.source || versionInfo.value.mode) === 'git');
const fmtDeployTime = (t) => t ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : '—';
const updateHint = computed(() => {
  if (isGitDeploy.value) return '版本以线上 HEAD 与远端分支提交对比为准；点「立即自动更新」将拉取最新代码、按需安装依赖并重启服务。拉取失败会保留旧版本，不会中断站点。';
  if (updateCheck.value.noSource || updateCheck.value.reachable === false) return '请在下方填写远程版本清单 URL，或将发布包放入 updates/ 目录。';
  return '更新前自动备份现有文件，逐文件校验指纹，失败自动回滚；完成后刷新页面即可加载新版本。';
});
const previewText = computed(() => {
  const sample = '六爻算尽天下事，梅花化解天下苦 · 问道先问心，心诚方为正';
  return cfg.uiLanguage === 'traditional' ? toTraditional(sample) : sample;
});
const wxSecretPlaceholder = computed(() => wxStatus.value.appSecretSet
  ? `已保存（指纹 ${wxStatus.value.appSecretFingerprint || ''}），留空保持原值，填入新值即覆盖`
  : '首次填写 AppSecret，保存后不回显明文');
const smtpPassPlaceholder = computed(() => loginStatus.value.smtpPassSet
  ? `已保存（指纹 ${loginStatus.value.smtpPassFingerprint || ''}），留空保持原值，填入新值即覆盖`
  : '首次填写 SMTP 密码 / 授权码，保存后不回显明文');
const smsSecretPlaceholder = computed(() => loginStatus.value.smsAppSecretSet
  ? `已保存（指纹 ${loginStatus.value.smsAppSecretFingerprint || ''}），留空保持原值，填入新值即覆盖`
  : '首次填写 AppSecret，保存后不回显明文');
async function loadTab(k) {
  try {
    if (k === 'overview') overview.value = await apiGet('/api/admin/overview');
    if (k === 'site') Object.assign(siteForm, sanitizeSite(await apiGet('/api/meta/config')));
    if (k === 'content') contentData.value = await apiGet('/api/admin/content');
    if (k === 'banwords') { banwords.value = await apiGet('/api/admin/banwords'); extraBanwords.value = (banwords.value.extra || []).join(','); }
    if (k === 'config') Object.assign(cfg, sanitizePresentation(await apiGet('/api/meta/config')));
    if (k === 'wechat') await loadWxConfig();
    if (k === 'login') await loadLoginConfig();
    if (k === 'update') await loadUpdateInfo();
    if (k === 'selfheal') await refreshHeal();
  } catch (e) { msg.value = e.message; }
}
async function refreshHeal() {
  clientHeal.value = selfHealStatus();
  try { serverHeal.value = await apiGet('/api/meta/self-heal'); }
  catch (e) { msg.value = e.message; }
}
async function runHealAll() {
  if (healing.value) return;
  healing.value = true;
  try {
    const local = runSelfHeal();
    const cleaned = healStorage();
    const remote = await apiPost('/api/meta/self-heal');
    serverHeal.value = remote.status || remote;
    clientHeal.value = local.status;
    msg.value = `自检完成：网页端修复 ${local.repaired.length + cleaned.length} 项，服务端修复 ${remote.repaired?.length || 0} 项`;
  } catch (e) { msg.value = e.message; }
  finally { healing.value = false; }
}
function clearHeal() {
  clientHeal.value = clearHealLog();
  msg.value = '网页端自愈日志已清空';
}
async function loadWxConfig() {
  wxStatus.value = await apiGet('/api/meta/wechat');
  Object.assign(wxForm, {
    wxLoginEnabled: !!wxStatus.value.enabled,
    wxAppId: wxStatus.value.appId || '',
    wxAppSecret: '',
    wxCallbackPath: wxStatus.value.callbackPath || '/api/auth/wechat/callback',
    wxScope: wxStatus.value.scope || 'snsapi_userinfo',
    wxAutoLogin: !!wxStatus.value.autoLoginEnabled,
    wxQrLogin: wxStatus.value.qrLoginEnabled !== false,
  });
  try { wxShareSign.value = await apiGet('/api/meta/wx-share-sign?path=/'); }
  catch { wxShareSign.value = { enabled: false, reason: '签名接口暂不可用' }; }
}
async function saveWxConfig() {
  if (savingWx.value) return;
  savingWx.value = true;
  try {
    await apiPost('/api/admin/config', { ...wxForm });
    await loadWxConfig();
    msg.value = '公众号配置已保存，微信内自动登录与浏览器扫码登录按开关生效';
  } catch (e) { msg.value = e.message; }
  finally { savingWx.value = false; }
}
async function loadLoginConfig() {
  const r = await apiGet('/api/meta/login');
  loginStatus.value = r;
  Object.assign(loginForm, {
    localLoginEnabled: !!r.localLoginEnabled,
    localPhoneEnabled: !!r.localPhoneEnabled,
    localEmailEnabled: !!r.localEmailEnabled,
    localCodeMode: r.localCodeMode === 'gateway' ? 'gateway' : 'local',
    smtpHost: r.smtpHost || '',
    smtpPort: Number(r.smtpPort) || 465,
    smtpSecure: r.smtpSecure !== false,
    smtpUser: r.smtpUser || '',
    smtpPass: '',
    smtpFrom: r.smtpFrom || '',
    smsEndpoint: r.smsEndpoint || '',
    smsMethod: r.smsMethod === 'GET' ? 'GET' : 'POST',
    smsAppKey: r.smsAppKey || '',
    smsAppSecret: '',
    smsSignName: r.smsSignName || '',
    smsTemplateCode: r.smsTemplateCode || '',
    smsRateWindowSec: Number(r.smsRateWindowSec ?? 60),
    smsRateDailyMax: Number(r.smsRateDailyMax ?? 10),
  });
}
async function saveLoginConfig() {
  if (savingLogin.value) return;
  savingLogin.value = true;
  try {
    await apiPost('/api/admin/config', { ...loginForm });
    await loadLoginConfig();
    msg.value = '快捷登录与网关配置已保存，登录页即时生效';
  } catch (e) { msg.value = e.message; }
  finally { savingLogin.value = false; }
}
async function clearLoginSecret(field) {
  if (savingLogin.value) return;
  savingLogin.value = true;
  try {
    await apiPost('/api/admin/config', { [field]: '__CLEAR__' });
    await loadLoginConfig();
    msg.value = '密钥已清除';
  } catch (e) { msg.value = e.message; }
  finally { savingLogin.value = false; }
}
async function clearWxSecret() {
  if (savingWx.value) return;
  savingWx.value = true;
  try {
    await apiPost('/api/admin/config', { wxAppSecret: '__CLEAR__', wxAppSecretFingerprint: '' });
    await loadWxConfig();
    msg.value = 'AppSecret 已清除';
  } catch (e) { msg.value = e.message; }
  finally { savingWx.value = false; }
}
async function loadUpdateInfo() {
  versionInfo.value = await apiGet('/api/meta/version');
  const sync = versionInfo.value.deploySync || {};
  deploySync.enabled = sync.enabled !== false;
  deploySync.intervalMinutes = Math.min(1440, Math.max(1, Number(sync.intervalMinutes) || 1));
  updateState.value = await apiGet('/api/admin/update/status');
}
async function detectUpdate() {
  if (checkingUpd.value) return;
  checkingUpd.value = true;
  try { updateCheck.value = await apiPost('/api/admin/update/check'); }
  catch (e) { msg.value = e.message; }
  finally { checkingUpd.value = false; }
}
async function applyUpdate() {
  if (updating.value || !updateCheck.value.hasUpdate) return;
  updating.value = true;
  try {
    const r = await apiPost('/api/admin/update/apply');
    if (r.started) startPoll();
    else msg.value = '已启动更新';
  } catch (e) { updating.value = false; msg.value = e.message; }
}
async function runProvision() {
  if (provisioning.value) return;
  provisioning.value = true;
  try {
    const r = await apiPost('/api/admin/update/provision');
    msg.value = r.errors?.length
      ? `部署接入部分未成功：${r.errors.join('；')}`
      : '静态页面、部署脚本与计划任务已就绪，自动上线即时生效';
    await loadUpdateInfo();
  } catch (e) { msg.value = e.message; }
  finally { provisioning.value = false; }
}
function startPoll() {
  clearInterval(pollTimer);
  let retries = 0;
  pollTimer = setInterval(async () => {
    try {
      const s = await apiGet('/api/admin/update/status');
      retries = 0;
      updateState.value = s;
      if (s.status === 'done' || s.status === 'error') {
        clearInterval(pollTimer);
        pollTimer = null;
        updating.value = false;
        versionInfo.value = await apiGet('/api/meta/version');
        await detectUpdate();
        msg.value = s.status === 'done'
          ? `更新完成：V${s.from || ''} → V${s.to || ''}，正在加载新版本${s.restartRequired ? '（服务正在重启）' : ''}`
          : `更新失败：${s.error || '请稍后重试'}`;
        if (s.status === 'done') setTimeout(() => location.reload(), 1500);
      }
    } catch (e) {
      // 服务重启期间轮询会短暂失败，容错重试，避免误报更新失败
      retries += 1;
      if (retries >= 8) {
        clearInterval(pollTimer);
        pollTimer = null;
        updating.value = false;
        msg.value = `更新状态暂不可读：${e.message}`;
      }
    }
  }, 250);
}
async function saveUpdateConfig() {
  if (savingUpd.value) return;
  savingUpd.value = true;
  try {
    await apiPost('/api/admin/config', {
      deploySyncEnabled: !!deploySync.enabled,
      deploySyncIntervalMinutes: Math.min(1440, Math.max(1, Number(deploySync.intervalMinutes) || 1)),
      ...(isGitDeploy.value ? {} : { updateSourceUrl: versionInfo.value.updateSourceUrl || '' }),
    });
    versionInfo.value = await apiGet('/api/meta/version');
    msg.value = '同步设置已保存，服务器计划任务即时生效';
  } catch (e) { msg.value = e.message; }
  finally { savingUpd.value = false; }
}
onUnmounted(() => clearInterval(pollTimer));
onMounted(() => loadTab('overview'));
async function saveContent() {
  contentData.value = await apiPost('/api/admin/content', { ...contentForm });
  msg.value = '已保存并留痕';
}
async function saveBanwords() {
  await apiPost('/api/admin/banwords', { extraBanwords: extraBanwords.value.split(/[,，]/).map(s => s.trim()).filter(Boolean) });
  msg.value = '词表已保存';
}
async function checkSample() {
  const r = await apiPost('/api/liuyao/interpret', { lines: [1,1,1,1,1,1], moving: Array(6).fill(false), save: false });
  checkResult.value = `抽检七层解读：${r.banwordHits} 处禁用语命中，${r.wordCount} 字。`;
}
async function saveConfig() {
  const saved = await apiPost('/api/admin/config', { ...cfg });
  Object.assign(cfg, sanitizePresentation(saved));
  applyPresentation(saved);
  msg.value = '配置已保存，呈现已即时生效';
}
async function saveSite() {
  if (savingSite.value) return;
  savingSite.value = true;
  try {
    const patch = {};
    SEO_FIELDS.forEach(k => { patch[k] = siteForm[k]; });
    const saved = await apiPost('/api/admin/config', patch);
    Object.assign(siteForm, sanitizeSite(saved));
    applySite(saved);
    msg.value = '站点管理与 SEO 设置已保存，页面头部与品牌位即时生效';
  } catch (e) { msg.value = e.message; }
  finally { savingSite.value = false; }
}
</script>
<style scoped>
.pres-preview { border: 1px dashed var(--line); border-radius: var(--radius); padding: 10px; margin: 4px 0 10px; background: var(--paper); }
.pres-preview-title { font-size: 11px; color: var(--ink-2); margin-bottom: 6px; letter-spacing: 1px; }
.pres-preview .card { box-shadow: none; }
.heal-log { margin-top: 10px; border-top: 1px solid var(--line); padding-top: 8px; max-height: 220px; overflow: auto; }
.heal-row { font-size: 12px; line-height: 1.7; padding: 2px 0; word-break: break-word; }
.upd-versions { display: flex; gap: 24px; margin-bottom: 8px; }
.upd-versions > div { display: flex; flex-direction: column; gap: 2px; }
.upd-versions b { font-size: 20px; letter-spacing: .5px; }
.upd-versions b.newer { color: var(--accent); }
.upd-bar { height: 10px; border-radius: 999px; background: var(--line); overflow: hidden; }
.upd-bar-in { height: 100%; background: linear-gradient(90deg, var(--accent), #d9a441); transition: width .25s ease; }
.seo-preview-title { font-size: 11px; color: var(--ink-2); letter-spacing: 1px; margin: 10px 0 6px; }
</style>
