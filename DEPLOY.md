# Raza Masjid Ghanghori — Cloudflare Deploy Guide (Hinglish)

Deploy **GetImgURL wali pattern** par hai — `@opennextjs/cloudflare` se Next.js app
seedha Cloudflare Worker par chalti hai (Pages static export nahi).

## Architecture

| Hissa | Kya hai | Live URL (deploy ke baad) |
|---|---|---|
| **Next.js app** (OpenNext Worker) | `wrangler.jsonc`, naam `raza-masjid-ghanghori` | `https://raza-masjid-ghanghori.<subdomain>.workers.dev` |
| **API Worker** | `worker/index.js` + `worker/wrangler.toml`, naam `raza-masjid-api` | `https://raza-masjid-api.<subdomain>.workers.dev` |
| **D1 database** | `raza-masjid-db` — dono Workers se bound (`DB`) | — |

Abhi **koi custom domain nahi hai** — pehle Workers.dev URL par live hoga
(jaise GetImgURL `imgtourl.islamicpost9.workers.dev` par tha). `<subdomain>` wahi
hoga jo `wrangler whoami` ke baad aapke Cloudflare account ka workers subdomain hai.
Custom domain baad me Workers → Custom Domains se jod sakte hain.

GitHub repo: **`divyanet/raza-masjid-ghanghori`** (main branch).
Local repo ready hai — commit ho chuka hai, remote set hai. Push Step 7 me hai.

---

## Prereqs

- Node.js 20+
- Wrangler: `npm install -g wrangler` (ya repo ke devDependency se `npx wrangler`)
- Cloudflare account (wahi jisme GetImgURL hai)

---

## Step 1 — Cloudflare login

```bash
cd raza-masjid-ghanghori-next
npx wrangler login
```
Browser khulega, Cloudflare account se login karein. Verify karein:
```bash
npx wrangler whoami
```

## Step 2 — D1 database banayein

```bash
npx wrangler d1 create raza-masjid-db
```

