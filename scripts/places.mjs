// Population, migration, jobs and mayors by town and municipality → data/places.json
// Run by hand when a source publishes a new year: node scripts/places.mjs   (needs `unzip`)
// Method and limits: data/places.README.md
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const YEARS = ['2021', '2022', '2023', '2024', '2025'];
const DZS = 'https://web.dzs.hr/PxWeb/api/v1/hr/';
const CKAN = 'https://data.gov.hr/ckan/dataset/';
const INCOME = CKAN + 'bdbde39b-18b5-47f5-9066-4d73c33b0fcf/resource/f0b05b72-fcab-4597-9e59-e172f90cf506/download/pk_neto-dohodak-stanovnistva-2022_2025-30_9_26-1.xlsx';
const DIRECTORY = CKAN + 'd14571b6-b479-4151-bbfc-d3727190169b/resource/7c65f9c8-1648-4c73-aff9-92fa4e2a0107/download/imenik-tijela-lokalne-i-podrucne-regionalne-samouprave-rh.xml';

const known = JSON.parse(readFileSync(new URL('../data/elections.json', import.meta.url))).places;
const get = async (url, options) => { const r = await fetch(url, options); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };

// The sources write some names differently: hyphens, spaces, capitals, and one or both names in Istria.
const plain = s => s.replace(/ \(.*\)$/, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd').replace(/[^a-z]+/g, '');
const county = s => /^\s*(\d+ - )?grad zagreb/i.test(s) ? 'gradzagreb' : plain(s).replace('zupanija', '');
const ids = new Map();
for (const [id, p] of Object.entries(known)) for (const name of new Set([p.name, p.name.split(' - ')[0]])) ids.set(`${county(p.county)}/${plain(name)}`, id);
const find = (c, name) => /^kastelir/i.test(plain(name)) ? ids.get('istarska/kastelirlabinci') : c === 'gradzagreb' ? ids.get('gradzagreb/zagreb') : ids.get(`${c}/${plain(name)}`) ?? ids.get(`${c}/${plain(name.split(/ ?- ?/)[0])}`);

const out = Object.fromEntries(Object.keys(known).map(id => [id, {}])), total = {};
const complete = key => { const missing = Object.keys(known).filter(id => !out[id][key]).map(id => known[id].name); if (missing.length) throw new Error(`${key}: no data for ${missing.join(', ')}`); };

// ── State Bureau of Statistics: rows are the country, each county, then its towns and municipalities ──
async function table(path, pick, store) {
  const url = DZS + encodeURI(path), meta = await (await get(url)).json();
  const area = meta.variables.find(v => v.code === 'Prostorna jedinica'), other = meta.variables.find(v => v !== area && v.code !== 'Godina');
  const query = [[area.code, area.values], [other.code, pick.map(t => other.values[other.valueTexts.indexOf(t)])], ['Godina', YEARS.map(y => { const v = meta.variables.find(x => x.code === 'Godina'); return v.values[v.valueTexts.indexOf(y)]; })]]
    .map(([code, values]) => ({ code, selection: { filter: 'item', values } }));
  const cube = await (await get(url, { method: 'POST', body: JSON.stringify({ query, response: { format: 'json-stat2' } }) })).json();
  const step = {}; cube.id.reduceRight((n, d, i) => { step[d] = n; return n * cube.size[i]; }, 1);
  // The answer comes in the table's own order, not in the order asked for.
  const pos = (d, code) => cube.dimension[d].category.index[code] * step[d];
  const at = (a, o, y) => {
    const i = pos(area.code, area.values[a]) + pos(other.code, query[1].selection.values[o]) + pos('Godina', query[2].selection.values[y]), v = cube.value[i];
    if (v == null && cube.status?.[i] !== '-') throw new Error(`No value: ${path}, ${area.valueTexts[a]}, ${YEARS[y]}`);
    return v ?? 0;                               // "-" in the source: it did not happen that year
  };
  let current = '';
  area.valueTexts.forEach((name, a) => {
    const values = pick.map((_, o) => YEARS.map((_, y) => at(a, o, y)));
    if (a === 0) return store(total, values);
    if (/ŽUPANIJA$/.test(name)) { current = county(name); return; }
    if (name === 'GRAD ZAGREB') current = 'gradzagreb';
    const id = find(current, name);
    if (!id) throw new Error(`Unknown place: ${name} (${current})`);
    store(out[id], values);
  });
}
await table('Stanovništvo/Procjene stanovništva/SP31_2.px', ['Svega'], (p, [people]) => { p.people = people; });
await table('Stanovništvo/Migracije/SM31.px', ['Doseljeni iz inozemstva', 'Odseljeni u inozemstvo', 'Ukupno doseljeni', 'Ukupno odseljeni'],
  (p, [fromAbroad, toAbroad, arrived, left]) => Object.assign(p, { fromAbroad, toAbroad, arrived, left }));
complete('people'); complete('arrived');

// ── Tax Administration: people with wages, by place of residence ──
const file = join(mkdtempSync(join(tmpdir(), 'places-')), 'income.xlsx');
writeFileSync(file, Buffer.from(await (await get(INCOME)).arrayBuffer()));
const part = name => execFileSync('unzip', ['-p', file, name], { maxBuffer: 1e9 }).toString();
const text = s => s.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&');
const strings = [...part('xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gs)].map(m => text(m[1]));
const sheets = [...part('xl/workbook.xml').matchAll(/<sheet [^>]*name="(\d{4})[^"]*"/g)].map(m => m[1]);
for (const [i, year] of sheets.entries()) for (const [, row] of part(`xl/worksheets/sheet${i + 1}.xml`).matchAll(/<row [^>]*>(.*?)<\/row>/gs)) {
  const cells = {};
  for (const [, col, type, value] of row.matchAll(/<c r="([A-Z]+)\d+"(?:[^>]*? t="(\w+)")?[^>]*?><v>([^<]*)<\/v>/g)) cells[col] = type === 's' ? strings[value] : +value;
  if (cells.C !== 'IZ JOPPD - ZAPOSLENICI' || !/^\d/.test(cells.A)) continue;
  const id = /^UKUPNO/.test(cells.B ?? '') ? null : find(county(cells.A.replace(/^\d+ - /, '')), cells.B ?? '');
  if (id) (out[id].workers ??= YEARS.map(() => null))[YEARS.indexOf(year)] = cells.D;
}
complete('workers');

// ── Directory of local government: who runs each place ──
for (const [, record] of (await (await get(DIRECTORY)).text()).matchAll(/<record>(.*?)<\/record>/gs)) {
  const field = tag => record.match(new RegExp(`<${tag}>(.*?)</${tag}>`, 's'))?.[1].trim() ?? '';
  const [, name] = field('naziv').match(/^(?:Općina|Grad) (.+)$/) ?? [];
  if (!name) continue;
  const role = field('funkcije_i_nositelji').match(/(općinsk\S+ načelni\S+|gradonačelni\S+)\s+\[([\d.]*)[^\]]*\] \(.*?\) \((.+?), (.+?)\)/);
  const id = name === 'Zagreb' ? find('gradzagreb', name) : find(county(field('visa_odrednica')), name);
  if (!id) throw new Error(`Unknown place in the directory: ${name} (${field('visa_odrednica')})`);
  if (!role || /^zamjeni/.test(field('funkcije_i_nositelji'))) { console.log('no mayor in the directory:', name); continue; }
  out[id].mayor = { name: `${role[4]} ${role[3]}`, role: role[1], since: role[2] };
}

const sum = key => YEARS.map((_, y) => Object.values(out).reduce((n, p) => n + (p[key][y] ?? 0), 0));
for (const key of ['people', 'fromAbroad', 'toAbroad', 'arrived', 'left']) if (`${sum(key)}` !== `${total[key]}`) console.log('sum of places differs from the national figure:', key, sum(key), total[key]);
total.workers = sum('workers').map(n => n || null);
writeFileSync(new URL('../data/places.json', import.meta.url), JSON.stringify({ generated_at: new Date().toISOString().slice(0, 10), years: YEARS.map(Number), total, places: out }));
console.log('with a mayor:', Object.values(out).filter(p => p.mayor).length, 'of', Object.keys(out).length, total);
