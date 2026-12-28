import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

// 隔离测试运行态目录：必须在导入 db.js 之前设置
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-heal-'));
process.env.DIVINATION_DATA_DIR = tmp;
const db = await import('../src/store/db.js');
const { handleApi } = await import('../src/routes/api.js');

const cfgFile = () => path.join(tmp, 'config.json');
const read = (name) => JSON.parse(fs.readFileSync(path.join(tmp, name), 'utf8'));

test('启动即幂等自愈：缺省数据文件自动建立', () => {
  const status = db.selfHealStatus();
  assert.equal(status.ok, true);
  assert.equal(status.files.length, 9);
  assert.ok(status.files.every(f => f.exists));
  assert.equal(db.getConfig().uiLanguage, 'simplified');
  assert.equal(db.getConfig().colorTheme, 'purple-vision');
  assert.equal(db.getConfig().uiLayout, 'vision');
  assert.deepEqual(db.selfHeal().repaired, []);
});

test('损坏的配置文件自动重建并回落默认', () => {
  fs.writeFileSync(cfgFile(), '{broken json');
  const cfg = db.getConfig();
  assert.equal(cfg.uiLanguage, 'simplified');
  assert.equal(cfg.freeQuota, 10);
  assert.equal(read('config.json').uiLanguage, 'simplified');
  assert.ok(db.selfHealStatus().repairs >= 1);
});

test('配置脏字段回落默认并回写修复', () => {
  fs.writeFileSync(cfgFile(), JSON.stringify({
    uiLanguage: 'klingon', colorTheme: 'unknown', uiFont: 'comic', uiLayout: 'bogus',
    freeQuota: -9, extraBanwords: 'not-an-array', banwordsEnabled: 'yes',
  }));
  const cfg = db.getConfig();
  assert.equal(cfg.uiLanguage, 'simplified');
  assert.equal(cfg.colorTheme, 'purple-vision');
  assert.equal(cfg.uiLayout, 'vision');
  assert.equal(cfg.uiFont, 'default');
  assert.equal(cfg.freeQuota, 10);
  assert.deepEqual(cfg.extraBanwords, []);
  assert.equal(cfg.banwordsEnabled, true);
  assert.equal(read('config.json').uiLanguage, 'simplified');
});

test('记录与统计文件结构损坏时自动修复', () => {
  fs.writeFileSync(path.join(tmp, 'records.json'), '{"wrong":"shape"}');
  fs.writeFileSync(path.join(tmp, 'stats.json'), JSON.stringify({ visits: 'abc', moduleCounts: [], banwordHits: null }));
  fs.writeFileSync(path.join(tmp, 'content.json'), 'null');
  const r = db.selfHeal();
  assert.equal(r.ok, true);
  assert.ok(r.repaired.length >= 3);
  assert.deepEqual(read('records.json'), []);
  assert.deepEqual(read('stats.json'), { visits: 0, moduleCounts: {}, banwordHits: [] });
  assert.deepEqual(read('content.json'), { hexagrams: {}, yaos: {}, templates: {}, versions: [] });
  // 幂等：再次自检无新增修复
  assert.deepEqual(db.selfHeal().repaired, []);
});

test('自愈状态接口 GET/POST 正常响应', async () => {
  const url = new URL('http://localhost/api/meta/self-heal');
  const req = { method: 'GET', headers: {}, socket: { remoteAddress: '127.0.0.1' } };
  const get = await handleApi(req, {}, url);
  assert.equal(get.status, 200);
  assert.equal(get.body.ok, true);
  assert.equal(get.body.data.ok, true);
  assert.equal(typeof get.body.data.repairs, 'number');

  fs.writeFileSync(path.join(tmp, 'stats.json'), 'bad');
  const { registerUser } = await import('../src/store/users.js');
  const admin = registerUser({ username: 'healadmin', password: 'secret123' });
  const postReq = Readable.from([]);
  postReq.method = 'POST';
  postReq.headers = { authorization: 'Bearer ' + admin.token };
  postReq.socket = { remoteAddress: '127.0.0.1' };
  const post = await handleApi(postReq, {}, url);
  assert.equal(post.status, 200);
  assert.equal(post.body.data.repaired.length, 1);
  assert.equal(read('stats.json').visits, 0);
});

test('同一失败自愈日志限频：交替日志下 1 分钟内最多 3 次，防止重复循环刷屏', () => {
  const before = db.selfHealStatus().repairs;
  for (let i = 0; i < 12; i++) {
    db.logSelfHeal({ kind: 'update', file: 'version.json', action: '自愈更新失败并回读', message: 'Command failed: git fetch' });
    db.logSelfHeal({ kind: 'runtime', file: 'process', action: '其他巡检', message: `seq-${i}` });
  }
  assert.equal(db.selfHealStatus().repairs - before, 3 + 12);
});
