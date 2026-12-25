// Builds data/site.json — the one compact file the page downloads — from the raw
// snapshots and the hand-maintained files next to them.
//
//   node scripts/build.mjs
//
// Inputs   data/<year>.json      raw votes (scripts/fetch.mjs)
//          data/acts.json        official act page + outcome per vote (scripts/fetch-acts.mjs)
//          data/summaries.json   plain-language summary per vote_id
//          data/corrections.json hand-checked fixes per vote_id: { duplicate_of | keep | set, reason }
//          data/clubs_map.json   club → government / opposition
//
// Rosters are the bulk of the raw data (150 MPs × every vote, with names and club
// slugs repeated each time). Here each vote's roster is one string with a character
// per MP, and each MP's club membership is stored only when it changes.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { cleanTitle, normalizeProposer, properCase } from './text.mjs';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const read = (f, fallback) => existsSync(join(DATA, f)) ? JSON.parse(readFileSync(join(DATA, f), 'utf-8')) : fallback;

const VOTE_CHAR = { for: 'z', against: 'p', abstain: 's', absent: 'n', 'did not vote': 'n' };
const pid = slug => String(slug).match(/^\d+/)?.[0] ?? String(slug);   // stable part of a slug
const total = t => t.za + t.protiv + t.suzdrzani + t.odsutni;

const years = readdirSync(DATA).filter(f => /^\d{4}\.json$/.test(f)).map(f => f.slice(0, 4)).sort().reverse();
const acts = read('acts.json', {});
const summaries = read('summaries.json', {});
const corrections = read('corrections.json', {});
const clubsMap = read('clubs_map.json', {});
const mpInfo = read('mp_info.json', { by_mp: {} }).by_mp;

let votes = years.flatMap(y => read(`${y}.json`, []))
  .sort((a, b) => a.date.localeCompare(b.date) || Number(a.vote_id) - Number(b.vote_id));   // oldest first

// ── Duplicates ────────────────────────────────────────────────────────────────
// The source often publishes the same ballot twice: once with the roster and once as a
// bare entry (no roster, usually no counts). Drop the bare one, but only when it says
// nothing different: same day, same title, and either no counts or the same counts.
// Anything else that needs hiding is listed by hand in corrections.json.
const key = v => v.date + '|' + v.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const full = new Map();
for (const v of votes) if (v.by_mp?.length) full.set(key(v), [...(full.get(key(v)) || []), v]);
const sameTally = (a, b) => ['za', 'protiv', 'suzdrzani'].every(k => a[k] === b[k]);
const aliases = {};   // hidden vote_id → the vote_id that is kept, so old links still work
// The same ballot can also appear twice with a full roster, under slightly different titles:
// same act page, same day, same tally and identical votes by every MP.
const ballot = v => [v.date, acts[v.vote_id].url, v.by_mp.filter(m => m.mp_slug).map(m => pid(m.mp_slug) + m.vote).sort()].join('|');
const seen = new Map();
votes = votes.filter(v => {
  const fix = corrections[v.vote_id];
  if (acts[v.vote_id]?.conclusion_by) return true;   // a separate ballot published under the main item's title
  if (v.by_mp?.length && acts[v.vote_id]) {
    const b = ballot(v), first = seen.get(b);
    if (first) { aliases[v.vote_id] = first; return false; }
    seen.set(b, v.vote_id);
  }
  if (fix?.duplicate_of) { aliases[v.vote_id] = fix.duplicate_of; return false; }
  if (v.by_mp?.length || fix?.keep) return true;
  const twin = (full.get(key(v)) || []).find(t => !total(v.tally) || sameTally(t.tally, v.tally));
  if (twin) aliases[v.vote_id] = twin.vote_id;
  return !twin;
});

