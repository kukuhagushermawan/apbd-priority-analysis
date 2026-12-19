# Software Requirements Specification (SRS)

> **Outdated English draft.** The Indonesian version in [../SRS.md](../SRS.md) is the current one. The schedule, database plan and status below no longer apply.

**Product:** Dashboard Prioritas Belanja Daerah
**Version:** 1.0 draft, 19 December 2026
**Team:** Kukuh (Data & Database), Jose (Analytics & Backend), Abel (Frontend & UX)
**Companion:** [PRD.md](PRD.md) explains the problem, users, priorities, roles and schedule.

## 1. Introduction

### 1.1 Purpose and scope

This document says what the system must do and how we check it. It covers the data pipeline, database, API and web dashboard. The audience is the project team and the lecturers who assess it.

### 1.2 How to read the requirements

- Each requirement has an ID, for example `FR-PRO-02`, a priority and an owner.
- **P0**, **P1** and **P2** have the same meaning as in the PRD. Quality requirements in section 8 are all P0.
- Labels in quotation marks, such as "tidak sebanding", appear in the dashboard exactly as written.
- *pp* means percentage points. *T* means trillion rupiah.

### 1.3 Source documents

Laporan Progres #1 (revised), the 10 workbooks in `data/raw/`, and the [PRD](PRD.md).

## 2. System overview

### 2.1 Architecture

```mermaid
flowchart LR
  A["10 Excel files<br/>data/raw"] --> B["Read and standardise<br/>pandas, openpyxl"]
  B --> C{"Data checks pass?"}
  C -- no --> X["Stop and report"]
  C -- yes --> D["Shares and indicators"]
  D --> E["Region groups<br/>scikit-learn"]
  D --> F["Budget response<br/>and backtest"]
  D --> G[("PostgreSQL<br/>Supabase")]
  E --> G
  F --> G
  G --> H["Next.js API<br/>read only"]
  H --> I["Next.js pages"]
  I --> U["User's browser"]
```

### 2.2 Components

| Component | Technology | Responsibility | Owner |
|---|---|---|---|
| Pipeline | Python, pandas, openpyxl, scikit-learn | Reads, checks and calculates everything. Run by hand when new files arrive. | Kukuh (data), Jose (models) |
| Database | PostgreSQL on Supabase | Stores finished results | Kukuh |
| API | Next.js route handlers | Returns stored results. Read only. | Jose |
| Web pages | Next.js and React on Vercel | Shows charts and tables | Abel, with Jose (pages 5, 6) and Kukuh (page 4) |

### 2.3 Rules for the whole system

- **Indicators for single regions are calculated only in the pipeline.** The API reads them. For a filtered set of regions, it only adds up stored rupiah and applies the formulas in 4.1–4.6.
- **The simulation is calculated in the browser** (section 4.8), so the slider reacts immediately. The progress report said the web app only reads results, but a slider cannot work that way without storing every possible position.
- The website has no login and changes no data.

### 2.4 Assumptions

- The DJPK files stay the only budget source.
- Free plans of Vercel and Supabase are enough. The main table has 98,136 rows.
- Users have a current version of Chrome, Edge, Firefox or Safari.

## 3. Data requirements

### 3.1 Source files

There are two files per year: **Belanja Fungsi** (spending by function and type) and **APBD Ringkas** (budget summary). Use the wide sheets below, which have one consistent shape.

| Year | Function sheet | Printed | Summary sheet | Printed | Regions |
|---|---|---|---|---|---|
| 2022 | `Sheet3` | 22 Aug 2022 | `APBD 2022_FINAL` | 9 Jun 2022 | 542 |
| 2023 | `Fungsi_Kepmen050` | 12 May 2023 | `Sheet2` | 12 May 2023 | 546 |
| 2024 | `Fungsi Kepmen` | 4 Jul 2024 | `Sheet2` | 4 Jul 2024 | 546 |
| 2025 | `Fungsi Kepmen` | 18 Sep 2025 | `Tabel` | 28 May 2025 | 546 |
| 2026 | `Fungsi Kepmen` | 6 Aug 2026 | `Tabel` | 6 Aug 2026 | 546 |

The 546 regions are 38 provinces, 415 kabupaten and 93 kota. In 2022 there were 34 provinces.

