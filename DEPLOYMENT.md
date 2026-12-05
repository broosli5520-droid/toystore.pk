# PlayCraft Pakistan — GitHub + Cloudflare Pages Deployment Guide

This project runs locally with **Express (`server.ts`)** and deploys directly from **GitHub** to **Cloudflare Pages** with **Cloudflare D1 (SQLite)** for database storage and **Cloudflare R2** for unlimited product image uploads.

---

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial PlayCraft Pakistan 3D Toy Store"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/playcraft-pakistan.git
git push -u origin main
```

---

## 2. Create Cloudflare D1 Database & R2 Bucket

Install Wrangler or run via `npx`:

```bash
npx wrangler login
npx wrangler d1 create playcraft-db
npx wrangler r2 bucket create playcraft-media
```

Copy the `database_id` printed by `wrangler d1 create`, uncomment the `[[d1_databases]]` and `[[r2_buckets]]` sections in `wrangler.toml`, and paste your `database_id`.

Initialize the D1 database tables:

```bash
npx wrangler d1 execute playcraft-db --remote --file=./d1/schema.sql
```

---

## 3. Connect GitHub Repo to Cloudflare Pages

Option A — **Cloudflare Dashboard (Zero CLI)**:
1. Open **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git**.
2. Select your GitHub repository.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Go to **Settings -> Functions -> D1 database bindings** and bind variable name `DB` to `playcraft-db`.
6. Go to **Settings -> Functions -> R2 bucket bindings** and bind variable name `MEDIA_BUCKET` to `playcraft-media`.
7. Go to **Settings -> Environment variables** and add:
   - `ADMIN_PASSCODE` (your secure store owner password)
   - `SESSION_SECRET` (a random 32+ character string)

Option B — **GitHub Actions (`.github/workflows/deploy.yml`)**:
1. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in **GitHub Repository -> Settings -> Secrets and variables -> Actions**.
2. Every push to `main` automatically runs `npm run lint && npm run build` and deploys `dist/` + `functions/` to Cloudflare Pages.
