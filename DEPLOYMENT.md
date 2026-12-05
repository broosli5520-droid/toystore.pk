# toystore.pk — GitHub + Cloudflare Pages Deployment Guide

This project runs locally with **Express (`server.ts`)** and deploys to **Cloudflare Pages** (not a standalone Worker) with **Pages Functions (`functions/api/[[route]].ts`)**, **Cloudflare D1 (SQLite)** for database storage, and **Cloudflare R2** for product image & video uploads.

---

## 1. Push to GitHub

```bash
git add .
git commit -m "Configure Cloudflare Pages deployment for toystore-pk"
git push origin main
```

---

## 2. Create Cloudflare D1 Database & R2 Bucket (First-Time Setup)

```bash
npx wrangler login
npx wrangler d1 create playcraft-db
npx wrangler r2 bucket create playcraft-media
```

Initialize the D1 database tables:

```bash
npx wrangler d1 execute playcraft-db --remote --file=./d1/schema.sql
```

*(Optional for CLI deploys)* Uncomment `[[d1_databases]]` and `[[r2_buckets]]` in `wrangler.toml` and paste your `database_id`.

---

## 3. Deploy to Cloudflare Pages (`toystore-pk`)

> **Important:** This is a **Cloudflare Pages** project (`pages_build_output_dir = "dist"` + `/functions` directory), **NOT** a standalone Worker. Never use `npx wrangler deploy`.

### Option A — Cloudflare Dashboard (Connect to Git — Recommended)
1. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**. *(Do not choose "Workers Builds" with `npx wrangler deploy`.)*
2. Select your GitHub repository.
3. Set **Build command:** `bun run build`
4. Set **Build output directory:** `dist`
5. If your Cloudflare setup requires a deploy command, set it to:
   ```bash
   npx wrangler pages deploy dist --project-name=toystore-pk
   ```
6. Under **Settings → Functions → D1 database bindings**, bind variable `DB` → `playcraft-db`.
7. Under **Settings → Functions → R2 bucket bindings**, bind variable `MEDIA_BUCKET` → `playcraft-media`.
8. Under **Settings → Environment variables**, add:
   - `ADMIN_PASSCODE` (your admin dashboard password)
   - `SESSION_SECRET` (a random 32+ character string)

### Option B — CLI Direct Deploy
```bash
bun install
bun run build
npx wrangler pages deploy dist --project-name=toystore-pk
```

### Option C — GitHub Actions (`.github/workflows/deploy.yml`)
1. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` under **GitHub Repository → Settings → Secrets and variables → Actions**.
2. Every push to `main` runs `bun run lint && bun run build` and deploys `dist/` + `functions/` to Cloudflare Pages (`toystore-pk`).
