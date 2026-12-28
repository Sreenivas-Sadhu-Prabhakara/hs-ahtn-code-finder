# HS & AHTN code finder

A free, single-page tool that helps a small exporter get from "what is my product?" to a
short list of candidate **HS subheadings**, then to the right **8-digit national tariff line**
in India's **ITC-HS** or the **ASEAN Harmonised Tariff Nomenclature (AHTN)** used by the
Philippines. Part of the **Open MSME** family of free tools for micro and small businesses in
**India and the Philippines**.

Live: <https://sreenivas-sadhu-prabhakara.github.io/hs-ahtn-code-finder/>

## What it does

- **Keyword search** over a starter subset of 84 HS 2022 six-digit subheadings across 37 chapters
  that small exporters commonly ship (spices, cashew, coconut, seafood, rice, garments, home textiles,
  handicrafts, furniture, jewellery, cosmetics, auto parts, solar panels and more). Keywords
  include common Hindi and Tagalog names (*kaju*, *haldi*, *kasoy*, *walis tambo*, *bigas*…).
  Plurals are normalised, partial words match by prefix, and codes matching more of your
  words rank first. Unmatched words are reported so you can rephrase.
- Each candidate shows a **plain-language description**, the legal-style text, the
  **chapter note** that usually decides the case, and **the question that separates it from
  its neighbouring codes** (knitted or woven, whole or ground, fresh or prepared…).
- **Code browse and check**: type digits to list starter codes under a chapter or heading;
  or check a code you were given — it validates length (2/4/6/8 digits) and chapter range
  (01–97, chapter 77 reserved, 98–99 national) and explains each level.
- **Shortlist** with your own 8-digit national line and notes per candidate, saved in the
  browser, downloadable as CSV (formula-injection safe).
- **RoDTEP estimate (India)**: rate % × FOB, limited by an optional cap per unit × quantity —
  shown only for a Let Export Order up to 31 December 2026; later (or, with no LEO entered,
  from 1 January 2027) the card says *scheme validity not confirmed* instead of an amount.
- **Destination duty under an FTA**: pick the destination, see which agreement applies and
  what proof of origin it uses, enter MFN and preferential rates and see the duty saving.

## Who it's for

Exporters classifying a new product and first-time shippers in India and the Philippines who
would otherwise guess an HS code from a web search.

## Named rules it implements

| Rule / schedule | How the tool uses it |
|---|---|
| Harmonized System (HS 2022), World Customs Organization | Six-digit subheadings in the starter list; chapter/heading/subheading structure |
| General Rules for the Interpretation of the HS (GIR 1–6) | Summarised on the page; "decides it" hints follow GIR 1 and 3 |
| ITC-HS (DGFT) / First Schedule, Customs Tariff Act, 1975 (India) | 8-digit line structure; you enter the line from the current schedule |
| AHTN 2022 (ASEAN) | 8-digit line structure; you enter the line from the current schedule |
| RoDTEP, Appendix 4R / 4RE (Foreign Trade Policy) | Rate × FOB with per-unit cap — **rates are user inputs, check current rules** |
| RoDTEP notified only for a **Let Export Order up to 31 December 2026**; the LEO date decides — DGFT Notification 41/2026-27 (30 Sep 2026), CBIC Circular 55/2026-Customs (10 Dec 2026). Sources: <https://taxguru.in/dgft/rodtep-scheme-extended-december-31-2026-dta-aa-sez-eou-exports.html>, <https://newsonair.gov.in/government-extends-rodtep-scheme-upto-31st-december-2026/>, <https://raspinternational.in/blog/rodtep-extended-december-2026/> (read 22 and 29 Dec 2026; no later extension found) | `RODTEP.notifiedTo` in `assets/data.js`; a later LEO, or today with none entered, shows "scheme validity not confirmed" |
| India's FTAs/CEPAs (AITIGA, India–Japan CEPA, India–Korea CEPA, India–UAE CEPA, India–Australia ECTA, ISFTA, SAFTA, India–Mauritius CECPA, India–EFTA TEPA) | Destination → agreement → proof of origin; rates are user inputs |
| **India–Oman CEPA**, in force **1 June 2026** — <https://taxguru.in/custom-duty/customs-tariff-determination-origin-goods-comprehensive-economic-partnership-agreement-india-oman-rules-2026.html> | Listed with its start date; product rules and schedule not modelled — check them |
| **India–UK CETA**, in force **15 July 2026** — <https://newsonair.gov.in/india-uk-comprehensive-economic-and-trade-agreement-comes-into-force-today/> | Same |
| **India–New Zealand FTA**, in force **20 October 2026** — <https://openthemagazine.com/world/india-new-zealand-fta-comes-into-force-on-october-20-canada-deal-targeted-by-year-end>, tracker <https://india-briefing.com/news/india-fta-tracker-2026-updates-42864.html> (all read 22 Dec 2026). The India–EU agreement is **not** in force and is not listed | Same |
| ASEAN and Philippine agreements (ATIGA Form D, ACFTA Form E, AKFTA Form AK, the Philippines–Korea FTA (reported in force from 31 December 2024 — not confirmed from an official page), AJCEP Form AJ, PJEPA, AIFTA Form AI, AANZFTA, RCEP, PH–EFTA FTA; EU GSP+ with REX) | Same; preferential rates are user inputs |

