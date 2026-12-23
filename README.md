# Property Deals Board

Public, read-only board for the twice-daily distressed-property sweeps
(Lawton & SW Oklahoma · OKC Metro & Southern Oklahoma · North Texas),
plus the financing playbook page. Built Dec 14, 2026.

**Live site:** https://property-deals-board.vercel.app — deployed on Vercel from
this repo; every push to `main` auto-deploys (live in about a minute).

## Pages

- `index.html` — the deals board (search, area/source/price filters, sorting,
  "Changed in the latest sweep" strip). Renders entirely from `deals.json`.
- `financing.html` — the financing page: hard money, seller financing,
  VA Vendee, and the seven pooled-money structures, each with terms,
  cash needed, hurdles and fixes. Static HTML — edit it directly when the
  research files change.
- `styles.css`, `app.js` — shared styling and board logic.
- `deadline.js` — past-deadline detection. Tests: `node --test tests/*.test.js`.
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
   repo `valentinealfaro/property-deals-board`, branch `main`). Vercel
   auto-deploys. Nothing else needs to change — no page code, no rebuild step.
   (Direct sweep commits to `main` are an owner-approved exception; all
   code/page changes go through an `agent/*` branch and a Draft PR.)

### Expired auctions

The board hides deals whose auction/sale deadline has already passed (a
"Show past-deadline auctions" checkbox brings them back, marked
"Deadline passed"). Nothing is deleted from `deals.json`. `deadline.js`
reads the free-text `deadline` conservatively: it only treats a deal as
passed when an **end** date is unambiguous ("Auction Dec 15–17", "Ends Dec 16",
"Tax sale Jan 5, 2027"). Start-only text ("starts Dec 19", "started Dec 1")
and vague text ("early January") are never hidden. To be exact, a sweep may
add an optional `deadlineDate` (`YYYY-MM-DD`, the last day of the
sale/auction), which overrides the text.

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
| `deadlineDate` | string (optional) | `YYYY-MM-DD` last day of the sale/auction; overrides parsing of `deadline` |
| `priceDrop` | string (optional) | e.g. `"$10K price drop"` |
| `notes` | string | the deal notes, faithful to the sweep source |
| `flags` | string[] | caveats: liens, litigation, pending, stale, cash-only… |
| `sweep` | number | sweep number that first found it |

Rules carried over from the sweep: research/report only — no seller or
agent contact, no offers, no bids. Auction opening bids are floors, not
expected sale prices. Verify any listing live before acting.