### 3.2 Known traps in the files

Each of these was found in the actual data and needs a test.

| # | Trap | Required handling |
|---|---|---|
| T1 | Header rows sit at different positions | Find the header by its text (`Kodepemda`, `Kode Pemda` or `Akun`), not by row number |
| T2 | 2022 uses 3-digit accounts (`511`), later years use 4 digits (`5101`) | Convert `511` to `5101`, and so on |
| T3 | Function names differ (`5. Lingkungan Hidup`, `05. Perlindungan Lingkungan Hidup`) and so does letter case | Match on the leading number, never on the name |
| T4 | 2023 account labels start with spaces | Trim before reading the number |
| T5 | **The same code means different things.** In the function file `53` is Belanja Modal and `54` is Belanja Lainnya. In the summary `52` is Belanja Modal and `54` is Belanja Transfer. | Keep the two code lists separate |
| T6 | 26 Papua regions have new codes from 2023 | Apply the mapping in 3.3 |
| T7 | Five regions change spelling (for example Kab. Toba Samosir → Kab. Toba) | Use the 2026 name everywhere |
| T8 | Empty cells | Treat as zero. Totals match the summary when this is done. |
| T9 | The 2025 summary sheet has a `Grand Total` column | Keep only columns whose code looks like `NN.NN` |
| T10 | The 2025 row-level sheet has two rows for Jawa Tengah, Ekonomi, Barang dan Jasa | If that sheet is ever used, add the rows together. Do not remove one as a duplicate. |
| T11 | Some amounts have decimals (2,473 cells in 2026) | Store with two decimals, not as whole numbers |

### 3.3 Region code mapping

Old codes apply to 2022 only. The new code is the region's permanent ID.

| New province | Old → new |
|---|---|
| 35 Papua Selatan | 26.04→35.01, 26.16→35.02, 26.17→35.03, 26.18→35.04 |
| 36 Papua Tengah | 26.05→36.01, 26.06→36.02, 26.07→36.03, 26.08→36.04, 26.26→36.05, 26.27→36.06, 26.28→36.07, 26.29→36.08 |
| 37 Papua Pegunungan | 26.03→37.01, 26.13→37.02, 26.14→37.03, 26.15→37.04, 26.22→37.05, 26.23→37.06, 26.24→37.07, 26.25→37.08 |
| 38 Papua Barat Daya | 32.03→38.01, 32.04→38.02, 32.05→38.03, 32.06→38.04, 32.10→38.05, 32.11→38.06 |

The provinces 35.00, 36.00, 37.00 and 38.00 have no 2022 data, so their first comparison is 2024. The parent provinces Papua (26.00) and Papua Barat (32.00) have 64% and 19% smaller budgets in 2023, after they were split.

### 3.4 Pipeline requirements

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| DR-01 | One command must rebuild all outputs from `data/raw/` with no manual step. | P0 | Kukuh |
| DR-02 | The pipeline must produce one clean table with year, region, region type, province, function, spending type and amount. | P0 | Kukuh |
| DR-03 | It must handle every trap in 3.2. | P0 | Kukuh |
| DR-04 | It must stop, name the file and label, and load nothing when it meets an unknown function, account or region code. | P0 | Kukuh |
| DR-05 | For every region and year, the sum over functions must equal account `5` in the summary within Rp10,000, or the run stops. The largest difference today is Rp1,252. | P0 | Kukuh |
| DR-06 | Payroll in the function file must be compared with account `5101`. Differences above 1% are listed as warnings and do not stop the run. Today there is one: Kota Dumai, 2025. | P0 | Kukuh |
| DR-07 | It must check for 542 regions in 2022, 546 in later years, 36 values per region and year, and no repeated keys. | P0 | Kukuh |
| DR-08 | It must record each source file's name, print date and checksum. | P0 | Kukuh |
| DR-09 | Loading must replace all tables in one transaction, so users never see a half-loaded state. | P0 | Kukuh |
| DR-10 | The same input must always give the same output. Random steps use a fixed seed. | P0 | Kukuh, Jose |
| DR-11 | Raw files must never be edited. | P0 | All |

## 4. Calculation rules

All results are stored at full precision and rounded only for display.

