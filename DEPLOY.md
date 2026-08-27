# Deploying the dashboard

The site is a static build. `npm run build` produces `dist/`, which contains the
app **and a copy of everything in `Documents/`** — that is where the dashboard's
contents come from. Anything not in `Documents/` at build time will not appear on
the deployed site.

---

## ⚠️ Read this first

**Your GitHub repo `reservation-pixel/fassai-docs` is currently PUBLIC, and this
project now contains real FSSAI certificates** — licence numbers, the registered
office address, company details.

Nothing has been pushed yet (the remote is empty), so nothing is exposed. But
`git push` as things stand would publish those certificates to the open internet,
and they would remain in git history even if deleted afterwards.

Pick one of the two options below before pushing anything.

**Also:** the deployed site has **no login**. Anyone with the URL sees every
document. `vercel.json` sets `X-Robots-Tag: noindex` so it stays out of search
results, but that is not access control — see *Locking the site down*.

---

## Option A — Private repo (recommended)

Documents live in the repo; every push redeploys automatically.

1. **Make the repo private.** GitHub → your repo → Settings → scroll to *Danger
   Zone* → **Change repository visibility** → Private. Private repos are free.
2. Confirm it worked — this should print `private: True`:
   ```bash
   curl -s https://api.github.com/repos/reservation-pixel/fassai-docs \
     | python3 -c "import json,sys; print('private:', json.load(sys.stdin).get('private','REPO IS PUBLIC OR MISSING'))"
   ```
   If it prints `REPO IS PUBLIC OR MISSING`, the API can no longer read it —
   which is what private looks like from outside. Either way, check the padlock
   on the repo page before continuing.
3. Push:
   ```bash
   git push -u origin main
   ```
4. Go to [vercel.com/new](https://vercel.com/new), import the repo, and deploy.
   No settings to change — `vercel.json` already declares the build command,
   output directory and routing.

From then on: add documents, commit, push. Vercel rebuilds automatically.

---

## Option B — Keep the repo public, keep documents off it

Code goes to GitHub; certificates never leave your machine except to Vercel.

1. Stop tracking the documents and tell git to ignore them:
   ```bash
   git rm -r --cached Documents --quiet
   printf '\n# Real certificates — deployed from local, never committed.\nDocuments/**\n!Documents/**/.gitkeep\n' >> .gitignore
   git add -A && git commit -m "Keep certificates out of the public repo"
   git push -u origin main
   ```
   The folder stays on your disk; only git stops seeing it.
2. Deploy from your machine — `.vercelignore` deliberately does not exclude
   `Documents/`, so the CLI uploads it even though git ignores it:
   ```bash
   npm i -g vercel
   vercel login
   vercel --prod
   ```

Trade-off: pushing to GitHub no longer updates the site. **To publish new
documents you must run `vercel --prod` from this folder.**

---

## Deploying

### From your machine (works with either option)

```bash
npm i -g vercel     # once
vercel login        # once
vercel              # preview URL, safe to test
vercel --prod       # the live site
```

The first `vercel` run asks a few questions — accept the defaults; scope is your
account, project name `fassai-docs`, and it will detect Vite.

### From GitHub (Option A only)

Import at [vercel.com/new](https://vercel.com/new). Every push to `main` deploys.

---

## Adding or replacing documents

1. Put the file in `Documents/`, named so the app can place it:
   ```
   Documents/Capiche/CAPICHE VESU.pdf        → Capiche · Vesu
   Documents/Capiche/Vesu/FSSAI.pdf          → Capiche · Vesu
   Documents/Surat Prep/SURAT PREP.pdf       → Surat Prep
   ```
   A `YYYY-MM-DD` in the name sets the expiry: `CAPICHE VESU 2027-03-17.pdf`.
2. Check it locally at <http://localhost:3008> (`npm run dev`) — files appear
   without a reload.
3. Publish: Option A → `git add -A && git commit -m "Add licence" && git push`.
   Option B → `vercel --prod`.

Removing a file from the folder removes it from the site on the next deploy.

---

## Locking the site down

The dashboard has no login, by design — it was built to be handed to an auditor.
Options, strongest first:

- **Vercel Deployment Protection** (Settings → Deployment Protection). Password
  Protection and SSO are **paid** features; on the free Hobby plan they are not
  available for production.
- **Don't publicise the URL.** `noindex` keeps it out of search engines. Anyone
  given the link can still open it, and can pass it on.
- **Take it down when finished:** `vercel remove fassai-docs`.

If real access control matters, that is the server backend — see
[architecture.md](architecture.md) §6–7.

---

## Verifying a deploy

Replace `<url>` with what Vercel prints:

```bash
curl -s -o /dev/null -w "app        %{http_code}\n" https://<url>/
curl -s -o /dev/null -w "manifest   %{http_code}\n" https://<url>/documents-manifest.json
curl -s https://<url>/documents-manifest.json | python3 -c "import json,sys; print('documents:', len(json.load(sys.stdin)['entries']))"
curl -s -o /dev/null -w "deep link  %{http_code}\n" https://<url>/brand_capiche/outlet_capiche_vesu
```

All four should be `200`, and the document count should match your folder
(currently **8**). Then open the site and tap through one PDF.

---

## Troubleshooting

**The dashboard is empty / no documents.**
`Documents/` was missing at build time. On Option A, check the files are actually
committed (`git ls-files Documents | wc -l`). On Option B, check you deployed
with `vercel --prod` from this folder, not via a git push.

**A document shows under "Brand documents" instead of an outlet.**
The filename names no outlet of that brand. Either rename it to include the
outlet, or add the locality as an alias on the outlet in
[src/data/seed.ts](src/data/seed.ts) — Aiko's Ahmedabad outlet carries
`aliases: ['Ambli']` for exactly this reason.

**A deep link 404s.**
`vercel.json` handles the SPA rewrite. If it 404s, the project is not using that
file — confirm the root directory in Vercel's project settings is the repo root.

**Build fails on Vercel but works locally.**
Vercel builds on Node 22; `package.json` declares `>=20.19.0`. Reproduce with a
clean install: `rm -rf node_modules && npm ci && npm run build`.

**A replaced PDF still shows the old version.**
`vercel.json` marks document routes `must-revalidate`, but a phone that installed
the PWA may hold a cached shell. Pull to refresh, or reopen the app.
