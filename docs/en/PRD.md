# Product Requirements Document (PRD)

> **Outdated English draft.** The Indonesian version in [../PRD.md](../PRD.md) is the current one. The schedule, database plan and status below no longer apply.

**Product:** Dashboard Prioritas Belanja Daerah
**Project:** Analisis Temporal dan Prediksi Pergeseran Prioritas Belanja Pemerintah Daerah di Indonesia Berdasarkan Struktur APBD
**Team:** Kukuh Agus Hermawan (Kukuh), Christiano Jose Intoro (Jose), Rafaela Anabel Purba (Abel)
**Version:** 1.0 draft, 19 December 2026
**Based on:** Laporan Progres #1 (revised) and the 10 raw files in `data/raw/`
**Companion:** [SRS.md](SRS.md) covers how the system must behave. This document covers what we build, for whom, and why.

> This document is in English. The dashboard itself is in Indonesian, so page names and labels keep their Indonesian form.

## 1. Summary

Regional budgets (APBD) are published once a year, in rupiah, in separate Excel files. That makes it hard to see whether a region is changing its priorities, or to compare a large region with a small one.

We are building a public web dashboard that turns five years of APBD data (2022–2026) for 546 regional governments into **spending shares per function (bidang)**. Users can see how priorities moved, compare regions fairly, and explore how the 2027 split might look if the total budget rises or falls.

While preparing this PRD we tested the plan from Progress Report #1 against the real data. Most of it holds. Five points need to change, and section 3 lists them. The most urgent issue is the schedule: on 19 December 2026 the repository holds only raw data and no code (section 10).

## 2. Problem

**Question from the progress report:** how can changes in regional budget priorities be measured and compared fairly from year to year, when budget sizes differ so much?

| Pain | Evidence |
|---|---|
| Data is hard to compare | 10 workbooks whose sheet names, header rows and account codes change between years. 26 regions in Papua change region code in 2023. |
| Change is not measured | Public discussion is mostly narrative. The team found no study that tracks the split for all regions over time and separates payroll. |
| Priorities can move quickly | Transfers to regions (TKD) fell 24.7% in the 2026 state budget, from Rp919.9 to Rp693.0 trillion. In our data, 502 of 546 regions have a smaller 2026 budget than in 2025, and the median change is −12.3%. |

**Why now:** 2026 is the first year in the data with a broad cut, so it shows what regions protect. Payroll rose from 40.4% to 45.7% of the average region's budget between 2025 and 2026, while total capital spending fell from Rp208.1 to Rp144.7 trillion.

> **Assumption to validate:** that students, journalists and planners have this problem is the team's judgement. No interviews are on record. Validate with the user tests in section 8.

## 3. What we improved from Progress Report #1

Each change comes from testing the plan on the actual files.

| # | Plan in the report | What the data shows | Change |
|---|---|---|---|
| 1 | Compare every year, 2022–2026 | **2022→2023 is not a like-for-like comparison.** Pelayanan Umum fell in 88% of regions at once, and the median shift index was 10.5 against 4.6–6.0 in later years. This pattern fits a change in function classification, not 542 regions changing their minds together. | Show 2022 for context, but flag 2022→2023 as "tidak sebanding" and keep it out of rankings and the simulation. |
| 2 | Match regions by region code | 26 regions in Papua get new codes in 2023. Joining on code leaves 516 regions with a full five-year history. Mapping old codes to new gives 542. | Add a code-mapping table to the pipeline. |
| 3 | Estimate a budget response from 2022–2026 for the simulation, down to one region | A response fitted to **each region separately** is about 3 times worse than assuming no change (average error 5.15 against 1.50 percentage points for kab/kota in 2026). Each region has too few years. | Fit one response for all provinces and one for all kab/kota, then apply it to the selected region's own 2026 shares. Show an error range and call it a scenario, not a forecast. |
| 4 | Cluster provinces and kab/kota separately | Kab/kota clusters are stable with 3 groups. Province clusters change with the random start, because 38 provinces are too few. | Use clustering for kab/kota. Group provinces into three levels of financial self-reliance. |
| 5 | Simulation slider of ±20% | In 2026 alone, 94 regions fell by more than 20%. | Extend the slider to −30% … +20%. |

Four interpretation notes must also appear in the dashboard, because without them readers will draw wrong conclusions:

- **Pelayanan Umum is not only administration.** In 2026, Rp181.0 of its Rp377.3 trillion is "Belanja Lainnya", largely money passed to villages and other governments. Without that part its share drops from 30.2% to 18.4%.
- **Self-reliance (kemandirian) is not fully comparable before and after 2025.** The motor-vehicle tax surcharge (opsen) moved from provincial revenue sharing into kab/kota own revenue. In 2026 the ratio rose again mainly because transfers shrank: kab/kota own revenue grew about 8% while transfer income fell about 18%.
- **National totals double-count some money.** About Rp46.6 trillion (3.7% of the 2026 total) is budgeted by one regional government and passed to another.
- **These are budgets, not realised spending,** and the files were printed at different points in each year (between May and September).