**Symbols:** *V* is an amount in rupiah, *f* a function, *r* a region, *t* a year.

### 4.1 Share (porsi belanja)

`share(f) = V(f) ÷ sum of V over all 9 functions × 100`

For a group of regions, such as a province or the whole country, **add the rupiah first and then divide**. Do not average the regions' shares.

### 4.2 Share without payroll (porsi tanpa gaji)

The same formula, with type `51. Belanja Pegawai` removed from **both** the function and the total. The nine shares still add up to 100%.

### 4.3 Share change (perubahan porsi)

`change(f, t) = share(f, t) − share(f, t−1)`, in pp.

### 4.4 Shift index (indeks pergeseran)

`index(t) = ½ × sum of |change(f, t)| over 9 functions`

0 means nothing moved. 10 means that 10% of the budget moved between functions. It is stored with and without payroll.

### 4.5 Comparability rule

- Every change from **2022 to 2023** is stored with `comparable = false`.
- Those changes are shown as hatched cells with the text "tidak sebanding".
- They are left out of rankings, driver lists, colour-scale limits and the simulation.

Reason: the median index was 10.51 in 2023, against 5.30, 4.60 and 5.99 in the following years, and 88% of regions moved in the same direction on Pelayanan Umum.

### 4.6 Regional indicators

| Indicator | Formula |
|---|---|
| Payroll share (porsi gaji) | Summary accounts `5101 ÷ 5 × 100` |
| Self-reliance (kemandirian) | Summary accounts `41 ÷ 4 × 100` |
| Peer median (nilai tengah daerah sejenis) | Median share per function over regions of the same type (Provinsi, Kabupaten or Kota) in the same year. Medians do not add up to 100%, and the chart note must say so. |
| Driver contribution (daerah penyebab) | `(V(r,f,t) ÷ total(t) − V(r,f,t−1) ÷ total(t−1)) × 100`, in pp. Total means all spending of all regions in the current filter. Contributions add up exactly to the change in the clicked cell. |

Account `42` includes transfers between regions (`4202`) as well as central transfers (`4201`). Label it "pendapatan transfer", not "dana dari pusat".

### 4.7 Region groups (kelompok daerah)

**Kab/kota:** k-means on 2026 data.

- Inputs: nine shares without payroll plus self-reliance, each standardised.
- Settings: 3 groups, 10 starts, fixed seed 42.
- Names are assigned from each group's profile, not from its number, because numbers can swap between runs.

| Prototype result | Regions | Self-reliance | Main feature (shares without payroll) |
|---|---|---|---|
| Group A | 321 | 14.6% | High Pelayanan Umum (45.8%) and Kesehatan (24.4%) |
| Group B | 93 | 12.9% | High Ekonomi (22.7%) and Perumahan (5.6%) |
| Group C | 94 | 41.0% | High self-reliance, highest Pendidikan (15.8%) |

Stability was high: different random starts agreed strongly (adjusted Rand index 0.96, where 1 is identical). Separation was weak (silhouette 0.25), so the page must describe groups as "pola yang mirip", not as fixed categories.

**Provinces:** three levels of 2026 self-reliance, as equal in size as possible: "rendah", "sedang" and "tinggi". Current limits are about 42.8% and 55.8%. Clustering is not used, because agreement between random starts was only 0.27–0.38 for 2 to 4 groups.

### 4.8 Simulation 2027

**Step 1, in the pipeline: estimate the response.** For each region type (provinces, kab/kota) and each function, fit a straight line by least squares across all regions:

`ln-change of function budget = a + b × ln-change of total budget`

- Data: changes into 2024, 2025 and 2026. The change into 2023 is excluded.
- Leave out pairs where either year is zero.
- Limit function changes to ±1.5 and total changes to ±0.7, so a few extreme regions do not decide the result.
- `b` is the response: roughly, the percentage change of a function when the total changes by 1%. `a` is not used in the simulation.

| Response `b` (prototype) | Pel. Umum | Ketertiban | Ekonomi | Lingk. Hidup | Perumahan | Kesehatan | Pariwisata | Pendidikan | Perl. Sosial |
|---|---|---|---|---|---|---|---|---|---|
| Kab/kota | 0.87 | 0.89 | 1.98 | 1.26 | 1.28 | 0.97 | 1.35 | 0.63 | 1.04 |
| Provinces | 1.06 | 0.85 | 1.35 | 0.99 | 1.21 | 0.43 | 0.88 | 0.87 | 0.41 |

