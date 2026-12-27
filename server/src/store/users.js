// 用户系统与会话：scrypt 加盐哈希 + Bearer 令牌（只存 SHA-256 指纹）
// 持久化与结构自愈复用 db.js 的 users.json
import crypto from 'node:crypto';
import { readData, writeData, logSelfHeal, getConfig } from './db.js';
import { sendGatewayCode } from './messaging.js';
import { checkQuota, hitQuota } from './sendRateLimit.js';

const FILE = 'users.json';
const SESSION_MS = 30 * 24 * 3600 * 1000;
const CODE_TTL_MS = 5 * 60 * 1000;
const CODE_MAX_ATTEMPTS = 5;
const ADMIN_ENV = new Set(String(process.env.DIVINATION_ADMIN_USERS || '').split(',').map(s => s.trim()).filter(Boolean));

function store() {
  const s = readData(FILE, { users: [], sessions: [], codes: [] });
  const now = Date.now();
  const live = s.sessions.filter(x => Number(x.expiresAt) > now);
  const liveCodes = (Array.isArray(s.codes) ? s.codes : []).filter(x => Number(x.expiresAt) > now && Number(x.createdAt || 0) > now - 30 * 60 * 1000);
  if (!Array.isArray(s.codes)) s.codes = [];
  if (live.length !== s.sessions.length || liveCodes.length !== s.codes.length) {
    s.sessions = live;
    s.codes = liveCodes;
    writeData(FILE, s);
  }
  return s;
}
function save(s) { writeData(FILE, s); }
function sha256(v) { return crypto.createHash('sha256').update(String(v)).digest('hex'); }
function hashPassword(password, salt) { return crypto.scryptSync(String(password), salt, 64).toString('hex'); }
function verifyPassword(password, salt, expected) {
  if (!salt || typeof expected !== 'string' || !/^[a-f0-9]{128}$/.test(expected)) return false;
  const a = Buffer.from(hashPassword(password, salt), 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function publicUser(u) {
  return {
    id: u.id, username: u.username, nickname: u.nickname, role: u.role,
    createdAt: u.createdAt, lastLoginAt: u.lastLoginAt || '',
    ...(u.phone ? { phone: maskTarget('phone', u.phone) } : {}),
    ...(u.email ? { email: maskTarget('email', u.email) } : {}),
  };
}
function normalizeTarget(channel, raw) {
  const v = String(raw || '').trim();
  if (channel === 'phone') {
    const clean = v.replace(/[\s-]/g, '').replace(/^\+?86/, '');
    if (!/^1[3-9]\d{9}$/.test(clean)) return { error: '请输入正确的 11 位手机号', code: 'BAD_PHONE' };
    return { value: clean };
  }
  if (channel === 'email') {
    const clean = v.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) || clean.length > 120) {
      return { error: '请输入正确的邮箱地址', code: 'BAD_EMAIL' };
    }
    return { value: clean };
  }
  return { error: '不支持的登录方式', code: 'BAD_CHANNEL' };
}
function maskTarget(channel, value) {
  const v = String(value || '');
  if (channel === 'phone') return v.length === 11 ? `${v.slice(0, 3)}****${v.slice(7)}` : '***';
  const [name, domain] = v.split('@');
  if (!domain) return '***';
  const head = name.slice(0, 1);
  return `${head}***@${domain}`;
}
function checkChannelEnabled(channel) {
  const cfg = getConfig();
  if (!cfg.localLoginEnabled) return { error: '本地验证码登录已关闭，请联系管理员开启', code: 'LOCAL_LOGIN_DISABLED' };
  if (channel === 'phone' && !cfg.localPhoneEnabled) return { error: '手机号登录已关闭，请联系管理员开启', code: 'PHONE_LOGIN_DISABLED' };
  if (channel === 'email' && !cfg.localEmailEnabled) return { error: '邮箱登录已关闭，请联系管理员开启', code: 'EMAIL_LOGIN_DISABLED' };
  return null;
}
function codeKey(channel, value) { return `${channel}:${value}`; }
function codeHashOf(code, key, salt) { return sha256(`${salt}|${code}|${key}`); }
function equalHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !/^[a-f0-9]{64}$/.test(a) || !/^[a-f0-9]{64}$/.test(b)) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
function issueSession(s, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  s.sessions.push({ tokenHash: sha256(token), userId, createdAt: new Date().toISOString(), expiresAt: Date.now() + SESSION_MS });
  if (s.sessions.length > 2000) s.sessions = s.sessions.slice(-2000);
  return token;
}

