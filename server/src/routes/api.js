// HTTP API 路由：需求文档第 8 节全部接口 + 历史 + 内容库 + 后台管理
import crypto from 'node:crypto';
import { HEXAGRAMS, HEXAGRAM_BY_ORDER } from '../data/hexagrams.js';
import { getHexagramYaos, getYao } from '../data/yao.js';
import { BANWORDS } from '../data/banwords.js';
import { STEMS, BRANCHES, SHICHEN } from '../data/ganzhi.js';
import { SOLAR_TERMS, NAYIN, HUANGLI_SAMPLE } from '../data/solarTerms.js';
import { DISCLAIMER_LINE, sensitiveHints, sanitizeText, clientCtx, isWebClient } from '../compliance/guard.js';
import { castLiuyao, zhuangGua } from '../engine/liuyao.js';
import { generateInterpretation } from '../engine/interpret.js';
import { plainExplain } from '../engine/plain.js';
import { castMeihua } from '../engine/meihua.js';
import { paipanBazi } from '../engine/bazi.js';
import { generateNames, analyzeName, INDUSTRY_TYPES } from '../engine/naming.js';
import { scoreNumber, matchZodiac, shengxiaoYear, interpretMole } from '../engine/misc.js';
import { interpretFace, interpretPalm, interpretFingerprint, interpretBlood } from '../engine/xiang.js';
import { dreamCatalog, interpretDream, readTarot, castLiuren, drawLot, lotCatalog, mindCatalog, mindRevealNumber, mindRevealCast } from '../engine/fun.js';
import { matchShengxiao, matchBazi } from '../engine/compat.js';
import { annualDraw, annualCatalog } from '../engine/annualLot.js';
import { score64, catalog64, questionsOf, compare64, ieQuestions, ieCatalog, scoreIE, reliabilityReport } from '../engine/personality64.js';
import { PROFILES, PROFILE_BY_CODE } from '../data/personality64.js';
import { TAROT_SPREADS } from '../data/tarot.js';
import { methodCatalog, findMethod } from '../engine/methodPlain.js';
import { signCatalog, signProfile, todayHoroscope } from '../engine/horoscope.js';
import { huangliOfSolar, huangliOfLunar, huangliToday, huangliMonth, huangliBase, solarTermsOfYear, lunarRange } from '../engine/huangli.js';
import * as db from '../store/db.js';
import { registerUser, loginUser, loginOrRegister, logoutUser, userByToken, updateProfile, listUsers, reassignRecords, createOrLoginWxUser, bindWxToUser, requestLoginCode, loginByCode, bindContact } from '../store/users.js';
import * as updater from '../store/updater.js';
import * as wechat from '../store/wechat.js';
import { createShareCard, getShareCard } from '../store/share.js';

/** 微信扫码落地页：文案固定，不拼任何外部输入 */
function QR_PAGE(title, text) {
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + title + '</title><style>'
    + 'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;'
    + 'background:#1a1210;color:#f3e7d3;font-family:serif}'
    + '.box{text-align:center;padding:32px 28px;border:1px solid #8a4a32;border-radius:12px;background:#241815}'
    + '.seal{width:56px;height:56px;line-height:56px;margin:0 auto 16px;border:1px solid #c96a4a;'
    + 'border-radius:50%;color:#e0a074;font-size:26px}h1{font-size:20px;margin:0 0 10px}'
    + 'p{font-size:13px;color:#c9b49a;margin:0}</style></head><body><div class="box">'
    + '<div class="seal">易</div><h1>' + title + '</h1><p>' + text + '</p></div></body></html>';
}

// 简单频率限制：同 IP 每分钟 120 次
const buckets = new Map();
function rateLimit(ip) {
  const now = Date.now();
  const b = buckets.get(ip) || { count: 0, reset: now + 60000 };
  if (now > b.reset) { b.count = 0; b.reset = now + 60000; }
  b.count += 1;
  buckets.set(ip, b);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  return b.count <= 120;
}

/** 由 cast / lines / 起卦参数还原装卦结果，供解读与白话解卦共用 */
function resolveCast(body) {
  let cast = body.cast;
  if (!cast && Array.isArray(body.lines) && body.lines.length === 6) {
    cast = zhuangGua({ lines: body.lines, moving: body.moving || Array(6).fill(false), dayStem: body.dayStem || '甲', dayBranch: body.dayBranch || '子', monthBranch: body.monthBranch || '寅', question: body.question });
  } else if (!cast) {
    cast = castLiuyao(body);
  }
  return cast || { error: '缺少卦象参数', code: 'MISSING_CAST' };
}

