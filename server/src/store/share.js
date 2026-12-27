// 结果分享卡片持久化：只存用户主动公开的脱敏摘要，绝不落原始测算输入
// 复用 db.js 的自愈与原子写入；容量 400 条、90 天过期自动清理
import crypto from 'node:crypto';
import { readData, writeData } from './db.js';

const FILE = 'shares.json';
const MAX_ITEMS = 400;
const TTL_MS = 90 * 24 * 3600 * 1000;

function prune(items) {
  const cutoff = Date.now() - TTL_MS;
  return items.filter(s => Date.parse(s.createdAt || 0) >= cutoff).slice(0, MAX_ITEMS);
}

/** 创建分享卡片：id 为短随机串，同一结果重复创建互不覆盖 */
export function createShareCard(card) {
  const data = readData(FILE, { items: [] });
  const id = crypto.randomBytes(6).toString('base64url');
  const item = {
    id,
    module: card.module,
    path: card.path,
    title: card.title,
    subtitle: card.subtitle || '',
    badge: card.badge || '',
    lines: card.lines || [],
    tags: card.tags || [],
    createdAt: new Date().toISOString(),
    views: 0,
  };
  data.items = prune([item, ...(Array.isArray(data.items) ? data.items : [])]);
  writeData(FILE, data);
  return item;
}

/** 读取分享卡片并累计浏览次数；不存在或过期返回 null */
export function getShareCard(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
  const data = readData(FILE, { items: [] });
  const items = Array.isArray(data.items) ? data.items : [];
  const item = items.find(s => s.id === id);
  if (!item) return null;
  if (Date.parse(item.createdAt || 0) < Date.now() - TTL_MS) return null;
  item.views = (Number(item.views) || 0) + 1;
  data.items = prune(items);
  writeData(FILE, data);
  return item;
}
