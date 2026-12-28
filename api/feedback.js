import { put } from '@vercel/blob';
import { createHash, randomUUID } from 'node:crypto';

const allowed = new Set(['https://reverieplayer.vercel.app', 'https://yashmishra9.github.io']);
const platforms = new Set(['Windows', 'Android', 'Both', 'Web player', 'Website preview']);
const motions = new Set(['Less', 'Just right', 'More', 'Unsure']);
const attempts = new Map();

// Small per-instance burst guard. Never store addresses in a feedback record.
function overLimit(req) {
  const now = Date.now();
  const address = req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  const key = createHash('sha256').update(String(address)).digest('hex');
  let entry = attempts.get(key);
  if (!entry || entry.until <= now) {
    if (attempts.size >= 2000) attempts.delete(attempts.keys().next().value);
    entry = { count: 0, until: now + 60000 };
    attempts.set(key, entry);
  }
  return ++entry.count > 5;
}

export function handler(write) {
  return async function feedback(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Origin');
    const reply = status => res.status(status).json({ ok: status === 201 });
    if (!allowed.has(req.headers.origin)) return reply(403);
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return reply(405);
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return reply(415);
    if (Number(req.headers['content-length']) > 12000) return reply(413);
    let data;
    try {
      data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    } catch { return reply(400); }
    if (!data || !platforms.has(data.platform) || !motions.has(data.motion) || data.website ||
        typeof data.lyrics !== 'string' || typeof data.suggestion !== 'string' ||
        data.lyrics.length > 1000 || data.suggestion.length > 1000) return reply(400);
    const lyrics = data.lyrics.trim(), suggestion = data.suggestion.trim();
    if (!lyrics && !suggestion && data.motion === 'Unsure') return reply(400);
    if (overLimit(req)) return reply(429);

    const received = new Date().toISOString();
    const record = { received, version: '1.1.0', platform: data.platform, motion: data.motion, lyrics, suggestion };
    try {
      await write('feedback/' + received.slice(0,10) + '/' + randomUUID() + '.json',
        JSON.stringify(record, null, 2), {access: 'private', contentType: 'application/json'});
      return reply(201);
    } catch {
      return reply(503);
    }
  };
}
export default handler(put);