// 历史记录输入摘要：可读短语，绝不把原始请求体 JSON 直接展示给用户
const INPUT_ENUM = {
  time: '时间起卦', number: '数字起卦', coins: '铜钱摇卦', strokes: '汉字笔画',
  manual: '手动排卦', phone: '手机号', qq: 'QQ 号', plate: '车牌号', other: '其他数字',
  male: '男', female: '女', gregorian: '公历', lunar: '农历',
};
function readableInputSummary(module, body) {
  const b = body || {};
  const q = b.question && String(b.question).trim();
  if (q) return q.length > 60 ? q.slice(0, 60) + '…' : q;
  const bits = [];
  const add = (k, label) => {
    const v = b[k];
    if (v !== undefined && v !== null && v !== '') bits.push(`${label} ${INPUT_ENUM[v] || v}`);
  };
  if (module === 'liuyao') {
    add('method', '起卦方式');
    if (b.castTime) bits.push('指定时刻');
    if (b.coins) bits.push('六次摇卦');
    if (b.numbers) add('numbers', '数字');
  } else if (module === 'meihua') {
    add('method', '起卦方式');
    if (b.numbers) add('numbers', '数字');
    if (b.text) add('text', '文字');
    if (b.upper && b.lower) bits.push(`${b.upper}/${b.lower}`);
  } else if (module === 'bazi') {
    if (b.year && b.month && b.day) bits.push(`${b.year}-${String(b.month).padStart(2, '0')}-${String(b.day).padStart(2, '0')}`);
    if (b.hourUnknown) bits.push('时辰不详'); else if (b.hour !== undefined) add('hour', '时');
    add('gender', '性别');
  } else if (module === 'name' || module === 'naming') {
    add('surname', '姓'); add('name', '名'); add('gender', '性别'); add('style', '风格');
  } else if (module === 'number') {
    add('type', '类型'); if (b.number) bits.push('号码已脱敏');
  } else if (module === 'zodiac') {
    add('a', '星座 A'); add('b', '星座 B'); add('sign', '星座');
  } else if (module === 'shengxiao') {
    add('birthYear', '出生年'); add('zodiac', '属相'); add('year', '年份');
    if (b.a || b.zodiacA || b.birthYearA) add('a', '甲方属相');
    if (b.b || b.zodiacB || b.birthYearB) add('b', '乙方属相');
  } else if (module === 'bazi') {
    if (b.personA || b.a) bits.push('合参双人');
    if (b.personB || b.b) bits.push('双方四柱');
  } else if (module === 'lot') {
    add('category', '签类');
  } else if (module === 'annual') {
    add('year', '年度'); if (b.question) bits.push('默念心愿');
  } else if (module === 'mole') {
    add('area', '脸部'); add('part', '身体');
  } else if (module === 'face') {
    add('feature', '五官');
  } else if (module === 'palm') {
    if (Array.isArray(b.fingers)) bits.push(`簸箕斗 · ${b.fingers.filter(v => v === '斗').length}斗${b.fingers.filter(v => v !== '斗').length}箕`);
    else add('line', '掌纹');
  } else if (module === 'blood') {
    add('blood', '血型'); add('sign', '星座');
  } else if (module === 'ie' || module === 'personality64') {
    bits.push('人格快测 · 社交电量');
  } else {
    for (const k of ['keyword', 'sign', 'no', 'spread', 'count']) add(k, k);
  }
  const s = bits.join(' · ');
  return s ? (s.length > 60 ? s.slice(0, 60) + '…' : s) : '按默认参数查询';
}

const calcRoutes = {
  '/api/liuyao/cast': (body) => {
    const res = castLiuyao(body);
    if (res.error) return res;
    const hints = isWebClient() ? [] : sensitiveHints(res.question);
    return { ...res, ...(isWebClient() ? {} : { sensitiveHints: hints, disclaimer: DISCLAIMER_LINE }) };
  },
  '/api/liuyao/interpret': (body) => {
    const cast = resolveCast(body);
    if (cast.error) return cast;
    const q = body.question || cast.question;
    return { ...generateInterpretation(cast, { question: q }), plain: plainExplain(cast, { question: q }) };
  },
  '/api/liuyao/plain': (body) => {
    const cast = resolveCast(body);
    if (cast.error) return cast;
    return plainExplain(cast, { question: body.question || cast.question });
  },
  '/api/meihua/cast': (body) => castMeihua(body),
  '/api/bazi/paipan': (body) => paipanBazi(body),
  '/api/name/generate': (body) => generateNames(body),
  '/api/name/analyze': (body) => analyzeName(body),
  '/api/number/score': (body) => scoreNumber(body),
  '/api/zodiac/match': (body) => matchZodiac(body),
  '/api/shengxiao/year': (body) => shengxiaoYear(body),
  '/api/shengxiao/match': (body) => matchShengxiao(body),
  '/api/bazi/match': (body) => matchBazi(body),
  '/api/mole/interpret': (body) => interpretMole(body),
  '/api/face/interpret': (body) => interpretFace(body),
  '/api/palm/interpret': (body) => Array.isArray(body.fingers) ? interpretFingerprint(body) : interpretPalm(body),
  '/api/blood/interpret': (body) => interpretBlood(body),
  '/api/dream/interpret': (body) => interpretDream(body),
  '/api/tarot/cast': (body) => readTarot(body),
  '/api/liuren/cast': (body) => castLiuren(body),
  '/api/lot/draw': (body) => drawLot(body),
  '/api/annual/lot': (body) => annualDraw({
    ...body,
    seed: body.seed !== undefined && body.seed !== null && body.seed !== ''
      ? body.seed
      : crypto.randomBytes(4).readUInt32BE(0),
  }),
  '/api/mind/reveal-number': (body) => mindRevealNumber(body),
  '/api/mind/reveal-cast': (body) => mindRevealCast(body),
  '/api/horoscope/today': (body) => todayHoroscope(body),
  '/api/horoscope/profile': (body) => signProfile(body),
  '/api/huangli/solar': (body) => huangliOfSolar(body),
  '/api/huangli/lunar': (body) => huangliOfLunar(body),
  '/api/personality64/submit': (body) => score64(body),
  '/api/ie/submit': (body) => scoreIE(body),
};