// ── Clubs and MPs ─────────────────────────────────────────────────────────────
// Clubs are renamed when members move; the numeric prefix stays, so the latest name wins.
const clubByPid = new Map(), mpByPid = new Map();
votes.forEach((v, i) => {
  for (const c of v.by_club || []) clubByPid.set(pid(c.club_slug), { id: pid(c.club_slug), name: c.club, full: c.club_name, color: c.club_color });
  for (const m of v.by_mp || []) {
    if (!m.mp_slug) continue;                      // null ids are phantom duplicates of a real MP
    const p = pid(m.mp_slug), mp = mpByPid.get(p) ?? { slug: m.mp_slug, name: '', clubs: [] };
    if (mpInfo[m.mp_slug] || !mpInfo[mp.slug]) mp.slug = m.mp_slug;   // prefer the slug our bio file knows
    mp.name = m.mp_name;
    const club = m.club_slug ? pid(m.club_slug) : null;
    if (!mp.clubs.length || mp.clubs.at(-1)[1] !== club) mp.clubs.push([i, club]);
    mpByPid.set(p, mp);
  }
});
const rank = c => (c.bloc === 'vlada' ? 0 : 1);
const seats = {};
for (const m of votes.findLast(v => v.by_mp?.length).by_mp) if (m.mp_slug && m.club_slug) seats[pid(m.club_slug)] = (seats[pid(m.club_slug)] || 0) + 1;
const used = new Set([...mpByPid.values()].flatMap(m => m.clubs.map(c => c[1])));
const clubs = [...clubByPid.values()].filter(c => used.has(c.id)).map(c => ({ ...c, full: clubsMap[c.id]?.full ?? c.full, bloc: clubsMap[c.id]?.bloc ?? null, seats: seats[c.id] || 0 }))
  .sort((a, b) => rank(a) - rank(b) || b.seats - a.seats);
const unmapped = clubs.filter(c => !c.bloc);
if (unmapped.length) console.warn('⚠ clubs missing from clubs_map.json:', unmapped.map(c => `${c.id} ${c.name}`).join(', '));
const clubIdx = new Map(clubs.map((c, i) => [c.id, i]));

const mps = [...mpByPid.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, 'hr'));
const mpIdx = new Map(mps.map(([p], i) => [p, i]));

// ── Votes ─────────────────────────────────────────────────────────────────────
// One spelling per proposer, so the filter doesn't list the same body twice.
const proposer = s => properCase(s).replace(/^(Odbor za .+) Hrvatskoga sabora$/, '$1').replace('Socijaldemokratske partije Hrvatske', 'SDP-a')
  .replace(/^(\d+) Zastupnika/, '$1 zastupnika');
const out = votes.map(v => {
  const act = acts[v.vote_id] ?? {}, fix = corrections[v.vote_id] ?? {};
  const o = { ...v, title: cleanTitle(v.title) };
  normalizeProposer(o);
  if (act.result) o.result = act.result;           // the official wording wins over the source
  if (act.conclusion_by) Object.assign(o, { title: 'zaključak uz točku: ' + o.title.charAt(0).toLowerCase() + o.title.slice(1), proposer_name: act.conclusion_by, proposer_type: 'klub', proposer_color: null });
  Object.assign(o, fix.set);
  let roster;
  if (v.by_mp?.length) {
    const row = Array(mps.length).fill('.');       // '.' = not in the chamber's roster that day
    for (const m of v.by_mp) if (m.mp_slug) row[mpIdx.get(pid(m.mp_slug))] = VOTE_CHAR[m.vote] ?? 'n';
    roster = row.join('');
  }
  return {
    id: v.vote_id, date: v.date, session: v.session, title: properCase(o.title),
    ptype: o.proposer_type, pname: o.proposer_name ? proposer(o.proposer_name) : undefined, pcolor: o.proposer_color || undefined,
    report: o.is_report || undefined, result: o.result,
    outcome: act.outcome, url: act.url, reversed: act.reversed,
    summary: summaries[v.vote_id] ?? v.summary ?? undefined,
    // Without counts in the source, use the official ones (they never say who didn't vote).
    tally: total(v.tally) ? [v.tally.za, v.tally.protiv, v.tally.suzdrzani, v.tally.odsutni] : act.tally && [...act.tally, null],
    roster,
  };
});

const site = {
  years, clubs, aliases,
  mps: mps.map(([, m]) => ({ slug: m.slug, name: m.name, g: mpInfo[m.slug]?.gender ?? undefined, clubs: m.clubs.map(([i, c]) => [i, c === null ? -1 : clubIdx.get(c)]) })),
  votes: out,
};
writeFileSync(join(DATA, 'site.json'), JSON.stringify(site));

const no = f => out.filter(v => !v[f]).length;
console.log(`site.json: ${out.length} votes (${Object.keys(aliases).length} duplicates hidden), ${mps.length} MPs, ${clubs.length} clubs, `
  + `${(JSON.stringify(site).length / 1024).toFixed(0)} KB. Missing: ${no('summary')} summaries, ${no('pname')} proposers, ${no('outcome')} official outcomes, ${no('tally')} counts.`);
