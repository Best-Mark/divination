// 排盘与 API 服务入口（零外部依赖）
import http from 'node:http';
import { handleApi } from './routes/api.js';
import { DISCLAIMER_LINE } from './compliance/guard.js';
import * as db from './store/db.js';

const PORT = Number(process.env.PORT) || 3000;

// 进程级兜底：记录未捕获异常与拒绝，避免单次外部失败拖垮服务（不静默吞错）
process.on('unhandledRejection', (reason) => {
  const msg = String(reason?.message || reason);
  console.error('[divination] unhandledRejection:', msg);
  db.logSelfHeal({ kind: 'runtime', file: 'process', action: '未处理异步拒绝已记录', message: msg });
});
process.on('uncaughtException', (err) => {
  const msg = String(err?.message || err);
  console.error('[divination] uncaughtException:', msg);
  db.logSelfHeal({ kind: 'runtime', file: 'process', action: '未捕获异常已记录，服务继续运行', message: msg });
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  // CORS：允许 H5 与小程序开发期跨域访问
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-User-Id,X-Client');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  if (url.pathname === '/api/health') {
    const heal = db.selfHealStatus();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, service: 'divination-server', disclaimer: DISCLAIMER_LINE, selfHeal: { ok: heal.ok, repairs: heal.repairs } }));
    return;
  }
  if (!url.pathname.startsWith('/api/')) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`周易易学线上工具 · 排盘服务运行中\n${DISCLAIMER_LINE}\n`);
    return;
  }
  try {
    const result = await handleApi(req, res, url);
    if (result.redirect) {
      res.writeHead(302, { Location: result.redirect, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    if (result.contentType) {
      res.writeHead(result.status, { 'Content-Type': result.contentType, 'Cache-Control': 'no-store' });
      res.end(result.body);
      return;
    }
    res.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(result.body));
  } catch (e) {
    const msg = String(e?.message || e);
    if (e?.code === 'BODY_TOO_LARGE') {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: msg, code: 'BODY_TOO_LARGE' }));
      return;
    }
    db.logSelfHeal({ kind: 'api', file: url.pathname, action: '请求异常已兜底，未影响其余请求', message: msg });
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: false, error: '服务内部错误，请稍后重试', code: 'INTERNAL', detail: msg }));
  }
});

// 全自动运行态自愈：启动即修复 + 每次读盘校验 + 每 10 分钟后台巡检，无需人工触发
const healTimer = setInterval(() => {
  try { db.selfHeal(); } catch (e) { db.logSelfHeal({ kind: 'runtime', file: 'process', action: '周期自愈巡检异常已记录', message: String(e?.message || e) }); }
}, 10 * 60 * 1000);
healTimer.unref?.();

server.listen(PORT, () => {
  console.log(`[divination] API 已启动 http://localhost:${PORT}`);
  console.log(`[divination] ${DISCLAIMER_LINE}`);
});