A value above 1 means the function tends to be cut harder than the total. For kab/kota, Ekonomi is cut about twice as hard, while Pendidikan is relatively protected.

**Step 2, in the browser: apply the scenario.** For a chosen total change `g`, from −0.30 to +0.20:

1. `raw(f) = share2026(f) × (1 + g)^b(f)`
2. `share2027(f) = raw(f) ÷ sum of raw × 100`, so shares always add up to 100%
3. `rupiah2027(f) = share2027(f) ÷ 100 × total2026 × (1 + g)`

**Scope:** one region uses its own shares and its type's response. A group uses the group's summed budget. "Seluruh daerah" runs provinces and kab/kota separately and then adds the rupiah.

**Step 3: error range.** Show each 2027 share ± the value below, limited to 0–100%. When the method predicted 2026 from earlier years, 80% of regions had an error within this range. It describes single regions. For a group or the whole country, label it "rentang untuk satu daerah".

| Range (± pp) | Pel. Umum | Ketertiban | Ekonomi | Lingk. Hidup | Perumahan | Kesehatan | Pariwisata | Pendidikan | Perl. Sosial |
|---|---|---|---|---|---|---|---|---|---|
| Kab/kota | 4.4 | 0.5 | 4.1 | 0.7 | 1.4 | 3.7 | 0.2 | 4.0 | 0.3 |
| Provinces | 7.5 | 0.4 | 8.4 | 0.9 | 1.1 | 2.1 | 0.2 | 3.7 | 0.4 |

**Release rule.** The model may be shown only if its average error beats "shares stay the same" in both backtest years and both region types. The prototype passes by a small margin:

| Average error (pp) | No change | Our method | Fitted per region |
|---|---|---|---|
| Kab/kota 2025 | 1.117 | **1.092** | Not possible (one earlier change) |
| Kab/kota 2026 | 1.496 | **1.385** | 5.15 |
| Provinces 2025 | 1.630 | **1.568** | Not possible (one earlier change) |
| Provinces 2026 | 1.674 | **1.639** | 4.98 |

Each backtest fits the line using only changes before the tested year. The tested year's actual total is used as `g`, so this measures how well the split is predicted, not the total.

If the rule fails after a data update, the page must use `b = 1` for every function, which keeps shares constant, and say so.

## 5. Functional requirements

### 5.1 Shared behaviour

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-GEN-01 | Every page must offer the same navigation to all pages. | P0 | Abel |
| FR-GEN-02 | Pages 1 and 2 must offer filters for year, region type (Semua, Provinsi, Kabupaten, Kota), province and function. Choosing a province includes the provincial government and its kab/kota. | P0 | Abel |
| FR-GEN-03 | A "Dengan gaji / Tanpa gaji" switch must be available on pages 1–4 and keep its setting when the user changes page. Page 5 always groups without payroll, and page 6 always includes it. Both pages must say so. | P0 | Abel |
| FR-GEN-04 | All filter choices must be stored in the page address, so a copied link opens the same view. | P0 | Abel |
| FR-GEN-05 | Numbers must use Indonesian format (Rp1.249,3 triliun; 30,2%). Changes must show a sign and "poin". | P0 | Abel |
| FR-GEN-06 | Every page must show the source, the print date of the data and the note "Anggaran, bukan realisasi". | P0 | Abel |
| FR-GEN-07 | Loading, empty and error states must have a clear message. Errors must offer "Coba lagi". | P0 | Abel |
| FR-GEN-08 | Each of the nine functions must keep the same colour on every page. | P0 | Abel |

### 5.2 Page 1: Ringkasan & Tren

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-RNG-01 | Show four cards for the current filter: total spending, number of regions, function with the largest share, and function with the largest gain since last year. For 2022 and 2023 the last card shows "tidak sebanding" or "belum ada data pembanding". | P0 | Abel |
| FR-RNG-02 | Show stacked bars of the nine shares for each year, 2022–2026. | P0 | Abel |
| FR-RNG-03 | Show a trend line for the selected function. | P0 | Abel |
| FR-RNG-04 | Mark the break between 2022 and 2023 in both charts with a short explanation. | P0 | Abel |
| FR-RNG-05 | When Pelayanan Umum is the largest function, show how much of it is Belanja Lainnya. | P0 | Abel |
| FR-RNG-06 | When totals combine several regions, show the note about double-counted transfers between regions. | P0 | Abel |