/** 网页端放开口径：剔除审核专用的免责/尾注/敏感提示/红线等合规字段 */
const WEB_COMPLIANCE_KEYS = new Set(['disclaimer', 'disclaimerExtra', 'interpretTail', 'tail', 'sensitiveHints', 'banwordHits', 'redline']);
// 数据层的中性档位词（小程序审核口径）在网页端升级为可直述的吉凶档位
const WEB_TIER_WORD = { 偏吉: '大吉', 偏中: '中吉', 偏弱: '凶' };
function webTierWords(str) {
  if (typeof str !== 'string') return str;
  if (WEB_TIER_WORD[str]) return WEB_TIER_WORD[str];
  return str
    .replace(/整体参考倾向为(偏吉|偏中|偏弱)/g, (_, w) => `整体参考倾向为${WEB_TIER_WORD[w]}`)
    .replace(/属(八星中的)?(偏吉|偏中|偏弱)一类/g, (_, mid, w) => `属${mid || ''}${WEB_TIER_WORD[w]}一类`)
    .replace(/「(偏吉|偏中|偏弱)」/g, (_, w) => `「${WEB_TIER_WORD[w]}」`)
    .replace(/（(偏吉|偏中|偏弱)）/g, (_, w) => `（${WEB_TIER_WORD[w]}）`)
    .replace(/·(偏吉|偏中|偏弱)/g, (_, w) => `·${WEB_TIER_WORD[w]}`);
}
function webRelax(obj) {
  if (Array.isArray(obj)) return obj.map(webRelax);
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (WEB_COMPLIANCE_KEYS.has(k)) continue;
      out[k] = webRelax(v);
    }
    return out;
  }
  return webTierWords(obj);
}

/** 在来源上下文中执行并输出对应口径：网页端放开、小程序保留审核边界 */
function serve(client, fn) {
  return clientCtx.run({ client }, () => {
    const r = fn();
    return client === 'web' ? webRelax(r) : r;
  });
}

/** 海报摘要数据：按模块生成结构化文本与免责声明，前端据此绘制长图（每页带免责） */
function posterOf(body) {
  const { module = 'liuyao', title = '', summary = '', lines = [] } = body;
  const cleanTitle = sanitizeText(title || '传统文化学习参考').text;
  const cleanLines = (Array.isArray(lines) ? lines : [summary].filter(Boolean)).map(s => sanitizeText(s).text);
  const foot = isWebClient() ? {} : { disclaimer: DISCLAIMER_LINE };
  return {
    module, title: cleanTitle,
    pages: cleanLines.length ? cleanLines.map((text, i) => ({ page: i + 1, text, ...foot })) : [{ page: 1, text: sanitizeText(summary || '').text, ...foot }],
    brand: '周易易学线上工具',
    ...foot,
    theme: '传统栏目纸感',
  };
}

