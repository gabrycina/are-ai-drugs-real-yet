# NEEDS_REVIEW

Generated 2026-12-21T00:29:52.910Z by `npm run sync-trials -- --report`. Work through this list against your spreadsheet before launch; every fix is a normal edit to `data/*.json` followed by `npm run validate-data`.

## Summary

- Companies tracked: **62** (52 founded ≤2020, 10 founded 2021+)
- Drug assets: **81** across 33 companies
- Companies with no matched trials: **29**
- Pending discoveries (not in the dataset, need a decision): **14**
- Funding figures verified: **19 of 62**

## 0. Decisions only you can make

- **AI attribution.** Rentosertib, lirafugratinib and GB-0895 are curated. Every other tag is a company-level default. Lirafugratinib is AI-Assisted / Physics+ML: its [discovery paper](https://pubmed.ncbi.nlm.nih.gov/38300868/) credits molecular dynamics simulations and does not mention machine learning, so "Pure Generative-AI Approvals: 0" now rests on a source.
- **GB-0895 (Generate).** Set to AI-Assisted / Physics+ML. The company says it was "engineered with AI", but its [SEC filing](https://www.sec.gov/Archives/edgar/data/2100782/000119312526062362/ck0002100782-20260223.htm) credits binding affinity and developability optimization modules, its March 2026 investor deck lists it under affinity optimization rather than de novo generation, and [Endpoints News](https://endpoints.news/generatebiomedicines-to-start-phase-3-studies-for-tslp-antibody/) reports it is "not a de novo antibody" but an optimised Tezspire. Our De Novo tag means a model proposed the molecule. The same article says GB-7624 also improves a starting molecule; the other Generate tags are still the company default.
- **Zasocitinib (Nimbus, Takeda).** Counted under Nimbus, which originated it. Takeda owns it, and FDA priority review was reported with a decision expected in Q1 2027. If approved, the site will show a second approval automatically. Decide now whether originator credit is the rule you want.
- **Bamlanivimab (AbCellera, Lilly).** Held in the pending queue. It reached Phase 3 and had an emergency authorisation, not a full approval. Adding it would raise AbCellera to Phase 3.
- **Healx and gaboxadol (OV101).** Excluded. The registry lists Healx as sponsor, but Ovid ran the failed Phase 3 before Healx held an option on the drug.
- **Aria Pharmaceuticals.** Tagged Active, but aria.bio is a parked page and ariapharmaceuticals.com does not answer (21 December 2026). The site links to its last archived copy. Confirm whether the company still operates.
- **BPGbio.** API 31510, BP31510, C31510 and BPM31510 look like one molecule in several formulations. Merge with `npm run curate -- merge` if you agree.
- **REC-3964.** Marked Discontinued because Recursion ended its own development, though it was seeking a licensee. The same reasoning was applied to EXS21546 and OPL-0401.
- **Lirafugratinib, NCT07359820.** A newer trial of the approved drug, waiting in the queue to be attached.

Reported but not entered, because the source page could not be opened to confirm it:

- Isomorphic Labs: about $7.7B in total ($600M, $2.1B and $5B rounds)
- Enveda: more than $845M after a September 2026 raise (the site shows the confirmed $517M)
- Iambic: about $461.8M before its IPO
- Nabla Bio: about $107M
- Valo gained MTAI-1025 (Phase 1, ulcerative colitis) from Montai; no registry record was found
- Terray: $157M Series C in December 2026; no confirmed total

## 1. Company facts

**Unchecked** means founding year, HQ, status and ticker are seed values that nobody has confirmed against a source. **Source** links the page used for the latest status change; it does not vouch for every column. A blank funding cell means no sourced figure was found.

| Company | Founded | HQ | Status | Ticker | Status note | Check | Funding | What the funding source says |
|---|---|---|---|---|---|---|---|---|
| Insilico Medicine | 2014 | Hong Kong SAR | Public | HKEX:3696 | HKEX listing began 30 Dec 2025 | [Source](https://www.eurekalert.org/news-releases/1119975) |  |  |
| Recursion Pharmaceuticals | 2013 | United States | Public | NASDAQ:RXRX |  | Unchecked |  |  |
| Exscientia | 2012 | United Kingdom | Merged |  | Combined with Recursion (Nov 2024) | Unchecked |  |  |
| BenevolentAI | 2013 | United Kingdom | Active |  | Merged into Osaka Holdings and delisted from Euronext Amsterdam, Mar 2025; now private under the same name | [Source](https://businessweekly.co.uk/posts/benevolentai-delists-and-merges-with-osaka-holdings) |  |  |
| Schrödinger | 1990 | United States | Public | NASDAQ:SDGR |  | Unchecked |  |  |
| Relay Therapeutics | 2016 | United States | Public | NASDAQ:RLAY |  | Unchecked |  |  |
| Absci | 2011 | United States | Public | NASDAQ:ABSI |  | Unchecked |  |  |
| Numerion Labs (formerly Atomwise) | 2012 | United States | Active |  | Renamed Numerion Labs | [Source](https://www.numerionlabs.ai) |  |  |
| insitro | 2018 | United States | Active |  |  | Unchecked | [$643M](https://www.cbinsights.com/company/insitro/financials) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| Valo Health | 2019 | United States | Active |  | Merged with Montai Therapeutics, Nov 2026; keeps the Valo Health name | [Source](https://dealroom.co/news/171671-valo-and-montai-merge-to-build-human-evidence-drug-discovery-platform/) | [$400M](https://www.cbinsights.com/company/valohealthcom/financials) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| Nimbus Therapeutics | 2009 | United States | Active |  |  | Unchecked | [$637M](https://www.cbinsights.com/company/nimbus-discovery/financials) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| Owkin | 2016 | France | Active |  |  | Unchecked |  |  |
| Iktos | 2016 | France | Active |  |  | Unchecked |  |  |
| BioAge Labs | 2015 | United States | Public | NASDAQ:BIOA |  | Unchecked |  |  |
| Verge Labs (formerly Verge Genomics) | 2015 | United States | Active |  | Rebranded; now a target-discovery data platform | [Source](https://biopharmadive.com/news/verge-genomics-labs-neuroscience-AI-drug-discovery/821229/) |  |  |
| Generate:Biomedicines | 2018 | United States | Public | NASDAQ:GENB | IPO Feb 2026 | [Source](https://www.genengnews.com/topics/artificial-intelligence/stockwatch-ai-drug-developer-generates-400m-ipo/) |  |  |
| MindRank | 2018 | China | Active |  |  | Unchecked |  |  |
| XtalPi | 2015 | China | Public | HKEX:2228 |  | Unchecked |  |  |
| Healx | 2014 | United Kingdom | Active |  |  | [Source](https://www.biospace.com/healx-and-ovid-therapeutics-to-enter-strategic-partnership) |  |  |
| Cyclica | 2013 | Canada | Acquired |  | Acquired by Recursion (2023) | Unchecked |  |  |
| Valence Discovery | 2018 | Canada | Acquired |  | Acquired by Recursion (2023); now Valence Labs | Unchecked |  |  |
| Deep Genomics | 2014 | Canada | Active |  |  | Unchecked |  |  |
| Iambic Therapeutics | 2019 | United States | Public | NASDAQ:IAM | IPO Oct 2026; founded as Entos, Inc. | [Source](https://www.renaissancecapital.com/IPO-Center/News/121805/small-molecule-biotech-iambic-therapeutics-files-for-a-100-million-ipo) |  |  |
| BigHat Biosciences | 2019 | United States | Active |  |  | Unchecked | [$223M](https://pulse2.com/bighat-biosciences-raises-75-million-series-c/) (2026-09) | Source: "total funding to $223 million" |
| Genesis Molecular AI | 2019 | United States | Active |  | Formerly Genesis Therapeutics | [Source](https://sacra.com/c/genesis-therapeutics) | [$296M](https://sacra.com/c/genesis-therapeutics) (2026-05) | Source: "approximately $296.1M in disclosed equity funding" |
| Terray Therapeutics | 2018 | United States | Active |  |  | Unchecked |  |  |
| Pharos iBio | 2016 | South Korea | Public | KOSDAQ:388870 |  | [Source](https://www.cbinsights.com/company/pharos-ibt) |  |  |
| Standigm | 2015 | South Korea | Active |  |  | Unchecked |  |  |
| Lantern Pharma | 2013 | United States | Public | NASDAQ:LTRN |  | Unchecked |  |  |
| Aria Pharmaceuticals | 2014 | United States | Active |  | Formerly twoXAR | Unchecked |  |  |
| BPGbio | 2006 | United States | Active |  | Formerly Berg | Unchecked |  |  |
| Evaxion Biotech | 2008 | Denmark | Public | NASDAQ:EVAX |  | Unchecked |  |  |
| Structure Therapeutics | 2016 | United States | Public | NASDAQ:GPCR |  | Unchecked |  |  |
| Accutar Biotechnology | 2015 | United States | Active |  |  | Unchecked |  |  |
| Cellarity | 2017 | United States | Merged |  | Platform merged into Etcelera (Flagship), Oct 2026; CLY-124 reported to stay separate (single source, verify) | [Source](https://briefglance.com/articles/flagships-etcelera-a-bold-merger-to-cure-phase-2-attrition) | [$294M](https://www.cbinsights.com/investor/cellarity) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| Pathos AI | 2020 | United States | Active |  |  | Unchecked | [$467M](https://hlth.com/insights/news/pathos-ai-secures-365m-series-d-funding-to-advance-cancer-drug-development-2025-05-16) (2025-05-16) | Source: "around $467 million" |
| Formation Bio | 2016 | United States | Active |  | Formerly TrialSpark | Unchecked | [$600M](https://techcrunch.com/2024/06/26/formation-bio-raises-372m-to-boost-drug-development-with-ai/) (2024-06-26) | Source: "more than $600 million" (citing PitchBook) |
| Aqemia | 2019 | France | Active |  |  | Unchecked | [$100M](https://techcrunch.com/2024/12/10/aqemia-raises-38m-to-find-new-drugs-by-meshing-theoretical-physics-with-genai) (2024-12-10) | Source: "past the $100 million mark" |
| LabGenius | 2012 | United Kingdom | Active |  |  | Unchecked |  |  |
| Biolojic Design | 2009 | Israel | Active |  |  | [Source](https://www.cbinsights.com/company/biolojic-design) |  |  |
| Enveda Biosciences | 2019 | United States | Active |  |  | Unchecked | [$517M](https://www.builtincolorado.com/articles/enveda-raises-series-d-adds-former-pfizer-cso-to-board-20250904) (2025-09-04) | Source: "$517 million to date"; a reported Sept 2026 raise is not included |
| AbCellera | 2012 | Canada | Public | NASDAQ:ABCL |  | Unchecked |  |  |
| Gero | 2015 | Singapore | Active |  |  | Unchecked |  |  |
| 1910 Genetics | 2018 | United States | Active |  |  | Unchecked |  |  |
| Envisagenics | 2014 | United States | Active |  |  | Unchecked |  |  |
| Model Medicines | 2019 | United States | Active |  |  | [Source](https://www.cbinsights.com/company/model-medicines) | [$28M](https://www.cbinsights.com/company/model-medicines) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| Quris-AI | 2020 | Israel | Active |  |  | Unchecked |  |  |
| ReviveMed | 2016 | United States | Active |  |  | Unchecked |  |  |
| Engine Biosciences | 2014 | United States | Active |  |  | [Source](https://www.cbinsights.com/company/engine-biosciences) | [$96M](https://www.cbinsights.com/company/engine-biosciences) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| ProteinQure | 2017 | Canada | Active |  |  | Unchecked |  |  |
| Peptilogics | 2013 | United States | Active |  |  | Unchecked | [$126M](https://www.cbinsights.com/company/peptilogics) (2026-12-21) | CB Insights aggregate as shown on the date accessed |
| Silicon Therapeutics | 2016 | United States | Acquired |  | Acquired by Roivant (2021) | Unchecked |  |  |
| Isomorphic Labs | 2021 | United Kingdom | Active |  |  | Unchecked |  |  |
| Xaira Therapeutics | 2023 | United States | Active |  |  | Unchecked | [$1000M](https://techcrunch.com/2024/04/24/xaira-an-ai-drug-discovery-startup-launches-with-a-massive-1b-says-its-ready-to-start-developing-drugs) (2024-04-24) | Launch financing: "$1 billion" |
| Chai Discovery | 2024 | United States | Active |  |  | Unchecked | [$630M](https://siliconangle.com/2026/07/14/chai-discovery-nabs-400m-series-c) (2026-07-14) | Source: "about $630 million to date" |
| Inceptive | 2021 | United States | Active |  |  | Unchecked | [$120M](https://nextomoro.com/inceptive/) (2026-04) | Source: "approximately $120 million as of April 2026" |
| Odyssey Therapeutics | 2021 | United States | Public | NASDAQ:ODTX | IPO May 2026 | [Source](https://www.renaissancecapital.com/IPO-Center/News/118875/autoimmune-diseases-biotech-odyssey-therapeutics-prices-upsized-ipo-at-18) | [$727M](https://biopharmadive.com/news/odyssey-ipo-price-biotech-gary-glick-immune-drugs/819465) (2026-05) | Source: "$727 million in venture funding"; excludes the 2026 IPO |
| Charm Therapeutics | 2021 | United States | Active |  |  | Unchecked |  |  |
| Latent Labs | 2023 | United Kingdom | Active |  |  | Unchecked | [$75M](https://dealroom.co/news/180849-deepmind-veterans-latent-labs-lands-abbvie-deal-reveals-75m-raised/) (2026-12-10) | Source: "total raised to $75 million" |
| Manas AI | 2025 | United States | Active |  |  | Unchecked |  |  |
| Lila Sciences | 2023 | United States | Active |  |  | Unchecked | [$550M](https://sacra.com/c/lila-sciences/) (2025-10) | Source: "Total disclosed funding across seed and Series A is $550M" |
| Nabla Bio | 2021 | United States | Active |  |  | Unchecked |  |  |

## 2. Companies with no auto-matched clinical trials

These show as **Preclinical** until a receipt is added. Either they have no registered interventional trials, or their trials are sponsored under a name the aliases don't cover (a partner, subsidiary or local entity). Check the pending queue (section 3) first: collaborator-only matches often explain it.

| Company | Aliases searched | Pending items |
|---|---|---|
| Numerion Labs (formerly Atomwise) | `atomwise`, `numerion labs` | 0 |
| insitro | `insitro` | 0 |
| Owkin | `owkin` | 0 |
| Iktos | `iktos` | 0 |
| XtalPi | `xtalpi` | 0 |
| Cyclica | `cyclica` | 0 |
| Valence Discovery | `valence discovery` | 0 |
| Deep Genomics | `deep genomics` | 0 |
| Genesis Molecular AI | `genesis therapeutics`, `genesis molecular ai` | 0 |
| Terray Therapeutics | `terray therapeutics`, `=terray` | 0 |
| Standigm | `standigm` | 0 |
| Aria Pharmaceuticals | `aria pharmaceuticals`, `twoxar` | 0 |
| Aqemia | `aqemia` | 0 |
| LabGenius | `labgenius` | 0 |
| Gero | `=gero`, `gero discovery` | 0 |
| 1910 Genetics | `1910 genetics` | 0 |
| Envisagenics | `envisagenics` | 0 |
| Model Medicines | `model medicines` | 0 |
| Quris-AI | `quris` | 0 |
| ReviveMed | `revivemed` | 0 |
| Engine Biosciences | `engine biosciences` | 0 |
| Isomorphic Labs | `isomorphic labs` | 0 |
| Xaira Therapeutics | `xaira` | 0 |
| Chai Discovery | `chai discovery` | 0 |
| Inceptive | `inceptive` | 0 |
| Latent Labs | `latent labs` | 0 |
| Manas AI | `manas ai` | 0 |
| Lila Sciences | `lila sciences` | 0 |
| Nabla Bio | `nabla bio` | 0 |

## 3. Ambiguous matches (pending discoveries)

Not added to the dataset. Accept with `npm run curate -- attach` or `add-asset`; reject with `npm run curate -- exclude`.

| Company | Record | Sponsor | Why it was held | Phases | Status | Title |
|---|---|---|---|---|---|---|
| AbCellera | [NCT04411628](https://clinicaltrials.gov/study/NCT04411628) | Eli Lilly and Company | collaborator matches alias (partner-sponsored?) | PHASE1 | COMPLETED | A Study of LY3819253 (LY-CoV555) in Participants Hospitalized for COVID-19 |
| AbCellera | [NCT04427501](https://clinicaltrials.gov/study/NCT04427501) | Eli Lilly and Company | collaborator matches alias (partner-sponsored?) | PHASE2/PHASE3 | COMPLETED | A Study of LY3819253 (LY-CoV555) and LY3832479 (LY-CoV016) in Participants With Mild to Mo |
| AbCellera | [NCT04497987](https://clinicaltrials.gov/study/NCT04497987) | Eli Lilly and Company | collaborator matches alias (partner-sponsored?) | PHASE3 | COMPLETED | A Study of LY3819253 (LY-CoV555) and LY3832479 (LY-CoV016) in Preventing SARS-CoV-2 Infect |
| AbCellera | [NCT04634409](https://clinicaltrials.gov/study/NCT04634409) | Eli Lilly and Company | collaborator matches alias (partner-sponsored?) | PHASE2 | COMPLETED | A Study of Immune System Proteins in Participants With Mild to Moderate COVID-19 Illness |
| AbCellera | [NCT04701658](https://clinicaltrials.gov/study/NCT04701658) | Eli Lilly and Company | collaborator matches alias (partner-sponsored?) | PHASE2 | COMPLETED | A Real World Study of Bamlanivimab in Participants With Mild-to-Moderate Coronavirus Disea |
| BPGbio | [NCT02793960](https://clinicaltrials.gov/study/NCT02793960) | Shasa Hu | collaborator matches alias (partner-sponsored?) | PHASE1 | COMPLETED | Topical BPM31510 3.0% Cream in Patients With Epidermolysis Bullosa |
| Generate:Biomedicines | [NCT07489287](https://clinicaltrials.gov/study/NCT07489287) | Roswell Park Cancer Institute | collaborator matches alias (partner-sponsored?) | PHASE1 | RECRUITING | GB-5267 for the Treatment Platinum-Resistant Ovarian, Peritoneal, or Fallopian Tube Cancer |
| Healx | [NCT06334419](https://clinicaltrials.gov/study/NCT06334419) | Craig Erickson | collaborator matches alias (partner-sponsored?) | PHASE2 | COMPLETED | Placebo-Controlled, Single-Dose Challenge Study of Gaboxadol in Adult Males With Fragile X |
| Healx | [NCT07725380](https://clinicaltrials.gov/study/NCT07725380) | H. Lee Moffitt Cancer Center and Research Institute | collaborator matches alias (partner-sponsored?) | PHASE1/PHASE2 | RECRUITING | Domatinostat With Sirolimus for Relapsed, Refractory Sarcoma and Osteosarcoma |
| Lantern Pharma | [NCT00039780](https://clinicaltrials.gov/study/NCT00039780) | BioNumerik Pharmaceuticals, Inc. | collaborator matches alias (partner-sponsored?) | PHASE3 | COMPLETED | Evaluation of BNP7787 for the Prevention of Neurotoxicity in Metastatic Breast Cancer Pati |
| Lantern Pharma | [NCT00966914](https://clinicaltrials.gov/study/NCT00966914) | BioNumerik Pharmaceuticals, Inc. | collaborator matches alias (partner-sponsored?) | PHASE3 | COMPLETED | Phase 3 Study of Tavocept Versus Placebo in Patients With Newly Diagnosed or Relapsed Adva |
| Lantern Pharma | [NCT03643107](https://clinicaltrials.gov/study/NCT03643107) | Allarity Therapeutics | collaborator matches alias (partner-sponsored?) | PHASE2 | COMPLETED | Irofulven in AR-targeted and Docetaxel-Pretreated mCRPC Patients With Drug Response Predic |
| Nimbus Therapeutics | [NCT02876796](https://clinicaltrials.gov/study/NCT02876796) | Gilead Sciences | collaborator matches alias (partner-sponsored?) | PHASE1 | COMPLETED | Study to Evaluate the Pharmacodynamic Effects of a Single Oral Dose of GS-0976 (NDI-010976 |
| Relay Therapeutics | [NCT07359820](https://clinicaltrials.gov/study/NCT07359820) | Elevar Therapeutics | trial of tracked partnered asset relay-lirafugratinib-rly-4008 | PHASE2 | RECRUITING | A Study of Lirafugratinib in Non-CCA Solid Tumors With FGFR2 Fusion or Rearrangement |

## 4. Sponsor-name collisions to rule out

These companies use a short or exact-match alias. Below is every distinct lead-sponsor string that matched; any that is not the company is a false match (move its trials to `excluded_nct_ids` and tighten `sponsor_aliases`).

- **Insilico Medicine** (`insilico medicine`, `insilico`): no lead-sponsor matches
- **Recursion Pharmaceuticals** (`recursion pharmaceuticals`, `=recursion`): no lead-sponsor matches
- **Exscientia** (`exscientia`): "Exscientia AI Limited"
- **BenevolentAI** (`benevolentai`, `benevolent ai`): no lead-sponsor matches
- **Schrödinger** (`schrodinger`): no lead-sponsor matches
- **Absci** (`absci`): no lead-sponsor matches
- **Numerion Labs (formerly Atomwise)** (`atomwise`, `numerion labs`): no lead-sponsor matches
- **insitro** (`insitro`): no lead-sponsor matches
- **Valo Health** (`valo health`, `=valo`, `montai`): no lead-sponsor matches
- **Nimbus Therapeutics** (`nimbus`): "Nimbus Concepts, LLC"
- **Owkin** (`owkin`): "OWKIN"
- **Iktos** (`iktos`): no lead-sponsor matches
- **BioAge Labs** (`bioage labs`, `=bioage`): no lead-sponsor matches
- **MindRank** (`mindrank`): no lead-sponsor matches
- **XtalPi** (`xtalpi`): no lead-sponsor matches
- **Healx** (`healx`): no lead-sponsor matches
- **Cyclica** (`cyclica`): no lead-sponsor matches
- **Iambic Therapeutics** (`iambic therapeutics`, `=iambic`, `=entos`): no lead-sponsor matches
- **BigHat Biosciences** (`bighat biosciences`, `bighat`): no lead-sponsor matches
- **Terray Therapeutics** (`terray therapeutics`, `=terray`): no lead-sponsor matches
- **Standigm** (`standigm`): no lead-sponsor matches
- **Aria Pharmaceuticals** (`aria pharmaceuticals`, `twoxar`): no lead-sponsor matches
- **BPGbio** (`bpgbio`, `=berg`, `berg health`, `berg pharma`): "BPGbio"
- **Evaxion Biotech** (`evaxion`): no lead-sponsor matches
- **Structure Therapeutics** (`structure therapeutics`, `shouti`): no lead-sponsor matches
- **Accutar Biotechnology** (`accutar`): no lead-sponsor matches
- **Cellarity** (`cellarity`, `etcelera`): no lead-sponsor matches
- **Pathos AI** (`pathos ai`, `=pathos`): no lead-sponsor matches
- **Formation Bio** (`formation bio`, `trialspark`): no lead-sponsor matches
- **Aqemia** (`aqemia`): no lead-sponsor matches
- **LabGenius** (`labgenius`): no lead-sponsor matches
- **Biolojic Design** (`biolojic design`, `biolojic`): no lead-sponsor matches
- **Enveda Biosciences** (`enveda`): no lead-sponsor matches
- **AbCellera** (`abcellera`): no lead-sponsor matches
- **Gero** (`=gero`, `gero discovery`): no lead-sponsor matches
- **Envisagenics** (`envisagenics`): no lead-sponsor matches
- **Quris-AI** (`quris`): no lead-sponsor matches
- **ReviveMed** (`revivemed`): no lead-sponsor matches
- **ProteinQure** (`proteinqure`): no lead-sponsor matches
- **Peptilogics** (`peptilogics`): no lead-sponsor matches
- **Xaira Therapeutics** (`xaira`): no lead-sponsor matches
- **Inceptive** (`inceptive`): no lead-sponsor matches

## 4b. Headline-moving assets: verify each one

These set a company's highest stage at Phase 2/3 or later, so they drive the KPI strip. Confirm the asset really is the company's own programme (not a molecule whose late-stage trial was run by a previous owner) and set the attribution tag deliberately.

- **Generate:Biomedicines · GB-0895** (Phase 3): [NCT07116889](https://clinicaltrials.gov/study/NCT07116889) [NCT07276724](https://clinicaltrials.gov/study/NCT07276724) [NCT07359846](https://clinicaltrials.gov/study/NCT07359846)
- **Insilico Medicine · Rentosertib (INS018_055)** (Phase 3): [NCT05154240](https://clinicaltrials.gov/study/NCT05154240) [NCT05938920](https://clinicaltrials.gov/study/NCT05938920) [NCT05975983](https://clinicaltrials.gov/study/NCT05975983) [NCT07687459](https://clinicaltrials.gov/study/NCT07687459)
- **Nimbus Therapeutics · Zasocitinib (TAK-279)** (Phase 3): [NCT06108544](https://clinicaltrials.gov/study/NCT06108544) [NCT06671496](https://clinicaltrials.gov/study/NCT06671496) [NCT07871721](https://clinicaltrials.gov/study/NCT07871721) [NCT06323356](https://clinicaltrials.gov/study/NCT06323356) [NCT05976321](https://clinicaltrials.gov/study/NCT05976321) [NCT05153148](https://clinicaltrials.gov/study/NCT05153148) [NCT07244263](https://clinicaltrials.gov/study/NCT07244263) [NCT06254950](https://clinicaltrials.gov/study/NCT06254950) [NCT06088043](https://clinicaltrials.gov/study/NCT06088043) [NCT06233461](https://clinicaltrials.gov/study/NCT06233461) [NCT06550076](https://clinicaltrials.gov/study/NCT06550076) [NCT05992155](https://clinicaltrials.gov/study/NCT05992155) [NCT07286058](https://clinicaltrials.gov/study/NCT07286058) [NCT07108283](https://clinicaltrials.gov/study/NCT07108283) [NCT06764615](https://clinicaltrials.gov/study/NCT06764615) [NCT06973291](https://clinicaltrials.gov/study/NCT06973291) [NCT06290050](https://clinicaltrials.gov/study/NCT06290050) [NCT05995249](https://clinicaltrials.gov/study/NCT05995249) [NCT07403968](https://clinicaltrials.gov/study/NCT07403968) [NCT07250802](https://clinicaltrials.gov/study/NCT07250802) [NCT06111547](https://clinicaltrials.gov/study/NCT06111547) [NCT06793943](https://clinicaltrials.gov/study/NCT06793943) [NCT07752108](https://clinicaltrials.gov/study/NCT07752108) [NCT06258265](https://clinicaltrials.gov/study/NCT06258265) [NCT06671483](https://clinicaltrials.gov/study/NCT06671483) [NCT04999839](https://clinicaltrials.gov/study/NCT04999839)
- **Peptilogics · PLG0206** (Phase 2/3): [NCT05137314](https://clinicaltrials.gov/study/NCT05137314) [NCT07214311](https://clinicaltrials.gov/study/NCT07214311)
- **Relay Therapeutics · Lirafugratinib (RLY-4008)** (Approved, NDA220425 2026-09-23): [NCT04526106](https://clinicaltrials.gov/study/NCT04526106)
- **Relay Therapeutics · Zovegalisib (RLY-2608)** (Phase 3): [NCT05216432](https://clinicaltrials.gov/study/NCT05216432) [NCT06789913](https://clinicaltrials.gov/study/NCT06789913) [NCT06982521](https://clinicaltrials.gov/study/NCT06982521)
- **Structure Therapeutics · Aleniglipron (GSBR-1290)** (Phase 3): [NCT05762471](https://clinicaltrials.gov/study/NCT05762471) [NCT05893043](https://clinicaltrials.gov/study/NCT05893043) [NCT06139055](https://clinicaltrials.gov/study/NCT06139055) [NCT06693843](https://clinicaltrials.gov/study/NCT06693843) [NCT06703021](https://clinicaltrials.gov/study/NCT06703021) [NCT07169942](https://clinicaltrials.gov/study/NCT07169942) [NCT07400588](https://clinicaltrials.gov/study/NCT07400588) [NCT07654361](https://clinicaltrials.gov/study/NCT07654361) [NCT07654374](https://clinicaltrials.gov/study/NCT07654374) [NCT07872033](https://clinicaltrials.gov/study/NCT07872033) [NCT07946068](https://clinicaltrials.gov/study/NCT07946068)

## 5. Auto-created assets to sanity-check

Trials were grouped into assets by intervention name (code names and registry 'other names' are merged). **Attribution tags are the company default, not checked per drug, unless marked Curated.** To curate one: set `ai_attribution`, switch `attribution_basis` to `Curated`, and add the receipt URL to `source_urls`. Also check therapeutic area and modality, which are keyword guesses.

### Insilico Medicine (highest stage: Phase 3)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| Rentosertib (INS018_055) | INS018_055, ISM001-055 | Phase 3 | RECRUITING | Idiopathic Pulmonary Fibrosis | Fibrosis & Respiratory | Small molecule | De Novo / Generative AI (Curated) | [NCT05154240](https://clinicaltrials.gov/study/NCT05154240) [NCT05938920](https://clinicaltrials.gov/study/NCT05938920) [NCT05975983](https://clinicaltrials.gov/study/NCT05975983) [NCT07687459](https://clinicaltrials.gov/study/NCT07687459) |
| ISM3412 |  | Phase 1/2 | RECRUITING | Locally Advanced/Metastatic Solid Tumors | Oncology | Small molecule | De Novo / Generative AI (Provisional) | [NCT06414460](https://clinicaltrials.gov/study/NCT06414460) |
| ISM5411 | Garutadustat | Phase 2 | RECRUITING | Ulcerative Colitis | Immunology & Inflammation | Small molecule | De Novo / Generative AI (Provisional) | [NCT06012578](https://clinicaltrials.gov/study/NCT06012578) [NCT07265570](https://clinicaltrials.gov/study/NCT07265570) |
| ISM5939 |  | Preclinical | NOT_YET_RECRUITING | Advanced Solid Tumor | Oncology | Small molecule | De Novo / Generative AI (Provisional) | [NCT06724042](https://clinicaltrials.gov/study/NCT06724042) |
| ISM6331 |  | Phase 1/2 | RECRUITING | Malignant Mesothelioma | Oncology | Small molecule | De Novo / Generative AI (Provisional) | [NCT06566079](https://clinicaltrials.gov/study/NCT06566079) |
| ISM8207 |  | Phase 1 | RECRUITING | Advanced Solid Tumors | Oncology | Small molecule | De Novo / Generative AI (Provisional) | [NCT06445517](https://clinicaltrials.gov/study/NCT06445517) |
| ISM8969 |  | Phase 1 | RECRUITING | Obese Adult Participants at Risk of Cardiovascular Disease | Metabolic & Endocrine | Small molecule | De Novo / Generative AI (Provisional) | [NCT07581431](https://clinicaltrials.gov/study/NCT07581431) |
| ISM9528 |  | Phase 1 | COMPLETED | Healthy Subjects (HS) | Other | Small molecule | De Novo / Generative AI (Provisional) | [NCT07932041](https://clinicaltrials.gov/study/NCT07932041) |

### Recursion Pharmaceuticals (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| EXS73565 |  | Phase 1 | ACTIVE_NOT_RECRUITING | Relapsed or Refractory B-cell Malignancies | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06980116](https://clinicaltrials.gov/study/NCT06980116) |
| EXS74539 | REC-4539 | Phase 1 | RECRUITING | Solid Tumor | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT07517198](https://clinicaltrials.gov/study/NCT07517198) |
| GTAEXS617 | REC-617 | Phase 1/2 | ACTIVE_NOT_RECRUITING | Head and Neck Squamous Cell Carcinoma (HNSCC) | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT05985655](https://clinicaltrials.gov/study/NCT05985655) |
| REC-1245 |  | Phase 1/2 | RECRUITING | Metastatic Cancers | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06678659](https://clinicaltrials.gov/study/NCT06678659) |
| REC-2282 | AR-42, OSU-HDAC42, NSC-D736012 | Discontinued | TERMINATED | Neurofibromatosis Type 2 | Neurology & Psychiatry | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT05130866](https://clinicaltrials.gov/study/NCT05130866) |
| REC-3964 |  | Discontinued | TERMINATED | Recurrent Clostridioides Difficile Infection | Infectious Disease | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06536465](https://clinicaltrials.gov/study/NCT06536465) |
| REC-4881 |  | Phase 2 | TERMINATED | Solid Tumor | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT05552755](https://clinicaltrials.gov/study/NCT05552755) [NCT06005974](https://clinicaltrials.gov/study/NCT06005974) |
| REC-7735 |  | Phase 1/2 | RECRUITING | Solid Tumors | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT07819136](https://clinicaltrials.gov/study/NCT07819136) |
| REC-994 |  | Discontinued | COMPLETED | Cerebral Cavernous Malformation | Rare & Genetic | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT05085561](https://clinicaltrials.gov/study/NCT05085561) |

### Exscientia (highest stage: Discontinued)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| EXS21546 |  | Discontinued | TERMINATED | Advanced Solid Tumours | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT04727138](https://clinicaltrials.gov/study/NCT04727138) [NCT05920408](https://clinicaltrials.gov/study/NCT05920408) |

### BenevolentAI (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| BEN-2001 | Bavisant | Phase 2 | COMPLETED | Parkinson Disease | Neurology & Psychiatry | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT03194217](https://clinicaltrials.gov/study/NCT03194217) |
| BEN2293 | 0.25 or 1.0 | Phase 1/2 | COMPLETED | Atopic Dermatitis | Immunology & Inflammation | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT04737304](https://clinicaltrials.gov/study/NCT04737304) |
| BEN8744 |  | Phase 1 | COMPLETED | Healthy Volunteer Study | Other | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06118385](https://clinicaltrials.gov/study/NCT06118385) |

### Schrödinger (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| SGR-1505 |  | Phase 1 | RECRUITING | Mature B-Cell Neoplasm | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05544019](https://clinicaltrials.gov/study/NCT05544019) |
| SGR-2921 |  | Phase 1 | TERMINATED | Acute Myeloid Leukemia | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05961839](https://clinicaltrials.gov/study/NCT05961839) |
| SGR-3515 |  | Phase 1 | RECRUITING | Advanced Solid Tumor | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT06463340](https://clinicaltrials.gov/study/NCT06463340) |

### Relay Therapeutics (highest stage: Approved)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| Lirafugratinib (RLY-4008) | lirafugratinib, RLY-4008 | Approved (NDA220425) | COMPLETED | Intrahepatic Cholangiocarcinoma | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT04526106](https://clinicaltrials.gov/study/NCT04526106) |
| Zovegalisib (RLY-2608) | RLY-2608, Zovegalisib | Phase 3 | RECRUITING | HR+/HER2- Breast Cancer | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05216432](https://clinicaltrials.gov/study/NCT05216432) [NCT06789913](https://clinicaltrials.gov/study/NCT06789913) [NCT06982521](https://clinicaltrials.gov/study/NCT06982521) |
| RLY-5836 |  | Phase 1 | COMPLETED | Solid Tumor, Adult | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05759949](https://clinicaltrials.gov/study/NCT05759949) |
| RLY-8161 |  | Phase 1/2 | RECRUITING | Advanced NRAS-Mutant Melanoma | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT07584226](https://clinicaltrials.gov/study/NCT07584226) |

### Absci (highest stage: Phase 1/2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| ABS201 |  | Phase 1/2 | RECRUITING | Androgenetic Alopecia (AGA) | Rare & Genetic | Antibody/Protein | De Novo / Generative AI (Provisional) | [NCT07317544](https://clinicaltrials.gov/study/NCT07317544) |

### Valo Health (highest stage: Preclinical)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| OPL-0301 |  | Preclinical | WITHDRAWN | Myocardial Infarction | Cardiovascular & Renal | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05327855](https://clinicaltrials.gov/study/NCT05327855) |
| OPL-0401 |  | Discontinued | UNKNOWN | Non-proliferative Diabetic Retinopathy | Metabolic & Endocrine | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05393284](https://clinicaltrials.gov/study/NCT05393284) |

### Nimbus Therapeutics (highest stage: Phase 3)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| NDI-101150 |  | Phase 1/2 | UNKNOWN | Solid Tumor | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05128487](https://clinicaltrials.gov/study/NCT05128487) |
| NDI-219216 |  | Phase 1/2 | RECRUITING | Advanced Solid Tumors Cancer | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT06898450](https://clinicaltrials.gov/study/NCT06898450) |
| Zasocitinib (TAK-279) | zasocitinib, TAK-279, NDI-034858 | Phase 3 | RECRUITING | Plaque psoriasis | Immunology & Inflammation | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT06108544](https://clinicaltrials.gov/study/NCT06108544) [NCT06671496](https://clinicaltrials.gov/study/NCT06671496) [NCT07871721](https://clinicaltrials.gov/study/NCT07871721) [NCT06323356](https://clinicaltrials.gov/study/NCT06323356) [NCT05976321](https://clinicaltrials.gov/study/NCT05976321) [NCT05153148](https://clinicaltrials.gov/study/NCT05153148) [NCT07244263](https://clinicaltrials.gov/study/NCT07244263) [NCT06254950](https://clinicaltrials.gov/study/NCT06254950) [NCT06088043](https://clinicaltrials.gov/study/NCT06088043) [NCT06233461](https://clinicaltrials.gov/study/NCT06233461) [NCT06550076](https://clinicaltrials.gov/study/NCT06550076) [NCT05992155](https://clinicaltrials.gov/study/NCT05992155) [NCT07286058](https://clinicaltrials.gov/study/NCT07286058) [NCT07108283](https://clinicaltrials.gov/study/NCT07108283) [NCT06764615](https://clinicaltrials.gov/study/NCT06764615) [NCT06973291](https://clinicaltrials.gov/study/NCT06973291) [NCT06290050](https://clinicaltrials.gov/study/NCT06290050) [NCT05995249](https://clinicaltrials.gov/study/NCT05995249) [NCT07403968](https://clinicaltrials.gov/study/NCT07403968) [NCT07250802](https://clinicaltrials.gov/study/NCT07250802) [NCT06111547](https://clinicaltrials.gov/study/NCT06111547) [NCT06793943](https://clinicaltrials.gov/study/NCT06793943) [NCT07752108](https://clinicaltrials.gov/study/NCT07752108) [NCT06258265](https://clinicaltrials.gov/study/NCT06258265) [NCT06671483](https://clinicaltrials.gov/study/NCT06671483) [NCT04999839](https://clinicaltrials.gov/study/NCT04999839) |

### BioAge Labs (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| Azelaprag | BGE-105 | Discontinued | TERMINATED | Obesity | Metabolic & Endocrine | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06141889](https://clinicaltrials.gov/study/NCT06141889) [NCT06515418](https://clinicaltrials.gov/study/NCT06515418) |
| BGE-102 |  | Phase 2 | RECRUITING | Diabetic Macular Edema (DME) | Metabolic & Endocrine | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT07656727](https://clinicaltrials.gov/study/NCT07656727) [NCT07812090](https://clinicaltrials.gov/study/NCT07812090) |
| BGE-117 |  | Preclinical | WITHDRAWN | Anemia | Other | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT04815603](https://clinicaltrials.gov/study/NCT04815603) [NCT05152641](https://clinicaltrials.gov/study/NCT05152641) |
| BGE-175 |  | Phase 2 | TERMINATED | Covid19 | Fibrosis & Respiratory | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT04705597](https://clinicaltrials.gov/study/NCT04705597) |

### Verge Labs (formerly Verge Genomics) (highest stage: Discontinued)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| VRG50635 |  | Discontinued | TERMINATED | Amyotrophic Lateral Sclerosis | Neurology & Psychiatry | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06215755](https://clinicaltrials.gov/study/NCT06215755) [NCT06286475](https://clinicaltrials.gov/study/NCT06286475) |

### Generate:Biomedicines (highest stage: Phase 3)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| GB-0669 |  | Phase 1 | COMPLETED | SARS CoV-2 | Infectious Disease | Antibody/Protein | De Novo / Generative AI (Provisional) | [NCT07050511](https://clinicaltrials.gov/study/NCT07050511) |
| GB-0895 |  | Phase 3 | RECRUITING | Severe Asthma | Fibrosis & Respiratory | Antibody/Protein | AI-Assisted / Physics+ML (Curated) | [NCT07116889](https://clinicaltrials.gov/study/NCT07116889) [NCT07276724](https://clinicaltrials.gov/study/NCT07276724) [NCT07359846](https://clinicaltrials.gov/study/NCT07359846) |
| GB-4362 |  | Phase 1 | RECRUITING | Advanced Urothelial Cancer | Oncology | Antibody/Protein | De Novo / Generative AI (Provisional) | [NCT07484022](https://clinicaltrials.gov/study/NCT07484022) |
| GB-7624 |  | Phase 1 | COMPLETED | Atopic Dermatitis (AD) | Immunology & Inflammation | Antibody/Protein | De Novo / Generative AI (Provisional) | [NCT06920693](https://clinicaltrials.gov/study/NCT06920693) |

### MindRank (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| MDR-001 |  | Phase 2 | UNKNOWN | Obesity | Metabolic & Endocrine | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT06606483](https://clinicaltrials.gov/study/NCT06606483) [NCT06778850](https://clinicaltrials.gov/study/NCT06778850) [NCT07110766](https://clinicaltrials.gov/study/NCT07110766) [NCT07274137](https://clinicaltrials.gov/study/NCT07274137) [NCT07550621](https://clinicaltrials.gov/study/NCT07550621) [NCT07550634](https://clinicaltrials.gov/study/NCT07550634) |

### Healx (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| HLX-1502 |  | Phase 2 | RECRUITING | Neurofibromatosis Type 1 | Neurology & Psychiatry | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06541847](https://clinicaltrials.gov/study/NCT06541847) |
| Sulindac | HLX-0201 | Preclinical | WITHDRAWN | Fragile X Syndrome | Rare & Genetic | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT04823052](https://clinicaltrials.gov/study/NCT04823052) |

### Iambic Therapeutics (highest stage: Phase 1/2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| IAM1363 |  | Phase 1/2 | RECRUITING | HER2 Mutation-Related Tumors | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT06253871](https://clinicaltrials.gov/study/NCT06253871) |
| IAM217 |  | Preclinical | NOT_YET_RECRUITING | Advanced and/or Metastatic Solid Cancers | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT07972458](https://clinicaltrials.gov/study/NCT07972458) |

### BigHat Biosciences (highest stage: Phase 1/2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| BHB810 |  | Phase 1/2 | RECRUITING | Gastric Cancer | Oncology | Antibody/Protein | AI-Assisted / Physics+ML (Provisional) | [NCT07529808](https://clinicaltrials.gov/study/NCT07529808) |

### Pharos iBio (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| PHI-101 |  | Phase 1 | UNKNOWN | Platinum-resistant Ovarian Cancer | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT04678102](https://clinicaltrials.gov/study/NCT04678102) [NCT04842370](https://clinicaltrials.gov/study/NCT04842370) |

### Lantern Pharma (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| LP-184 |  | Phase 1/2 | ACTIVE_NOT_RECRUITING | Advanced Solid Tumor | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT05933265](https://clinicaltrials.gov/study/NCT05933265) |
| LP-284 |  | Phase 1 | RECRUITING | Relapsed or Refractory Lymphomas | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT06132503](https://clinicaltrials.gov/study/NCT06132503) |
| LP-300 | Tavocept, BNP7787, Dimesna | Phase 2 | RECRUITING | Adenocarcinoma of Lung | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT05456256](https://clinicaltrials.gov/study/NCT05456256) |

### BPGbio (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| API 31510 |  | Phase 1/2 | COMPLETED | Superficial Basal Cell Carcinoma | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT00604890](https://clinicaltrials.gov/study/NCT00604890) [NCT00605709](https://clinicaltrials.gov/study/NCT00605709) [NCT00652080](https://clinicaltrials.gov/study/NCT00652080) |
| BP31510 |  | Phase 1 | COMPLETED | Metastatic Cancer | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT01957735](https://clinicaltrials.gov/study/NCT01957735) |
| BPM31510 | Coenzyme Q10, CoQ10, ubidecarenone, Ubidecarenone, USP | Phase 2 | ACTIVE_NOT_RECRUITING | Glioblastoma | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT02486055](https://clinicaltrials.gov/study/NCT02486055) [NCT02650804](https://clinicaltrials.gov/study/NCT02650804) [NCT03002935](https://clinicaltrials.gov/study/NCT03002935) [NCT04752813](https://clinicaltrials.gov/study/NCT04752813) |
| C31510 |  | Phase 1 | COMPLETED | Solid Tumors | Oncology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT01251562](https://clinicaltrials.gov/study/NCT01251562) |
| Compound 31543 Calcitriol | Calcitriol, BPM31543 | Phase 1 | COMPLETED | Chemotherapy-Induced Alopecia | Dermatology | Small molecule | AI Target-ID / Repurposed (Provisional) | [NCT01588522](https://clinicaltrials.gov/study/NCT01588522) |

### Evaxion Biotech (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| EVX-01 |  | Phase 2 | COMPLETED | Melanoma Stage IV | Oncology | Multi | AI Target-ID / Repurposed (Provisional) | [NCT05309421](https://clinicaltrials.gov/study/NCT05309421) |
| EVX-02A |  | Phase 1/2 | TERMINATED | Melanoma Stage IV | Oncology | Multi | AI Target-ID / Repurposed (Provisional) | [NCT04455503](https://clinicaltrials.gov/study/NCT04455503) |

### Structure Therapeutics (highest stage: Phase 3)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| ACCG-2671 |  | Phase 1/2 | RECRUITING | Obesity | Metabolic & Endocrine | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT07815678](https://clinicaltrials.gov/study/NCT07815678) |
| Aleniglipron (GSBR-1290) | GSBR-1290, GSBR-1001290, Aleniglipron | Phase 3 | RECRUITING | Overweight or Obesity | Metabolic & Endocrine | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05762471](https://clinicaltrials.gov/study/NCT05762471) [NCT05893043](https://clinicaltrials.gov/study/NCT05893043) [NCT06139055](https://clinicaltrials.gov/study/NCT06139055) [NCT06693843](https://clinicaltrials.gov/study/NCT06693843) [NCT06703021](https://clinicaltrials.gov/study/NCT06703021) [NCT07169942](https://clinicaltrials.gov/study/NCT07169942) [NCT07400588](https://clinicaltrials.gov/study/NCT07400588) [NCT07654361](https://clinicaltrials.gov/study/NCT07654361) [NCT07654374](https://clinicaltrials.gov/study/NCT07654374) [NCT07872033](https://clinicaltrials.gov/study/NCT07872033) [NCT07946068](https://clinicaltrials.gov/study/NCT07946068) |

### Accutar Biotechnology (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| AC176 |  | Phase 1 | TERMINATED | Metastatic Castration Resistant Prostate Cancer | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05241613](https://clinicaltrials.gov/study/NCT05241613) [NCT05673109](https://clinicaltrials.gov/study/NCT05673109) |
| AC676 |  | Phase 1 | RECRUITING | Relapsed/Refractory B-cell Malignancies | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05780034](https://clinicaltrials.gov/study/NCT05780034) |
| AC682 |  | Phase 1 | TERMINATED | Breast Cancer | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05080842](https://clinicaltrials.gov/study/NCT05080842) [NCT05489679](https://clinicaltrials.gov/study/NCT05489679) |
| AC699 |  | Phase 1 | ACTIVE_NOT_RECRUITING | Breast Cancer | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT05654532](https://clinicaltrials.gov/study/NCT05654532) |

### Cellarity (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| CLY-124 |  | Phase 1 |  | Sickle cell disease | Rare & Genetic | Small molecule | AI Target-ID / Repurposed (Provisional) |  |

### Pathos AI (highest stage: Phase 1/2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| Pocenbrodib |  | Phase 1/2 | RECRUITING | mCRPC (Metastatic Castration-resistant Prostate Cancer) | Oncology | Multi | In-Licensed / Acquired (Provisional) | [NCT06785636](https://clinicaltrials.gov/study/NCT06785636) |

### Formation Bio (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| ASN008 |  | Phase 2 | COMPLETED | Dermatitis, Atopic | Immunology & Inflammation | Multi | In-Licensed / Acquired (Provisional) | [NCT05870865](https://clinicaltrials.gov/study/NCT05870865) |
| BLKR201 |  | Phase 1 | RECRUITING | Healthy | Other | Multi | In-Licensed / Acquired (Provisional) | [NCT07501039](https://clinicaltrials.gov/study/NCT07501039) |

### Biolojic Design (highest stage: Phase 1/2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| AU-007 |  | Phase 1/2 | ACTIVE_NOT_RECRUITING | Advanced Solid Tumor | Oncology | Antibody/Protein | AI-Assisted / Physics+ML (Provisional) | [NCT05267626](https://clinicaltrials.gov/study/NCT05267626) |
| BD200 |  | Preclinical | NOT_YET_RECRUITING | Solid Tumor (Phase I) | Oncology | Antibody/Protein | AI-Assisted / Physics+ML (Provisional) | [NCT07797907](https://clinicaltrials.gov/study/NCT07797907) |

### Enveda Biosciences (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| ENV-294 |  | Phase 2 | RECRUITING | Atopic Dermatitis (AD) | Immunology & Inflammation | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT07298395](https://clinicaltrials.gov/study/NCT07298395) [NCT07301255](https://clinicaltrials.gov/study/NCT07301255) [NCT07336940](https://clinicaltrials.gov/study/NCT07336940) [NCT07643766](https://clinicaltrials.gov/study/NCT07643766) |

### AbCellera (highest stage: Phase 1/2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| ABCL575 |  | Phase 1 | ACTIVE_NOT_RECRUITING | Healthy Volunteers | Other | Antibody/Protein | AI-Assisted / Physics+ML (Provisional) | [NCT07108894](https://clinicaltrials.gov/study/NCT07108894) |
| ABCL635 |  | Phase 1/2 | ACTIVE_NOT_RECRUITING | Vasomotor Symptoms Associated With Menopause | Other | Antibody/Protein | AI-Assisted / Physics+ML (Provisional) | [NCT07118891](https://clinicaltrials.gov/study/NCT07118891) |

### ProteinQure (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| PQ203 |  | Phase 1 | RECRUITING | Triple Negative Breast Cancer (TNBC) | Oncology | Peptide | AI-Assisted / Physics+ML (Provisional) | [NCT07190469](https://clinicaltrials.gov/study/NCT07190469) |

### Peptilogics (highest stage: Phase 2/3)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| PLG0206 |  | Phase 2/3 | RECRUITING | Prosthetic-joint Infection | Infectious Disease | Peptide | AI-Assisted / Physics+ML (Provisional) | [NCT05137314](https://clinicaltrials.gov/study/NCT05137314) [NCT07214311](https://clinicaltrials.gov/study/NCT07214311) |

### Silicon Therapeutics (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| SNX281 |  | Phase 1 | TERMINATED | Advanced Solid Tumor | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT04609579](https://clinicaltrials.gov/study/NCT04609579) |

### Odyssey Therapeutics (highest stage: Phase 2)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| OD-001 |  | Phase 1 | RECRUITING | Health Volunteers | Other | Multi | AI-Assisted / Physics+ML (Provisional) | [NCT07900607](https://clinicaltrials.gov/study/NCT07900607) |
| OD-07656 |  | Phase 2 | RECRUITING | Ulcerative Colitis (UC) | Immunology & Inflammation | Multi | AI-Assisted / Physics+ML (Provisional) | [NCT06206811](https://clinicaltrials.gov/study/NCT06206811) [NCT06850727](https://clinicaltrials.gov/study/NCT06850727) |

### Charm Therapeutics (highest stage: Phase 1)

| Asset | Also known as | Stage | Lead trial status | Indication | Area | Modality | Attribution | NCT IDs |
|---|---|---|---|---|---|---|---|---|
| CHM-029 |  | Phase 1 | RECRUITING | AML (Acute Myeloid Leukemia) | Oncology | Small molecule | AI-Assisted / Physics+ML (Provisional) | [NCT07751991](https://clinicaltrials.gov/study/NCT07751991) |

## 6. openFDA findings

- Relay Therapeutics · asset `relay-lirafugratinib-rly-4008`: NDA220425, sponsor ELEVAR, LYRFIGTU / LIRAFUGRATINIB / LIRAFUGRATINIB HYDROCHLORIDE, original approval 2026-09-23

Name matched an FDA NDA/BLA but the applicant is neither the company nor the asset's `partner`, so nothing was linked. Usually this means the asset is an already-approved molecule being repurposed; if it is a genuine partner approval, set `partner` on the asset and re-run the sync.

- `bpgbio-compound-31543-calcitriol`: NDA022087 (GALDERMA LABS LP), NDA021068 (ESJAY PHARMA), NDA018874 (ABBVIE), NDA018044 (ESJAY PHARMA)
- `healx-sulindac`: NDA017911 (MERCK)

## 7. Registry records skipped

Observational or expanded-access studies matched by sponsor are not drug-development trials and were skipped:

- Exscientia: [NCT06068738](https://clinicaltrials.gov/study/NCT06068738) (observational study) Association of Ex Vivo Drug Response (EVDR) and Clinical Outcome in Ovarian Cancer
- Exscientia: [NCT06648512](https://clinicaltrials.gov/study/NCT06648512) (observational study) Association of Ex Vivo Drug Response ( EVDR) and Clinical Outcome in Acute Myeloid Leukaemia (EXCYTE
- Relay Therapeutics: [NCT03402139](https://clinicaltrials.gov/study/NCT03402139) (observational study) Early Childhood Obesity Programming by Intrauterine Growth Restriction
- Nimbus Therapeutics: [NCT02120625](https://clinicaltrials.gov/study/NCT02120625) (observational study) Technical Efficacy of a Direction Specific Radiofrequency Device in the Performance of Lumbar Medial
- Owkin: [NCT06625203](https://clinicaltrials.gov/study/NCT06625203) (observational study) A Non-interventional, International, Multicentre Clinical Research Study to Build the Largest Collec
- BPGbio: [NCT07674095](https://clinicaltrials.gov/study/NCT07674095) (observational study) Assessment of a Large US EHR Database as Meeting FDA Fit-for-Purpose Requirements to Provide Externa
- BPGbio: [NCT02781012](https://clinicaltrials.gov/study/NCT02781012) (observational study) Project Survival-Prospective Biomarker Discovery
- BPGbio: [NCT04807868](https://clinicaltrials.gov/study/NCT04807868) (observational study) AdventHealth Research Institute Non-Alcoholic Fatty Liver Disease Biobank and Registry (AVAIL)
- AbCellera: [NCT04603651](https://clinicaltrials.gov/study/NCT04603651) (expanded_access study) Expanded Access Program to Provide Bamlanivimab (LY3819253) for the Treatment of COVID-19
