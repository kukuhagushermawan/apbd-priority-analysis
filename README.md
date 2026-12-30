# Dashboard Prioritas Belanja Daerah

Dashboard untuk melihat ke bidang mana Anggaran Pendapatan dan Belanja Daerah (APBD) 546 pemerintah daerah di Indonesia
dialokasikan pada 2022–2026. Pengguna dapat melihat komposisi dan tren porsi belanja, mendeteksi pergeseran prioritas,
membuka profil satu daerah, membandingkan beberapa daerah, melihat kelompok daerah yang polanya mirip, dan mencoba
skenario anggaran 2027. Semua angka adalah anggaran, bukan realisasi.

**Situs:** https://apbd-priority-analysis.vercel.app

Proyek capstone, Universitas Gadjah Mada. Kebutuhan bisnis ada di
[BRD](docs/BRD_Dashboard_Prioritas_Belanja_Daerah_v1.0.pdf) dan spesifikasi perangkat lunaknya di
[SRS](docs/SRS_Dashboard_Prioritas_Belanja_Daerah_v1.0.pdf).

## Daftar isi

- [Menjalankan](#menjalankan)
- [Halaman web](#halaman-web)
- [Cara kerja](#cara-kerja)
- [Data](#data)
- [API](#api)
- [Struktur folder](#struktur-folder)
- [Uji](#uji)
- [Sumber data](#sumber-data)
- [Tim](#tim)

## Menjalankan

Butuh Python 3.14 dan Node.js 22.18 atau lebih baru.

```bash
# 1. Olah data (hanya bila berkas di data/raw berubah)
python -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python src/build.py        # menulis web/data/apbd.json

# 2. Jalankan web
cd web
npm ci
npm run dev                          # http://localhost:3000
```

Di Windows, ganti `.venv/bin/` dengan `.venv\Scripts\`. Hasil olahan `web/data/apbd.json` sudah ada di repositori,
jadi langkah 1 boleh dilewati bila hanya ingin menjalankan web. Situs tidak memiliki login, tidak menyimpan data
pengguna, dan tidak membutuhkan kunci rahasia.

## Halaman web

Setiap halaman punya judul, satu kalimat penjelasan, filter berlabel, dan tombol *Salin tautan*. Semua pilihan
pengguna disimpan di alamat halaman, sehingga tautan yang dibagikan membuka tampilan yang sama. Kotak pencarian di
bagian atas langsung membuka profil daerah yang dicari.

| Halaman | Alamat | Isi |
|---|---|---|
| Ringkasan & Tren | `/` | Filter tahun, jenis daerah, provinsi, dan bidang; empat indikator utama; grafik komposisi belanja sembilan bidang; tren porsi bidang terpilih dibanding Pelayanan Umum; bidang yang porsinya naik, turun, dan relatif tetap sejak 2023; prioritas utama setiap daerah, peringkat daerah per bidang, dan daerah dengan porsi tertinggi di setiap bidang; catatan interpretasi data |
| Deteksi Pergeseran | `/pergeseran` | Matriks perubahan porsi per bidang dan tahun; daerah yang paling menaikkan dan menurunkan porsi; perubahan nominal per bidang; sepuluh daerah dengan indeks pergeseran tertinggi |
| Profil Daerah | `/profil/[kode]` | Total belanja, porsi belanja pegawai, kemandirian keuangan, dan kelompok daerah; komposisi lima tahun; perbandingan dengan nilai tengah daerah sejenis; belanja per bidang dan jenis belanja; unduhan CSV |
| Perbandingan | `/perbandingan` | Dua sampai empat daerah pada tahun yang sama, dalam porsi atau rupiah, beserta tabel selisih porsi terhadap daerah pertama |
| Kelompok Daerah | `/kelompok` | Peta kemiripan pola anggaran (sebaran kemandirian untuk provinsi), profil rata-rata tiap kelompok, dan daftar anggota |
| Simulasi 2027 | `/simulasi` | Penggeser perubahan total belanja −30% sampai +20% untuk seluruh daerah, satu kelompok, atau satu daerah; porsi 2026 dan skenario 2027; nominal per bidang; metode dan keterbatasannya |
| Metodologi | `/metodologi` | Catatan interpretasi data, definisi dan rumus indikator dengan contoh hitungan, sumber dan validasi data, serta struktur berkas CSV |

Hampir semua halaman bisa menampilkan porsi dengan atau tanpa gaji (belanja pegawai). Perubahan 2022→2023 selalu
ditandai *tidak sebanding* karena klasifikasi bidang berubah mulai 2023, dan hasil simulasi selalu diberi label
*skenario, bukan prediksi*.

## Cara kerja

```
10 berkas Excel (data/raw) -> baca dan seragamkan (src/apbd_data.py) -> pemeriksaan
      -> respons anggaran, backtest, kelompok daerah (src/build.py) -> web/data/apbd.json
      -> API Next.js (hanya membaca) dan halaman Next.js -> browser pengguna
```

Bila satu pemeriksaan gagal, proses berhenti dan menyebut nama berkas serta masalahnya. Berkas hasil hanya diganti
setelah proses selesai, sehingga tidak pernah setengah jadi.

| Indikator | Rumus |
|---|---|
| Porsi belanja | Anggaran satu bidang ÷ total belanja daerah × 100. Untuk gabungan daerah, rupiah dijumlahkan dulu, baru dibagi |
| Porsi tanpa gaji | Sama seperti porsi belanja, tetapi belanja pegawai dikeluarkan dari bidang dan total |
| Prioritas utama | Bidang dengan porsi terbesar di suatu daerah |
| Perubahan porsi | Porsi tahun ini − porsi tahun lalu, dalam poin persentase |
| Indeks pergeseran | Setengah dari jumlah nilai mutlak perubahan porsi sembilan bidang; kira-kira persen anggaran yang berpindah antarbidang |
| Kemandirian keuangan | Pendapatan asli daerah ÷ total pendapatan daerah × 100 |
| Daerah penyebab | Sumbangan tiap daerah terhadap perubahan porsi satu bidang; jumlah semua sumbangan sama dengan perubahan porsinya |

**Kelompok daerah.** Kabupaten dan kota dikelompokkan dengan k-means (4 kelompok, 10 kali mulai, bilangan acak 42)
dari sembilan porsi tanpa gaji dan kemandirian keuangan 2026 yang dibakukan. Provinsi dibagi menjadi tiga tingkat
kemandirian karena k-means tidak stabil untuk 38 daerah. Kelompok menunjukkan pola anggaran yang mirip, bukan
kategori resmi.

**Jumlah kelompok (k).** Metode elbow membandingkan inersia untuk k = 1 sampai 10. Siku kurva berada di k = 3 dan k = 4
dengan jarak yang hampir sama. Dari kedua calon dipilih k = 4 karena sedikit lebih stabil saat perhitungan diulang 30 kali
(indeks Rand terkoreksi 0,96 dibanding 0,95). Silhouette k = 4 lebih rendah (0,14 dibanding 0,27), jadi batas
antarkelompok tidak tegas. Peta kemiripan di halaman Kelompok Daerah meringkas 10 ukuran menjadi dua sumbu dengan
analisis komponen utama (PCA); peta hanya untuk tampilan dan tidak mengubah hasil pengelompokan.

**Simulasi 2027.** Dari perubahan anggaran 2024–2026 dihitung respons `b` tiap bidang terhadap perubahan total
belanja, terpisah untuk provinsi dan kabupaten/kota. Skenario dihitung di browser:
porsi 2027 = porsi 2026 × (1 + g)^b, lalu disesuaikan agar jumlahnya 100%. Metode ini hanya dipakai bila kesalahannya
lebih kecil daripada anggapan porsi tetap pada semua uji; bila tidak, sistem otomatis memakai porsi 2026.

Rumus lengkap ada di [SRS](docs/SRS_Dashboard_Prioritas_Belanja_Daerah_v1.0.pdf) bagian 5.3. Rumus web hanya ditulis di `web/lib/calc.ts`, dan data hanya
dibaca lewat `web/lib/data.ts`.

## Data

Ada dua berkas per tahun dari Portal Data APBD DJPK: **Belanja Fungsi** (belanja per bidang dan jenis) dan
**APBD Ringkas** (ringkasan pendapatan dan belanja).

| Tahun | Daerah | Catatan |
|---|---|---|
| 2022 | 542 | 34 provinsi; klasifikasi bidang lama |
| 2023–2026 | 546 | 38 provinsi, 415 kabupaten, 93 kota |

Pemeriksaan yang dijalankan setiap kali data diolah:

- Total sembilan bidang tiap daerah dan tahun harus cocok dengan akun belanja di ringkasan; selisih di atas Rp10.000
  menghentikan proses.
- Belanja pegawai di berkas fungsi dibandingkan dengan akun `5101`; selisih di atas 1% ditampilkan sebagai peringatan.
- Jumlah daerah, 36 nilai per daerah, dan baris ganda diperiksa.
- Nama berkas, tanggal cetak, dan sidik SHA-256 setiap sumber dicatat dan ditampilkan di halaman Metodologi.
- Untuk 2023–2026, setiap nilai juga dicocokkan dengan sheet kedua di berkas yang sama (`src/check_sources.py`).

**Perbedaan antarberkas yang ditangani.** Posisi baris judul berbeda; akun 2022 memakai tiga angka (`511`); nama
bidang dan huruf besarnya berbeda; nama akun 2023 diawali spasi; kode yang sama punya arti berbeda di berkas fungsi
dan ringkasan; 26 daerah di Papua berganti kode pada 2023; ejaan lima daerah berubah (dipakai nama 2026); kolom
`Grand Total` di ringkasan 2025 dilewati; nilai berdesimal disimpan sampai dua desimal. Rinciannya ada di
[SRS](docs/SRS_Dashboard_Prioritas_Belanja_Daerah_v1.0.pdf) bagian 5.1.

**Isi `web/data/apbd.json`.** Tahun, bidang, dan jenis belanja; daftar sumber; 546 daerah beserta nilai rupiah
sembilan bidang × empat jenis belanja dan tujuh angka ringkasan per tahun; hasil respons, backtest, dan kelompok daerah.

## API

Semua endpoint hanya membaca data. Parameter bersama: `year`, `type` (`semua`, `provinsi`, `kabupaten`, `kota`),
`province` (dua digit kode provinsi), dan `payroll` (`include` atau `exclude`).

| Endpoint | Isi |
|---|---|
| `GET /api/meta` | Tahun, bidang, jenis belanja, dan daftar provinsi |
| `GET /api/regions?q=` | Pencarian daerah menurut nama |
| `GET /api/overview` | Porsi dan total per tahun untuk Ringkasan |
| `GET /api/priorities?year=&function=` | Prioritas tiap daerah dan peringkat menurut porsi satu bidang |
| `GET /api/shifts` | Perubahan porsi per bidang dan tahun |
| `GET /api/shifts/drivers?function=` | Daerah penyebab perubahan porsi satu bidang |
| `GET /api/shifts/ranking?limit=` | Daerah dengan indeks pergeseran tertinggi |
| `GET /api/regions/{kode}` | Profil satu daerah |
| `GET /api/regions/{kode}/csv` | Data satu daerah dalam CSV |
| `GET /api/groups?scope=` | Profil kelompok `kabkota` atau `provinsi` |
| `GET /api/simulation?scope=&id=` | Data dasar simulasi untuk seluruh daerah, satu kelompok, atau satu daerah |

## Struktur folder

```
data/raw/              10 berkas Excel sumber, 2022-2026 (tidak diubah)
src/
  apbd_data.py         membaca, menyeragamkan, dan memeriksa berkas Excel
  check_sources.py     mencocokkan data dengan sheet kedua berkas 2023-2026
  build.py             respons anggaran, backtest, kelompok daerah; menulis web/data/apbd.json
tests/                 uji Python untuk pembacaan, pemeriksaan, dan hasil olahan data
web/
  data/apbd.json       hasil olahan yang dibaca situs
  lib/calc.ts          rumus porsi, pergeseran, dan simulasi
  lib/data.ts          satu-satunya pembaca data untuk web
  lib/search.ts        pencarian nama daerah
  app/api/             semua endpoint API
  app/layout.tsx       kerangka halaman: sidebar, pencarian, footer
  app/globals.css      token desain dan gaya bersama
  app/ui.tsx           komponen bersama: judul halaman, indikator, catatan, istilah
  app/icons.tsx        ikon garis
  app/shared.tsx       warna bidang, grafik, dan status memuat atau galat
  app/page.tsx         halaman Ringkasan & Tren, serta satu folder untuk tiap halaman lain
  test/                uji rumus, API, dan pencarian
docs/                  BRD dan SRS versi 1.0 (PDF)
.github/workflows/     uji otomatis setiap push dan pull request
```

Untuk menambah halaman, buat folder di `web/app/` dan tambahkan tautannya di `web/app/Nav.tsx`. Simpan pilihan
pengguna di alamat halaman dengan `setQuery` dari `web/app/url.ts`.

## Uji

```bash
.venv/bin/python -m unittest discover tests   # uji data
.venv/bin/python src/check_sources.py         # cocokkan dengan sheet kedua, cetak jumlah nilai dan selisihnya
cd web && npm test && npm run build           # uji web dan build
```

Uji Python memeriksa pemetaan kode Papua, akun gaji 2022, kolom `Grand Total`, nama terbaru, desimal, tanggal cetak,
penolakan daerah atau akun ganda dan bidang tak dikenal, kecocokan total dengan ringkasan, porsi dan indeks
pergeseran, aturan rilis model, kelompok daerah dan pemilihan jumlahnya, serta kecocokan setiap angka di `web/data/apbd.json` dengan berkas
mentah. Uji web memeriksa skenario simulasi, porsi yang selalu 100%, prioritas daerah, peringkat dan daerah penyebab, profil dan
ringkasan, penolakan masukan salah, isi CSV, format angka Indonesia, dan pencarian nama daerah.

GitHub Actions menjalankan uji Python serta uji dan build web pada setiap push ke `main` dan setiap pull request.

## Sumber data

Portal Data APBD, Direktorat Jenderal Perimbangan Keuangan (DJPK), Kementerian Keuangan Republik Indonesia:
https://djpk.kemenkeu.go.id/?p=5412. Data berupa anggaran yang ditetapkan, bukan realisasi, dan berkas sumber tidak
menyebut apakah anggaran itu APBD murni atau perubahan.

## Tim

Dosen pengampu: Faizah, S.Kom., M.Kom., Ph.D.

| Nama | NIM | Tugas |
|---|---|---|
| Kukuh Agus Hermawan | 24/533395/PA/22573 | Pengolahan dan pemeriksaan data, halaman Perbandingan dan Metodologi |
| Christiano Jose Intoro | 24/546891/PA/23217 | Model, API, halaman Kelompok Daerah dan Simulasi 2027 |
| Rafaela Anabel Purba | 24/547080/PA/23218 | Halaman Ringkasan & Tren, Deteksi Pergeseran, Profil Daerah, serta kerangka dan gaya bersama |