## 4. Goals and non-goals

**Goals**

| ID | Goal |
|---|---|
| G1 | Make spending priorities comparable across regions and years through shares instead of rupiah. |
| G2 | Show which functions and regions changed most, with and without payroll. |
| G3 | Let anyone look up one region and understand it in under two minutes. |
| G4 | Let users explore 2027 scenarios with honest uncertainty. |
| G5 | Make every figure traceable to the official DJPK files. |

**Non-goals**

- Realised spending (realisasi). The source files contain budgets only.
- Judging whether a priority is right or wrong, or explaining *why* a region changed.
- Checking legal compliance, such as the 30% payroll limit. The files do not separate the teacher allowances that the rule excludes.
- User accounts, comments, an admin screen, or uploads through the website.
- A mobile app, a language switch, or automatic downloads from the DJPK portal.

## 5. Users

| User | Situation | What they need |
|---|---|---|
| **Students and researchers** (primary) | Writing a paper or thesis on regional finance | Clean data to download, clear definitions, a citable source |
| **Journalists** | Writing about a budget cut or one region | A quick answer, a ranking, a link to share |
| **Regional planners and finance staff** | Preparing the next budget | Comparison with similar regions, the payroll share, a 2027 scenario |

**Not for:** auditors checking transactions, or anyone who needs official figures for a legal decision.

### User stories

| ID | As a… | I want to… | So that… | Goal |
|---|---|---|---|---|
| US-1 | journalist | see which functions gained and lost share nationally | I can describe the trend with numbers | G1, G2 |
| US-2 | journalist | click a change and see which regions drove it | I know where to look for the story | G2 |
| US-3 | planner | open my region and see it beside similar regions | I can tell whether our split is unusual | G1, G3 |
| US-4 | planner | switch payroll off | I see only spending that can realistically be changed | G2 |
| US-5 | researcher | download the data behind a region as CSV | I can run my own analysis | G5 |
| US-6 | planner | see the 2027 split if the budget falls by a chosen percentage | I can prepare options | G4 |
| US-7 | student | compare 2 to 4 regions side by side | I can write a comparison | G1 |
| US-8 | researcher | find regions with a similar budget pattern | I can choose comparable cases | G1 |

## 6. Features and priority

**P0** = the product fails without it. **P1** = promised in the progress report and built next. **P2** = only if time remains. Detailed behaviour is in the SRS.

| Page | What the user gets | Priority | User stories |
|---|---|---|---|
| Data pipeline | One checked table and all indicators, rebuilt with one command | P0 | all |
| 1. Ringkasan & Tren | Key figures, stacked shares per year, one-function trend line | P0 | US-1, US-4 |
| 2. Deteksi Pergeseran | Heatmap of share changes, payroll against non-payroll change, top 10 regions by shift index, click for driving regions | P0 | US-1, US-2 |
| 3. Profil Daerah | Search, key figures, five-year shares, comparison with the median of similar regions, CSV download | P0 | US-3, US-5 |
| 6. Simulasi 2027 | Slider, 2026 against 2027 shares with error range, rupiah table | P0 | US-6 |
| Metodologi & Catatan Data *(new)* | Definitions, sources, file dates and the notes from section 3 | P0 | US-5 |
| 4. Perbandingan Daerah | 2 to 4 regions, rupiah or share, difference table | P1 | US-7 |
| 5. Kelompok Daerah | Scatter plot, group profiles, member list | P1 | US-8 |
| Payroll reference line at 30% | Context line in Profil Daerah, not a compliance verdict | P2 | US-3 |

**If time runs out, cut in this order:** the reference line, the scatter plot (keep the member table), the simulation CSV, then page 4. Do not cut data checks, the methodology page or the error range.

## 7. Key user flow

1. The user lands on **Ringkasan & Tren** and sees the national picture.
2. They choose a year, region type, province, function, and with or without payroll.
3. They follow one question:
   - *Which functions changed?* → Deteksi Pergeseran → click a cell → driving regions → Profil Daerah
   - *How is my region doing?* → search → Profil Daerah → compare, simulate, download or share the link
   - *Which regions are similar?* → Kelompok Daerah → Profil Daerah
   - *What if the budget changes?* → Simulasi 2027 → download the result

The filter choices live in the page address, so any view can be shared as a link.

## 8. Success metrics

