// Cloudflare Pages advanced mode worker (_worker.js at site root).
// Direct-upload zip deployments do not compile functions/, so this worker
// handles /api/add-yours itself (mirrors functions/api/add-yours.js) and
// delegates everything else to the static assets binding.

const TYPES = ['RSVP', 'Memory', 'Photos'];
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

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
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'x-mail-token': env.MAIL_TOKEN || '' },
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

// Member Sign In gate: protected content lives here, never in static HTML.
// Code comes from the MEMBER_CODE secret; fallback matches Charlie's chosen code.
async function handleMemberSignIn(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400); }
  const expected = (env && env.MEMBER_CODE) || '';
  if (!body || String(body.code || '').trim() !== expected) {
    return json({ error: "That code didn't work. Try again." }, 401);
  }
  return json({
    ok: true,
    html: [
      '<p class="status">Formal 2027 &mdash; June 3&ndash;6, 2027 &middot; Park Rapids, MN</p>',
      '<p class="section-lede"><strong>1108 Park Ave North, Park Rapids, MN 56470, United States of America</strong></p>',
      '<p class="section-lede"><a href="https://maps.apple.com/?q=1108+Park+Ave+North,+Park+Rapids,+MN+56470">Open in Apple Maps</a> &middot; <a href="https://www.google.com/maps/search/?api=1&query=1108+Park+Ave+North,+Park+Rapids,+MN+56470">Open in Google Maps</a></p>',
      '<p class="status">Winter Classic &mdash; Dec 31, 2026 &ndash; Jan 3, 2027 &middot; Grand Forks, ND</p>',
      '<p class="section-lede"><strong>2403 Chestnut St, Grand Forks, ND 58201, United States of America</strong></p>',
      '<p class="section-lede"><a href="https://maps.apple.com/?q=2403+Chestnut+St,+Grand+Forks,+ND+58201">Open in Apple Maps</a> &middot; <a href="https://www.google.com/maps/search/?api=1&query=2403+Chestnut+St,+Grand+Forks,+ND+58201">Open in Google Maps</a></p>',
    ].join('\n'),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/api/add-yours') {
      if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
      return handleAddYours(request, env);
    }
    if (path === '/api/member-sign-in') {
      if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
      return handleMemberSignIn(request, env);
    }
    if (path.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      const res = await env.ASSETS.fetch(request);
      // Never let phones cache the sign-in page — a stale copy can break login.
      if (path === '/member-sign-in' || path === '/member-sign-in.html') {
        const headers = new Headers(res.headers);
        headers.set('Cache-Control', 'no-store');
        headers.set('Content-Type', 'text/html; charset=utf-8');
        return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
      }
      return res;
    }
    return new Response('Not found', { status: 404 });
  },
};
