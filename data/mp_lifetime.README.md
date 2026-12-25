# Cost since the first day, and benefits after office: method (25 Dec 2026)

Data: `mp_lifetime.json`, keyed by `mp_slug`, 150 current MPs. Money in euro. Companion to `mp_cost.json`.

## since_first_day
Counts days actually in the seat (suspended mandates excluded) from 22 Dec 2011 to 25 Dec 2026, or from the first day if later. That start is the same for everyone because the Sabor has published expenses per MP only since then.

| Field | Kind | Rule |
|---|---|---|
| `expenses_published` | **Published** | sum of the Sabor's 17 reports, to 29 Dec 2025 |
| `pay_cost_min/max` | **Calculated** | base in force at the time x role coefficient x employer contributions; min 0%, max 20% for years of service |
| `allowance_calculated` | **Calculated** | 199.10 a month (1,500 kn), before absence deductions |
| `total_min/max` | **Mixed** | sum of the above; label it an estimate, never a published figure |

Pay base (gross): 4,630.14 kn from Aug 2009; 4,491.236 from Mar 2013; 4,221.762 from Apr 2014; 3,890.00 from Dec 2014; 947.18 euro from Jul 2024. Conversion 7.5345.
Employer contributions: 17.2% to Apr 2012; 15.2% from May 2012; 17.2% from Apr 2014; 16.5% from Jan 2019.

## Gaps to show on the page
- Service before 22 Dec 2011 is **not in the totals**. `days_in_seat_not_counted_2000_2011` gives the days; `older_service` names terms from the 1990s. Where `older_days_incomplete` is true the day count leaves those older terms out.
- `first_day_as_mp` is the first day in the seat. For Komadina and Sanader the 2008-2011 mandate was suspended (see `older_service`).
- No expenses published yet for 2026, nor for 9 Jul-13 Oct 2016, 19 May-21 Jul 2020 and 27 Mar-15 May 2024.
- `expense_reports_without_this_mp`: the MP sat then, but no row was found in that report. Unknown, not zero.
- `club_chair_dates_unconfirmed`: chair dates are not published, so min assumes never chair and max assumes chair for the whole term. Former club chairs cannot be identified; their pay may be understated.
- Pay is what the rules provide, not what was paid. Salopek gets only a salary difference (Sabor statement), so pay, totals and pay after office are null.

## after_office
- Pay after the mandate (Act, art. 5): at least a year served gives 6 months at 100% then 6 at 50% (up to 9 monthly salaries). More than 3 months but under a year gives 3 + 3 (up to 4.5). `max_gross_*` is that times the current gross pay, without employer contributions. It is a **ceiling, not a forecast**.
- It stops on new paid work or on qualifying for a pension. It is not paid to those who resign, lose the seat through a prison sentence, are or were mayor or municipal head (or deputy), or go back to the old job under art. 8a/8b (art. 5a).
- The act does not settle clearly how earlier service counts for Piletić; `earlier_service_note` says so.
- Right to return to the previous public job without a competition (art. 8a/8b).
- `special_pension`:
  - `none_general_rules`: first served on or after 22 Dec 2011, so an ordinary pension only. Special pensions were abolished on 3 Feb 2012.
  - `possible_old_rules`: held a mandate before that. The Constitutional Court (12 Aug 2014) kept old-rule rights for them. **Eligibility of the named person is not confirmed**: it depends on age, years of service and time in the seat. Never write that a named MP will get this pension, and give no amount.
  - Old rules in general: 20 years of service, age 55 (men) or 50 (women), more than half a term; 65% of net MP pay plus 2% per extra year, up to 85%. Stricter for the 2008-2011 term.

## Sources
See `sources` in the JSON.
