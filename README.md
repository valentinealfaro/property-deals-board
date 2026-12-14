# Property Deals Board

Public, read-only board for the twice-daily distressed-property sweeps
(Lawton & SW Oklahoma · OKC Metro & Southern Oklahoma · North Texas),
plus the financing playbook page. Built Dec 14, 2026.

**Live site:** intended to deploy on Vercel from the GitHub repo
`valentinealfaro/property-deals-board` (auto-deploy on push to `main`).

> **Deployment status (Dec 14, 2026):** the site is complete and verified
> locally, but the final deploy step is blocked on account access — see
> "Finishing the deploy" below. Once either unblock is done, updates work
> exactly as described in "How an update is pushed".

## Finishing the deploy (one-time, pick ONE)

- **Option A — Vercel dashboard (fastest):** create the empty GitHub repo
  `valentinealfaro/property-deals-board` in the GitHub UI, let the agent
  push these files to it, then in the Vercel dashboard choose
  "Add New → Project → Import" that repo (framework preset: Other /
  no build command; output directory: project root). Every later push to
  `main` auto-deploys. (The GitHub connector's integration token cannot
  create repos — `POST /user/repos` returns 403 "Resource not
  accessible by integration" — and the Vercel connector cannot deploy
  until team access is authorized for it, which is Option B.)
- **Option B — authorize the Vercel connector:** approve team access for
  the Vercel connector (team `team_2UuD3qrufMv9C5133nV6I1tD`, account
  info@vcvservices.com). After that, the agent can create the
  `property-deals-board` project and deploy these files directly with
  `create_deployment`, and re-deploy on every data update.

## Pages

- `index.html` — the deals board (search, area/source/price filters, sorting,
  "Changed in the latest sweep" strip). Renders entirely from `deals.json`.
- `financing.html` — the financing page: hard money, seller financing,
  VA Vendee, and the seven pooled-money structures, each with terms,
  cash needed, hurdles and fixes. Static HTML — edit it directly when the
  research files change.
- `styles.css`, `app.js` — shared styling and board logic.
- `deals.json` — **the single data file for the board.** This is the only
  file the sweep updates ever need to touch.
- `build-deals.py` — the script that generated the initial `deals.json`
  from the Dec 14, 2026 sweep files (kept for reference/provenance).

## How an update is pushed (for the sweep jobs)

After each sweep, the sweep agent updates **only `deals.json`**:

1. For every new find: append a deal object (schema below), with
   `"sweep"` set to the new sweep number.
2. For a price change on an existing deal: update its `price`, set
   `priceLabel` if the meaning changed, and set `priceDrop` to a short
   human string (e.g. `"$10K price drop"`). Keep the deal's original
   `sweep` value — the "Changed" strip keys new finds off `latestSweep`.
3. Set `"latestSweep"` to the new sweep number and `"sweepLabel"` to
   e.g. `"Sweep #3 — Tue Dec 15, 2026 (morning)"`, and `"updated"` to
   today's date.
4. Run `python3 validate-deals.py` — it must pass (valid JSON, unique ids,
   required fields, known areas).
5. Commit and push to `main` (via the GitHub connector's `push_files` on
   repo `valentinealfaro/property-deals-board`, branch `main`). With
   Option A above, Vercel auto-deploys and the new board is live in about
   a minute. With Option B, follow the push with a `create_deployment`
   call for the `property-deals-board` project. Nothing else needs to
   change — no page code, no rebuild step.

### deals.json schema (one object per deal)

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique, kebab-case, stable across sweeps |
| `address` | string | street address as listed |
| `city` | string | `"City, ST ZIP"` as listed |
| `area` | string | `lawton` \| `okc` \| `ntx` |
| `price` | number \| null | ask / opening bid / current bid; null if not published |
| `priceLabel` | string | what the price is ("Ask", "Opening bid", "Min bid (est.)"…) |
| `value` | number \| null | Zestimate / adjudged / assessed value if known |
| `valueLabel` | string \| null | full value context, verbatim from the sweep notes |
| `beds`, `baths`, `sqft`, `yearBuilt` | number \| null | as listed |
| `type` | string | House / Duplex / Land (10 acres) / Commercial / Tax sale parcel… |
| `source` | string | Xome / Hubzu / Auction.com / Zillow / MLS / FSBO / RealtyTrac… |
| `url` | string \| null | listing link, byte-for-byte from the sweep source |
| `dom` | string \| null | days-on-market note as written in the sweep |
| `deadline` | string \| null | auction/sale deadline if any |
| `priceDrop` | string (optional) | e.g. `"$10K price drop"` |
| `notes` | string | the deal notes, faithful to the sweep source |
| `flags` | string[] | caveats: liens, litigation, pending, stale, cash-only… |
| `sweep` | number | sweep number that first found it |

Rules carried over from the sweep: research/report only — no seller or
agent contact, no offers, no bids. Auction opening bids are floors, not
expected sale prices. Verify any listing live before acting.