function uniqueUsername(s, base) {
  let name = base, i = 1;
  while (s.users.some(x => String(x.username || '').toLowerCase() === name.toLowerCase())) name = `${base}_${i++}`;
  return name;
}

/** 统一账号查找：用户名 / 手机号 / 邮箱任一均可登录 */
function findUserByIdentifier(s, raw) {
  const v = String(raw || '').trim();
  if (!v) return null;
  const lower = v.toLowerCase();
  const byName = s.users.find(u => String(u.username || '').toLowerCase() === lower);
  if (byName) return byName;
  const p = normalizeTarget('phone', v);
  if (!p.error) {
    const byPhone = s.users.find(u => u.phone === p.value);
    if (byPhone) return byPhone;
  }
  const e = normalizeTarget('email', v);
  if (!e.error) {
    const byEmail = s.users.find(u => u.email === e.value);
    if (byEmail) return byEmail;
  }
  return null;
}

/** 统一注册：用户名、手机号、邮箱至少填一项，注册后三者均可配密码登录 */
export function registerUser({ username, password, nickname, phone, email } = {}) {
  const name = String(username || '').trim();
  const pwd = String(password || '');
  const p = String(phone || '').trim() ? normalizeTarget('phone', phone) : null;
  const e = String(email || '').trim() ? normalizeTarget('email', email) : null;
  if (p && p.error) return p;
  if (e && e.error) return e;
  if (!name && !p && !e) return { error: '请至少填写用户名、手机号或邮箱中的一项', code: 'NO_ACCOUNT' };
  if (name && !/^[\w\u4e00-\u9fa5-]{3,24}$/.test(name)) {
    return { error: '用户名需 3–24 位，支持中文、字母、数字、下划线或连字符', code: 'BAD_USERNAME' };
  }
  if (pwd.length < 6 || pwd.length > 72) return { error: '密码需 6–72 位', code: 'BAD_PASSWORD' };
  const s = store();
  if (name && s.users.some(u => String(u.username || '').toLowerCase() === name.toLowerCase())) {
    return { error: '该用户名已被注册', code: 'USER_EXISTS' };
  }
  if (p && s.users.some(u => u.phone === p.value)) return { error: '该手机号已被注册', code: 'PHONE_EXISTS' };
  if (e && s.users.some(u => u.email === e.value)) return { error: '该邮箱已被注册', code: 'EMAIL_EXISTS' };
  const base = name || (p ? 'ph_' + p.value.slice(-8)
    : 'em_' + (e.value.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) || 'user'));
  const finalName = uniqueUsername(s, base);
  const salt = crypto.randomBytes(16).toString('hex');
  const user = {
    id: 'u_' + crypto.randomBytes(8).toString('hex'),
    username: finalName,
    nickname: String(nickname || '').trim().slice(0, 24)
      || (p ? maskTarget('phone', p.value) : e ? maskTarget('email', e.value) : finalName),
    passwordHash: hashPassword(pwd, salt),
    salt,
    ...(p ? { phone: p.value } : {}),
    ...(e ? { email: e.value } : {}),
    role: s.users.length === 0 || ADMIN_ENV.has(finalName) ? 'admin' : 'user',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };
  s.users.push(user);
  const token = issueSession(s, user.id);
  save(s);
  logSelfHeal({ kind: 'auth', action: '新用户注册', message: user.role === 'admin' ? '首位用户自动成为管理员' : '' });
  return { user: publicUser(user), token };
}

