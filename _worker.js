// Cloudflare Pages advanced mode worker (_worker.js at site root).
// Direct-upload zip deployments do not compile functions/, so this worker
// handles /api/add-yours itself (mirrors functions/api/add-yours.js) and
// delegates everything else to the static assets binding.

const TYPES = ['RSVP', 'Memory', 'Photos'];
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

async function handleAddYours(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400); }
  const { name, email, type, photoLink, message } = body || {};
  if (!name || String(name).trim().length < 2) return json({ error: 'Name required' }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email || '')) return json({ error: 'Valid email required' }, 400);
  if (!TYPES.includes(type)) return json({ error: 'Pick a type' }, 400);
  if (!message || String(message).trim().length < 2) return json({ error: 'Message required' }, 400);

  const reference = 'CF-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const record = {
    reference, receivedAt: new Date().toISOString(), status: 'submission',
    name: String(name).trim(), email: String(email).trim(), type,
    photoLink: photoLink ? String(photoLink).slice(0, 500) : '',
    message: String(message).slice(0, 2000),
  };

  let stored = false;
  if (env && env.SUBMISSIONS && typeof env.SUBMISSIONS.put === 'function') {
    await env.SUBMISSIONS.put('submission:' + reference, JSON.stringify(record));
    stored = true;
  }

  let emailed = false;
  if (env && env.MAIL_WORKER && typeof env.MAIL_WORKER.fetch === 'function') {
    try {
      const r = await env.MAIL_WORKER.fetch('https://mail.internal/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-mail-token': env.MAIL_TOKEN || '' },
        body: JSON.stringify({
          subject: `Cambridge Formal ${record.type} ${reference} — ${record.name}`,
          text: [
            'New Add Yours submission from cambridgeformal.com', '',
            `Reference: ${reference}`, `Received: ${record.receivedAt}`, '',
            `Name: ${record.name}`, `Email: ${record.email}`, `Type: ${record.type}`,
            `Photo link: ${record.photoLink || '(none)'}`, '',
            'Message:', record.message,
          ].join('\n'),
          replyTo: record.email,
        }),
      });
      emailed = r.ok;
    } catch { /* fall through */ }
  }

  if (!stored && !emailed) return json({ error: 'Submission backend not configured', fallback: 'mailto' }, 503);
  return json({ ok: true, reference, stored, emailed });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/api/add-yours') {
      if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
      return handleAddYours(request, env);
    }
    if (path.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};
