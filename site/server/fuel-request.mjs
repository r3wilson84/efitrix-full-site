import { inPreview } from './handler.mjs';
import { origin, config } from './google.mjs';
import { sendApproval } from './mail.mjs';
import { fuelError, fuelSummary } from '../src/fuel-request.mjs';
import { fileInquiry, fuelInquiry } from './inquiries.mjs';

const reply = (status, error) => Response.json(error ? { error } : { sent: true }, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

// Public inquiries can trigger only a single owner notification. No booking or calendar access.
export async function fuelRequest(req, ctx, pool, raw, deliver = sendApproval) {
  if (!inPreview(new URL(req.url), ctx)) return reply(404, 'Unavailable outside Preview #1.');
  if (req.method !== 'POST' || req.headers.get('origin') !== origin ||
      req.headers.get('content-type') !== 'application/json') return reply(403, 'Invalid request.');
  const tooLarge = () => reply(413, 'Please shorten your request.');
  if (Number(req.headers.get('content-length')) > 4096) return tooLarge();
  let input;
  try {
    const body = await req.text();
    if (body.length > 4096) return tooLarge();
    input = JSON.parse(body);
  } catch { return reply(400, 'Check your details and try again.'); }
  if (input?.website) return reply(400, 'Invalid request.');
  const error = fuelError(input);
  if (error) return reply(400, error);

  const unavailable = () => reply(503, 'Your request wasn’t sent. Please use the email option below.');
  const cfg = config(raw);
  if (!cfg) return unavailable();
  let encrypted;
  try {
    const { rows } = await pool().query('SELECT gmail_refresh FROM shop_owner WHERE singleton');
    encrypted = rows[0]?.gmail_refresh;
  } catch { return unavailable(); }
  if (!encrypted) return unavailable();
  const message = {
    audience: 'owner', kind: 'fuel-availability', replyTo: input.email,
    subject: '[Fuel availability] ' + input.brand + ' ' + input.blend,
    body: 'Fuel availability request • Preview #1\n\n' + fuelSummary(input) +
      '\n\nReply to confirm availability and timing. No order has been placed.',
  };
  try {
    const result = await deliver(message, encrypted, cfg);
    if (result === 'accepted') {
      // An inbox outage must never invite a duplicate Gmail notification.
      try { await fileInquiry(pool(), fuelInquiry(input)); }
      catch { console.warn('Could not copy an accepted fuel inquiry to the preview inbox.'); }
      return reply(200);
    }
    if (result === 'failed') return unavailable();
  } catch { /* The delivery may already have been accepted. */ }
  return reply(502, 'We couldn’t confirm delivery. Please contact EFItrix before sending another request.');
}
