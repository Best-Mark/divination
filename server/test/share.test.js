import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'divination-share-'));
process.env.DIVINATION_DATA_DIR = tmp;
const db = await import('../src/store/db.js');
const { handleApi } = await import('../src/routes/api.js');
const { BANWORDS } = await import('../src/data/banwords.js');

function call(client, method, pathname, body, auth = '') {
  const req = Readable.from(body !== undefined ? [JSON.stringify(body)] : []);
  req.method = method;
  req.headers = {
    host: 'divination.microeco.net', 'x-client': client, 'content-type': 'application/json',
    ...(auth ? { authorization: 'Bearer ' + auth } : {}),
  };
  req.socket = { remoteAddress: '127.0.0.1' };
  return handleApi(req, {}, new URL('http://divination.microeco.net' + pathname));
}

test('启动自愈自动建立 shares.json，脏结构自动修复', () => {
  assert.ok(fs.existsSync(path.join(tmp, 'shares.json')));
  fs.writeFileSync(path.join(tmp, 'shares.json'), '{bad json');
  db.selfHeal();
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp, 'shares.json'), 'utf8')), { items: [] });
});

test('结果分享卡片：匿名创建与读取、模块白名单、公开内容清洗与隐私隔离', async () => {
  const bad = await call('web', 'POST', '/api/share', { module: 'unknown', title: 'x' });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.code, 'BAD_MODULE');

  const empty = await call('web', 'POST', '/api/share', { module: 'lot', title: '' });
  assert.equal(empty.status, 400);

  const banned = BANWORDS[0]?.word || '';
  const created = await call('web', 'POST', '/api/share', {
    module: 'annual', title: `2027 专属幸运签 · 第 01 签${banned}`,
    subtitle: '上上签 · 关键词：重启',
    badge: '上上签',
    lines: ['昨天翻篇了，今天先把第一件小事做成。', '夜色走到尽头处，天光先照赶路的人'],
    tags: ['新开始', '被看见'],
    question: '绝不能公开的私人愿望',
    birthYear: 1996,
    phone: '13800138000',
  });
  assert.equal(created.status, 200);
  const card = created.body.data;
  assert.match(card.id, /^[A-Za-z0-9_-]{6,20}$/);
  assert.equal(card.path, '/annual-lot');
  assert.equal(card.views, 0);
  assert.ok(!JSON.stringify(card).includes('绝不能公开的私人愿望'));
  assert.ok(!JSON.stringify(card).includes('13800138000'));
  assert.ok(!card.title.includes(banned));

  const got = await call('web', 'GET', `/api/share/${card.id}`);
  assert.equal(got.status, 200);
  assert.equal(got.body.data.title, card.title);
  assert.equal(got.body.data.views, 1);
  assert.equal(got.body.data.lines.length, 2);

  const missing = await call('web', 'GET', '/api/share/zzzzzzzz');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, 'SHARE_NOT_FOUND');
});

test('分享卡片长度限幅与重复创建互不覆盖', async () => {
  const a = await call('miniapp', 'POST', '/api/share', {
    module: 'liuyao', title: '火风鼎', lines: ['鼎新养护'], tags: ['鼎新'],
  });
  const b = await call('miniapp', 'POST', '/api/share', {
    module: 'liuyao', title: '火风鼎', lines: ['鼎新养护'],
  });
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.notEqual(a.body.data.id, b.body.data.id);
  const long = await call('web', 'POST', '/api/share', {
    module: 'lot', title: '签'.repeat(200), lines: ['测'.repeat(400)],
  });
  assert.equal(long.status, 200);
  assert.ok(long.body.data.title.length <= 80);
  assert.equal(long.body.data.lines[0].length, 140);
});
