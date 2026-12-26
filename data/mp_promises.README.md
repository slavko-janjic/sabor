# mp_promises.json
- Pho saw the write-up and approved publishing (26 Dec 2026).
- 11 graded. Different things promised in one sentence count separately, for everyone (Pho, 26 Dec 2026). A promise to table several amendments is one promise.
- `by_mp` lists only MPs with a promise. For the others show `rules.no_promise_text`.
- `outcome` "open" means not judged. Never show it as broken. Labels and meanings are in `outcomes`.
- Promise texts are short Croatian summaries, not quotes.
- `said_for_party` = said on the party's behalf by the MP. `party` = programme promises; they never count in a grade.
- `party[].votes` is how the MP voted (za, protiv, suzdržan, null = no vote). `mps` is the same vote measured against the promise. With fit "partial", show only the vote.
- Party rows use the club each MP sat in on 24 Jan 2025 for the 2024 votes. The December 2024 votes are not in the site data.
- Evidence that is a parlametar.hr link is the MP's profile, where speeches and votes are listed. `vote_ids` are Parlametar vote ids. 136251 (17 May 2024) and other 2024 votes are not on the site.
- Side labels: DP left the government in December 2026. Baksa, Bilić and Kolarić joined the HDZ majority on 22 Dec 2026. Paus left IDS on 30 Nov 2026.
- The party votes were checked by hand against Parlametar for a few MPs, not all.
- Some party rows use slug 1368-jasenka-augustan-pentek; the cost data also has 1368-jasenka-augustan. Map to the page's slug.
- Ivica Ledenko (1491) is a former MP. Some dates are null or only a month (2024-04).
- Show `rules.coverage` and `rules.limits` near the grade. Don't put promise texts in quotation marks.

Checked 26 Dec 2026: every party vote and every "Glas za…" matches Parlametar, and all averages and grades recompute. The site never says an MP was absent, only that they did not vote.
