# officials.json

President, government members and Sabor leadership, for the "Vlada" page. Hand-kept: the weekly refresh does not touch it.
Last checked: 26 December 2026 (`checked`).

- **Who:** the member list on vlada.gov.hr, the deputy speakers page on sabor.hr, and predsjednik.hr. `sabor` holds the MP number, post, party and pay; those people use their MP profile.
- **Schooling, career, party posts:** from each person's official biography (`source`), shortened. Consecutive terms in the same post are merged. A row without a year had none in the source.
- **Party:** from the same biography unless `party.source` says otherwise. `name: null` shows as "nije objavljeno".
- **Pay:** calculated, not published. 947.18 € × the coefficient in art. 12 of the officials' pay law; the top of the range adds the 20% maximum for years of service.
- **Overview:** `brief` holds the position in `career` and `education` of the previous job and the main qualification; the first `career` row is the current post. `party.club` is the parliamentary club whose colour and page the party uses.
- **Former ministers:** `former`, one row per person in `proceedings.json` `former`; same fields as `people`. `sources` lists every biography used. The party is the one held in office (`party.note` when it changed). `from` and `to` come from the government's own lists on vlada.gov.hr, for the governments since 2016, so Dalić's 2010–2011 term is not counted. No photo when no official one was found. Career rows after office carry the year of the report they come from. An entry with only `pid` is a current MP, who uses the MP profile.
- **Former ministers' pay:** calculated. Days in office × pay base of the time (3,890 kn from December 2014, 947.18 € from July 2024) × coefficient, plus 0–20% for years of service; the cost adds the employer's contribution (17.2% to 2018, 16.5% after). `after_max` is the most art. 15 of the officials' pay law allows after office: 6 + 6 months, or 3 + 3 for less than a year. No per-minister travel or other expenses were found.
- **Left out on purpose:** birth dates, family, home addresses, hobbies. Asset declarations are in `assets.json`.

When a post changes: edit `people` or `vacant`, and update `checked`.
