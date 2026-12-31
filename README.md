# Cambridge Formal — static site

Mirror of Muse Space `cambridge-formal`, for Cloudflare Pages (free) like
vermilion-waves.com / lundbladproperties.com.

- Deploy: direct-upload `~/workspace/cambridge-formal-site.zip` to a Pages
  project (e.g. `cambridge-formal`), Production.
- Bindings (Production): KV namespace bound as `SUBMISSIONS`; service binding
  `MAIL_WORKER` -> `vermilion-booking-mail`; optional secret `MAIL_TOKEN`.
  Without either, the Add Yours form falls back to mailto
  LundbladProperties@gmail.com.
- Custom domains: cambridgeformal.com + www (zone on Cloudflare Free,
  nameservers david/kayleigh.ns.cloudflare.com, CNAME @/www -> pages.dev).
  Domain registered at Squarespace, expires Dec 23, 2027.
- Content pulled Dec 23, 2026 from cambridgeformal.com (Google Sites):
  leadership, 24 members, Past Formals photos (published only — no Google
  Photos link; do not re-add user-deleted photos).
- Cache-bust: bump `?v=` in index.html when app.js/styles.css change.
