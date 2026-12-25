# What each MP costs taxpayers: method (25 Dec 2026)

Data: `mp_cost.json`, keyed by `mp_slug`. 150 current MPs plus former MPs who sat in 2025.

| Part | Kind | Rule | Period |
|---|---|---|---|
| Work expenses (`expenses_published`) | **Published per MP** by the Sabor | as published; the Sabor notes they are "not final" | 1 Jan to 29 Dec 2025 |
| Pay (`pay_cost_min/max`) | **Calculated**, not published per MP | 947.18 € × coefficient, × 1.165 for employer health contribution | days in seat in 2025 |
| MP allowance (`allowance_calculated`) | **Calculated** | 199.10 € a month, before deductions for unexcused absence | days in seat in 2025 |
| `monthly_now` | **Calculated** | same pay rule, role on 25 Dec 2026 | current month |

Coefficients: Speaker 7.86, deputy speaker 7.14, working body chair and club chair 6.42, working body deputy chair 5.70, MP 5.27.

Why a range: pay rises 0.5% per year of service, up to 20%. Years of service are not published, so min = 0%, max = 20%.

## Limits
- This is what the rules provide, not what a person was paid. An MP with a lower salary elsewhere gets only the difference. The Sabor confirmed this for Anđelka Salopek, so that pay and total are left empty. Others may exist.
- The clubs page gives no dates for chairs. For 13 MPs marked `club_chair_2025_unconfirmed`, min assumes they were not club chair in 2025 and max assumes they were all year. People who chaired a club in 2025 but no longer do cannot be identified, so their pay may be understated.
- Chairs of the Mandate and Immunity Commission and of the National Anti-corruption Council are treated as working body chairs. That is my reading; the rules PDF does not name them.
- Seven MPs who took their seats in 2026 have no 2025 figure. No 2026 expenses were published by 25 Dec 2026 (last year's report came out on 31 Dec).
- Not included: life insurance, pay after leaving office, staff, party funding, buildings (no per-MP amount found).

## Sources
See `sources` in the JSON.
