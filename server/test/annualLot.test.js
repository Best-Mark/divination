import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

// 隔离运行态目录，避免污染真实数据
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-annual-'));
process.env.DIVINATION_DATA_DIR = tmp;
const db = await import('../src/store/db.js');
const users = await import('../src/store/users.js');
const { handleApi } = await import('../src/routes/api.js');
const { annualDraw, annualCatalog, annualLotYear } = await import('../src/engine/annualLot.js');
const { ANNUAL_LOTS, ANNUAL_LOT_GRADES } = await import('../src/data/annualLot.js');
const { clientCtx, DISCLAIMER_LINE } = await import('../src/compliance/guard.js');

const adminToken = users.registerUser({ username: 'admin', password: 'secret123' }).token;
function call(client, method, pathname, body) {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = {
    host: 'divination.microeco.net', 'x-client': client, 'content-type': 'application/json',
    authorization: 'Bearer ' + adminToken,
  };
  req.socket = { remoteAddress: '127.0.0.1' };
  return handleApi(req, {}, new URL('http://divination.microeco.net' + pathname));
}

test('年度专属幸运签：16 支签字段齐全、年度占位符替换、确定性', () => {
  assert.equal(ANNUAL_LOTS.length, 16);
  assert.equal(annualCatalog({ year: 2027 }).total, 16);
  assert.equal(annualLotYear(2027), 2027);
  const seen = new Set();
  for (let i = 0; i < ANNUAL_LOTS.length; i++) {
    const r = clientCtx.run({ client: 'web' }, () => annualDraw({ year: 2027, seed: i }));
    seen.add(r.no);
    assert.ok(ANNUAL_LOT_GRADES.includes(r.grade));
    assert.ok(r.name && r.line && r.keyword && r.poem.length === 2);
    assert.equal(r.tags.length, 3);
    assert.ok(r.luckyColor.name && /^#[0-9a-f]{6}$/i.test(r.luckyColor.hex));
    assert.ok(r.luckyNumber >= 1 && r.luckyNumber <= 9);
    assert.ok(r.luckyTime);
    assert.ok(r.note.includes('2027 小叮嘱'));
    assert.ok(!r.note.includes('{year}'));
    assert.ok(r.tasks.length >= 3 && !r.tasks.some(t => t.includes('{year}')));
    assert.ok(r.essay.lead);
    assert.ok(r.scoreNote);
  }
  assert.equal(seen.size, 16);
  const a = clientCtx.run({ client: 'web' }, () => annualDraw({ year: 2027, seed: 42, question: '顺遂' }));
  const b = clientCtx.run({ client: 'web' }, () => annualDraw({ year: 2027, seed: 42, question: '顺遂' }));
  assert.deepEqual(a, b);
});

test('换一支签不连抽重复，网页端放开、小程序保留合规边界', () => {
  const first = clientCtx.run({ client: 'web' }, () => annualDraw({ year: 2027, seed: 2 }));
  const second = clientCtx.run({ client: 'web' }, () => annualDraw({ year: 2027, seed: 2, excludeNo: first.no }));
  assert.notEqual(second.no, first.no);
  const mini = clientCtx.run({ client: 'miniapp' }, () => annualDraw({ year: 2027, seed: 2 }));
  assert.equal(mini.disclaimer, DISCLAIMER_LINE);
  assert.ok(mini.redline);
});

test('年度签 API 与金粉开运配色持久化', async () => {
  const cat = await call('web', 'GET', '/api/annual/catalog?year=2027');
  assert.equal(cat.status, 200);
  assert.equal(cat.body.data.year, 2027);
  assert.equal(cat.body.data.total, 16);

  const r = await call('web', 'POST', '/api/annual/lot', { year: 2027, seed: 5, save: false });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.year, 2027);
  assert.equal(r.body.data.disclaimer, undefined);
  assert.equal(r.body.data.tasks.length >= 3, true);

  const mini = await call('miniapp', 'POST', '/api/annual/lot', { year: 2027, seed: 5, save: false });
  assert.equal(mini.body.data.disclaimer, DISCLAIMER_LINE);

  // 不带 seed 的连续接收：每次随机，且传入 excludeNo 时绝不与当前签重复
  const first = await call('web', 'POST', '/api/annual/lot', { year: 2027, save: false });
  const second = await call('web', 'POST', '/api/annual/lot', { year: 2027, excludeNo: first.body.data.no, save: false });
  assert.notEqual(second.body.data.no, first.body.data.no);

  const saved = db.updateConfig({ colorTheme: 'gold-festive' });
  assert.equal(saved.colorTheme, 'gold-festive');
  assert.equal(db.getConfig().colorTheme, 'gold-festive');
  assert.equal(db.updateConfig({ colorTheme: 'bogus-theme' }).colorTheme, 'purple-vision');
});