export function loginUser({ username, identifier, account, password } = {}) {
  const key = String(identifier || account || username || '').trim();
  const pwd = String(password || '');
  const s = store();
  const user = findUserByIdentifier(s, key);
  if (!user || !verifyPassword(pwd, user.salt, user.passwordHash)) {
    return { error: '账号或密码不正确', code: 'BAD_CREDENTIALS' };
  }
  user.lastLoginAt = new Date().toISOString();
  const token = issueSession(s, user.id);
  save(s);
  return { user: publicUser(user), token };
}

/** 同一表单登录/注册：已有账号验密登录，未注册按输入类型自动建号 */
export function loginOrRegister({ identifier, password } = {}) {
  const key = String(identifier || '').trim();
  const pwd = String(password || '');
  if (!key) return { error: '请输入用户名、手机号或邮箱', code: 'NO_ACCOUNT' };
  if (pwd.length < 6 || pwd.length > 72) return { error: '密码需 6–72 位', code: 'BAD_PASSWORD' };
  const s = store();
  const existing = findUserByIdentifier(s, key);
  if (existing) {
    if (!verifyPassword(pwd, existing.salt, existing.passwordHash)) {
      return { error: '账号已存在，密码不正确', code: 'BAD_CREDENTIALS' };
    }
    existing.lastLoginAt = new Date().toISOString();
    const token = issueSession(s, existing.id);
    save(s);
    return { user: publicUser(existing), token, created: false };
  }
  const p = normalizeTarget('phone', key);
  const e = normalizeTarget('email', key);
  const payload = !p.error ? { phone: p.value, password: pwd }
    : !e.error ? { email: e.value, password: pwd }
      : /^[\w\u4e00-\u9fa5-]{3,24}$/.test(key) ? { username: key, password: pwd } : null;
  if (!payload) return { error: '请输入 3–24 位用户名、11 位手机号或邮箱地址', code: 'BAD_ACCOUNT' };
  const r = registerUser(payload);
  return r.error ? r : { ...r, created: true };
}

export function userByToken(token) {
  if (!token || typeof token !== 'string') return null;
  const s = store();
  const sess = s.sessions.find(x => x.tokenHash === sha256(token));
  if (!sess) return null;
  const user = s.users.find(u => u.id === sess.userId);
  return user ? publicUser(user) : null;
}

export function logoutUser(token) {
  if (!token) return false;
  const s = store();
  const h = sha256(token);
  const before = s.sessions.length;
  s.sessions = s.sessions.filter(x => x.tokenHash !== h);
  const removed = s.sessions.length !== before;
  if (removed) save(s);
  return removed;
}

export function updateProfile(userId, { nickname } = {}) {
  const s = store();
  const user = s.users.find(u => u.id === userId);
  if (!user) return { error: '用户不存在', code: 'NOT_FOUND' };
  const name = String(nickname || '').trim().slice(0, 24);
  if (!name) return { error: '昵称不能为空', code: 'BAD_NICKNAME' };
  user.nickname = name;
  save(s);
  return { user: publicUser(user) };
}

export function listUsers() {
  const s = store();
  return {
    total: s.users.length,
    admins: s.users.filter(u => u.role === 'admin').length,
    items: s.users.map(publicUser),
  };
}

export function findUserByWxOpenId(openid) {
  if (!openid) return null;
  const s = store();
  const u = s.users.find(x => x.wxOpenId === openid);
  return u ? publicUser(u) : null;
}