Output me `database_id` milega (jaise `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
Usse **dono** jagah `REPLACE_AFTER_D1_CREATE` ki jagah daal dein:
- `wrangler.jsonc` → `d1_databases[0].database_id`
- `worker/wrangler.toml` → `[[d1_databases]].database_id`

## Step 3 — Schema aur seed data daalein

```bash
npx wrangler d1 execute raza-masjid-db --file=./schema.sql
npx wrangler d1 execute raza-masjid-db --file=./seed.sql
```

Seed totals verify karein — ye exact hone chahiye:
```bash
npx wrangler d1 execute raza-masjid-db --command="SELECT SUM(amount) AS donations FROM donations;"
# donations = 150000
npx wrangler d1 execute raza-masjid-db --command="SELECT SUM(amount) AS expenses FROM expenses;"
# expenses = 45000
```

Local verify (bina login ke) pehle hi ho chuka hai: donations **₹1,50,000**,
expenses **₹45,000**, settings `Raza Masjid Ghanghori / Ghanghori`.

## Step 4 — API Worker deploy karein

```bash
cd worker
npx wrangler deploy
cd ..
```

URL milega: `https://raza-masjid-api.<subdomain>.workers.dev` — isko note kar lein,
Step 5 me `NEXT_PUBLIC_API_URL` me chahiye hoga.

## Step 5 — Token secret set karein

Admin login token isi secret se sign hota hai:

```bash
cd worker
npx wrangler secret put TOKEN_SECRET
# prompt par koi strong random string paste karein
cd ..
npx wrangler deploy --config worker/wrangler.toml
```

> Secret set karne ke baad API Worker dobara deploy karna zaroori hai.

## Step 6 — Next.js app deploy karein (OpenNext)

Pehle `wrangler.jsonc` me `vars` ki do placeholder values apne asli Workers.dev
URL se badal dein:
- `NEXT_PUBLIC_API_URL` → Step 4 wala API Worker URL
- `NEXT_PUBLIC_SITE_URL` → `https://raza-masjid-ghanghori.<subdomain>.workers.dev`

Phir deploy (yehi GetImgURL wala command hai):
```bash
npm run deploy
# matlab: opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

Ya alag-alag:
```bash
npx opennextjs-cloudflare build
npx opennextjs-cloudflare deploy
```

> Build-time env var ke taur par bhi de sakte hain (ye `wrangler.jsonc` vars se
> upar hota hai):
> ```bash
> NEXT_PUBLIC_API_URL=https://raza-masjid-api.<subdomain>.workers.dev NEXT_PUBLIC_SITE_URL=https://raza-masjid-ghanghori.<subdomain>.workers.dev npm run deploy
> ```

Local preview (deploy se pehle test):
```bash
npm run preview
# matlab: opennextjs-cloudflare build && opennextjs-cloudflare preview
```

## Step 7 — GitHub push karein

Repo `divyanet/raza-masjid-ghanghori` GitHub par banayein (github.com → New repository,
naam `raza-masjid-ghanghori`, public, README mat add karein — code me already hai).

Local repo pehle se commit + remote-ready hai. Push karein:
```bash
cd raza-masjid-ghanghori-next
git push -u origin main
```

> Note: is VM par `gh` ka divyanet token expired hai (`gh auth status` fail hota
> hai). Push se pehle dobara login karein: `gh auth login -h github.com`
> ya browser se repo banakar `git push` karein (browser password prompt dega).

## Step 8 — Cache purge aur live check

Deploy ke baad Cloudflare dashboard → Caching → Purge Everything karein,
warna purana HTML dikh sakta hai. Phir check karein:
- `https://raza-masjid-ghanghori.<subdomain>.workers.dev/` — "Raza Masjid Ghanghori" dikhna chahiye
- `.../hisaab` — chanda ₹1,50,000 / kharcha ₹45,000
- `.../admin` — pehli baar setup form khulna chahiye

## Step 9 — Pehli baar Admin setup

1. Site par `/admin` kholein.
2. Username + password (kam se kam 8 characters) set karein — koi fixed/default
   password nahi hai, yahi pehli baar banta hai.
3. Login karke placeholder entries ko edit/delete karke asli hisaab daal dein.
4. Settings tab se masjid ka naam, gaon, about, contact aur saari namaz
   timings (Fajr, Zohar, Asr, Maghrib, Isha, Jumu'ah) badal sakte hain.
5. Language upar se badal sakte hain — English / Hindi / Urdu (Urdu poora RTL).

---

## Fallback — sirf static Pages deploy (agar OpenNext na chale)

```bash
CF_STATIC_EXPORT=1 NEXT_PUBLIC_SITE_URL=https://raza-masjid-ghanghori.pages.dev npm run build
npx wrangler pages deploy out --project-name=raza-masjid-ghanghori
```
Isme site static hogi; live API ke liye `NEXT_PUBLIC_API_URL` build se pehle
env me set karein, warna demo mode (localStorage) chalega.

## Admin password bhool gaye to? (Reset)

D1 se admin row delete kar dein — uske baad `/admin` par dobara setup form khul jayega:

```bash
npx wrangler d1 execute raza-masjid-db --command="DELETE FROM admins;"
```

**Note:** Ye command sirf wahi chalaye jiske paas Cloudflare account ka access hai.
Password kisi ko chat/email me mat bhejein.

## Notes

- Worker API CORS `*` par khula hai (public read ke liye); likhne wale
  (POST/PUT/DELETE) calls ke liye admin Bearer token zaroori hai.
- Live mode me admin password D1 `admins` table me hashed (SHA-256 + salt)
  rehta hai, kabhi plaintext me nahi. Demo mode (bina API URL) me password
  sirf us browser ke localStorage me rehta hai.
- `wrangler.toml` (API Worker) ab `worker/wrangler.toml` me hai; repo root me
  sirf `wrangler.jsonc` (OpenNext app) hai — dono me same `database_id` hona chahiye.
- Versions (verified build): Next 16.3.7, React 19.2.8, @opennextjs/cloudflare 1.20.6,
  wrangler 4.143.0 — GetImgURL wala proven combo. Latest @opennextjs/cloudflare
  (1.20.18) Next 16.3.7 ke saath peer-conflict deta hai, isliye pin kiya hai.
