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

## The view-only page

`/view` (also linked from **More**) is a read-only surface for someone who should
see the records but change nothing — an auditor, a landlord, a consultant.

A full-width brand header, then one cubic logo tile per brand, stacked and sized
to the screen, with the two prep kitchens as a pair beneath. Tap a brand for its
outlets, an outlet for its documents, and a document to open it in the PDF
viewer; a prep kitchen goes straight to its documents. No bottom nav, no add button, and no
edit, replace, archive or delete anywhere.

It is **not a shareable link yet**: it reads the same browser-local storage as the
admin app, so it only works on the device that holds the documents, and it has no
password. Real sharing needs the backend and signed URLs (`rules.md` §9).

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
