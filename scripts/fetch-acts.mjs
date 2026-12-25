// Finds the official act page on sabor.hr for each vote and records its outcome.
// Our vote source (Parlametar) only says whether the motion passed. When the Sabor
// votes "that the proposal NOT be accepted", a passed motion means a rejected proposal,
// so the official wording decides what the site shows.
//
//   node scripts/fetch-acts.mjs          # votes without an entry yet, latest two sessions
//   node scripts/fetch-acts.mjs --all    # every session of this convocation
//
// Writes data/acts.json: { vote_id: { url, outcome, result, reversed?, conclusion_by?, tally? } }
// A page counts as a match only if it states the same date and the same tally.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const BASE = 'https://www.sabor.hr';
const SAZIV = 144982;   // 11th convocation
const AGENDA = (session, page) => `${BASE}/hr/sjednice/pregled-dnevnih-redova?field_saziv_target_id=${SAZIV}&field_plenarna_sjednica_target_id=${session}&page=${page}`;
const OUT = join(DATA, 'acts.json');

const acts = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf-8')) : {};
const votes = readdirSync(DATA).filter(f => /^\d{4}\.json$/.test(f)).flatMap(f => JSON.parse(readFileSync(join(DATA, f), 'utf-8')));
const pending = votes.filter(v => !acts[v.vote_id]);

async function get(url) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (r.ok) return await r.text(); } catch {}
    await new Promise(r => setTimeout(r, 1000 * (i + 1)));
  }
  return '';
}
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/&[a-z#0-9]+;/g, ' ')
  .replace(/ [-–]\s*(predlagatelj|podnositelj)[\s\S]*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const text = h => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<(br|\/p|\/div|\/li)[^>]*>/g, '\n').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&quot;|&bdquo;|&ldquo;|&rdquo;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&ndash;/g, '–')
  .replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

// "(78 glasova "za", 34 "protiv")" → [78, 34, 0]
const tallyOf = s => ['za', 'protiv', 'suzdržan'].map(w => Number(s.match(new RegExp(`(\\d+)(?: glas(?:ova|a)?)? *"${w}`))?.[1] ?? 0));
const NEGATIVE = /ne prihvaća|nije donesen|nisu donesen|nije prihvać|nije dobi/i;

// The sentence on the act page that reports this very ballot, if there is one.
export function officialOutcome(page, v) {
  const d = v.date.split('-').map(Number);
  const months = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
  const day = `${d[2]}. ${months[d[1] - 1]} ${d[0]}`;
  if (!page.includes(day)) return null;
  const t = [v.tally.za, v.tally.protiv, v.tally.suzdrzani], blank = !t.some(Boolean);
  const lines = page.split('\n').flatMap(l => l.split(/(?<=\))\.\s+/)).filter(s => /"za"/.test(s));
  // No counts in our data: take the sentence that agrees with the source on whether the motion passed.
  const passed = s => !/nije donesen|nisu donesen|nije prihvać/i.test(s);
  let hit = lines.find(s => blank ? s.includes(day) && passed(s) === (v.result === 'prihvaceno') : tallyOf(s).every((n, i) => n === t[i]));
  if (!hit) return null;
  if (/^Rezultat glasovanja/.test(hit)) hit += ' ' + (page.match(/Kandidat(?:kinja)? nije dobi[^\n]*/)?.[0] ?? '');   // elections
  return { outcome: hit.replace(/\.?$/, '.'), result: NEGATIVE.test(hit) ? 'odbijeno' : 'prihvaceno',
    ...(/ne prihvaća/i.test(hit) && { reversed: true }),
    // A club's own conclusion, voted on after the main item and published under its title.
    ...(/^Zaključak Klub/.test(hit) && { conclusion_by: hit.match(/^Zaključak (.+?) (?:nije|je|o obvezi)/)[1].replace(/^Kluba/, 'Klub') }), ...(blank && { tally: tallyOf(hit) }) };
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (pending.length && isMain) {
  const first = await get(AGENDA('All', 0));
  const select = first.match(/<select[^>]*field_plenarna_sjednica_target_id[\s\S]*?<\/select>/)?.[0] ?? '';
  let sessions = [...select.matchAll(/<option value="(\d+)"/g)].map(m => Number(m[1])).sort((a, b) => b - a);
  if (!process.argv.includes('--all')) sessions = sessions.slice(0, 2);
  const byTitle = {};
  await pool(sessions, 2, async s => {
    for (let p = 0, before = -1; p < 40; p++) {
      const links = [...(await get(AGENDA(s, p))).matchAll(/href="(\/hr\/sjednice-sabora\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
      for (const [, u, t] of links) (byTitle[norm(t.replace(/<[^>]+>/g, ' '))] ??= new Set()).add(u.replace(/&amp;/g, '&'));
      const n = Object.values(byTitle).reduce((a, x) => a + x.size, 0);
      if (!links.length || n === before) break;
      before = n;
    }
  });
  const cache = new Map();
  const page = u => cache.get(u) ?? cache.set(u, get(BASE + u).then(text)).get(u);
  await pool(pending, 4, async v => {
    for (const u of byTitle[norm(v.title)] ?? []) {
      const o = officialOutcome(await page(u), v);
      if (o) { acts[v.vote_id] = { url: BASE + u, ...o }; return; }
    }
  });
  writeFileSync(OUT, JSON.stringify(acts, null, 1) + '\n');
}
if (isMain) {
  const missing = votes.filter(v => !acts[v.vote_id]).map(v => v.vote_id);
  console.log(`acts.json: ${Object.keys(acts).length} of ${votes.length} votes matched to sabor.hr.` + (missing.length ? ' No match: ' + missing.join(', ') : ''));
}
