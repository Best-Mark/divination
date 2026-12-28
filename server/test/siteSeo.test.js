import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import crypto from 'node:crypto';

// 隔离测试运行态目录：必须在导入 db.js 之前设置
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-seo-'));
process.env.DIVINATION_DATA_DIR = tmp;
const db = await import('../src/store/db.js');
const users = await import('../src/store/users.js');
const { handleApi } = await import('../src/routes/api.js');
const siteCfg = await import('../../h5/src/config/site.js');

const adminToken = users.registerUser({ username: 'admin', password: 'secret123' }).token;
const call = (method, pathname, body) => {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = { host: 'divination.microeco.net', 'x-client': 'web', 'content-type': 'application/json', authorization: 'Bearer ' + adminToken };
  req.socket = { remoteAddress: '127.0.0.1' };
  return handleApi(req, {}, new URL('http://divination.microeco.net' + pathname));
};

test('站点管理与 SEO 默认配置与后台持久化', () => {
  const cfg = db.getConfig();
  assert.equal(cfg.siteName, '周易易学工具');
  assert.equal(cfg.siteSubtitle, '问道先问心 · 心诚方为正');
  assert.equal(cfg.siteSeal, '易');
  assert.equal(cfg.seoRobots, 'index,follow');
  assert.equal(cfg.seoCanonical, '');
  assert.equal(cfg.seoJsonLd, true);
  assert.ok(cfg.seoDescription.length > 20);
  assert.ok(cfg.seoKeywords.includes('六爻'));

  const saved = db.updateConfig({
    siteName: '玄门问道',
    siteSubtitle: '心诚方为正',
    siteSeal: '玄',
    seoTitle: '玄门问道 · 易学典藏',
    seoDescription: '传统易学文化学习查阅',
    seoKeywords: '玄门,周易',
    seoRobots: 'index,nofollow',
    seoCanonical: 'https://example.com/',
    seoOgImage: 'https://example.com/og.png',
    seoJsonLd: false,
  });
  assert.equal(saved.siteName, '玄门问道');
  assert.equal(saved.seoJsonLd, false);
  assert.equal(db.getConfig().siteName, '玄门问道');

  // 后端 API 读取与保存同口径
  return call('GET', '/api/meta/config').then(async (r) => {
    assert.equal(r.status, 200);
    assert.equal(r.body.data.siteName, '玄门问道');
    assert.equal(r.body.data.wxAppSecret, undefined);
    const post = await call('POST', '/api/admin/config', { siteName: '归真易学', seoCanonical: '' });
    assert.equal(post.status, 200);
    assert.equal(post.body.data.siteName, '归真易学');
    assert.equal(post.body.data.seoCanonical, '');
    assert.equal(post.body.data.seoJsonLd, false);
  });
});

test('站点与 SEO 脏值回落默认、非法链接不落库', () => {
  const clean = db.updateConfig({
    siteName: '   ',
    siteSeal: 123,
    seoRobots: 'follow',
    seoCanonical: 'javascript:alert(1)',
    seoOgImage: 'data:text/html,evil',
    seoJsonLd: 'false',
  });
  assert.equal(clean.siteName, '周易易学工具');
  assert.equal(clean.siteSeal, '易');
  assert.equal(clean.seoRobots, 'index,follow');
  assert.equal(clean.seoCanonical, '');
  assert.equal(clean.seoOgImage, '');
  assert.equal(clean.seoJsonLd, true);
});

