<template>
  <div class="page page-login">
    <div class="login-head">
      <div class="login-seal">易</div>
      <div class="page-title" style="margin:6px 0 2px">问道先问心</div>
      <div class="muted" style="font-size:12px">登录后可云端同步测算记录，跨设备查阅</div>
    </div>
    <div class="card">
      <div v-if="wx.ready" class="wx-login-wrap">
        <button class="btn wx-btn block" :disabled="wxBusy || busy" @click="startWxLogin">
          <span class="wx-ico">微</span>{{ wxBusy ? '正在跳转微信授权…' : '微信登录' }}
        </button>
        <div class="wx-divider"><span>或使用账号</span></div>
      </div>

      <template v-if="view === 'main'">
        <div class="field"><label>用户名 / 手机号 / 邮箱</label><input v-model="identifier" class="input" maxlength="120" autocomplete="username" placeholder="任一账号均可登录，未注册将自动创建" /></div>
        <div class="field"><label>密码</label><input v-model="password" class="input" type="password" maxlength="72" autocomplete="current-password" placeholder="至少 6 位" @keyup.enter="submitSignIn" /></div>
        <div v-if="err" class="tip" style="color:var(--red);margin-bottom:10px">{{ err }}</div>
        <button class="btn primary block" :disabled="busy || wxBusy" @click="submitSignIn">{{ busy ? '正在进入…' : '登录 / 注册' }}</button>
        <div v-if="altLinks" class="alt-links">
          <button v-if="local.phone || local.email" class="link-btn" @click="switchView('code')">验证码登录 ›</button>
          <button v-if="wx.qrLoginEnabled && !isWechat" class="link-btn" @click="switchView('qr')">微信扫码登录 ›</button>
        </div>
      </template>

      <template v-else-if="view === 'code'">
        <div class="field">
          <label>手机号或邮箱</label>
          <input v-model="contact" class="input" maxlength="120" autocomplete="username" placeholder="11 位手机号或邮箱地址" />
        </div>
        <div class="field">
          <label>验证码</label>
          <div class="code-row">
            <input v-model="code" class="input" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="6 位验证码" @keyup.enter="submitCode" />
            <button class="btn code-btn" :disabled="sending || countdown > 0" @click="sendCode">{{ codeBtnText }}</button>
          </div>
        </div>
        <div v-if="shownCode" class="tip local-code">本地验证码：<b>{{ shownCode }}</b> · 输入即可登录，无需短信或邮件网关</div>
        <div v-else-if="sentTip" class="tip local-code">验证码已发送至 {{ sentTip }}，请查收{{ contact.includes('@') ? '邮件' : '短信' }}，5 分钟内有效</div>
        <div v-if="err" class="tip" style="color:var(--red);margin-bottom:10px">{{ err }}</div>
        <button class="btn primary block" :disabled="busy || sending || wxBusy" @click="submitCode">{{ busy ? '正在登录…' : '验证码登录 / 注册' }}</button>
        <div class="alt-links"><button class="link-btn" @click="switchView('main')">‹ 返回账号密码</button></div>
      </template>

      <template v-else>
        <div class="qr-wrap">
          <div class="qr-frame">
            <img v-if="qrImg" :src="qrImg" alt="微信扫码登录二维码" class="qr-img" />
            <div v-else class="qr-loading">{{ qrStatus === 'error' ? '二维码获取失败' : '正在生成二维码…' }}</div>
          </div>
          <div class="qr-tip">{{ qrText }}</div>
          <div v-if="qrErr" class="tip" style="color:var(--red);margin-bottom:8px">{{ qrErr }}</div>
          <div v-if="qrStatus === 'expired' || qrStatus === 'error'" class="row" style="justify-content:center;margin-bottom:8px">
            <button class="btn sm ghost" @click="startQrLogin">刷新二维码</button>
          </div>
        </div>
        <div class="alt-links"><button class="link-btn" @click="switchView('main')">‹ 返回账号密码</button></div>
      </template>

      <div class="tip">游客仍可使用全部基础测算；首位注册用户自动成为管理员，可进入后台执行版本检测与自动更新。</div>
    </div>
    <div class="muted" style="text-align:center;font-size:11px;margin-top:12px">当前版本 V{{ version }}</div>
  </div>
</template>
<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import QRCode from 'qrcode';
import { signIn, acceptWxToken, sendLoginCode, loginByCode } from '../utils/auth.js';
import { apiGet, apiPost, getUserId } from '../utils/api.js';

const route = useRoute();
const router = useRouter();
const view = ref('main');
const identifier = ref('');
const password = ref('');
const contact = ref('');
const code = ref('');
const err = ref('');
const busy = ref(false);
const wxBusy = ref(false);
const sending = ref(false);
const countdown = ref(0);
const shownCode = ref('');
const sentTip = ref('');
const qrImg = ref('');
const qrTicket = ref('');
const qrStatus = ref('idle');
const qrErr = ref('');
const version = ref('1.0.0');
const local = reactive({ phone: false, email: false, mode: 'local' });
const wx = reactive({ ready: false, enabled: false, appId: '', callbackUrl: '', qrLoginEnabled: false });
const isWechat = typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent || '');
let timer = null;
let qrTimer = null;