## Official sources

Linked from the page itself (under **Official sources**), so a user whose product is outside the
subset can get the authoritative code rather than a near neighbour:

- [WCO — HS Nomenclature 2022 edition](https://www.wcoomd.org/en/topics/nomenclature/instrument-and-tools/hs-nomenclature-2022-edition.aspx)
- [ASEAN Trade Repository](https://atr.asean.org/) — AHTN and member states' tariff schedules
- [Philippine Tariff Finder — Tariff Commission](https://finder.tariffcommission.gov.ph/)
- [DGFT — ITC(HS) import and export schedules (India)](https://www.dgft.gov.in/CP/?opt=itchs-import-export)
- [CBIC — Indian customs tariff and notifications](https://www.cbic.gov.in/)

## Install and run

It is a static page — no build step, no dependencies, no network calls.

```sh
python3 -m http.server 8137    # then open http://localhost:8137/
```

Run the tests of the core logic (search, code checks, exact money maths, CSV):

```sh
node --test
```

## Scope and accuracy

- **A starting point, not a binding ruling.** Confirm the code in the official schedule, with
  your customs broker, or through an advance ruling before filing.
- **No 8-digit lines, RoDTEP rates or FTA rates are shipped**: they change by notification and
  differ between India and ASEAN. Each is a field you fill from the current source — *check
  current rules*. Agreement names are listed for orientation; check that the agreement is in
  force for your destination and that your goods meet its rules of origin.
- **Coverage is a subset, and the page says so.** The dataset describes 84 HS 2022 six-digit
  subheadings across 37 chapters — the HS itself runs to thousands of subheadings across chapters
  01–97. The hero of the page states the count, a search that finds nothing says *not in this
  tool's subset* and links the official nomenclature, and a code outside the subset is still
  checked for structure but reported as not described here. **No codes are invented to fill
  gaps**: a wrong tariff line has consequences at the border. The counts above are counted from
  the data by `HSFinder.coverage()` and asserted against this file and `index.html` by
  `node --test`, so they cannot go stale.
- **To extend the dataset**: add entries to `LINES` in `assets/data.js` — one file, with the shape
  of an entry and the official sources to copy it from documented in the file header.
- Plain-language descriptions and chapter notes are summaries written for this tool, not the
  legal text. The stemmer is deliberately simple (English plurals only).
- RoDTEP is modelled as one ad valorem rate with an optional per-unit cap; FTA duty as one
  ad valorem rate. Specific/compound duties, tariff-rate quotas, anti-dumping duties and
  other charges are not modelled. Money is exact (BigInt paise/centavos, half-up rounding).
- Data stays in your browser (localStorage); nothing is sent anywhere.

MIT licensed.