### 5.3 Page 2: Deteksi Pergeseran

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-PRG-01 | Show a heatmap with functions as rows and years as columns. Blue means down, yellow means up, and near-white means no change. Each cell also shows its number. | P0 | Abel |
| FR-PRG-02 | Show 2023 cells as hatched with "tidak sebanding". | P0 | Abel |
| FR-PRG-03 | Clicking a cell must list the 10 regions that pushed the share up most and the 10 that pushed it down most, using driver contribution (4.6). | P0 | Abel |
| FR-PRG-04 | Show bars of the rupiah change per function, split into payroll and non-payroll. | P0 | Abel |
| FR-PRG-05 | List the 10 regions with the highest shift index for the chosen year, 2024–2026. Each name opens its profile. | P0 | Abel |

### 5.4 Page 3: Profil Daerah

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-PRO-01 | Search by name must ignore capital letters, show matches from the second letter, and show the province so similar names can be told apart. | P0 | Abel |
| FR-PRO-02 | Show cards for total spending, payroll share, self-reliance and region group. | P0 | Abel |
| FR-PRO-03 | Show the nine shares for each available year. | P0 | Abel |
| FR-PRO-04 | Compare the region with its peer median for the chosen year. | P0 | Abel |
| FR-PRO-05 | Show a table by function and spending type, in rupiah and share. | P0 | Abel |
| FR-PRO-06 | Download the region's data for all years as CSV. | P0 | Abel |
| FR-PRO-07 | Provide links to compare and to simulate this region. | P0 | Abel |
| FR-PRO-08 | For the four new Papua provinces, say "Data mulai 2023". For the two parent provinces, explain the split. | P0 | Abel |
| FR-PRO-09 | Show a note that self-reliance before and after 2025 is affected by the opsen rule. | P0 | Abel |
| FR-PRO-10 | Show a 30% reference line on payroll share, with a note that this is not a compliance check. Needs decision D6 in the PRD. | P2 | Abel |

### 5.5 Page 4: Perbandingan Daerah

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-BND-01 | Let the user add and remove regions. The comparison appears from 2 regions and allows at most 4. | P1 | Kukuh |
| FR-BND-02 | Show grouped bars per function, with a switch between rupiah and share. Share is the default. | P1 | Kukuh |
| FR-BND-03 | Show a table of share differences against the first region chosen. | P1 | Kukuh |
| FR-BND-04 | Show a notice when the chosen regions are of different types. | P1 | Kukuh |

### 5.6 Page 5: Kelompok Daerah

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-KLP-01 | Show a scatter plot of self-reliance against the non-payroll share of total spending, coloured by group, with separate views for provinces and kab/kota. | P1 | Jose |
| FR-KLP-02 | Show each group's average shares and self-reliance. | P1 | Jose |
| FR-KLP-03 | Show a searchable member table. | P1 | Jose |
| FR-KLP-04 | Clicking a point or name must open the region's profile. | P1 | Jose |

### 5.7 Page 6: Simulasi 2027

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-SIM-01 | Offer the scopes all regions, one group, or one region. | P0 | Jose |
| FR-SIM-02 | Offer a slider from −30% to +20% in steps of 1, starting at 0%, plus a number field for exact entry. | P0 | Jose |
| FR-SIM-03 | Compare 2026 and 2027 shares per function, with the error range from 4.8. | P0 | Jose |
| FR-SIM-04 | Show a table with 2026 rupiah, 2027 rupiah and the difference, next to the result if shares did not change. | P0 | Jose |
| FR-SIM-05 | Title the page "Skenario 2027" and always show: "Skenario berdasarkan pola 2024–2026, bukan prediksi." | P0 | Jose |
| FR-SIM-06 | At 0%, the 2027 shares must equal the 2026 shares. | P0 | Jose |
| FR-SIM-07 | Download the result as CSV, including the scenario percentage. | P1 | Jose |

