# Croatian Parliament (Sabor) Voting Tracker — Project Brief

> Handoff doc for Claude Code. Read this first, then start at **Milestone 0**.
> **Code & comments in English. UI strings in Croatian (HR).**

---

## 1. Goal

A static, searchable one-pager listing votes (glasanja) in the Croatian Parliament (Hrvatski sabor).

Core user-facing features (MVP):
- List of votes, newest first.
- Search / filter by **proposal title**, **date / year**, and **proposer (predlagatelj)**.
- Per-vote view showing: proposal, proposer, overall result (za / protiv / suzdržan), and a **breakdown by parliamentary club (klub)**.
- Example query the UI must serve well: *"give me everything from 2025"*.

Non-goals for MVP (revisit later): amendment-level votes, committee (radno tijelo) votes, speech transcripts, per-MP roll-call UI (data may be fetched, but UI can start at club level).

---

## 2. Tech decisions (assumed — change if preferred)

- **Stack:** vanilla single-page `index.html` (HTML + JS + CSS), no framework. Matches the FastTrack pattern.
- **Data strategy:** **build-time snapshot**, NOT live API calls from the browser.
  - A Node script pulls from the data source, writes JSON into `/data`, and commits it.
  - The page reads local JSON only → no runtime API dependency, no CORS issues, $0 hosting.
- **Hosting:** GitHub Pages.
- **Sync:** GitHub Actions cron regenerates `/data` and auto-commits on change. Each commit is also a historical snapshot of Sabor state on that date.
- **Fetch script language:** Node (`.mjs`). Switch to Python if preferred.

---

## 3. Data source

### Primary: Parladata API (Parlametar)
- Parlametar.hr (Gong + *Danes je nov dan*) runs on a 3-part architecture: **Parladata** (raw data + REST API) → Parlalize (analytics) → Parlametar (frontend).
- All code is open source, **CC0 / public domain**: https://github.com/danesjenovdan
- Parladata already has acts, votes, roll-call votes, clubs, and MPs **structured** — i.e. someone already did the Sabor scraping + normalization. We just consume the API.

### ⚠️ Open dependency — resolve in Milestone 0
The exact **Parladata API base URL for the Croatian (HR) instance** is not yet confirmed. Do not guess/fabricate endpoints. Confirm it first by:
- inspecting network requests on https://10.parlametar.hr (current 10th convocation) — the frontend calls the API directly,
- and/or checking the `danesjenovdan` GitHub repos for the HR deployment config / API docs.
- Verify auth model (likely public GET, no key) and CORS.

### Fallback: scrape sabor.hr directly
Only if Parladata proves unusable.
- Votes live in `edoc.sabor.hr` (INFODOK / e-Doc) and on individual act pages under sabor.hr `dnevni-red`. This means HTML scraping.
- **The official sabor.hr "Otvoreni podaci" CSV bulk does NOT contain votes** — only budget + (stale, up to 9th convocation, last updated 2021) lists of MPs/clubs/parties. Useful only as reference lookups, not for votes.

---

## 4. Data model (minimal)

Normalize to these shapes. Field names are a starting point — adjust to whatever Parladata actually returns (capture the real shape in Milestone 0).

```jsonc
// act / proposal
{
  "act_id": "string",
  "title": "string",
  "proposer_type": "vlada | klub | radno_tijelo | zastupnik(ci) | ostalo_tijelo",
  "proposer_name": "string",   // raw label, e.g. "Klub zastupnika SDP-a"
  "reading": "string|null"     // e.g. "prvo čitanje", "drugo čitanje"
}

// vote (one ballot on one act)
{
  "vote_id": "string",
  "act_id": "string",
  "date": "YYYY-MM-DD",
  "result": "prihvaceno | odbijeno",
  "tally": { "za": 0, "protiv": 0, "suzdrzani": 0 },
  "by_club": [ { "club": "string", "za": 0, "protiv": 0, "suzdrzani": 0 } ],
  "by_mp": [ { "mp": "string", "club": "string", "vote": "za|protiv|suzdrzan|odsutan" } ] // optional for MVP UI
}
```

### Important modelling notes
- **Split proposer into two fields** (`proposer_type` enum + `proposer_name` raw string). The enum drives the most useful filter: *Government proposals vs opposition proposals*. Legislative initiative belongs to only 4 types per Ustav čl. 85: Vlada, klub zastupnika, radno tijelo, zastupnik(ci). Reports/other acts can have additional submitters (pravobranitelj, DORH, agencije…) → bucket those as `ostalo_tijelo`.
- **Club ≠ party, and clubs change over a convocation.** To group by party/opposition you need a club→party(+government/opposition) mapping for the given convocation. Build this as a small editable lookup file (`data/clubs_map.json`); do not hardcode.
- A "X zastupnika" proposer is a different set of people each time — treat as `zastupnik(ci)`, don't try to identify individuals for MVP.

### Known data gaps (out of scope, document only)
- Amendment-level votes are not published separately by Sabor.
- Committee (radno tijelo) votes/attendance are not in open machine-readable form.

---

## 5. Repo structure

```
sabor-glasanja/
├─ README.md
├─ CLAUDE.md                 # this file
├─ index.html                # one-pager (HR UI): search/filter + club breakdown
├─ scripts/
│  └─ fetch.mjs              # pulls from Parladata → writes /data
├─ data/
│  ├─ clubs_map.json         # editable club → party / gov-opp lookup
│  ├─ sample.json            # Milestone 0 output (one session)
│  └─ 2025.json              # later: chunked by year (or by session)
└─ .github/workflows/
   └─ refresh.yml            # cron: run fetch.mjs, auto-commit on diff
```

