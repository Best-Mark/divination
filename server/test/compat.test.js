import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

// 隔离运行态目录，避免污染真实数据
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-compat-'));
process.env.DIVINATION_DATA_DIR = tmp;
const { handleApi } = await import('../src/routes/api.js');
const { drawLot, lotCatalog } = await import('../src/engine/fun.js');
const { matchShengxiao, matchBazi } = await import('../src/engine/compat.js');
const { clientCtx, DISCLAIMER_LINE } = await import('../src/compliance/guard.js');
const { LOT_CAREER, LOT_LOVE, LOT_WEALTH, LOT_CATEGORIES, LOT_CATEGORY_ESSAY } = await import('../src/data/compat.js');

function call(client, method, pathname, body) {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = { host: 'divination.microeco.net', 'x-client': client, 'content-type': 'application/json' };
  req.socket = { remoteAddress: '127.0.0.1' };
  return handleApi(req, {}, new URL('http://divination.microeco.net' + pathname));
}

test('灵签四类目录：综合 32 签，事业/姻缘/财运各 16 支专属签', () => {
  assert.deepEqual(lotCatalog().categories.map(c => c.key), ['general', 'career', 'love', 'wealth']);
  assert.equal(LOT_CAREER.length, 16);
  assert.equal(LOT_LOVE.length, 16);
  assert.equal(LOT_WEALTH.length, 16);
  assert.equal(LOT_CATEGORIES.length, 4);
  for (const key of ['career', 'love', 'wealth']) {
    assert.ok(LOT_CATEGORY_ESSAY[key].high && LOT_CATEGORY_ESSAY[key].mid && LOT_CATEGORY_ESSAY[key].cautious);
    const r = clientCtx.run({ client: 'web' }, () => drawLot({ seed: 9, category: key }));
    assert.equal(r.category, key);
    assert.equal(r.poolTotal, 16);
    assert.equal(r.poem.length, 2);
    assert.ok(r.meaning && r.story && r.advice);
    assert.ok(r.essay.lead.includes({ career: '事业签', love: '姻缘签', wealth: '财运签' }[key]));
    assert.deepEqual(r, clientCtx.run({ client: 'web' }, () => drawLot({ seed: 9, category: key })));
  }
  // 四类签诗互不串池
  const poems = new Set(['general', 'career', 'love', 'wealth'].map(k => drawLot({ seed: 3, category: k }).poem.join('')));
  assert.equal(poems.size, 4);
  // 未知分类自愈回落综合签
  assert.equal(drawLot({ seed: 3, category: 'unknown' }).category, 'general');
});

test('生肖配对：六合/三合/冲害刑、年份反查与场景落点', () => {
  const he = clientCtx.run({ client: 'web' }, () => matchShengxiao({ a: '鼠', b: '牛', relation: 'love' }));
  assert.equal(he.relation, '六合');
  assert.equal(he.tier, '大吉');
  assert.ok(he.essay.lead.includes('六合'));
  assert.equal(he.points.length, 3);

  const byYear = matchShengxiao({ birthYearA: 1990, birthYearB: 1994 });
  assert.equal(byYear.a.name, '马');
  assert.equal(byYear.b.name, '狗');
  assert.equal(byYear.relation, '三合');
  assert.equal(matchShengxiao({ a: '鼠', b: '马' }).relation, '相冲');
  assert.equal(matchShengxiao({ a: '龙', b: '龙' }).relation, '同属');
  assert.equal(matchShengxiao({ a: '鼠', b: '牛', relation: 'cooperation' }).sceneLabel, '合作');
  assert.ok(matchShengxiao({ a: '不存在的属相', b: '牛' }).error);
});

test('八字合婚：双方四柱、五维合参与白话释义', () => {
  const r = clientCtx.run({ client: 'web' }, () => matchBazi({
    personA: { year: 1990, month: 5, day: 12, hour: 8, gender: 'male' },
    personB: { year: 1992, month: 8, day: 20, hour: 14, gender: 'female' },
    relation: 'love',
  }));
  assert.equal(r.a.pillars.length, 4);
  assert.equal(r.b.pillars.length, 4);
  assert.equal(r.aspects.length, 5);
  assert.deepEqual(r.aspects.map(x => x.key), ['dayBranch', 'dayMaster', 'nayin', 'wuxing', 'cross']);
  assert.ok(r.methodPlain.stamps.length > 0);
  assert.ok(r.essay.lead);
  const mini = clientCtx.run({ client: 'miniapp' }, () => matchBazi({
    personA: { year: 1990, month: 5, day: 12, hour: 8, gender: 'male' },
    personB: { year: 1992, month: 8, day: 20, hour: 14, gender: 'female' },
  }));
  assert.equal(mini.disclaimer, DISCLAIMER_LINE);
});

test('新增热门合参 API 与灵签分类 API 全链路', async () => {
  const cat = await call('web', 'GET', '/api/meta/lot');
  assert.equal(cat.status, 200);
  assert.equal(cat.body.data.categories.length, 4);

  const sx = await call('web', 'POST', '/api/shengxiao/match', { a: '鼠', b: '牛', relation: 'love', save: false });
  assert.equal(sx.status, 200);
  assert.equal(sx.body.data.relation, '六合');
  assert.equal(sx.body.data.tier, '大吉');

  const bz = await call('web', 'POST', '/api/bazi/match', {
    personA: { year: 1990, month: 5, day: 12, hour: 8, gender: 'male' },
    personB: { year: 1992, month: 8, day: 20, hour: 14, gender: 'female' },
    relation: 'cooperation', save: false,
  });
  assert.equal(bz.status, 200);
  assert.equal(bz.body.data.aspects.length, 5);
  assert.equal(bz.body.data.sceneLabel, '合作');

  for (const key of ['career', 'love', 'wealth']) {
    const lot = await call('web', 'POST', '/api/lot/draw', { category: key, seed: 5, save: false });
    assert.equal(lot.status, 200);
    assert.equal(lot.body.data.category, key);
    assert.equal(lot.body.data.poolTotal, 16);
    assert.equal(lot.body.data.disclaimer, undefined);
  }
});
