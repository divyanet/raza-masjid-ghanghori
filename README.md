# Raza Masjid Ghanghori — Next.js (Cloudflare Pages + Worker + D1)

Next.js 16 App Router, TypeScript, deployed on Cloudflare Workers via
`@opennextjs/cloudflare` (GetImgURL wali pattern — `npm run deploy`).
Live data Cloudflare Worker API + D1 database se aata hai; `NEXT_PUBLIC_API_URL`
set na ho to site demo mode me chalti hai (seed data + browser localStorage).

Static Pages fallback bhi hai: `CF_STATIC_EXPORT=1 npm run build` se `out/` banta hai.

## Structure

- `src/app/` — `/` Home, `/hisaab` Hisaab dashboard, `/ledger` editable bahi-khata ledger, `/admin` Admin
- `src/lib/data.ts` — seed data (chanda ₹1,50,000 / kharcha ₹45,000, sab Placeholder)
- `src/lib/api.ts` — Worker API ya localStorage demo fallback
- `src/lib/i18n.ts` — English / Hindi / Urdu (Urdu RTL)
- `src/lib/store.tsx` — language + data context
- `worker/index.js` — Cloudflare Worker REST API
- `wrangler.toml` — Worker + D1 binding
- `schema.sql`, `seed.sql` — D1 tables + placeholder seed

## Local run

```bash
npm install
npm run dev        # http://localhost:3000
```

Static build (Cloudflare Pages wala):

```bash
CF_STATIC_EXPORT=1 NEXT_PUBLIC_SITE_URL=https://raza-masjid-ghanghori.pages.dev npm run build
# out/ me index.html, hisaab/index.html, admin/index.html bante hain
```

Live API ke saath build karna ho to:

```bash
CF_STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=https://raza-masjid-api.<subdomain>.workers.dev npm run build
```

## Deploy

Poora step-by-step Hinglish guide: `DEPLOY.md` dekhein.
