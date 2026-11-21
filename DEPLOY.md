# Raza Masjid Ghanghori — Cloudflare Deploy Guide (Hinglish)

Site do hisso me deploy hoti hai:
1. **Worker + D1** — API aur database (admin ka data sabko live dikhta hai)
2. **Pages** — Next.js frontend (static export, `out/` folder)

Koi bhi step karne se pehle Node.js 20+ aur Wrangler chahiye:
```bash
npm install -g wrangler
```

---

## Step 1 — Cloudflare login

```bash
wrangler login
```
Browser khulega, Cloudflare account se login karein (wahi account jisme Pages hai).

## Step 2 — D1 database banayein

```bash
cd raza-masjid-ghanghori-next
wrangler d1 create raza-masjid-db
```

Output me `database_id` milega (jaise `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
Usse `wrangler.toml` me `REPLACE_AFTER_D1_CREATE` ki jagah daal dein.

## Step 3 — Schema aur seed data daalein

```bash
wrangler d1 execute raza-masjid-db --file=./schema.sql
wrangler d1 execute raza-masjid-db --file=./seed.sql
```

Seed check — totals aise hone chahiye:
- Donations: **₹1,50,000** (50000 + 35000 + 25000 + 15000 + 15000 + 10000)
- Expenses: **₹45,000** (20000 + 8500 + 7000 + 6500 + 3000)

Verify karne ke liye:
```bash
wrangler d1 execute raza-masjid-db --command="SELECT SUM(amount) FROM donations;"
wrangler d1 execute raza-masjid-db --command="SELECT SUM(amount) FROM expenses;"
```

## Step 4 — Worker deploy karein

```bash
wrangler deploy
```

Worker ka URL milega, jaise:
`https://raza-masjid-api.<aapka-subdomain>.workers.dev`
Is URL ko note kar lein — Step 7 me chahiye hoga.

## Step 5 — Token secret set karein

Admin login token isi secret se sign hota hai. Koi bhi lamba random string rakhein:

```bash
wrangler secret put TOKEN_SECRET
# prompt par koi strong random string paste karein, jaise: RazaMasjid-9f3k2-xxxx-xxxx
```

Secret set karne ke baad Worker dobara deploy karein:
```bash
wrangler deploy
```

## Step 6 — Frontend build karein

```bash
CF_STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=https://raza-masjid-api.<aapka-subdomain>.workers.dev NEXT_PUBLIC_SITE_URL=https://raza-masjid-ghanghori.pages.dev npm run build
```

`out/` folder banna chahiye jisme `index.html`, `hisaab/index.html`, `admin/index.html` hon.

> Bina live API ke sirf preview chahiye to `NEXT_PUBLIC_API_URL` hata dein — site demo
> mode me chalegi (data sirf us browser ke localStorage me save hoga).

## Step 7 — Cloudflare Pages par deploy karein

**Option A — Git se (recommended, auto-deploy):**
1. Is folder ko GitHub repo me push karein.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Repo chunein, Framework preset: **Next.js (Static HTML Export)** ya **None**.
4. Build command: `CF_STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=https://raza-masjid-api.<aapka-subdomain>.workers.dev npm run build`
5. Build output directory: `out`
6. Environment variables: `NEXT_PUBLIC_API_URL` = Worker URL, `NEXT_PUBLIC_SITE_URL` = Pages URL.
7. Save and Deploy.

**Option B — Direct upload (ek baar ke liye):**
```bash
npx wrangler pages deploy out --project-name=raza-masjid-ghanghori
```

## Step 8 — Cache purge (zaroori)

Deploy ke baad Cloudflare dashboard → Caching → Purge Everything karein,
warna purana HTML 2 ghante tak dikh sakta hai. Phir apne Pages URL par
nayi site kholkar check karein.

## Step 9 — Pehli baar Admin setup

1. Site par `/admin` kholein.
2. Username + password (kam se kam 8 characters) set karein — koi fixed/default
   password nahi hai, yahi pehli baar banta hai.
3. Login karke placeholder entries ko edit/delete karke asli hisaab daal dein.
4. Settings tab se masjid ka naam, gaon, about, contact aur saari namaz
   timings (Fajr, Zohar, Asr, Maghrib, Isha, Jumu'ah) badal sakte hain.

---

## Admin password bhool gaye to? (Reset)

Password reset ka koi email flow nahi hai. D1 se admin row delete kar dein —
uske baad `/admin` par dobara setup form khul jayega:

```bash
wrangler d1 execute raza-masjid-db --command="DELETE FROM admins;"
```

**Note:** Ye command sirf wahi chalaye jiske paas Cloudflare account ka access hai.
Password kisi ko chat/email me mat bhejein.

## Notes

- Worker API CORS `*` par khula hai (public read ke liye); likhne wale
  (POST/PUT/DELETE) calls ke liye admin Bearer token zaroori hai.
- Demo mode me admin password sirf us browser ke localStorage me rehta hai —
  live mode me wo D1 `admins` table me hashed (SHA-256 + salt) rehta hai,
  kabhi plaintext me nahi.
- Custom domain baad me Pages → Custom domains se jod sakte hain.