const altLinks = computed(() => (local.phone || local.email) || (wx.qrLoginEnabled && !isWechat));
const qrText = computed(() => ({
  idle: '请使用微信扫一扫登录',
  loading: '正在生成二维码…',
  waiting: '请使用微信扫一扫，在手机确认后自动登录',
  success: '登录成功，正在进入…',
  expired: '二维码已失效，请刷新后重试',
  error: '二维码暂不可用，请刷新重试',
})[qrStatus.value] || '请使用微信扫一扫登录');
const codeBtnText = computed(() => countdown.value > 0 ? `${countdown.value} 秒后重发` : '获取验证码');

function safeRedirect(raw) {
  const s = String(raw || '/');
  return s.startsWith('/') && !s.startsWith('//') ? s : '/';
}
function errText(codeStr, msg) {
  if (codeStr === 'wx_denied') return '已取消微信授权，可继续使用其他方式登录';
  if (codeStr === 'wx_state') return '授权状态已失效，请重新发起微信登录';
  if (codeStr === 'wx_token') return '微信登录会话异常，请重新发起授权';
  if (codeStr === 'wx_failed') return `微信登录未成功：${msg || '请稍后重试'}`;
  if (codeStr === 'wx_qr_expired') return '扫码二维码已失效，请重新获取';
  if (codeStr === 'admin') return '需要管理员账号才能进入后台管理';
  return '';
}
function cleanPhone(v) { return String(v || '').trim().replace(/[\s-]/g, '').replace(/^\+?86/, ''); }
function switchView(next) {
  stopQrPolling();
  view.value = next;
  err.value = '';
  shownCode.value = '';
  sentTip.value = '';
  code.value = '';
  contact.value = '';
  qrErr.value = '';
  qrImg.value = '';
  if (next === 'qr') startQrLogin();
}
function stopQrPolling() {
  clearInterval(qrTimer);
  qrTimer = null;
}
async function startQrLogin() {
  stopQrPolling();
  qrStatus.value = 'loading';
  qrErr.value = '';
  qrImg.value = '';
  qrTicket.value = '';
  try {
    const r = await apiPost('/api/auth/wechat/qr/create');
    qrTicket.value = r.ticket;
    qrImg.value = await QRCode.toDataURL(r.url, {
      width: 220, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#3a1c17', light: '#ffffff' },
    });
    qrStatus.value = 'waiting';
    qrTimer = setInterval(pollQrStatus, 1500);
  } catch (e) {
    qrStatus.value = 'error';
    qrErr.value = e.message || '获取登录二维码失败，请重试';
  }
}
async function pollQrStatus() {
  if (!qrTicket.value) return;
  try {
    const st = await apiGet('/api/auth/wechat/qr/status?ticket=' + encodeURIComponent(qrTicket.value));
    if (st.status === 'confirmed' && st.token) {
      stopQrPolling();
      qrStatus.value = 'success';
      await acceptWxToken(st.token);
      await router.replace(safeRedirect(route.query.redirect));
    } else if (st.status === 'expired') {
      stopQrPolling();
      qrStatus.value = 'expired';
    }
  } catch { /* 网络抖动不直接判失败，继续轮询直至票据过期 */ }
}
function detectContactChannel(raw) {
  const v = String(raw || '').trim();
  const phone = cleanPhone(v);
  const email = v.toLowerCase();
  const isPhone = /^1[3-9]\d{9}$/.test(phone);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  if (isPhone) return local.phone ? { channel: 'phone', target: phone } : { error: '手机号登录已关闭，请联系管理员开启' };
  if (isEmail) return local.email ? { channel: 'email', target: email } : { error: '邮箱登录已关闭，请联系管理员开启' };
  if (!local.phone && !local.email) return { error: '验证码登录暂未开启，请使用账号密码' };
  return { error: '请输入正确的 11 位手机号或邮箱地址' };
}
function startCountdown() {
  clearInterval(timer);
  countdown.value = 60;
  timer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) { countdown.value = 0; clearInterval(timer); timer = null; }
  }, 1000);
}
onUnmounted(() => { clearInterval(timer); stopQrPolling(); });

let wxTokenConsumed = false;
async function consumeWxToken() {
  const wxToken = String(route.query.wx_token || '');
  if (!wxToken || wxTokenConsumed) return false;
  wxTokenConsumed = true;
  // 一次性微信凭证优先落地：先建会话，再确定性导航到目标页，避免与路由守卫竞态
  const target = safeRedirect(route.query.redirect);
  try {
    await acceptWxToken(wxToken);
    await router.replace(target);
  } catch {
    err.value = errText('wx_token');
  }
  return true;
}