| Metric | Target | How we measure it |
|---|---|---|
| Data accuracy | All 2,726 region-year totals match the DJPK summary file within Rp10,000 | Automatic pipeline check |
| Coverage | 546 regions for 2023–2026, and 542 with all five years | Automatic pipeline check |
| Simulation is worth showing | Lower average error than "nothing changes", for both region types, in the 2025 and 2026 backtests | Backtest report |
| Findability | At least 4 of 5 testers find a region's payroll share and its biggest change within 2 minutes | Moderated test, 5 people outside the team |
| Understanding | At least 4 of 5 testers correctly explain that the simulation is a scenario, not a forecast | Question in the same test |
| Usability | Average System Usability Scale (SUS) score of 70 or more | SUS form after the test |
| Speed | Main content visible within 2.5 seconds on a mid-range phone | Lighthouse mobile run |

## 9. Team roles

The report does not name roles, so this split is a **proposal for the team to confirm**. Each person owns one area from start to finish and builds at least one page, so the interface does not fall on a single person. The only evidence used is the git history: Kukuh created the repository and added the raw data.

### Kukuh: Data & Database Lead

- Reads the 10 workbooks and standardises names, codes and account labels.
- Builds the code mapping for the 26 Papua regions and all data checks.
- Calculates shares, share changes, shift index, payroll share and self-reliance.
- Designs the database and loads it.
- Builds page 4, **Perbandingan Daerah**.
- Writes the data dictionary and the content of the methodology page.

**Done when:** one command rebuilds every table from the raw files and all data checks pass.

### Jose: Analytics & Backend Lead, project coordinator

- Builds the budget response model, its backtest and the error range.
- Builds the region groups and checks that they are stable.
- Builds the API, including input checks and CSV downloads.
- Sets up deployment to Vercel and Supabase.
- Builds page 6, **Simulasi 2027**, and page 5, **Kelompok Daerah**.
- Tracks the schedule and calls the scope cut on 28 December.

**Done when:** every endpoint matches the contract in the SRS and the simulation passes its backtest rule.

### Abel: Frontend & UX Lead

- Designs the layout, navigation, colours and shared chart, card, table and filter components.
- Builds page 1 **Ringkasan & Tren**, page 2 **Deteksi Pergeseran**, page 3 **Profil Daerah**, and the methodology page layout.
- Makes the site work on phones, with a keyboard, and with clear empty and error states.
- Runs the user tests and collects the results.

**Done when:** the P0 pages work on real data at phone and laptop size and the user tests are complete.

### Who does what

**R** = does the work, **A** = makes the final call, **C** = is consulted, **I** = is informed.

| Work | Kukuh | Jose | Abel |
|---|---|---|---|
| Reading, cleaning and checking data | A/R | C | I |
| Indicators (shares, shift index, self-reliance) | A/R | C | I |
| Region groups and simulation model | C | A/R | I |
| Database | A/R | C | I |
| API and deployment | C | A/R | C |
| Design and shared components | I | C | A/R |
| Pages 1, 2, 3 | C | I | A/R |
| Page 4 | A/R | I | C |
| Pages 5, 6 | I | A/R | C |
| Methodology page | R (content) | C | A/R (layout) |
| User testing | R | R | A/R |
| Final report and presentation | R | A/R | R |

**Review rule:** nobody merges their own work. Kukuh and Jose review each other. Jose reviews Abel's code, and Kukuh checks the figures shown on Abel's pages.

**Backup:** Jose covers data and the frontend. Kukuh covers the API.

## 10. Schedule

### Where we stand

By early December the report planned to have data processing, the database and the pages complete. On 19 December the `main` branch holds raw data only, with its last commit on 12 September. **If work exists elsewhere, push it now and shorten this plan.** The report gives "Akhir Des" as the end, so the plan assumes **31 December 2026**. Confirm the exact date with the lecturer.

### Recovery plan

| Date | Kukuh | Jose | Abel | Checkpoint |
|---|---|---|---|---|
| Sat 19 – Sun 20 | Read all 10 files, map codes | Agree the API format with sample data, set up the project | Layout, navigation, shared components | D1, D2 and D5 closed (section 12) |
| Mon 21 – Tue 22 | Data checks, shares and indicators | Response model and backtest | Pages 1 and 3 on sample data | **M1: checked data table ready** |
| Wed 23 – Thu 24 | Load the database, support the API | API, region groups, first deployment | Page 2, methodology page | **M2: live API on real data** |
| Fri 25 | Holiday | Holiday | Holiday | |
| Sat 26 – Sun 27 | Check page figures against the raw files | Page 6 | Connect pages 1–3 to the live API | **M3: all P0 pages live** |
| Mon 28 | Page 4 | Page 5 | Phone layout and accessibility | **M4: scope cut and feature freeze, end of day** |
| Tue 29 | User test, fix data issues | User test, fix API issues | Run 5 user tests, fix UI issues | Test results recorded |
| Wed 30 | Data dictionary | Final deployment, README | Screenshots, final polish | **M5: release candidate** |
| Thu 31 | Presentation | Presentation | Presentation | Buffer and handover |