### 5.8 Methodology page

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| FR-MET-01 | Explain every indicator in plain Indonesian with one worked example. | P0 | Kukuh |
| FR-MET-02 | List sources and print dates, and state that the budget stage is unknown. | P0 | Kukuh |
| FR-MET-03 | Explain the 2022 break, Pelayanan Umum, the opsen change and double counting. | P0 | Kukuh |
| FR-MET-04 | Show the simulation backtest table and its limits. | P0 | Jose |

## 6. Database

```mermaid
erDiagram
  region ||--o{ budget : has
  function ||--o{ budget : classifies
  region ||--o{ region_summary : has
  region ||--o{ share : has
  function ||--o{ share : classifies
  region ||--o| region_group : belongs_to
  function ||--o{ budget_response : has
```

| Table | Key | Main columns | Rows |
|---|---|---|---|
| `region` | `code` | name, type (provinsi, kabupaten, kota), province_code, first_year | 546 |
| `region_code_alias` | `old_code` | new_code | 26 |
| `function` | `code` (1, 3, 4, 5, 6, 7, 8, 10, 11) | name | 9 |
| `budget` | year, region, function, spending type | amount | 98,136 |
| `region_summary` | year, region | revenue, own_revenue, transfer_revenue, spending, payroll, capital, payroll_share, self_reliance, shift_index, shift_index_nonpayroll, comparable | 2,726 |
| `share` | year, region, function | share, share_nonpayroll, change, change_nonpayroll | 24,534 |
| `region_group` | region | group_key, group_name | 546 |
| `budget_response` | region type, function | b, error_range | 18 |
| `dataset_meta` | year, file type | file name, print date, checksum, loaded_at | 10 |

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| DB-01 | Amounts must use `numeric(20,2)`. | P0 | Kukuh |
| DB-02 | Region codes must be stored as text, because `01.00` is not a number. | P0 | Kukuh |
| DB-03 | Foreign keys must link every region and function code. | P0 | Kukuh |
| DB-04 | Row-level security must be on for every table, with read access only for the public role. | P0 | Kukuh |
| DB-05 | The table definitions must be kept in the repository. | P0 | Kukuh |
| DB-06 | Changes must be null, not zero, when there is no previous year. | P0 | Kukuh |

## 7. API

All endpoints are `GET`, return JSON unless marked CSV, and use the region code as ID. `payroll=include|exclude` defaults to `include`.

| Endpoint | Parameters | Returns | Used by |
|---|---|---|---|
| `/api/meta` | none | Years, functions, provinces, print dates | All pages |
| `/api/regions` | `q`, `type`, `province` | Matching regions with code, name, type, province | Search |
| `/api/overview` | `type`, `province`, `payroll` | Totals, region count and shares per year, and the Belanja Lainnya part of Pelayanan Umum | Page 1 |
| `/api/shifts` | `type`, `province`, `payroll` | Changes per function and year, and payroll against non-payroll rupiah change | Page 2 |
| `/api/shifts/drivers` | `year`, `function`, plus the filters above | 10 regions up and 10 down, with contribution | Page 2 |
| `/api/shifts/ranking` | `year`, `limit` (default 10, maximum 50), plus the filters above | Regions by shift index | Page 2 |
| `/api/regions/{code}` | `payroll` | Indicators, shares, spending types, peer medians, group | Pages 3, 4 |
| `/api/regions/{code}/csv` | none | CSV of all years | Page 3 |
| `/api/groups` | `scope=province\|kabkota` | Group profiles, members and plot values | Page 5 |
| `/api/simulation` | `scope=all\|group\|region`, `id` | 2026 base amounts per region type, response `b`, error range | Page 6 |

Page 4 calls `/api/regions/{code}` once per region.

| ID | Requirement | Priority | Owner |
|---|---|---|---|
| API-01 | Every parameter must be checked against allowed values. Invalid input returns status 400. | P0 | Jose |
| API-02 | An unknown region returns status 404. Unexpected failures return 500 without internal details. | P0 | Jose |
| API-03 | Errors must have the form `{"error": {"code": "INVALID_YEAR", "message": "Tahun harus 2022–2026."}}`. | P0 | Jose |
| API-04 | Database queries must use parameters, never joined text. | P0 | Jose |
| API-05 | Responses must be cached, because data changes only after a pipeline run. A new load must refresh the cache. | P0 | Jose |
| API-06 | Drivers and rankings for 2022 and 2023 must return status 400 with the code `NOT_COMPARABLE`. | P0 | Jose |
| API-07 | CSV files must be UTF-8 with a header row, full rupiah values and columns for year, code, name, function, spending type, amount and share. | P0 | Jose |

