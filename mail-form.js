import express from 'express';

const TYPE_LABELS = Object.freeze({growth: 'مشاوره رشد کسب‌وکار', clinic: 'مشاوره کلینیکی', private: 'آموزش خصوصی', team: 'آموزش سازمانی یا دوره عمومی', project: 'هویت برند یا سایت', other: 'موضوع دیگر'});
const MODES = new Set(['', 'حضوری', 'آنلاین', 'فرقی ندارد']);
const DESTINATION = 'bj@kimgroup.ir';
const normalizeDigits = (s) => s.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit <= '۹' ? 0x06f0 : 0x0660)));

export function validateRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const limits = {type: 20, name: 100, phone: 40, email: 254, biz: 150, mode: 20, topic: 120, note: 2000, src: 24};
  const result = {};
  for (const [key, limit] of Object.entries(limits)) {
    const raw = body[key] ?? '';
    if (typeof raw !== 'string' || raw.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw)) return null;
    result[key] = raw.trim();
  }
  if (!Object.hasOwn(TYPE_LABELS, result.type) || !result.name || !MODES.has(result.mode)) return null;
  if (/\r|\n/.test(result.email) || (result.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(result.email))) return null;
  if (result.phone) {
    const p = normalizeDigits(result.phone);
    if (!/^[+\d()\s-]+$/.test(p) || (p.match(/\d/g) || []).length < 8 || (p.match(/\d/g) || []).length > 15) return null;
  }
  if (!result.phone && !result.email) return null;
  return result;
}

export function createMailFormRouter({sendMail, now = Date.now}) {
  const router = express.Router();
  const attempts = new Map();
  router.post('/api/request', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('Origin');
    const site = req.get('Sec-Fetch-Site');
    if (site && !['same-origin', 'none'].includes(site)) return res.status(403).json({error: 'forbidden'});
    if (origin) {
      try {
        const url = new URL(origin);
        if (!['http:', 'https:'].includes(url.protocol) || url.host !== req.get('Host')) return res.status(403).json({error: 'forbidden'});
      } catch { return res.status(403).json({error: 'forbidden'}); }
    }
    if (!req.is('application/json')) return res.status(415).json({error: 'unsupported_type'});
    const time = now();
    for (const [key, entry] of attempts) if (entry.reset <= time) attempts.delete(key);
    const ip = req.ip || 'unknown';
    if (!attempts.has(ip) && attempts.size >= 10000) return res.status(429).json({error: 'rate_limit'});
    const entry = attempts.get(ip) || {count: 0, reset: time + 10 * 60 * 1000};
    entry.count++;
    attempts.set(ip, entry);
    if (entry.count > 5) return res.status(429).json({error: 'rate_limit'});
    next();
  }, express.json({limit: '8kb', strict: true}), async (req, res) => {
    const data = validateRequest(req.body);
    if (!data) return res.status(400).json({error: 'invalid_request'});
    if (!sendMail) return res.status(503).json({error: 'unavailable'});
    const lines = [
      `نوع درخواست: ${TYPE_LABELS[data.type]}`,
      `نام: ${data.name}`,
      data.phone && `شماره تماس: ${data.phone}`,
      data.email && `ایمیل: ${data.email}`,
      data.biz && `کسب‌وکار: ${data.biz}`,
      data.mode && `ترجیح جلسه: ${data.mode}`,
      data.topic && `موضوع: ${data.topic}`,
      data.note && `توضیح: ${data.note}`,
      data.src === 'ig' && 'منبع: اینستاگرام',
    ].filter(Boolean);
    try {
      const info = await sendMail({from: DESTINATION, to: DESTINATION, ...(data.email ? {replyTo: data.email} : {}), subject: 'درخواست مشاوره از وب‌سایت', text: lines.join('\n')});
      if (!info?.accepted?.some((address) => String(address).toLowerCase() === DESTINATION)) throw new Error('recipient not accepted');
      res.status(200).json({ok: true});
    } catch {
      // No request content, credentials, or SMTP error details in logs/responses.
      res.status(503).json({error: 'delivery_unavailable'});
    }
  });
  router.use((error, req, res, next) => {
    if (req.path !== '/api/request') return next(error);
    res.set('Cache-Control', 'no-store');
    if (error.type === 'entity.too.large') return res.status(413).json({error: 'too_large'});
    if (error.type === 'entity.parse.failed') return res.status(400).json({error: 'invalid_json'});
    return res.status(400).json({error: 'invalid_request'});
  });
  return router;
}
