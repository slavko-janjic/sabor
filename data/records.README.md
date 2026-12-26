# assets.json and proceedings.json

Hand-kept; the weekly refresh does not touch them. Keys: the slug in `officials.json`, or the MP number for people with an MP profile. Last checked: 26 December 2026.

## assets.json
- **Source:** the 2026 asset declarations as transcribed by trezor.hr. The official register (sukobinteresa.hr) could not be opened, so figures were not compared with the original PDFs. Trezor warns of possible errors.
- **Own part only:** value × declared share. Property and vehicles owned only by a family member are left out. Joint ownership with no declared share counts in full (`joint`). Vehicles with no owner named in the source are included.
- **Savings and debt:** one figure in the source; it may include family.
- **Left out:** places of properties, family names, income and employers, and Trezor's own rankings and "red flags".
- `filed_as`: the post at the time of filing, when it is not the current one.

## proceedings.json
- **What counts:** criminal cases, and decisions of the conflict of interest commission (`etika`), which are not criminal. Rumours, and complaints with no known outcome, are left out.
- **Every entry:** stage, date, the person's response, and a link. Annulled and dropped cases are shown like the rest.
- **Wording:** "nismo pronašli", never "nema" or "čist". An indictment is not a verdict. No family members.
- **Convictions erased by law** (rehabilitation) must be removed.
- `former`: ministers of Plenković's governments who left after a scandal or face a case. Not complete. `pid` marks a current MP, who uses the MP profile. Their biography, party and pay are in `officials.json` `former`: add both together. Trezor has declarations only for people still in office in 2026, so only Dabro and Vlajčić have one.
- **Known gap:** the commission opened a file on Jandroković's 2024 trip to the Euro; no outcome was found, so it is left out.