**Example:** `GET /api/simulation?scope=region&id=01.01`

```json
{
  "scope": "region",
  "name": "Kab. Aceh Barat",
  "parts": [
    {
      "regionType": "kabkota",
      "total2026": 1381511332957,
      "functions": [
        { "code": 4, "name": "Ekonomi", "share2026": 12.55, "b": 1.98, "errorRange": 4.1 }
      ]
    }
  ]
}
```

The example shows one of nine functions and rounds its values. The real response uses full precision.

## 8. Quality requirements

| ID | Area | Requirement | Owner |
|---|---|---|---|
| NFR-01 | Speed | Main content appears within 2.5 seconds in a Lighthouse mobile run on pages 1–3. | Abel |
| NFR-02 | Speed | 95% of cached API responses finish within 500 ms. | Jose |
| NFR-03 | Speed | The simulation chart updates within 100 ms of moving the slider. | Jose |
| NFR-04 | Speed | The full pipeline, without upload, runs in under 2 minutes on a team laptop. | Kukuh |
| NFR-05 | Accessibility | The site meets WCAG 2.2 level AA: full keyboard use, visible focus, sufficient contrast. | Abel |
| NFR-06 | Accessibility | Colour is never the only signal. Every chart has a table view or text values. | Abel |
| NFR-07 | Devices | Everything works at widths from 360 px to 1440 px. Wide tables scroll inside their own area. | Abel |
| NFR-08 | Security | The database write key is used only by the pipeline and never reaches the browser or the repository. | Jose |
| NFR-09 | Security | Only HTTPS is used, and no personal data is collected. | Jose |
| NFR-10 | Reliability | Pages 1–3 still open from cache when the database is unavailable. A region nobody has opened since the last load may show the error message instead. | Jose |
| NFR-11 | Reliability | An automatic request reaches the database every day, because free Supabase projects can pause after a week of low activity. | Jose |
| NFR-12 | Maintainability | Adding a new year needs two new files and one configuration entry, unless DJPK changes its labels. | Kukuh |
| NFR-13 | Maintainability | Calculation rules in section 4 are covered by automatic tests that run on every pull request. | Kukuh, Jose |

## 9. Testing

### 9.1 Reference values

These were calculated from the raw files on 19 December 2026. The pipeline must reproduce them to the decimals shown.

| ID | Check | Expected |
|---|---|---|
| TC-01 | Regions with five years after mapping codes | 542 of 546 (516 without mapping) |
| TC-02 | Total spending 2022, 2023, 2024, 2025, 2026 | Rp1,200.9 / 1,278.1 / 1,382.3 / 1,400.0 / 1,249.3 T |
| TC-03 | Largest gap between function totals and summary | Rp1,252 |
| TC-04 | Kab. Aceh Barat (01.01) 2026 total spending | Rp1,381,511,332,957 |
| TC-05 | Kab. Aceh Barat 2026 self-reliance and payroll share | 14.93% and 46.86% |
| TC-06 | Kab. Aceh Barat 2026 shift index, with and without payroll | 4.53 and 5.96 |
| TC-07 | Median shift index 2023, 2024, 2025, 2026 | 10.51 / 5.30 / 4.60 / 5.99 |
| TC-08 | Top 3 shift index in 2026 | Kab. Pulau Taliabu 22.85, Kab. Nias Utara 22.01, Kab. Konawe Kepulauan 21.50 |
| TC-09 | Regions with a smaller budget in 2026 than in 2025 | 502 |
| TC-10 | National change in Pendidikan share 2025→2026, and the sum of its driver contributions | Both +1.49 pp |

Share reference, 2026 (%):