onMounted(async () => {
  if (await consumeWxToken()) return;
  if (route.query.err) err.value = errText(String(route.query.err), String(route.query.msg || ''));
  try {
    const [v, m] = await Promise.all([apiGet('/api/meta/version'), apiGet('/api/meta/login')]);
    version.value = v.version || '1.0.0';
    Object.assign(local, {
      phone: !!(m.localLoginEnabled && m.localPhoneEnabled),
      email: !!(m.localLoginEnabled && m.localEmailEnabled),
      mode: m.localCodeMode || 'local',
    });
    Object.assign(wx, m.wx || {}, {
      ready: !!(m.wx && m.wx.ready) && isWechat,
      qrLoginEnabled: !!(m.wx && m.wx.qrLoginEnabled),
    });
  } catch { /* 状态拉取失败不阻断账号密码登录 */ }
});
watch(() => route.query.wx_token, consumeWxToken);

async function startWxLogin() {
  if (wxBusy.value || busy.value) return;
  if (!isWechat) { err.value = '请在微信内打开本页以使用微信登录'; return; }
  wxBusy.value = true;
  err.value = '';
  const guard = setTimeout(() => { wxBusy.value = false; }, 8000);
  try {
    const redirect = safeRedirect(route.query.redirect);
    const r = await apiGet('/api/auth/wechat/url?redirect=' + encodeURIComponent(redirect) + '&userId=' + encodeURIComponent(getUserId()));
    location.href = r.url;
  } catch (e) {
    clearTimeout(guard);
    wxBusy.value = false;
    err.value = e.message || '发起微信授权失败，请重试';
  }
}

async function submitSignIn() {
  if (busy.value || wxBusy.value) return;
  const key = identifier.value.trim();
  const pwd = password.value;
  if (!key) { err.value = '请输入用户名、手机号或邮箱'; return; }
  if (pwd.length < 6) { err.value = '密码至少 6 位'; return; }
  busy.value = true;
  err.value = '';
  try {
    await signIn(key, pwd);
    await router.replace(safeRedirect(route.query.redirect));
  } catch (e) {
    err.value = e.message || '登录失败，请重试';
  } finally {
    busy.value = false;
  }
}

async function sendCode() {
  if (sending.value || countdown.value > 0) return;
  const hit = detectContactChannel(contact.value);
  if (hit.error) { err.value = hit.error; return; }
  sending.value = true;
  err.value = '';
  shownCode.value = '';
  sentTip.value = '';
  try {
    const r = await sendLoginCode(hit.channel, hit.target);
    shownCode.value = r.code || '';
    sentTip.value = r.sent ? (r.target || '') : '';
    startCountdown();
  } catch (e) {
    err.value = e.message || '获取验证码失败，请重试';
  } finally {
    sending.value = false;
  }
}

async function submitCode() {
  if (busy.value || sending.value || wxBusy.value) return;
  const hit = detectContactChannel(contact.value);
  if (hit.error) { err.value = hit.error; return; }
  const c = code.value.trim();
  if (!/^\d{6}$/.test(c)) { err.value = '请输入 6 位验证码'; return; }
  busy.value = true;
  err.value = '';
  try {
    await loginByCode(hit.channel, hit.target, c);
    await router.replace(safeRedirect(route.query.redirect));
  } catch (e) {
    err.value = e.message || '登录失败，请重试';
  } finally {
    busy.value = false;
  }
}
</script>
<style scoped>
.page-login { max-width: 460px; margin: 0 auto; padding: 18px 14px 28px; }
.login-head { text-align: center; padding: 10px 0 14px; }
.login-seal { width: 52px; height: 52px; line-height: 52px; margin: 0 auto; border-radius: 50%; border: 1px solid var(--accent); color: var(--accent); font-family: serif; font-size: 24px; }
.wx-btn { background: #07c160; border-color: #07c160; color: #fff; display: flex; align-items: center; justify-content: center; gap: 8px; }
.wx-ico { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 4px; background: rgba(255,255,255,.22); font-size: 12px; font-weight: 700; }
.wx-divider { display: flex; align-items: center; gap: 10px; margin: 14px 0; color: var(--ink-2); font-size: 12px; }
.wx-divider::before, .wx-divider::after { content: ''; flex: 1; height: 1px; background: var(--line); }
.alt-links { display: flex; align-items: center; justify-content: center; gap: 18px; flex-wrap: wrap; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); }
.link-btn { border: 0; background: none; padding: 2px 0; color: var(--ink-2); font-size: 12px; cursor: pointer; }
.link-btn:hover { color: var(--accent); }
.qr-wrap { text-align: center; padding: 4px 0 8px; }
.qr-frame { width: 232px; height: 232px; margin: 0 auto 12px; padding: 6px; background: #fff; border: 1px solid var(--line); border-radius: 10px; display: flex; align-items: center; justify-content: center; }
.qr-img { width: 220px; height: 220px; display: block; }
.qr-loading { color: #6b655d; font-size: 13px; }
.qr-tip { color: var(--ink-2); font-size: 12px; margin-bottom: 8px; }
.code-row { display: flex; gap: 8px; align-items: stretch; }
.code-row .input { flex: 1; min-width: 0; }
.code-btn { flex: 0 0 auto; white-space: nowrap; padding: 0 12px; }
.local-code { margin: -2px 0 10px; color: var(--accent); }
</style>