export async function handleApi(req, res, url) {
  const pathname = url.pathname;
  const method = req.method.toUpperCase();
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  if (!rateLimit(ip)) return { status: 429, body: { ok: false, error: '请求过于频繁，请稍后再试', code: 'RATE_LIMIT' } };

  let body = {};
  if (method === 'POST' || method === 'PUT') {
    const raw = await readBody(req);
    try { body = raw ? JSON.parse(raw) : {}; }
    catch { return { status: 400, body: { ok: false, error: 'JSON 格式有误', code: 'BAD_JSON' } }; }
  }
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : String(body.token || url.searchParams.get('token') || '');
  const authUser = userByToken(token);
  // 登录态以会话身份为准，客户端传入的 userId 仅用于游客标识
  const userId = authUser ? authUser.id : String(body.userId || url.searchParams.get('userId') || 'guest');
  // 来源分流：X-Client: web 走网页端放开口径；缺省或 miniapp 走小程序审核口径
  const client = String(req.headers['x-client'] || body.client || '').toLowerCase() === 'web' ? 'web' : 'miniapp';

  // 后台管理与更新写操作仅管理员可用
  if ((pathname.startsWith('/api/admin/') || (pathname === '/api/meta/self-heal' && method === 'POST'))
      && (!authUser || authUser.role !== 'admin')) {
    return {
      status: authUser ? 403 : 401,
      body: { ok: false, error: authUser ? '需要管理员权限' : '请先登录管理员账号', code: authUser ? 'FORBIDDEN' : 'UNAUTHORIZED' },
    };
  }

  // 用户系统
  if (pathname === '/api/auth/me' && method === 'GET') {
    return { status: 200, body: { ok: true, data: { user: authUser } } };
  }
  if (pathname === '/api/auth/register' && method === 'POST') {
    const r = registerUser(body);
    if (r.error) return { status: 400, body: { ok: false, ...r } };
    const migrated = reassignRecords(String(body.userId || url.searchParams.get('userId') || 'guest'), r.user.id);
    return { status: 200, body: { ok: true, data: { ...r, migrated } } };
  }
  if (pathname === '/api/auth/login' && method === 'POST') {
    const r = loginUser(body);
    if (r.error) return { status: 401, body: { ok: false, ...r } };
    const migrated = reassignRecords(String(body.userId || url.searchParams.get('userId') || 'guest'), r.user.id);
    return { status: 200, body: { ok: true, data: { ...r, migrated } } };
  }
  if (pathname === '/api/auth/login-or-register' && method === 'POST') {
    const r = loginOrRegister(body);
    if (r.error) return { status: r.code === 'BAD_CREDENTIALS' ? 401 : 400, body: { ok: false, ...r } };
    const migrated = reassignRecords(String(body.userId || url.searchParams.get('userId') || 'guest'), r.user.id);
    return { status: 200, body: { ok: true, data: { ...r, migrated } } };
  }
  if (pathname === '/api/auth/logout' && method === 'POST') {
    logoutUser(token);
    return { status: 200, body: { ok: true, data: { ok: true } } };
  }
  if (pathname === '/api/auth/profile' && method === 'POST') {
    if (!authUser) return { status: 401, body: { ok: false, error: '请先登录', code: 'UNAUTHORIZED' } };
    const r = updateProfile(authUser.id, body);
    if (r.error) return { status: 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  // 本地手机号 / 邮箱验证码快捷登录
  if (pathname === '/api/meta/login' && method === 'GET') {
    const cfg = db.getConfig();
    return { status: 200, body: { ok: true, data: {
      localLoginEnabled: cfg.localLoginEnabled,
      localPhoneEnabled: cfg.localPhoneEnabled,
      localEmailEnabled: cfg.localEmailEnabled,
      localCodeMode: cfg.localCodeMode,
      smtpConfigured: !!(cfg.smtpHost && cfg.smtpFrom),
      smsConfigured: !!(cfg.smsEndpoint && cfg.smsAppKey),
      smtpPassSet: !!cfg.smtpPassSet,
      smtpPassFingerprint: cfg.smtpPassFingerprint || '',
      smsAppSecretSet: !!cfg.smsAppSecretSet,
      smsAppSecretFingerprint: cfg.smsAppSecretFingerprint || '',
      smsRateWindowSec: cfg.smsRateWindowSec,
      smsRateDailyMax: cfg.smsRateDailyMax,
      wx: wechat.status(req),
    } } };
  }
  if (pathname === '/api/auth/code/send' && method === 'POST') {
    const r = await requestLoginCode(body);
    if (r.error) return { status: r.code === 'CODE_COOLDOWN' || r.code === 'CODE_DAILY_LIMIT' ? 429 : 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  if (pathname === '/api/auth/code/login' && method === 'POST') {
    const r = loginByCode({ ...body, guestUserId: String(body.userId || url.searchParams.get('userId') || 'guest') });
    if (r.error) return { status: 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  if (pathname === '/api/auth/code/bind' && method === 'POST') {
    if (!authUser) return { status: 401, body: { ok: false, error: '请先登录', code: 'UNAUTHORIZED' } };
    const r = bindContact(authUser.id, body);
    if (r.error) return { status: 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  // 微信公众号网页授权登录
  if (pathname === '/api/meta/wechat' && method === 'GET') {
    return { status: 200, body: { ok: true, data: wechat.status(req) } };
  }
  // 微信分享卡片 JS-SDK 签名：匿名放行，配置缺失或签名失败只回明确状态，绝不阻断页面
  if (pathname === '/api/meta/wx-share-sign' && method === 'GET') {
    try {
      return { status: 200, body: { ok: true, data: await wechat.jsapiSignature(req, url.searchParams.get('path')) } };
    } catch (e) {
      db.logSelfHeal({ kind: 'wechat', file: pathname, action: '分享签名失败，已回落 OG 元信息', message: String(e?.message || e) });
      return { status: 200, body: { ok: true, data: { enabled: false, reason: String(e?.message || e) } } };
    }
  }
  if (pathname === '/api/auth/wechat/url' && method === 'GET') {
    const auto = url.searchParams.get('auto') === '1';
    try {
      const cfg = db.getRawConfig();
      if (auto && !cfg.wxAutoLogin) throw Object.assign(new Error('微信内自动登录未开启'), { code: 'WX_AUTO_DISABLED' });
      const r = wechat.authorizeUrl(req, {
        redirect: url.searchParams.get('redirect'), userId,
        scope: auto ? 'snsapi_base' : undefined, auto,
      });
      return { status: 200, body: { ok: true, data: r } };
    } catch (e) {
      return { status: 400, body: { ok: false, error: String(e?.message || e), code: e?.code || 'WX_URL_FAILED' } };
    }
  }
  // 普通浏览器扫码登录：公众号 OAuth 票据桥（无需开放平台网站应用或消息事件推送）
  if (pathname === '/api/auth/wechat/qr/create' && method === 'POST') {
    try { return { status: 200, body: { ok: true, data: wechat.createQrTicket(req) } }; }
    catch (e) { return { status: 400, body: { ok: false, error: String(e?.message || e), code: e?.code || 'WX_QR_FAILED' } }; }
  }
  if (pathname === '/api/auth/wechat/qr/entry' && method === 'GET') {
    const ticket = String(url.searchParams.get('ticket') || '');
    const origin = wechat.requestOrigin(req);
    const expired = () => ({ status: 302, redirect: `${origin}/#/login?err=wx_qr_expired&msg=${encodeURIComponent('二维码已失效，请刷新重试')}` });
    if (wechat.qrTicketStatus(ticket).status !== 'pending') return expired();
    try {
      const r = wechat.authorizeUrl(req, { redirect: '/', userId: 'guest', qrTicket: ticket });
      return { status: 302, redirect: r.url };
    } catch { return expired(); }
  }
  if (pathname === '/api/auth/wechat/qr/status' && method === 'GET') {
    const ticket = String(url.searchParams.get('ticket') || '');
    const st = wechat.qrTicketStatus(ticket);
    if (st.status === 'confirmed') {
      const item = wechat.consumeQrTicket(ticket);
      if (!item || item.status !== 'confirmed') return { status: 200, body: { ok: true, data: { status: 'expired' } } };
      return { status: 200, body: { ok: true, data: { status: 'confirmed', token: item.token || '' } } };
    }
    return { status: 200, body: { ok: true, data: st } };
  }
  if (pathname === '/api/auth/wechat/callback' && method === 'GET') {
    const origin = wechat.requestOrigin(req);
    const fail = (errCode, msg) => ({
      status: 302,
      redirect: `${origin}/#/login?err=${encodeURIComponent(errCode)}&msg=${encodeURIComponent(String(msg || '').slice(0, 80))}`,
    });
    const stateItem = wechat.consumeState(url.searchParams.get('state'));
    if (!stateItem) return fail('wx_state', '授权状态已失效，请重新发起微信登录');
    const code = url.searchParams.get('code');
    if (!code) {
      if (stateItem.qrTicket) return { status: 200, contentType: 'text/html; charset=utf-8', body: QR_PAGE('已取消授权', '请返回电脑端重新扫码登录') };
      return fail('wx_denied', '已取消微信授权');
    }
    try {
      const info = await wechat.exchangeCode(code, { scope: stateItem.scope });
      const r = createOrLoginWxUser({ ...info, guestUserId: stateItem.guestUserId });
      if (r.error) return fail('wx_failed', r.error);
      if (stateItem.qrTicket) {
        wechat.confirmQrTicket(stateItem.qrTicket, r.token);
        return { status: 200, contentType: 'text/html; charset=utf-8', body: QR_PAGE('扫码登录成功', '请返回电脑端继续问道先问心') };
      }
      const target = String(stateItem.target || '/').startsWith('/') && !String(stateItem.target).startsWith('//')
        ? stateItem.target : '/';
      return {
        status: 302,
        redirect: `${origin}/#/login?wx_token=${encodeURIComponent(r.token)}&redirect=${encodeURIComponent(target)}`,
      };
    } catch (e) {
      return fail('wx_failed', String(e?.message || e));
    }
  }
  if (pathname === '/api/auth/wechat/bind' && method === 'POST') {
    if (!authUser) return { status: 401, body: { ok: false, error: '请先登录', code: 'UNAUTHORIZED' } };
    try {
      const info = await wechat.exchangeCode(body.code);
      const r = bindWxToUser(authUser.id, info.openid);
      if (r.error) return { status: 400, body: { ok: false, ...r } };
      return { status: 200, body: { ok: true, data: r } };
    } catch (e) {
      return { status: 400, body: { ok: false, error: String(e?.message || e), code: 'WX_BIND_FAILED' } };
    }
  }
  if (pathname === '/api/admin/users' && method === 'GET') {
    return { status: 200, body: { ok: true, data: listUsers() } };
  }
  // 后台自动更新：检测版本号、查看进度、应用更新
  if (pathname === '/api/admin/update/status' && method === 'GET') {
    return { status: 200, body: { ok: true, data: updater.updateState() } };
  }
  if (pathname === '/api/admin/update/check' && method === 'POST') {
    try { return { status: 200, body: { ok: true, data: await updater.checkUpdate() } }; }
    catch (e) { return { status: 400, body: { ok: false, error: String(e?.message || e), code: 'CHECK_FAILED' } }; }
  }
  if (pathname === '/api/admin/update/apply' && method === 'POST') {
    const r = updater.startUpdate();
    if (r.error) return { status: r.code === 'UPDATE_RUNNING' ? 409 : 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  // 后台一键接入 / 自愈：同步静态产物、准备部署脚本与计划任务（无需服务器手工命令）
  if (pathname === '/api/admin/update/provision' && method === 'POST') {
    try { return { status: 200, body: { ok: true, data: await updater.provisionDeploy() } }; }
    catch (e) { return { status: 400, body: { ok: false, error: String(e?.message || e), code: 'PROVISION_FAILED' } }; }
  }
  // 仅供服务器本机 deploy-server.sh 读取自动上线开关与间隔（MShop 口径：fail-open）
  if (pathname === '/api/system/deploy-sync' && method === 'GET') {
    const ip = String(req.socket?.remoteAddress || '');
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) {
      return { status: 403, body: { ok: false, error: '仅限本机访问' } };
    }
    try { return { status: 200, body: { ok: true, data: updater.deploySyncConfig() } }; }
    catch { return { status: 200, body: { ok: true, data: { enabled: true, intervalMinutes: 1 } } }; }
  }

  // 计算类接口：同一套引擎逻辑，按来源上下文输出两套口径
  if (method === 'POST' && calcRoutes[pathname]) {
    const raw = clientCtx.run({ client }, () => calcRoutes[pathname](body));
    const result = client === 'web' ? webRelax(raw) : raw;
    if (result.error) return { status: 400, body: { ok: false, ...result } };
    db.logVisit(pathname.split('/')[2]);
    if (result.banwordHits) db.logBanwordHits([{ module: pathname, count: result.banwordHits }]);
    // 自动入历史记录
    if (body.save !== false) {
      db.addRecord({
        userId, module: pathname.split('/')[2],
        input: readableInputSummary(pathname.split('/')[2], body),
        result, interpretVersion: result.version || 'v1',
      });
    }
    return { status: 200, body: { ok: true, data: result } };
  }

  if (pathname === '/api/poster' && method === 'POST') {
    const poster = clientCtx.run({ client }, () => posterOf(body));
    return { status: 200, body: { ok: true, data: client === 'web' ? webRelax(poster) : poster } };
  }

  // 结果分享卡片：匿名可建可读，只存前端主动公开的脱敏摘要（公开内容统一按审核口径清洗）
  const SHARE_PATHS = {
    liuyao: '/liuyao', meihua: '/meihua', bazi: '/bazi', 'bazi-match': '/bazi-match',
    'shengxiao-match': '/shengxiao?tab=match', naming: '/naming', 'name-analyze': '/name-analyze',
    number: '/number', zodiac: '/zodiac', shengxiao: '/shengxiao', mole: '/mole',
    face: '/face', palm: '/palm', blood: '/blood', hexagrams: '/hexagrams',
    ganzhi: '/ganzhi', huangli: '/huangli', mind: '/mind', dream: '/dream',
    tarot: '/tarot', liuren: '/liuren', lot: '/lot', annual: '/annual-lot',
    personality64: '/personality64?tab=64', ie: '/personality64?tab=ie',
  };
  function shareSafeText(v, max) {
    const raw = String(v ?? '').replace(/[\u0000-\u001f<>"']/g, ' ').trim().slice(0, max);
    return clientCtx.run({ client: 'miniapp' }, () => sanitizeText(raw).text).trim().slice(0, max);
  }
  if (pathname === '/api/share' && method === 'POST') {
    const module = String(body.module || '');
    const path = SHARE_PATHS[module];
    if (!path) return { status: 400, body: { ok: false, error: '暂不支持分享该模块', code: 'BAD_MODULE' } };
    const title = shareSafeText(body.title, 80);
    const subtitle = shareSafeText(body.subtitle, 100);
    const badge = shareSafeText(body.badge, 24);
    const lines = Array.isArray(body.lines) ? body.lines.map(x => shareSafeText(x, 140)).filter(Boolean).slice(0, 6) : [];
    const tags = Array.isArray(body.tags) ? body.tags.map(x => shareSafeText(x, 24)).filter(Boolean).slice(0, 6) : [];
    if (!title && !lines.length) return { status: 400, body: { ok: false, error: '缺少可分享的结果摘要', code: 'EMPTY_SHARE' } };
    const card = createShareCard({ module, path, title, subtitle, badge, lines, tags });
    db.logVisit('share');
    return { status: 200, body: { ok: true, data: card } };
  }
  const shareMatch = pathname.match(/^\/api\/share\/([A-Za-z0-9_-]{6,20})$/);
  if (shareMatch && method === 'GET') {
    const card = getShareCard(shareMatch[1]);
    return card
      ? { status: 200, body: { ok: true, data: card } }
      : { status: 404, body: { ok: false, error: '分享卡片不存在或已过期', code: 'SHARE_NOT_FOUND' } };
  }

  // 内容库元数据（用户可见内容统一按来源分流；配置/禁词管理接口保持原样供后台读写）
  if (pathname === '/api/meta/hexagrams' && method === 'GET') {
    const q = (url.searchParams.get('q') || '').trim();
    const list = q ? HEXAGRAMS.filter(h => h.name.includes(q) || h.fullName.includes(q) || h.ci.includes(q) || h.keywords.some(k => k.includes(q))) : HEXAGRAMS;
    return { status: 200, body: { ok: true, data: serve(client, () => ({ total: list.length, items: list })) } };
  }
  const hexMatch = pathname.match(/^\/api\/meta\/hexagrams\/(\d+)$/);
  if (hexMatch && method === 'GET') {
    const h = HEXAGRAM_BY_ORDER[Number(hexMatch[1])];
    if (!h) return { status: 404, body: { ok: false, error: '未找到该卦', code: 'NOT_FOUND' } };
    return { status: 200, body: { ok: true, data: serve(client, () => ({ ...h, yaos: getHexagramYaos(h.order) })) } };
  }
  if (pathname === '/api/meta/yao' && method === 'POST') {
    return { status: 200, body: { ok: true, data: serve(client, () => getYao(Number(body.order), Number(body.pos))) } };
  }
  // 进阶注解包（文化内容权益）：起卦者视角白话解读 + 卦辞/彖传/象传与逐爻古籍对照
  if (pathname === '/api/meta/annotation' && method === 'POST') {
    const order = Number(body.order);
    const h = HEXAGRAM_BY_ORDER[order];
    if (!h) return { status: 404, body: { ok: false, error: '未找到该卦', code: 'NOT_FOUND' } };
    const yaos = getHexagramYaos(order).map(y => ({
      pos: y.yaoIndex, name: ['初', '二', '三', '四', '五', '上'][y.yaoIndex - 1],
      reader: y.reader, text: y.text, baihua: y.baihua, point: y.point,
    }));
    return { status: 200, body: { ok: true, data: serve(client, () => ({
      order, name: h.fullName,
      classic: [
        { title: '卦辞', text: h.ci, note: '概括一卦主旨的短句。' },
        { title: '彖传', text: h.tuan, note: '后世对卦辞的解释，多从卦象与卦德入手。' },
        { title: '象传', text: h.xiang, note: '大象论整卦卦象，小象逐爻解释。' },
      ],
      yaos,
      note: '以上为古籍原文与起卦者视角白话解读的文化学习资料，供传统文化阅读参考。',
      ...(client === 'web' ? {} : { disclaimer: DISCLAIMER_LINE }),
    })) } };
  }
  if (pathname === '/api/meta/ganzhi' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ({
      stems: STEMS, branches: BRANCHES, shichen: SHICHEN, solarTerms: SOLAR_TERMS, nayin: NAYIN, huangliSample: HUANGLI_SAMPLE,
      ...(client === 'web' ? {} : { disclaimer: DISCLAIMER_LINE }),
    })) } };
  }
  if (pathname === '/api/meta/banwords' && method === 'GET') {
    return { status: 200, body: { ok: true, data: { words: BANWORDS.map(b => b.word), count: BANWORDS.length } } };
  }
  if (pathname === '/api/meta/config' && method === 'GET') {
    return { status: 200, body: { ok: true, data: db.getConfig() } };
  }
  // 当前版本信息（公开，用于前端展示构建版本号）
  if (pathname === '/api/meta/version' && method === 'GET') {
    return { status: 200, body: { ok: true, data: updater.versionInfo() } };
  }
  // 自愈状态与手动触发：幂等修复运行态文件，返回修复清单
  if (pathname === '/api/meta/self-heal' && method === 'GET') {
    return { status: 200, body: { ok: true, data: db.selfHealStatus() } };
  }
  if (pathname === '/api/meta/self-heal' && method === 'POST') {
    return { status: 200, body: { ok: true, data: db.selfHeal() } };
  }
  if (pathname === '/api/meta/dream' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => dreamCatalog()) } };
  }
  if (pathname === '/api/meta/mind' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => mindCatalog()) } };
  }
  if (pathname === '/api/meta/horoscope' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => signCatalog()) } };
  }
  if (pathname === '/api/meta/industries' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ({ items: INDUSTRY_TYPES.map(t => ({ value: t.key, label: t.label })) })) } };
  }
  if (pathname === '/api/meta/tarot' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ({ spreads: TAROT_SPREADS })) } };
  }
  if (pathname === '/api/meta/lot' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => lotCatalog()) } };
  }
  if (pathname === '/api/annual/catalog' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => annualCatalog({ year: url.searchParams.get('year') })) } };
  }
  if (pathname === '/api/personality64/catalog' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => catalog64()) } };
  }
  if (pathname === '/api/personality64/method' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => reliabilityReport()) } };
  }
  if (pathname === '/api/ie/catalog' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ieCatalog()) } };
  }
  if (pathname === '/api/ie/questions' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ({ count: ieQuestions().length, questions: ieQuestions() })) } };
  }
  if (pathname === '/api/personality64/questions' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ({ mode: url.searchParams.get('mode') === 'full' ? 'full' : 'quick', questions: questionsOf(url.searchParams.get('mode') === 'full' ? 'full' : 'quick') })) } };
  }
  if (pathname === '/api/personality64/profiles' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => ({ total: PROFILES.length, items: PROFILES.map(p => ({ code: p.code, name: p.name, title: p.title, tagline: p.tagline, keywords: p.keywords.slice(0, 3) })) })) } };
  }
  if (pathname === '/api/personality64/profile' && method === 'GET') {
    const p = PROFILE_BY_CODE[String(url.searchParams.get('code') || '').trim()];
    if (!p) return { status: 400, body: { ok: false, error: '未知的人格类型码' } };
    return { status: 200, body: { ok: true, data: serve(client, () => ({ ...p, ...(client === 'web' ? {} : { disclaimer: DISCLAIMER_LINE }) })) } };
  }
  if (pathname === '/api/personality64/compare' && method === 'GET') {
    const r = serve(client, () => compare64(url.searchParams.get('a'), url.searchParams.get('b')));
    if (r.error) return { status: 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  if (pathname === '/api/meta/method-plain' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => methodCatalog()) } };
  }
  if (pathname === '/api/meta/method-plain' && method === 'POST') {
    return { status: 200, body: { ok: true, data: serve(client, () => findMethod(body)) } };
  }
  if (pathname === '/api/huangli/today' && method === 'GET') {
    return { status: 200, body: { ok: true, data: serve(client, () => huangliToday(url.searchParams.get('date') || '')) } };
  }
  if (pathname === '/api/huangli/month' && method === 'GET') {
    const r = serve(client, () => huangliMonth({ year: url.searchParams.get('year'), month: url.searchParams.get('month') }));
    if (r.error) return { status: 400, body: { ok: false, ...r } };
    return { status: 200, body: { ok: true, data: r } };
  }
  if (pathname === '/api/meta/huangli' && method === 'GET') {
    const y = new Date().getFullYear();
    return { status: 200, body: { ok: true, data: serve(client, () => ({ range: lunarRange(), ...huangliBase(), yearTerms: solarTermsOfYear(y) })) } };
  }

  // 历史记录
  if (pathname === '/api/records') {
    if (method === 'GET') {
      return { status: 200, body: { ok: true, data: db.listRecords({
        userId, module: url.searchParams.get('module'), from: url.searchParams.get('from'),
        to: url.searchParams.get('to'), limit: url.searchParams.get('limit'),
      }) } };
    }
    if (method === 'POST') {
      const rec = db.addRecord({ userId, module: body.module, input: body.input, result: body.result, interpretVersion: body.interpretVersion });
      return { status: 200, body: { ok: true, data: rec } };
    }
    if (method === 'DELETE') {
      const id = url.searchParams.get('id');
      if (id) return { status: 200, body: { ok: true, data: { deleted: db.deleteRecord({ userId, id }) } } };
      return { status: 200, body: { ok: true, data: { cleared: db.clearRecords({ userId }) } } };
    }
  }

  // 后台管理
  if (pathname === '/api/admin/overview' && method === 'GET') {
    const stats = db.getStats();
    const shareRate = stats.visits ? Math.round((stats.moduleCounts.poster || 0) / stats.visits * 10000) / 100 : 0;
    return { status: 200, body: { ok: true, data: {
      visits: stats.visits, moduleCounts: stats.moduleCounts, shareRate,
      banwordHitCount: stats.banwordHits.length, recentBanwordHits: stats.banwordHits.slice(-20),
      config: db.getConfig(),
    } } };
  }
  if (pathname === '/api/admin/content' && method === 'GET') {
    return { status: 200, body: { ok: true, data: db.getContentOverrides() } };
  }
  if (pathname === '/api/admin/content' && method === 'POST') {
    try {
      const data = db.saveContentOverride(body);
      return { status: 200, body: { ok: true, data } };
    } catch (e) { return { status: 400, body: { ok: false, error: e.message, code: 'BAD_CONTENT' } }; }
  }
  if (pathname === '/api/admin/config' && method === 'POST') {
    return { status: 200, body: { ok: true, data: db.updateConfig(body) } };
  }
  if (pathname === '/api/admin/banwords' && method === 'GET') {
    const cfg = db.getConfig();
    return { status: 200, body: { ok: true, data: { builtin: BANWORDS, extra: cfg.extraBanwords, enabled: cfg.banwordsEnabled } } };
  }
  if (pathname === '/api/admin/banwords' && method === 'POST') {
    const cfg = db.getConfig();
    const extra = Array.isArray(body.extraBanwords) ? body.extraBanwords : cfg.extraBanwords;
    return { status: 200, body: { ok: true, data: db.updateConfig({ extraBanwords: extra, banwordsEnabled: body.banwordsEnabled ?? cfg.banwordsEnabled }) } };
  }

  // 隐私政策：网页端按数据实际处理方式说明，小程序保留平台审核口径
  if (pathname === '/api/privacy' && method === 'GET') {
    const points = client === 'web'
      ? [
        '游客可使用全部基础测算，记录仅存于本地设备；登录后可选择云端同步。',
        '生辰、手机号、QQ 号等输入在服务端加密存储并默认脱敏展示。',
        '痣相、五官面相、手纹手相采用线稿点选，仅记录您所选部位用于解读。',
        '您可随时在历史记录中单条删除或一键清空全部记录，并可导出个人数据。',
      ]
      : [
        '游客可使用全部基础测算，记录仅存于本地设备；登录后可选择云端同步。',
        '生辰、手机号、QQ 号等敏感输入在服务端加密存储并默认脱敏展示。',
        '不采集与测算无关的设备权限；痣相、五官面相、手纹手相均采用点选，不上传照片。',
        '您可随时在历史记录中单条删除或一键清空全部记录，并可导出个人数据。',
        '本工具为传统文化与民俗知识学习用途，无预测效力，请勿迷信。',
      ];
    return { status: 200, body: { ok: true, data: { title: '隐私政策', points } } };
  }

  return { status: 404, body: { ok: false, error: '接口不存在', code: 'NOT_FOUND' } };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 1024 * 1024) { reject(Object.assign(new Error('请求体过大'), { code: 'BODY_TOO_LARGE' })); req.destroy(); }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}