test('前端站点与 SEO 构建器：标题按路由、域名动态推导、结构化数据完整', () => {
  const c = siteCfg.sanitizeSite({ ...siteCfg.DEFAULT_SITE, seoCanonical: '' });
  const origin = 'https://divination.microeco.net';
  assert.equal(siteCfg.titleOf(c, '/'), c.seoTitle);
  assert.match(siteCfg.titleOf(c, '/liuyao'), /^六爻排盘 · /);
  assert.equal(siteCfg.canonicalOf(c, origin, '/'), origin + '/');
  assert.equal(siteCfg.canonicalOf(c, origin, '/admin'), origin + '/admin');
  assert.equal(siteCfg.canonicalOf(c, origin, '/'), origin + '/');
  assert.equal(siteCfg.robotsOf(c, '/admin'), 'noindex,nofollow');
  assert.equal(siteCfg.robotsOf(c, '/login'), 'noindex,nofollow');
  assert.equal(siteCfg.robotsOf(c, '/'), 'index,follow');

  const ld = siteCfg.structuredDataOf(c, '/liuyao', origin);
  assert.equal(ld['@context'], 'https://schema.org');
  assert.deepEqual(ld['@graph'].map(n => n['@type']), ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList']);
  assert.equal(ld['@graph'][0].name, c.siteName);
  assert.equal(ld['@graph'][1].url, origin);
  assert.equal(ld['@graph'][2].url, `${origin}/#/liuyao`);
  assert.equal(ld['@graph'][3].itemListElement.length, 3);
  assert.equal(ld['@graph'][3].itemListElement[2].name, '六爻排盘');
  assert.match(siteCfg.faviconOf('玄'), /%E7%8E%84/);
});

test('分享封面与分享卡片：默认内置封面、自定义覆盖、按当前域名推导', () => {
  const c = siteCfg.sanitizeSite(siteCfg.DEFAULT_SITE);
  const origin = 'https://divination.microeco.net';
  assert.equal(siteCfg.shareImageOf(c, origin, '/'), origin + '/og-cover.png');
  assert.equal(siteCfg.shareImageOf(c, origin, '/sub/'), origin + '/sub/og-cover.png');
  const custom = siteCfg.sanitizeSite({ ...c, seoOgImage: 'https://cdn.example.com/og.png' });
  assert.equal(siteCfg.shareImageOf(custom, origin, '/'), 'https://cdn.example.com/og.png');
  const rel = siteCfg.sanitizeSite({ ...c, seoOgImage: '/my-cover.png' });
  assert.equal(siteCfg.shareImageOf(rel, origin, '/'), origin + '/my-cover.png');

  const info = siteCfg.shareInfoOf(c, '/liuyao', origin, '/');
  assert.equal(info.title, siteCfg.titleOf(c, '/liuyao'));
  assert.equal(info.description, siteCfg.descriptionOf(c, '/liuyao'));
  assert.equal(info.image, origin + '/og-cover.png');
  assert.equal(info.link, origin + '/#/liuyao');
});

test('微信分享签名接口：匿名放行、未配置回落、按当前域名签名并缓存票据', async () => {
  const off = await call('GET', '/api/meta/wx-share-sign?path=%2Fliuyao');
  assert.equal(off.status, 200);
  assert.equal(off.body.data.enabled, false);

  // 分享卡片签名与微信登录开关解耦：关闭登录也能定制分享卡片
  db.updateConfig({ wxLoginEnabled: false, wxAppId: 'wx_test_appid', wxAppSecret: 'test_secret_value' });
  const originalFetch = globalThis.fetch;
  let hits = 0;
  globalThis.fetch = async (url) => {
    hits += 1;
    const body = String(url).includes('/cgi-bin/token')
      ? { access_token: 'MOCK_TOKEN', expires_in: 7200 }
      : { errcode: 0, ticket: 'MOCK_TICKET', expires_in: 7200 };
    return { ok: true, json: async () => body };
  };
  try {
    const r = await call('GET', '/api/meta/wx-share-sign?path=%2Fliuyao');
    assert.equal(r.status, 200);
    const s = r.body.data;
    assert.equal(s.enabled, true);
    assert.equal(s.appId, 'wx_test_appid');
    assert.equal(s.url, 'https://divination.microeco.net/liuyao');
    const expected = crypto.createHash('sha1').update(
      `jsapi_ticket=MOCK_TICKET&noncestr=${s.nonceStr}&timestamp=${s.timestamp}&url=${s.url}`,
    ).digest('hex');
    assert.equal(s.signature, expected);
    const r2 = await call('GET', '/api/meta/wx-share-sign?path=%2Fmind');
    assert.equal(r2.body.data.enabled, true);
    assert.equal(r2.body.data.url, 'https://divination.microeco.net/mind');
    assert.equal(hits, 2, 'token 与 jsapi_ticket 应命中进程内缓存');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
