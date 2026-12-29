// Checks shared by the assistant and the staff page.
import { readFileSync } from 'node:fs';
const siteHost = new URL(JSON.parse(readFileSync(new URL('./content/site.json', import.meta.url), 'utf8')).url).host;

// Browsers send Origin on every POST, so other websites cannot act for a visitor.
export function sameOrigin(req) {
  try { return [req.headers.host, siteHost].includes(new URL(req.headers.origin).host); } catch { return false; }
}
export const clientIp = req =>
  (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;

export async function readBody(req, max) {
  const parts = []; let size = 0;
  for await (const c of req) { size += c.length; if (size <= max) parts.push(c); }
  if (size > max) throw new RangeError('too large');
  return Buffer.concat(parts);
}