Abel can build on sample data from day one, so the pages do not have to wait for the pipeline. That overlap is what makes this schedule possible.

## 11. Risks

| Risk | Likelihood | Impact | Response | Owner |
|---|---|---|---|---|
| Not enough time for all six pages | High | High | P0 first, cut list in section 6, decision on 28 December | Jose |
| Readers treat the simulation as a forecast | High | High | Error range, the word "skenario" in the title, a comparison with "no change" | Jose |
| The 2022→2023 break is read as a real shift | High | High | Flag it, exclude it from rankings, explain it on the methodology page | Kukuh |
| The simulation is only slightly better than no change (2–7% lower error) | Certain | Medium | State this openly in the report and on the page | Jose |
| A free Supabase project pauses after a week of low activity, possibly just before grading | Medium | High | Pages served from cache, a daily automatic request, and a check the day before presenting | Jose |
| One person is unavailable over the holidays | Medium | High | Named backups, small daily merges | Jose |
| Codes or labels change in a future file | Medium | Medium | The pipeline stops with a clear message on an unknown label | Kukuh |

## 12. Open decisions

| # | Question | Recommendation | Who decides | By |
|---|---|---|---|---|
| D1 | Is 31 December the real deadline? | Ask the lecturer | Jose | 20 Dec |
| D2 | Does the team accept the role split in section 9? | Accept, or swap whole areas instead of splitting them | All | 20 Dec |
| D3 | Was the 2023 break caused by a new classification? The 2023 sheet is named "Kepmen050", which points that way, but we have not confirmed it. | Ask DJPK or the lecturer. Keep the flag either way. | Kukuh | **Answered 19 Dec.** By spending type, the 2023 median shift is 4.9, the same as 2024; by function it is 10.5. The money did not move, only its classification. Written as a strong assumption on the methodology page. |
| D4 | Are the files original budgets (murni) or revised budgets (perubahan)? They only give print dates. | Show the dates and state that the stage is unknown | Kukuh | **Partly answered 19 Dec.** In 2022 and 2025 the two files were printed 2–4 months apart, yet every region's total is identical, so the data is most likely the original budget. Still marked as unconfirmed. |
| D5 | Is the new −30% … +20% slider acceptable to the lecturer? | Yes, with the evidence in section 3 | Jose | 20 Dec |
| D6 | What does the final 2027 state budget law say about the 30% payroll limit? News reports say its enforcement was postponed for 2027. | Read the official text before adding the P2 reference line | Jose | 28 Dec |

## 13. Glossary

| Term | Meaning |
|---|---|
| APBD | Annual budget of a regional government |
| Bidang / fungsi | One of nine government functions, such as Pendidikan or Kesehatan |
| Belanja pegawai (gaji) | Salaries and allowances of regional government staff |
| Porsi belanja | A function's budget divided by total spending |
| Porsi tanpa gaji | The same share with payroll removed from both the function and the total |
| Indeks pergeseran | Half the sum of all share changes, read as the percentage of the budget that moved between functions |
| Kemandirian keuangan | Own-source revenue (PAD) divided by total revenue |
| Kab/kota | Regencies and cities, the level below provinces |
| TKD | Transfers from the central government to regions |
| Percentage point (poin) | The difference between two percentages |

## 14. Sources

- Budget data: [Portal Data APBD, DJPK, Ministry of Finance](https://djpk.kemenkeu.go.id/?p=5412). All figures from "our data" were calculated from the 10 files in `data/raw/`.
- TKD 2022–2026 totals: Laporan Progres #1, slide 3.
- Opsen from 5 January 2025: [DJPK module](https://djpk.kemenkeu.go.id/wp-content/uploads/2025/08/Modul_PDRD_Opsen_Pajak_Daerah_Edisi_Revisi_upload.pdf) and [DDTCNews](https://news.ddtc.co.id/berita/nasional/1808004/kemenkeu-sebut-pemda-siap-berlakukan-opsen-pajak-mulai-5-januari-2025).
- 30% payroll limit and its 2027 relaxation: [DDTCNews](https://news.ddtc.co.id/berita/nasional/1821458/ruu-apbn-2027-muat-pasal-yang-merelaksasi-batas-belanja-pegawai-pemda) and [Tirto](https://tirto.id/kemenkeu-pastikan-belanja-pegawai-daerah-2027-boleh-di-atas-30-hyuC).
- Free-project pausing: [Supabase documentation](https://supabase.com/docs/guides/platform/free-project-pausing).

The regulation and hosting items come from web search summaries. Read the original texts before citing them in the final report.
