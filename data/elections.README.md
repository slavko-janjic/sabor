# elections.json and map.json

Sabor elections of 17 April 2024 and 5 July 2020 for all 556 towns and municipalities ("Izbori" page).

## Sources
- Results: State Electoral Commission archive, one row per polling station: `https://www.izbori.hr/arhiva-izbora/data/parlament/<year>/zip/rezultati.zip`. No licence is stated; the page names the source.
- Boundaries: State Geodetic Administration, "Upravne jedinice INSPIRE", file of 20 December 2026, Croatian open licence (name the source and date, say it was changed). ATOM feed: `https://geoportal.dgu.hr/services/atom/au/xml?authKey=12345`

## How the numbers are made
- `node scripts/elections.mjs` adds up regular polling stations per place. It stops if a station's lists don't add up to its valid ballots, or if a place has no boundary.
- Checked on 26 December 2026: votes for the five largest lists equal the Commission's final reports in every district compared (I to IX for 2024, I to VIII for 2020).
- Zagreb is split between electoral districts; its parts are added together.
- Left out of places, counted in the national total: special stations (hospitals, prisons, army), votes from abroad, district XI.
- Lists are grouped by their leading party (`GROUPS` in the script). Partners differ between districts and years.
- Votes for minority seats (district XII) are separate ballots. In the source, those voters are missing from both the voter count and the turnout of districts I to X, so both are added back for turnout. In 18 places (2024) they number at least half of the list votes; the map hatches those.

## Shape of the data
`places[id][year] = [voters, voted, valid, minority ballots, [districts], [[list, votes], …]]`, most votes first. `id` is the official code of the place.

## map.json
TopoJSON with layers `places` and `counties`, projected to HTRS96/TM (metres). Made from the level "3rdOrder" units with mapshaper:
`-proj` to HTRS96/TM, `-clean -simplify weighted interval=400 keep-shapes -clean`, `-dissolve county + name=counties`, `-o format=topojson quantization=8000`.
