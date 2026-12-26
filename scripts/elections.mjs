// Sabor elections by town and municipality → data/elections.json
// Input: the State Electoral Commission's result files (one row per polling station).
// Run by hand when an election is added: node scripts/elections.mjs   (needs `unzip`)
// Method and limits: data/elections.README.md
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOURCE = y => `https://www.izbori.hr/arhiva-izbora/data/parlament/${y}/zip/rezultati.zip`;
const YEARS = { 2024: '2024-04-17', 2020: '2020-07-05' };

// Lists that ran in several districts under one leading party. Everything else keeps its own name.
const GROUPS = [
  ['hdz', 'HDZ', /^HRVATSKA DEMOKRATSKA ZAJEDNICA/],
  ['sdp', 'SDP', /^SOCIJALDEMOKRATSKA PARTIJA HRVATSKE/],
  ['dp', 'Domovinski pokret', /^DOMOVINSKI POKRET/],
  ['most', 'Most', /^MOST\b/],
  ['mozemo', 'Možemo!', /^MOŽEMO!/],
  ['ids', 'IDS', /^ISTARSKI DEMOKRATSKI SABOR/],
  ['fokus', 'Fokus', /^FOKUS/],
  ['pametno', 'SsIP, Pametno i Fokus', /^STRANKA S IMENOM I PREZIMENOM/],
  ['nps', 'Nezavisna platforma Sjever', /^NEZAVISNA PLATFORMA SJEVERA/],
  ['hns', 'HNS', /^HRVATSKA NARODNA STRANKA/],
  ['reformisti', 'Reformisti', /^NARODNA STRANKA - REFORMISTI/],
  ['bandic', 'Bandić Milan 365', /^"?BANDIĆ MILAN 365/],
  ['socdem', 'Socijaldemokrati', /^SOCIJALDEMOKRATI/],
  ['umirovljenici', 'Umirovljenici zajedno', /^UMIROVLJENICI ZAJEDNO/],
  ['buz', 'BUZ', /^BLOK UMIROVLJENICI ZAJEDNO/],
  ['ahsp', 'A-HSP', /^AUTOHTONA - HRVATSKA STRANKA PRAVA/],
  ['ahss', 'A-HSS', /^AUTOHTONA - HRVATSKA SELJAČKA STRANKA/],
  ['hspas', 'HSP dr. Ante Starčević', /^HRVATSKA STRANKA PRAVA DR/],
  ['hsp', 'HSP', /^HRVATSKA STRANKA PRAVA/],
  ['nhr', 'Neovisni za Hrvatsku', /^NEOVISNI ZA HRVATSKU/],
  ['oip', 'Odlučnost i pravednost', /^ODLUČNOST I PRAVEDNOST/],
  ['rf', 'Radnička fronta', /^RADNIČKA FRONTA/],
  ['srp', 'SRP', /^SOCIJALISTIČKA RADNIČKA PARTIJA/],
  ['zivizid', 'Živi zid', /^ŽIVI ZID/],
  ['pernar', 'Stranka Ivana Pernara', /^STRANKA IVANA PERNARA/],
  ['agrarna', 'Akcija za promjene i Agrarna stranka', /^(AGRARNA STRANKA|AKCIJA ZA PROMJENE)/],
  ['petrina', 'Nezavisna lista Stipe Petrina', /^NEZAVISNA LISTA STIPE PETRINA/],
  ['lackovic', 'Željko Lacković – Nezavisne liste', /^ŽELJKO LACKOVIĆ/],
  ['kerum', 'HGS Željka Keruma', /^ŽELJKO KERUM/],
  ['demokrati', 'Demokrati', /^DEMOKRATI/],
  ['hds', 'Hrvatska demokratska stranka', /^HRVATSKA DEMOKRATSKA STRANKA/],
  ['bdsh', 'BDSH i HBPS', /^BRANITELJSKO DOMOLJUBNA/],
  ['rogina', 'Damir-Kristijan Rogina', /DAMIR-KRISTIJAN ROGINA/],
  ['bura', 'Nezavisna lista Bura', /^NEZAVISNA LISTA BURA/],
  ['kvarner', 'Unija Kvarnera', /^UNIJA KVARNERA/],
];
// Lists whose members have a club in the Sabor use its colour on the site.
const CLUB = { hdz: '979', sdp: '1009', dp: '957', most: '1043', mozemo: '972', nps: '1182' };

const upper = w => w.charAt(0).toUpperCase() + w.slice(1);
const PROPER = /^(hrvatsk[aue]|slavonije|baranje|kvarnera|rijeku|braće|radić|lacković|dalija|orešković|miroslava|škore)$/;
const sentence = s => s.toLowerCase().split(' ').map((w, i, all) => !i || (PROPER.test(w) && !(w === 'hrvatska' && i < all.length - 1)) ? upper(w) : w).join(' ');
const person = s => s.toLowerCase().split(/( |-)/).map(upper).join('');
const listName = full => /^NEOVISNA LISTA/.test(full) ? person(full.replace(/^NEOVISNA LISTA -\s*/, '')) : sentence(full.replace(/ - [^-]+$/, ''));
// "HRVATSKA SELJAČKA STRANKA - HSS" → "HSS"; without a short form, the name itself.
function partner(s) {
  s = s.replace(/"/g, '').trim();
  if (/ISU - PIP/.test(s)) return 'ISU-PIP';
  if (/^MOŽEMO/.test(s)) return 'Možemo!';
  if (/^DALIJA OREŠKOVIĆ/.test(s)) return 'DOSIP';
  if (/^UNIJA KVARNERA/.test(s)) return 'Unija Kvarnera';
  if (/HSS - SR$/.test(s)) return 'HSS-SR';
  const [head, ...rest] = s.split(' - '), tail = rest.at(-1);
  if (tail && tail.length <= 12 && !/ (?!i )/.test(tail)) return tail.length > 6 && !/ /.test(tail) ? sentence(tail) : tail;
  return sentence(head);
}
const partners = full => full.split(', ').map(partner);
const clean = s => s.replace(/\s+/g, ' ').trim();
const key = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

// A small CSV reader: ';' between fields, "" inside quoted ones.
function csv(path) {
  const bytes = readFileSync(path);
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1250').decode(bytes); }
  const rows = [[]];
  let field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += c; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ';') { rows.at(-1).push(field); field = ''; }
    else if (c === '\n') { rows.at(-1).push(field); field = ''; rows.push([]); }
    else if (c !== '\r') field += c;
  }
  if (field || rows.at(-1).length) rows.at(-1).push(field);
  return rows.filter(r => r.length > 14);
}
const int = s => s ? parseInt(s, 10) || 0 : 0;