| ID | Scope | Pel. Umum | Ketertiban | Ekonomi | Lingk. Hidup | Perumahan | Kesehatan | Pariwisata | Pendidikan | Perl. Sosial |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-11 | National | 30.20 | 1.45 | 14.18 | 2.26 | 2.95 | 18.20 | 0.33 | 29.41 | 1.02 |
| TC-12 | Aceh Barat | 33.01 | 1.60 | 12.55 | 1.29 | 2.80 | 21.24 | 0.04 | 26.72 | 0.75 |
| TC-13 | Aceh Barat without payroll | 48.72 | 2.00 | 16.76 | 1.70 | 3.98 | 16.30 | 0.08 | 9.83 | 0.64 |
| TC-14 | Aceh Barat, scenario −10% (±0.05) | 33.37 | 1.62 | 11.29 | 1.25 | 2.71 | 21.25 | 0.04 | 27.72 | 0.75 |

### 9.2 Behaviour tests

| ID | Test | Expected | Owner |
|---|---|---|---|
| TC-20 | Run the pipeline on a file with an unknown function code | Stops, names the file and label, database unchanged | Kukuh |
| TC-21 | Change one amount in a test copy by Rp1 million | The total check fails | Kukuh |
| TC-22 | Run the pipeline twice | Identical output, apart from the load time | Kukuh |
| TC-23 | Call the API with a year of 2030, an unknown code and SQL text in `q` | 400, 404, and no error or extra data | Jose |
| TC-24 | Move the slider to −30%, 0% and +20% | Shares add up to 100%, and 0% equals 2026 | Jose |
| TC-25 | Run the backtest | Release rule in 4.8 reported as pass or fail | Jose |
| TC-26 | Copy a filtered link into a private window | Same view opens | Abel |
| TC-27 | Click a 2023 heatmap cell | Explanation shown, no driver list | Abel |
| TC-28 | Open Provinsi Papua Selatan | "Data mulai 2023", no 2022 values, no errors | Abel |
| TC-29 | Use pages 1–3 with only a keyboard, and at 360 px width | Every function reachable, no sideways page scroll | Abel |
| TC-30 | Switch off the database connection | Pages 1–3 open from cache, others show the error message | Jose |

### 9.3 User test

Five people outside the team, with at least one from each user group in the PRD if possible. Abel leads. Tasks:

1. Find the payroll share of a given region.
2. Name the function whose share grew most in that region in 2026.
3. Find which region pushed the national Pendidikan share up most in 2026. (Answer: Provinsi DKI Jakarta.)
4. Simulate a 10% cut for the region and explain in your own words what the result means.

Record success, time and the SUS form. Targets are in the PRD, section 8.

### 9.4 Ready for release

- All P0 requirements work on real data at the public address.
- TC-01 to TC-14 and TC-20 to TC-30 pass.
- No known error shows a wrong number.
- The methodology page is complete.

## 10. Traceability

| Goal (PRD) | Requirements | Tests | Lead |
|---|---|---|---|
| G1 Comparable shares | DR-01–DR-11, 4.1–4.2, FR-RNG, FR-BND, FR-KLP | TC-01–TC-05, TC-11–TC-13, TC-20–TC-22 | Kukuh |
| G2 Detect shifts | 4.3–4.6, FR-PRG | TC-06–TC-10, TC-27 | Kukuh (numbers), Abel (page) |
| G3 Understand one region | FR-PRO, FR-GEN | TC-26, TC-28, TC-29, user tasks 1–2 | Abel |
| G4 Explore 2027 | 4.8, FR-SIM | TC-14, TC-24, TC-25, user task 4 | Jose |
| G5 Traceable figures | DR-05, DR-08, FR-GEN-06, FR-PRO-06, FR-MET, API-07 | TC-03, TC-21 | Kukuh |

## 11. Limits to state in the final report

1. The data shows budgets, not what was actually spent.
2. Print dates differ between years, and the files do not say whether a budget is original or revised.
3. The reason for the 2022→2023 break is our interpretation and still needs confirmation.
4. Three usable yearly changes are enough to describe average behaviour, but not a single region's behaviour.
5. The simulation improves on "no change" by only 2–7%. Its value is in showing which functions tend to be protected.
6. The simulation assumes 2027 decisions follow the 2024–2026 pattern. New rules or earmarked funds can break that.
7. Shares show how money is divided, not whether services improved.
