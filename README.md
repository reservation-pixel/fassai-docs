# Bookends Hospitality — Documents Hub

A mobile-first PWA for keeping outlet-wise FSSAI licences, statutory certificates and
other operational records in one place, with expiry tracking that never goes stale.

```
Bookends Hospitality            (organization)
├── Capiche                     (brand) → outlets → documents
├── Aiko                        (brand) → outlets → documents
└── Beshak                      (brand) → outlets → documents
```

Documents attach at outlet level (FSSAI, trade licence, fire NOC), brand level
(trademark), or company level (incorporation, PAN/TAN, insurance).

Home is deliberately just the header and the three brands — tap through to a
brand for its outlets, and an outlet for its documents. Cities on the Capiche
outlets are inferred from the locality names; edit any outlet to correct one.

## Running it

```bash
npm install
npm run dev        # then open the Network URL on your phone
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server, reachable over the LAN |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Serve the production build |
| `npm run test` | Domain-logic tests |
| `npm run typecheck` | TypeScript only |

## The dashboard

`/` is the whole site: a full-width brand header, one cubic logo tile per brand
stacked and sized to the screen, and the two prep kitchens as a pair beneath.
Tap a brand for its outlets, an outlet for its documents, and a document to open
it in the PDF viewer. A prep kitchen goes straight to its documents.

It is entirely read-only — there is no upload, edit, replace, archive or delete
anywhere, and no navigation chrome. Content comes from the `Documents/` folder
below. An unknown URL lands back on the dashboard.

**There is no login.** Anyone with the address sees every document. That is the
deliberate shape of this build; see *Deploying* before sharing the URL.

## Deploying to Vercel

```bash
npm i -g vercel        # once
vercel                 # preview deploy
vercel --prod          # production
```

Or connect the repo in the Vercel dashboard — `vercel.json` already sets the
build command, output directory and the SPA rewrite, so no configuration is
needed.

Two things to know before you share the link:

1. **The documents ship with the build.** `Documents/` is committed and the Vite
   plugin copies it into `dist/` at build time. That is why the folder is *not*
   gitignored — a build from a repo without it would deploy an empty dashboard.
   **Keep the repository private:** it contains real licences with licence
   numbers and your registered address.
2. **The deployed site is public to anyone with the URL.** There is no password.
   `vercel.json` sets `X-Robots-Tag: noindex` so it stays out of search results,
   but that is not access control. For real protection use Vercel's password
   protection or SSO on the project, or wait for the server backend.

To publish new documents: add them to `Documents/`, commit, and redeploy.

## The admin side

The admin app — upload, edit, expiry dashboard, notifications, audit log, roles —
is **parked, not deleted**. Every screen still lives in `src/screens` and still
typechecks on each build, so it cannot rot. `src/App.tsx` carries the commented
route block and the steps to bring it back under an `/admin` prefix.

## The Documents folder

Drop files into `Documents/` and they appear in the app — no upload step. Either
layout works:

```
Documents/Capiche/CAPICHE VESU.pdf        → Capiche · Vesu   (outlet from the filename)
Documents/Capiche/Vesu/FSSAI Licence.pdf  → Capiche · Vesu   (outlet from the folder)
Documents/Capiche/Trademark.pdf           → Capiche          (no outlet named)
Documents/Ahmedabad Prep/FSSAI.pdf        → Ahmedabad Prep
Documents/Company/PAN.pdf                 → the organisation
```

An outlet can also be named by its locality: Aiko's Ahmedabad outlet carries the
alias `Ambli`, so `AIKO AMBLI.pdf` files itself there. Aliases live on the outlet
(`aliases: ['Ambli']`) and are matched per brand, so Capiche's own Ambli outlet
never claims an Aiko file.

PDF, JPG and PNG. A `YYYY-MM-DD` anywhere in the filename becomes the expiry
date — `CAPICHE VESU 2027-03-17.pdf` — and without one the document reads as
"no expiry". The document type is matched from the name where it can be, so
`Fire NOC.pdf` files itself as a Fire NOC.

Files the app cannot place are listed rather than dropped silently. Folder
documents are read-only in the app: the folder is the source of truth.

The real files are **not committed to git** (see `.gitignore`) — licences carry
licence numbers and addresses, and anything committed stays in history.

## Where documents live right now

**This build stores every file in the browser's IndexedDB on one device.** It does
not sync between phones, and clearing site data erases it. Keep your originals until
the server backend is connected. The login screen is a role picker, not
authentication — it exists so permission gating can be checked.

## Layout

```
src/
  data/
    types.ts        entities
    repository.ts   ← the interface every screen talks to
    local/          IndexedDB implementation
    seed.ts         org, three brands, seven outlets, 34 document types
  domain/
    expiry.ts       status engine — rules.md §3
    permissions.ts  role matrix — rules.md §5
    files.ts        magic-byte upload validation — rules.md §8
  components/       shell, cards, primitives
  screens/          one file per screen
```

### Swapping in a real backend

Screens import only `data/repository.ts`. To move off local storage, implement that
interface against the API and change one line in `src/data/index.ts`:

```ts
export const repository: Repository = new ApiRepository(import.meta.env.VITE_API_URL)
```

No screen changes. The interface was shaped around `architecture.md` §8, so the
methods map onto the planned endpoints.

## Rules the code enforces

- **Expiry status is always computed** from the expiry date, never stored — a stored
  status goes stale the moment the clock ticks. (`domain/expiry.ts`)
- **Uploads are typed by magic bytes**, not the file extension: a `.docx` renamed to
  `.pdf` is rejected. (`domain/files.ts`)
- **Replacing a document keeps every earlier version** and its file. (`local/repo.ts`)
- **Archive before delete**; audit history survives permanent deletion.
- **Each expiry milestone notifies once** — 30, 15, 7, 1 days and on expiry.
- **Every mutation writes an audit entry** with actor, action, target and timestamp.

Specs live in [prd.md](prd.md), [architecture.md](architecture.md),
[design.md](design.md), [rules.md](rules.md) and [phases.md](phases.md).

## Still to build

Real authentication, server-side authorisation, signed URLs, email and push delivery,
background jobs, multi-device sync and backups — see `architecture.md`.
