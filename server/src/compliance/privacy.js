// 隐私：手机号/QQ号/生日加密存储与脱敏展示
import crypto from 'node:crypto';

const DEFAULT_KEY = process.env.DIVINATION_SECRET || 'divination-local-default-key-change-in-prod';

function key() {
  return crypto.createHash('sha256').update(DEFAULT_KEY).digest();
}

export function encrypt(plain) {
  if (plain === undefined || plain === null || plain === '') return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

export function decrypt(payload) {
  if (typeof payload !== 'string' || !payload.startsWith('enc:')) return payload;
  const [, ivB64, tagB64, encB64] = payload.split(':');
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(ivB64, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(encB64, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return payload;
  }
}

/** 手机号脱敏：138****1234 */
export function maskPhone(phone) {
  const s = String(phone ?? '');
  return s.length >= 7 ? s.replace(/^(\d{3})\d+(\d{4})$/, '$1****$2') : s;
}

/** QQ号脱敏：保留首尾各 1 位 */
export function maskQQ(qq) {
  const s = String(qq ?? '');
  return s.length >= 3 ? `${s[0]}${'*'.repeat(s.length - 2)}${s[s.length - 1]}` : s;
}

/** 生日脱敏：保留年份 */
export function maskBirthday(dateStr) {
  const s = String(dateStr ?? '');
  return s.length >= 4 ? s.slice(0, 4) + '-**-**' : s;
}

/** 按模块类型对输入摘要脱敏 */
export function maskInputSummary(module, summary) {
  const s = String(summary ?? '');
  if (module === 'number') return s.replace(/\d{7,}/g, m => m.slice(0, 3) + '****' + m.slice(-4));
  if (module === 'bazi' || module === 'name' || module === 'zodiac') return maskBirthday(s);
  return s;
}
