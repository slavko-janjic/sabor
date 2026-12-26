# officials.json

President, government members and Sabor leadership, for the "Vlada" page. Hand-kept: the weekly refresh does not touch it.
Last checked: 26 December 2026 (`checked`).

- **Who:** the member list on vlada.gov.hr, the deputy speakers page on sabor.hr, and predsjednik.hr. `sabor` holds the MP number, post, party and pay; those people use their MP profile.
- **Schooling, career, party posts:** from each person's official biography (`source`), shortened. Consecutive terms in the same post are merged. A row without a year had none in the source.
- **Party:** from the same biography unless `party.source` says otherwise. `name: null` shows as "nije objavljeno".
- **Pay:** calculated, not published. 947.18 € × the coefficient in art. 12 of the officials' pay law; the top of the range adds the 20% maximum for years of service.
- **Overview:** `brief` holds the position in `career` and `education` of the previous job and the main qualification; the first `career` row is the current post. `party.club` is the parliamentary club whose colour and page the party uses.
- **Left out on purpose:** birth dates, family, home addresses, hobbies. Asset declarations are in `assets.json`.

When a post changes: edit `people` or `vacant`, and update `checked`.
