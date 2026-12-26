# places.json

Yearly figures and the mayor of each of the 556 towns and municipalities, for the "Karta" page. Rebuild with `node scripts/places.mjs` (needs `unzip`; behind a proxy set `NODE_USE_ENV_PROXY=1`).

| Field | Meaning | Source |
|---|---|---|
| `people` | Estimated population on 31 December | State Bureau of Statistics, table SP31_2 |
| `fromAbroad`, `toAbroad` | Registered moves from and to another country | State Bureau of Statistics, table SM31 |
| `arrived`, `left` | All registered moves, also within Croatia | same |
| `workers` | People living there who were paid a wage at least once that year (`null` for 2021) | Tax Administration, "Neto dohodak stanovništva", row "IZ JOPPD - ZAPOSLENICI" |
| `mayor` | Name, role as written in the source, start of the term | State directory of local government |

## Limits
- A dash in the source means "none", stored as 0. Any other missing value stops the script.
- `workers` is not the number of jobs or a count on one date. It can exceed the population (Funtana, 119 per 100), because people who left during the year count too. The Tax Administration says its figures may still change.
- The directory gives no party. It writes some women's roles in the masculine, so the page doesn't show the role. For Buje it lists no mayor after 8 October 2026.
- National totals for `workers` are the sum of the places, without non-residents.

## Checks
The places add up to the Bureau's national figures for every year and field. The 2025 national figures match its yearly release: 56,665 arrived from abroad, 37,485 left.

## Adding a year
Add it to `YEARS` and drop the oldest. The Tax Administration's file has a new address each year: update `INCOME`.