---

## 6. Build / sync (GitHub Actions)

- Workflow: `schedule` (e.g. weekly) + `workflow_dispatch` for manual runs.
- Steps: checkout → setup-node → `node scripts/fetch.mjs` → commit & push `/data` only if changed.
- Keep `fetch.mjs` idempotent and incremental where possible (don't refetch the whole history every run once it works).

---

## 7. UI requirements

- **Language: Croatian.** All labels, buttons, table headers, empty/error states in HR. Keep code/identifiers English.
- Light/dark theme optional (nice-to-have, FastTrack already has the pattern).
- MVP layout: a search bar + filters (year/proposer/text) on top, a results table below; clicking a row expands the per-club breakdown.
- No browser storage APIs needed for MVP (all data is in the shipped JSON).

---

## 8. Milestones

### Milestone 0 — tiny sample (do this first)
1. Confirm the Parladata HR API base URL + auth + CORS (see §3).
2. `fetch.mjs`: pull **one session / a handful of votes**, write `data/sample.json`.
3. Capture the **real field shapes** returned, and reconcile against the model in §4 (update the model if needed).
4. Minimal `index.html` that just renders `sample.json` as a table (no styling needed yet).
✅ Done when: one real session renders in the browser from a committed JSON snapshot.

### Milestone 1 — framework
- Generalize `fetch.mjs` to a full year (2025), chunk output, add `clubs_map.json`.
- Build the real HR UI: search + filters + club breakdown.
- Wire up GitHub Actions refresh + GitHub Pages.

### Milestone 2 — polish / scale (only if needed)
- If JSON grows unwieldy: chunk per session, or prebuild a SQLite file read in-browser via `sql.js` / DuckDB-wasm to enable real SQL filtering ("everything from 2025 proposed by the Government") with no backend.

---

## 9. First action for Claude Code
Start at **Milestone 0, step 1**: confirm the Parladata HR API endpoint. Report the base URL, a sample request, and the raw response shape before writing the rest of `fetch.mjs`.

---

## 10. How the data is built (current)

The page loads only `data/site.json` (plus `mp_info`, `mp_cost`, `mp_lifetime`, `mp_promises` and `expenses_2025` when a profile opens). Never edit `site.json`; edit its inputs and run `node scripts/build.mjs`.

1. `scripts/fetch.mjs`: raw votes → `data/<year>.json`
2. `scripts/fetch-acts.mjs`: official act page and outcome per vote → `data/acts.json`
3. `scripts/build.mjs`: merges those with the hand-kept files → `data/site.json`

The weekly workflow runs all three. Hand-kept files:
- `summaries.json`: one plain-language line per vote, written from the official documents. New votes have none until someone adds one.
- `corrections.json`: checked fixes for duplicates, titles and proposers, each with a reason.
- `clubs_map.json`: government or opposition per club.
- `mp_cost.json`: method and limits in `mp_cost.README.md`.
- `mp_lifetime.json`: cost since the first day and benefits after office, current MPs only; totals are estimates. Method and wording rules in `mp_lifetime.README.md`.
- `mp_promises.json`: MPs' own promises with grades, and party promises next to each MP's vote. Rules in `mp_promises.README.md`; reader texts and scores come from the file.
- `officials.json`: president, government, Sabor leaders and former ministers for the "Vlada" page, loaded when it opens. Sources and what is left out: `officials.README.md`.
- `assets.json`, `proceedings.json`: asset declarations, and court cases and ethics fines, for those officials and former ministers. Wording rules in `records.README.md`; read them before adding a name.
- `elections.json`, `map.json`: Sabor elections 2020 and 2024 per town and municipality, and their boundaries, for the "Karta" page. Built by hand with `scripts/elections.mjs`, not by the weekly workflow. Method, limits and how to add an election: `elections.README.md`.
- `places.json`: population, migration, people with wages and mayors per town and municipality, for the same page. Built by hand with `scripts/places.mjs`. Sources and limits: `places.README.md`.

A "za" vote is not always support: the Sabor often votes on a conclusion *not* to accept a proposal (`reversed: true`).

---

## 11. Adding or changing a page: design check (required)

Do this before publishing any new page or section, or a visible redesign of one. Run a design critique skill (`design-critique`) and give it the whole site, not only the new page.

1. **See the bigger picture.** Screenshot the new page beside the vote list, Zastupnici, Klubovi, Vlada, an MP profile and an official's profile, at 1200 px and 360 px wide.
2. **Critique for consistency first**, then usability. Compare against the patterns below. A new pattern needs a reason.
3. **Fix, then test:** no sideways scrolling, text size "large" and "xlarge", dark theme, keyboard focus, Back.

Patterns to reuse:
- **Lists of people or bodies:** the framed `.mp-table` with `sortHeader()`; groups as in `renderGovTable()`. On a phone, secondary columns move under the name (`.sc-club-inline`).
- **Profiles:** back button that names and returns to the page the reader came from, `.detail-header` with photo, role line, name and party or club chip, then `subnav()` tabs with "Pregled" first.
- **Overview:** `statCards()`, then a short summary. Don't repeat a fact on the same screen, and don't make a tab for one to three lines.
- **Party or club:** always with its colour dot; grey when there is none.
- **Money:** `range()` and `.cost-table`; say when it is calculated.
- **Facts:** source link and date checked; "nije objavljeno" when nothing is published. Gaps, such as a vacant post, stay in the list as a row.
- **Dropdowns:** the arrow has the same inset on the right as the text has on the left.
- **Navigation:** a new top-level item must fit the phone menu at every text size.
