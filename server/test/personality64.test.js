import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

// 隔离运行态目录，避免污染真实数据
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-p64-'));
process.env.DIVINATION_DATA_DIR = tmp;
const db = await import('../src/store/db.js');
const { handleApi } = await import('../src/routes/api.js');
const { DIMENSIONS, QUESTIONS, PROFILES, PROFILE_BY_CODE } = await import('../src/data/personality64.js');
const { score64, catalog64, questionsOf, compare64 } = await import('../src/engine/personality64.js');
const { DISCLAIMER_LINE, clientCtx } = await import('../src/compliance/guard.js');

const web = (fn) => clientCtx.run({ client: 'web' }, fn);

function call(client, method, pathname, body) {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = { host: 'divination.microeco.net', 'x-client': client, 'content-type': 'application/json' };
  req.socket = { remoteAddress: '127.0.0.1' };
  return handleApi(req, {}, new URL('http://divination.microeco.net' + pathname));
}

function answersFor(letters) {
  const out = {};
  for (const q of QUESTIONS.filter(x => x.mode === 'quick')) {
    out[q.id] = letters.includes(q.key) ? 2 : -2;
  }
  return out;
}

test('六维六十四型数据完整：6 维、18+36 题、64 型唯一题名与画像', () => {
  assert.equal(DIMENSIONS.length, 6);
  assert.equal(QUESTIONS.length, 36);
  assert.equal(QUESTIONS.filter(q => q.mode === 'quick').length, 18);
  assert.equal(PROFILES.length, 64);
  assert.equal(new Set(PROFILES.map(p => p.code)).size, 64);
  assert.equal(new Set(PROFILES.map(p => p.title)).size, 64);
  for (const p of PROFILES) {
    assert.ok(p.name && p.title && p.tagline && p.summary && p.relation && p.career && p.growth);
    assert.equal(p.strengths.length, 2);
    assert.equal(p.blindspots.length, 2);
    assert.equal(p.stack.length, 4);
    assert.ok(PROFILE_BY_CODE[p.code]);
  }
  assert.equal(web(() => catalog64()).totalTypes, 64);
  // 公开题目绝不泄露计分键
  assert.equal(questionsOf('quick').some(q => 'key' in q), false);
});

test('计分：极端答案六维映射正确、类型码与分享摘要齐全、题量不足拦截', () => {
  const soft = web(() => score64({ answers: answersFor(['I', 'N', 'F', 'P', 'O', 'H']) }));
  assert.equal(soft.code, 'INFP-OH');
  assert.equal(soft.name, '调停者 · 慎热型');
  assert.equal(soft.dimensions.length, 6);
  assert.equal(soft.dominant.key, 'EI');
  assert.equal(soft.stack.length, 4);
  assert.equal(soft.shareDigest.code, 'INFP-OH');
  assert.equal(soft.shareDigest.title, soft.title);
  assert.equal(soft.disclaimer, undefined);

  const firm = web(() => score64({ answers: answersFor(['E', 'S', 'T', 'J', 'A', 'C']) }));
  assert.equal(firm.code, 'ESTJ-AC');
  assert.equal(firm.name, '总经理 · 笃静型');
  assert.notEqual(firm.title, soft.title);
  assert.equal(web(() => score64({ answers: { 1: 2 } })).error, '请至少完成 12 题，再照见自己的类型');
  assert.equal(web(() => score64({ mode: 'full', answers: answersFor(['E', 'S', 'T', 'J', 'A', 'C']) })).error, '请至少完成 24 题，再照见自己的类型');
});

test('两型合参：同气相求与异势相成、非法码拒绝', () => {
  const same = web(() => compare64('INTJ-AC', 'INTJ-AC'));
  assert.equal(same.score, 100);
  assert.equal(same.label, '同气相求');
  const diff = web(() => compare64('INTJ-AC', 'ESFP-OH'));
  assert.equal(diff.score >= 40, true);
  assert.equal(diff.score <= 98, true);
  assert.ok(diff.label && diff.summary);
  assert.ok(compare64('INTJ-AC', 'NOPE-XX').error);
});