const map = JSON.parse(readFileSync('data/map.json', 'utf8'));
const byKey = new Map(map.objects.places.geometries.map(g => [key(g.properties.county) + '|' + key(g.properties.name), g.properties]));
const out = { generated_at: new Date().toISOString().slice(0, 10), years: {}, lists: {}, places: {} };
const unknown = new Set();

for (const [year, date] of Object.entries(YEARS)) {
  const dir = process.argv[2] ? join(process.argv[2], year) : mkdtempSync(join(tmpdir(), 'izbori-'));
  if (!process.argv[2]) {
    const res = await fetch(SOURCE(year));
    if (!res.ok) throw new Error(`${SOURCE(year)}: ${res.status}`);
    writeFileSync(join(dir, 'r.zip'), Buffer.from(await res.arrayBuffer()));
    execFileSync('unzip', ['-qoj', join(dir, 'r.zip'), '*.csv', '-d', dir]);
  }
  const files = readdirSync(dir).filter(f => f.endsWith('.csv'));
  const total = { roll: 0, voted: 0, valid: 0, votes: {}, minority: 0, special: 0, abroad: 0 };
  const districts = {}, check = {};

  for (const f of files.filter(f => /^02_/.test(f)).sort()) {
    const [, d, kind = ''] = f.match(/^02_(\d+)_rezultati_?(\w*)\.csv$/), district = +d;
    const [head, ...rows] = csv(join(dir, f));
    // District 1 to 10: each list is followed by its 14 candidates. District 11 has shorter lists.
    const lists = head.flatMap((h, i) => {
      if (i < 15 || !h.trim()) return [];
      if (district < 11 ? (i - 15) % 15 : !/, | - |^MOST$|^HRVATSKO BILO$|^STRANKA IVANA PERNARA$/.test(h)) return [];
      const full = clean(h).replace(/^"+|"+$/g, ''), g = GROUPS.find(([, , re]) => re.test(full));
      const id = g?.[0] ?? key(full).slice(0, 24);
      out.lists[id] ??= { name: g?.[1] ?? listName(full), ...(CLUB[id] && { club: CLUB[id] }) };
      return [{ id, i, full }];
    });
    districts[district] ??= Object.fromEntries(lists.map(l => [l.id, partners(l.full)]).filter(([, p]) => p.length > 1));
    for (const r of rows) {
      const valid = int(r[13]);
      if (!int(r[10]) && !int(r[11])) continue;
      const sum = lists.reduce((n, l) => n + int(r[l.i]), 0);
      if (sum !== valid) throw new Error(`${year} ${f} ${r[5]} ${r[6]}: lists ${sum}, valid ${valid}`);
      total.roll += int(r[10]); total.voted += int(r[11]); total.valid += valid;
      for (const l of lists) { total.votes[l.id] = (total.votes[l.id] ?? 0) + int(r[l.i]); (check[district] ??= {})[l.id] = (check[district][l.id] ?? 0) + int(r[l.i]); }
      if (district === 11 || kind === 'inozemstvo') { total.abroad += valid; continue; }
      if (kind === 'posebna') { total.special += valid; continue; }
      const p = place(r);
      if (!p) continue;
      p.d.add(district); p.roll += int(r[10]); p.voted += int(r[11]); p.valid += valid;
      for (const l of lists) p.votes[l.id] = (p.votes[l.id] ?? 0) + int(r[l.i]);
    }
  }
  // Ballots for minority seats (district 12) are counted separately, but those voters turned out too.
  for (const f of files.filter(f => /^\d3_12_/.test(f))) for (const r of csv(join(dir, f)).slice(1)) {
    const n = int(r[11]);
    if (!n) continue;
    total.minority += n;
    if (/rezultati\.csv$/.test(f)) { const p = place(r); if (p) p.minority += n; }
  }
  function place(r) {
    const inZagreb = +r[2] === 21, county = inZagreb ? 'Grad Zagreb' : r[3];
    const name = inZagreb ? 'Grad Zagreb' : r[5];
    const m = byKey.get(key(county) + '|' + key(name));
    if (!m) { unknown.add(`${year} ${county} / ${r[5]}`); return null; }
    const rec = out.places[m.id] ??= { name: inZagreb ? 'Zagreb' : m.name, county: m.county, type: r[4] === 'općina' ? 'općina' : 'grad' };
    return rec[year] ??= { d: new Set(), roll: 0, voted: 0, valid: 0, minority: 0, votes: {} };
  }
  // Compare these with the Commission's final report: votes per district for the five largest lists.
  console.log(year, Object.entries(check).map(([d, c]) => `\n  ${d}: ${['hdz', 'sdp', 'dp', 'most', 'mozemo'].map(k => c[k] ?? '–').join(' ')}`).join(''));
  out.years[year] = { date, source: SOURCE(year), total, districts };
}

if (unknown.size) throw new Error('No boundary for: ' + [...unknown].join('; '));
const ids = [...byKey.values()].map(m => m.id);
for (const id of ids) for (const y of Object.keys(YEARS)) if (!out.places[id]?.[y]) throw new Error(`No ${y} result for ${id}`);

// Compact: a place's year is [roll, voted, valid, minority ballots, districts, [[list, votes], …]], most votes first.
const ranked = votes => Object.entries(votes).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
for (const p of Object.values(out.places)) for (const y of Object.keys(YEARS)) {
  const r = p[y];
  p[y] = [r.roll + r.minority, r.voted + r.minority, r.valid, r.minority, [...r.d].sort((a, b) => a - b), ranked(r.votes)];
}
for (const y of Object.values(out.years)) y.total.votes = ranked(y.total.votes);
writeFileSync('data/elections.json', JSON.stringify(out));
for (const [y, { total: t }] of Object.entries(out.years)) console.log(y, { ...t, votes: t.votes.slice(0, 7) });
console.log(Object.keys(out.places).length, 'places,', Object.keys(out.lists).length, 'lists');