/** 微信授权登录：已有 openid 直接登录，否则创建独立微信用户并签发会话 */
export function createOrLoginWxUser({ openid, nickname, avatar, unionid, guestUserId } = {}) {
  if (!openid) return { error: '缺少微信身份标识', code: 'BAD_OPENID' };
  const s = store();
  let user = s.users.find(x => x.wxOpenId === openid);
  if (user) {
    user.lastLoginAt = new Date().toISOString();
    if (nickname) user.nickname = String(nickname).slice(0, 24);
    if (avatar) user.wxAvatar = String(avatar).slice(0, 500);
  } else {
    const base = 'wx_' + (String(openid).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'user');
    let username = base, i = 1;
    while (s.users.some(x => x.username.toLowerCase() === username.toLowerCase())) username = `${base}_${i++}`;
    user = {
      id: 'u_' + crypto.randomBytes(8).toString('hex'),
      username,
      nickname: String(nickname || '微信用户').slice(0, 24),
      passwordHash: '',
      salt: '',
      wxOpenId: openid,
      wxUnionId: unionid || '',
      wxAvatar: avatar || '',
      role: s.users.length === 0 || ADMIN_ENV.has(username) ? 'admin' : 'user',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    s.users.push(user);
    logSelfHeal({ kind: 'auth', action: '微信授权新建用户', message: user.role === 'admin' ? '首位用户自动成为管理员' : '' });
  }
  const token = issueSession(s, user.id);
  save(s);
  const migrated = guestUserId ? reassignRecords(String(guestUserId), user.id) : 0;
  return { user: publicUser(user), token, migrated };
}

export function bindWxToUser(userId, openid) {
  if (!openid) return { error: '缺少微信身份标识', code: 'BAD_OPENID' };
  const s = store();
  const user = s.users.find(u => u.id === userId);
  if (!user) return { error: '用户不存在', code: 'NOT_FOUND' };
  if (s.users.some(u => u.wxOpenId === openid && u.id !== userId)) return { error: '该微信已绑定其他账号', code: 'WX_BOUND' };
  user.wxOpenId = openid;
  save(s);
  return { user: publicUser(user) };
}

/** 发送验证码：local 模式回显供单机自足；gateway 模式走真实 SMTP / HTTP 短信网关，绝不回显验证码、绝不静默吞错 */
export async function requestLoginCode({ channel, target } = {}) {
  const disabled = checkChannelEnabled(channel);
  if (disabled) return disabled;
  const t = normalizeTarget(channel, target);
  if (t.error) return t;
  const cfg = getConfig();
  const quota = checkQuota(channel, t.value);
  if (!quota.ok) return { error: quota.error, code: quota.code, waitSec: quota.waitSec };
  const gateway = cfg.localCodeMode === 'gateway';
  const code = String(crypto.randomInt(100000, 1000000));
  // 网关发送失败不消耗配额、不落库验证码，避免上游抖动浪费用户当日额度
  if (gateway) {
    const r = await sendGatewayCode({ channel, target: t.value, code });
    if (r.error) return r;
  }
  const s = store();
  const key = codeKey(channel, t.value);
  const now = Date.now();
  const salt = crypto.randomBytes(8).toString('hex');
  s.codes.push({
    target: key,
    codeSalt: salt,
    codeHash: codeHashOf(code, key, salt),
    createdAt: now,
    expiresAt: now + CODE_TTL_MS,
    attempts: 0,
    consumed: false,
  });
  s.codes = s.codes.slice(-300);
  save(s);
  hitQuota(channel, t.value); // 只在真正发送成功后占用配额
  logSelfHeal({
    kind: 'auth',
    action: `${channel === 'phone' ? '手机号' : '邮箱'}验证码已${gateway ? '经网关发送' : '生成'}`,
    message: gateway ? `网关模式 ${cfg.smsMethod || 'POST'}` : '本地验证码模式，仅用于单机登录',
  });
  return {
    ok: true, channel, target: maskTarget(channel, t.value),
    expiresIn: Math.round(CODE_TTL_MS / 1000),
    ...(gateway ? { sent: true } : { code }),
  };
}

/** 校验并一次性消费验证码 */
function consumeLoginCode(channel, value, code) {
  const s = store();
  const key = codeKey(channel, value);
  const now = Date.now();
  const item = s.codes.filter(c => c.target === key && !c.consumed && Number(c.expiresAt) > now)
    .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))[0];
  if (!item) return { error: '验证码已失效，请重新获取', code: 'CODE_EXPIRED', s };
  if (Number(item.attempts || 0) >= CODE_MAX_ATTEMPTS) {
    item.consumed = true;
    save(s);
    return { error: '验证码尝试次数过多，请重新获取', code: 'CODE_TOO_MANY_ATTEMPTS', s };
  }
  item.attempts = Number(item.attempts || 0) + 1;
  if (!equalHex(codeHashOf(String(code || '').trim(), key, item.codeSalt || ''), item.codeHash)) {
    save(s);
    return { error: '验证码不正确', code: 'BAD_CODE', s };
  }
  item.consumed = true;
  return { ok: true, s };
}