test('API：目录/题库/名录/档案/合参/提交全链路，网页端放开、小程序留边界', async () => {
  const cat = await call('web', 'GET', '/api/personality64/catalog');
  assert.equal(cat.status, 200);
  assert.equal(cat.body.data.totalTypes, 64);
  assert.equal(cat.body.data.disclaimer, undefined);

  const qs = await call('web', 'GET', '/api/personality64/questions?mode=full');
  assert.equal(qs.body.data.questions.length, 36);
  assert.equal('key' in qs.body.data.questions[0], false);

  const list = await call('web', 'GET', '/api/personality64/profiles');
  assert.equal(list.body.data.total, 64);
  const one = await call('web', 'GET', '/api/personality64/profile?code=INTJ-AC');
  assert.equal(one.body.data.title, '定盘谋远');
  const bad = await call('web', 'GET', '/api/personality64/profile?code=BAD');
  assert.equal(bad.status, 400);

  const cmp = await call('web', 'GET', '/api/personality64/compare?a=INTJ-AC&b=ESFP-OH');
  assert.equal(cmp.status, 200);
  assert.ok(cmp.body.data.score);

  const r = await call('web', 'POST', '/api/personality64/submit', { answers: answersFor(['I', 'N', 'T', 'J', 'A', 'C']), save: false });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.code, 'INTJ-AC');
  assert.equal(r.body.data.disclaimer, undefined);

  const mini = await call('miniapp', 'POST', '/api/personality64/submit', { answers: answersFor(['I', 'N', 'T', 'J', 'A', 'C']), save: false });
  assert.equal(mini.body.data.disclaimer, DISCLAIMER_LINE);
});

test('青玉澄明配色纳入后台呈现白名单，非法值回落默认', () => {
  db.updateConfig({ colorTheme: 'qingyu-mint' });
  assert.equal(db.getConfig().colorTheme, 'qingyu-mint');
  db.updateConfig({ colorTheme: 'bogus-theme' });
  assert.equal(db.getConfig().colorTheme, 'default');
});

test('I 人 / E 人快测：10 题四轴、五档落位、API 与来源分流', async () => {
  const { IE_QUESTIONS, IE_AXES, IE_LABELS } = await import('../src/data/personality64.js');
  const { scoreIE, ieQuestions, ieCatalog } = await import('../src/engine/personality64.js');
  assert.equal(IE_QUESTIONS.length, 10);
  assert.equal(IE_AXES.length, 4);
  assert.equal(IE_LABELS.length, 5);
  assert.equal('key' in ieQuestions()[0], false);
  assert.equal(web(() => ieCatalog()).title, 'I 人 / E 人快测');

  const eAnswers = Object.fromEntries(IE_QUESTIONS.map(q => [q.id, q.key === 'E' ? 2 : -2]));
  const iAnswers = Object.fromEntries(IE_QUESTIONS.map(q => [q.id, q.key === 'I' ? 2 : -2]));
  const midAnswers = Object.fromEntries(IE_QUESTIONS.map(q => [q.id, 0]));
  const e = web(() => scoreIE({ answers: eAnswers }));
  const i = web(() => scoreIE({ answers: iAnswers }));
  const x = web(() => scoreIE({ answers: midAnswers }));
  assert.equal(e.code, 'E+'); assert.equal(e.ePercent, 100);
  assert.equal(i.code, 'I+'); assert.equal(i.iPercent, 100);
  assert.equal(x.code, 'X'); assert.equal(x.axes.length, 4);
  assert.equal(e.disclaimer, undefined);
  assert.equal(scoreIE({ answers: { 101: 2 } }).error, '请至少完成 7 题，再看看你的社交电量');

  const qRes = await call('web', 'GET', '/api/ie/questions');
  assert.equal(qRes.body.data.questions.length, 10);
  const r = await call('web', 'POST', '/api/ie/submit', { answers: eAnswers, save: false });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.code, 'E+');
  assert.equal(r.body.data.disclaimer, undefined);
  const mini = await call('miniapp', 'POST', '/api/ie/submit', { answers: iAnswers, save: false });
  assert.equal(mini.body.data.disclaimer, DISCLAIMER_LINE);
});

test('人格测试结果分享卡片：I/E 与六十四型均按脱敏摘要落库', async () => {
  for (const [module, title] of [['ie', 'I人 / E人快测 · 悦群有度型 E 人'], ['personality64', '六十四型人格 · INTJ-AC 定盘谋远']]) {
    const r = await call('web', 'POST', '/api/share', { module, title, subtitle: '白话摘要', badge: 'E', lines: ['一句正向提示'], tags: ['自持'] });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.module, module);
    assert.ok(r.body.data.path.includes('/personality64?tab='));
    const get = await call('web', 'GET', '/api/share/' + r.body.data.id);
    assert.equal(get.status, 200);
    assert.equal(get.body.data.title, title);
  }
});