/** 验证码登录/注册：按手机号或邮箱查找，不存在即创建独立快捷账号并归并游客记录 */
export function loginByCode({ channel, target, code, guestUserId } = {}) {
  const disabled = checkChannelEnabled(channel);
  if (disabled) return disabled;
  const t = normalizeTarget(channel, target);
  if (t.error) return t;
  const v = consumeLoginCode(channel, t.value, code);
  if (v.error) return { error: v.error, code: v.code };
  const s = v.s;
  let user = s.users.find(u => u[channel] === t.value);
  let created = false;
  if (user) {
    user.lastLoginAt = new Date().toISOString();
  } else {
    const base = (channel === 'phone' ? 'ph_' + t.value.slice(-8) : 'em_' + t.value.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) || 'user');
    const username = uniqueUsername(s, base);
    user = {
      id: 'u_' + crypto.randomBytes(8).toString('hex'),
      username,
      nickname: maskTarget(channel, t.value),
      passwordHash: '',
      salt: '',
      [channel]: t.value,
      role: s.users.length === 0 || ADMIN_ENV.has(username) ? 'admin' : 'user',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    s.users.push(user);
    created = true;
    logSelfHeal({ kind: 'auth', action: `${channel === 'phone' ? '手机号' : '邮箱'}验证码新建用户`, message: user.role === 'admin' ? '首位用户自动成为管理员' : '' });
  }
  const token = issueSession(s, user.id);
  save(s);
  const migrated = guestUserId ? reassignRecords(String(guestUserId), user.id) : 0;
  return { user: publicUser(user), token, migrated, created };
}

/** 已登录用户绑定手机号或邮箱（同样一次性校验验证码） */
export function bindContact(userId, { channel, target, code } = {}) {
  const disabled = checkChannelEnabled(channel);
  if (disabled) return disabled;
  const t = normalizeTarget(channel, target);
  if (t.error) return t;
  const v = consumeLoginCode(channel, t.value, code);
  if (v.error) return { error: v.error, code: v.code };
  const s = v.s;
  const user = s.users.find(u => u.id === userId);
  if (!user) return { error: '用户不存在', code: 'NOT_FOUND' };
  if (s.users.some(u => u[channel] === t.value && u.id !== userId)) {
    return { error: `该${channel === 'phone' ? '手机号' : '邮箱'}已绑定其他账号`, code: 'CONTACT_BOUND' };
  }
  user[channel] = t.value;
  save(s);
  return { user: publicUser(user) };
}

/** 登录后把本地游客标识下的云端记录归并到登录账号（一次性按来源 ID 迁移） */
export function reassignRecords(from, to) {
  if (!from || !to || from === to || from === 'guest') return 0;
  const recs = readData('records.json', []);
  let moved = 0;
  for (const r of recs) {
    if (r.userId === from) { r.userId = to; r.synced = true; moved++; }
  }
  if (moved) writeData('records.json', recs);
  return moved;
}
