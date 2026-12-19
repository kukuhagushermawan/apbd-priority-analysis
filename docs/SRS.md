# Spesifikasi Kebutuhan Perangkat Lunak (SRS)

**Produk:** Dashboard Prioritas Belanja Daerah
**Versi:** 1.1, 19 Desember 2026
**Tenggat:** Selasa, 22 Desember 2026
**Tim:** Kukuh (Data dan Metodologi), Jose (Analisis dan Backend), Abel (Frontend)
**Pasangan:** [PRD.md](PRD.md) menjelaskan masalah, pengguna, prioritas, peran, dan jadwal.

## 1. Pendahuluan

Dokumen ini menjelaskan apa yang harus dilakukan sistem dan bagaimana memeriksanya. Cakupannya adalah pengolahan data, API, dan dashboard web. Pembacanya adalah tim proyek dan dosen penilai.

**Cara membaca:**

- Setiap kebutuhan punya ID (misalnya `FR-PRO-02`), prioritas, penanggung jawab, dan status. Arti P0, P1, dan P2 sama dengan di PRD.
- ✅ berarti selesai dan sudah diuji. Kolom status yang kosong berarti belum dikerjakan.
- Teks dalam tanda kutip, misalnya "tidak sebanding", harus tampil persis seperti itu.
- *Poin* berarti selisih antara dua persentase.

## 2. Gambaran sistem

### 2.1 Arsitektur

```mermaid
flowchart LR
  A["10 berkas Excel<br/>data/raw"] --> B["Membaca dan menyeragamkan<br/>src/apbd_data.py"]
  B --> C{"Pemeriksaan lulus?"}
  C -- tidak --> X["Berhenti dan<br/>menyebut masalahnya"]
  C -- ya --> D["Respons anggaran, backtest,<br/>dan kelompok daerah<br/>src/build.py"]
  D --> E[("web/data/apbd.json")]
  E --> F["API Next.js<br/>hanya membaca"]
  E --> G["Halaman Next.js"]
  F --> G
  G --> U["Browser pengguna"]
```

### 2.2 Komponen

| Komponen | Teknologi | Tugas | Penanggung jawab |
|---|---|---|---|
| Pengolahan data | Python, pandas, openpyxl | Membaca, menyeragamkan, dan memeriksa berkas | Kukuh |
| Model | Python, scikit-learn | Respons anggaran, backtest, kelompok daerah | Jose |
| API | Next.js | Porsi, pergeseran, profil, simulasi, CSV | Jose |
| Halaman web | Next.js, React | Grafik, tabel, dan pilihan tampilan | Abel (1–3), Kukuh (4, metodologi), Jose (5, 6) |
| Publikasi | Vercel | Menyajikan situs | Jose |

### 2.3 Aturan umum

- **Rumus hanya ditulis satu kali.** Porsi, pergeseran, dan simulasi ada di `web/lib/calc.ts`. Model ada di `src/build.py`. Halaman tidak boleh menulis ulang rumus.
- **Data hanya dibaca lewat `web/lib/data.ts`.** Bila nanti pindah ke Supabase, hanya berkas itu yang diubah.
- **Simulasi dihitung di browser,** supaya hasilnya langsung berubah saat penggeser digerakkan.
- Situs tidak memiliki login, tidak menyimpan data pengguna, dan tidak mengubah data.

**Perubahan dari Laporan Progres #1:** hasil olahan disimpan sebagai satu berkas, bukan di Supabase. Alasannya ada di PRD bagian 10.

## 3. Data

### 3.1 Berkas sumber

Ada dua berkas per tahun: **Belanja Fungsi** (belanja per bidang dan jenis) dan **APBD Ringkas** (ringkasan pendapatan dan belanja).

| Tahun | Sheet fungsi | Dicetak | Sheet ringkasan | Dicetak | Daerah |
|---|---|---|---|---|---|
| 2022 | `Sheet3` | 22 Agu 2022 | `APBD 2022_FINAL` | 9 Jun 2022 | 542 |
| 2023 | `Fungsi_Kepmen050` | 12 Mei 2023 | `Sheet2` | 12 Mei 2023 | 546 |
| 2024 | `Fungsi Kepmen` | 4 Jul 2024 | `Sheet2` | 4 Jul 2024 | 546 |
| 2025 | `Fungsi Kepmen` | 18 Sep 2025 | `Tabel` | 28 Mei 2025 | 546 |
| 2026 | `Fungsi Kepmen` | 6 Agu 2026 | `Tabel` | 6 Agu 2026 | 546 |

546 daerah terdiri dari 38 provinsi, 415 kabupaten, dan 93 kota. Pada 2022 baru ada 34 provinsi.

### 3.2 Jebakan di dalam berkas

| # | Jebakan | Penanganan |
|---|---|---|
| T1 | Posisi baris judul berbeda-beda | Cari teks `Kodepemda`, `Kode Pemda`, atau `Akun` |
| T2 | Akun 2022 memakai 3 angka (`511`), tahun lain 4 angka (`5101`) | Ubah `511` menjadi `5101` |
| T3 | Nama bidang dan huruf besarnya berbeda | Cocokkan nomor di depan, bukan namanya |
| T4 | Nama akun 2023 diawali spasi | Abaikan spasi di depan |
| T5 | **Kode yang sama punya arti berbeda.** Di berkas fungsi, `53` adalah Belanja Modal. Di ringkasan, Belanja Modal adalah `52`. | Jangan mencampur kedua daftar kode |
| T6 | 26 daerah di Papua berganti kode pada 2023 | Pakai pemetaan di 3.3 |
| T7 | Ejaan lima daerah berubah, misalnya Kab. Toba Samosir menjadi Kab. Toba | Pakai nama 2026 |
| T8 | Sel kosong | Anggap nol. Totalnya terbukti cocok dengan ringkasan. |
| T9 | Ringkasan 2025 punya kolom `Grand Total` | Hanya ambil kolom dengan kode berbentuk `NN.NN` |
| T10 | Sebagian nilai punya desimal (2.473 sel pada 2026) | Simpan sampai dua desimal |

### 3.3 Pemetaan kode daerah

Kode lama hanya berlaku untuk data 2022. Kode baru menjadi ID tetap.

| Provinsi baru | Kode lama → baru |
|---|---|
| 35 Papua Selatan | 26.04→35.01, 26.16→35.02, 26.17→35.03, 26.18→35.04 |
| 36 Papua Tengah | 26.05→36.01, 26.06→36.02, 26.07→36.03, 26.08→36.04, 26.26→36.05, 26.27→36.06, 26.28→36.07, 26.29→36.08 |
| 37 Papua Pegunungan | 26.03→37.01, 26.13→37.02, 26.14→37.03, 26.15→37.04, 26.22→37.05, 26.23→37.06, 26.24→37.07, 26.25→37.08 |
| 38 Papua Barat Daya | 32.03→38.01, 32.04→38.02, 32.05→38.03, 32.06→38.04, 32.10→38.05, 32.11→38.06 |

Empat provinsi baru (35.00, 36.00, 37.00, 38.00) tidak punya data 2022. Anggaran provinsi induknya, Papua (26.00) dan Papua Barat (32.00), pada 2023 lebih kecil 64% dan 19% setelah pemekaran.

### 3.4 Kebutuhan pengolahan data

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| DR-01 | Satu perintah, `python src/build.py`, menghasilkan seluruh data dari `data/raw/`. | P0 | Kukuh | ✅ |
| DR-02 | Semua jebakan di 3.2 ditangani. | P0 | Kukuh | ✅ |
| DR-03 | Proses berhenti dan menyebut nama berkas serta labelnya bila menemukan bidang atau jenis belanja yang tidak dikenal. | P0 | Kukuh | ✅ |
| DR-04 | Total semua bidang tiap daerah dan tahun harus cocok dengan akun `5` di ringkasan. Selisih di atas Rp10.000 menghentikan proses. | P0 | Kukuh | ✅ |
| DR-05 | Gaji di berkas fungsi dibandingkan dengan akun `5101`. Selisih di atas 1% ditampilkan sebagai peringatan. Saat ini hanya ada satu: Kota Dumai, 2025. | P0 | Kukuh | ✅ |
| DR-06 | Jumlah daerah (542 pada 2022, 546 sesudahnya), 36 nilai per daerah, dan baris ganda diperiksa. | P0 | Kukuh | ✅ |
| DR-07 | Nama berkas, tanggal cetak, dan sidik SHA-256 setiap sumber dicatat. | P0 | Kukuh | ✅ |
| DR-08 | Berkas hasil hanya diganti setelah proses selesai, sehingga tidak pernah setengah jadi. | P0 | Kukuh | ✅ |
| DR-09 | Masukan yang sama selalu memberi hasil yang sama. | P0 | Jose | ✅ |
| DR-10 | Berkas mentah tidak boleh diubah. | P0 | Semua | ✅ |

### 3.5 Isi `web/data/apbd.json`

| Bagian | Isi |
|---|---|
| `years`, `functions`, `types` | Lima tahun, sembilan bidang, empat jenis belanja |
| `sources` | Tahun, nama berkas, tanggal cetak, dan sidik tiap sumber |
| `regions` | 546 daerah: kode, nama, provinsi, jenis, kelompok, dan data tiap tahun |
| `regions[].years[tahun].b` | Nilai rupiah sembilan bidang × empat jenis: pegawai, barang dan jasa, modal, lainnya |
| `regions[].years[tahun].s` | Pendapatan, pendapatan asli, pendapatan transfer, belanja, gaji, belanja modal, pendapatan transfer antardaerah (akun `4202`) |
| `response`, `backtest`, `modelPassed` | Hasil model di bagian 4.8 |
| `groupNames` | Nama kelompok daerah |

## 4. Rumus

Semua hasil dihitung dengan ketelitian penuh dan hanya dibulatkan saat ditampilkan.

### 4.1 Porsi belanja

`porsi = belanja bidang ÷ total belanja sembilan bidang × 100`

Untuk gabungan beberapa daerah, **jumlahkan rupiahnya dulu, baru dibagi**. Jangan merata-ratakan porsi tiap daerah.

### 4.2 Porsi tanpa gaji

Rumusnya sama, tetapi Belanja Pegawai dikeluarkan dari bidang **dan** dari total. Jumlah sembilan porsi tetap 100%.

### 4.3 Perubahan porsi

`perubahan = porsi tahun ini − porsi tahun lalu`, dalam poin.

### 4.4 Indeks pergeseran

`indeks = ½ × jumlah nilai mutlak perubahan porsi sembilan bidang`

Nilai 0 berarti tidak ada yang berpindah. Nilai 10 berarti 10% anggaran berpindah antarbidang.

### 4.5 Aturan keterbandingan

Perubahan **2022→2023 tidak sebanding**. Perubahan itu tampil sebagai kotak bergaris dengan teks "tidak sebanding", dan tidak masuk peringkat, daftar penyebab, skala warna, maupun simulasi.

Alasannya: nilai tengah indeks pada 2023 adalah 10,51, sedangkan tiga tahun berikutnya 5,30, 4,60, dan 5,99. Selain itu, porsi Pelayanan Umum bergerak ke arah yang sama di 88% daerah.

### 4.6 Indikator daerah

| Indikator | Rumus |
|---|---|
| Porsi gaji | Akun ringkasan `5101 ÷ 5 × 100` |
| Kemandirian keuangan | Akun ringkasan `41 ÷ 4 × 100` |
| Nilai tengah daerah sejenis | Nilai tengah porsi tiap bidang dari daerah berjenis sama (provinsi, kabupaten, atau kota) pada tahun yang sama. Jumlahnya tidak selalu 100%, dan hal ini harus ditulis di grafik. |
| Sumbangan daerah penyebab | (Belanja bidang daerah itu ÷ total semua daerah terpilih tahun ini) − (nilai yang sama tahun lalu), dalam poin. Jumlah semua sumbangan sama dengan perubahan porsi di kotak yang diklik. |

Akun `42` juga berisi transfer antardaerah. Pakai label "pendapatan transfer", bukan "dana dari pusat".

### 4.7 Kelompok daerah

**Kabupaten dan kota** dikelompokkan dengan k-means pada data 2026. Masukannya adalah sembilan porsi tanpa gaji dan kemandirian keuangan, semuanya dibakukan. Pengaturannya 3 kelompok, 10 kali mulai, dan bilangan acak awal 42.

| Kelompok | Nama | Daerah | Kemandirian | Ciri utama (porsi tanpa gaji) |
|---|---|---|---|---|
| A | Pelayanan umum dan kesehatan dominan | 321 | 14,6% | Pelayanan Umum 45,8%, Kesehatan 24,4% |
| B | Ekonomi dan perumahan dominan | 93 | 12,9% | Ekonomi 22,7%, Perumahan 5,6% |
| C | Kemandirian tinggi | 94 | 41,0% | Pendidikan 15,8%, tertinggi dari ketiganya |

Huruf kelompok ditentukan dari profilnya, karena nomor dari k-means bisa tertukar. Hasilnya stabil antarpercobaan (indeks Rand 0,96 dari 1), tetapi batas antarkelompok tidak tegas (silhouette 0,25). Karena itu, halaman menyebutnya "pola anggaran yang mirip", bukan kategori resmi.

**Provinsi** dibagi menjadi tiga tingkat kemandirian: rendah (13), sedang (12), dan tinggi (13), dengan batas sekitar 42,8% dan 55,8%. K-means tidak dipakai karena hasil antarpercobaan jauh berbeda (indeks Rand 0,27–0,38 untuk 2 sampai 4 kelompok).

### 4.8 Simulasi 2027

**Langkah 1: menghitung respons (di `src/build.py`).** Untuk tiap jenis daerah dan tiap bidang, satu garis lurus dicocokkan pada data semua daerah:

`perubahan ln belanja bidang = a + b × perubahan ln total belanja`

- Data yang dipakai adalah perubahan ke 2024, 2025, dan 2026.
- Pasangan yang salah satu nilainya nol dilewati.
- Perubahan bidang dibatasi ±1,5 dan perubahan total ±0,7, agar beberapa daerah ekstrem tidak menentukan hasil.
- `b` kira-kira berarti persen perubahan bidang saat total berubah 1%. `a` tidak dipakai dalam simulasi.

| Respons `b` | Pel. Umum | Ketertiban | Ekonomi | Lingk. Hidup | Perumahan | Kesehatan | Pariwisata | Pendidikan | Perl. Sosial |
|---|---|---|---|---|---|---|---|---|---|
| Kab/kota | 0,87 | 0,89 | 1,98 | 1,26 | 1,28 | 0,97 | 1,35 | 0,63 | 1,04 |
| Provinsi | 1,06 | 0,85 | 1,35 | 0,99 | 1,21 | 0,43 | 0,88 | 0,87 | 0,41 |

Nilai di atas 1 berarti bidang itu cenderung dipotong lebih dalam daripada total. Di kab/kota, Ekonomi dipotong sekitar dua kali lipat, sedangkan Pendidikan relatif dipertahankan.

**Langkah 2: menerapkan skenario (di browser).** Untuk perubahan total `g` antara −0,30 dan +0,20:

1. `mentah = porsi 2026 × (1 + g)^b`
2. `porsi 2027 = mentah ÷ jumlah semua nilai mentah × 100`
3. `rupiah 2027 = porsi 2027 ÷ 100 × total 2026 × (1 + g)`

Satu daerah memakai porsinya sendiri dan respons jenis daerahnya. Satu kelompok memakai gabungan anggaran anggotanya. Untuk seluruh daerah, provinsi dan kab/kota dihitung terpisah lalu rupiahnya dijumlahkan.

**Langkah 3: rentang kesalahan.** Saat metode ini diuji untuk menebak porsi 2026, kesalahan pada 80% daerah tidak lebih besar dari nilai berikut (dalam poin):

| Rentang (±) | Pel. Umum | Ketertiban | Ekonomi | Lingk. Hidup | Perumahan | Kesehatan | Pariwisata | Pendidikan | Perl. Sosial |
|---|---|---|---|---|---|---|---|---|---|
| Kab/kota | 4,4 | 0,5 | 4,1 | 0,7 | 1,4 | 3,7 | 0,2 | 4,0 | 0,3 |
| Provinsi | 7,5 | 0,4 | 8,4 | 0,9 | 1,1 | 2,1 | 0,2 | 3,7 | 0,4 |

Untuk satu kelompok, rentang diberi label "Rentang untuk satu daerah". Untuk seluruh daerah, rentang tidak ditampilkan karena menggabungkan dua jenis daerah.

**Aturan rilis.** Model hanya dipakai bila rata-rata kesalahannya lebih kecil daripada anggapan "porsi tetap" pada kedua tahun uji dan kedua jenis daerah. Bila gagal, sistem otomatis memakai porsi tetap dan menampilkan keterangan.

| Rata-rata kesalahan (poin) | Porsi tetap | Metode kami | Dihitung per daerah |
|---|---|---|---|
| Kab/kota 2025 | 1,117 | **1,092** | Tidak bisa (baru satu perubahan) |
| Kab/kota 2026 | 1,496 | **1,385** | 5,15 |
| Provinsi 2025 | 1,630 | **1,568** | Tidak bisa (baru satu perubahan) |
| Provinsi 2026 | 1,674 | **1,639** | 4,98 |

Setiap uji hanya memakai perubahan sebelum tahun yang ditebak. Nilai `g` diambil dari total sebenarnya, jadi yang diuji adalah pembagiannya, bukan kemampuan menebak total.

## 5. Kebutuhan fungsional

### 5.1 Semua halaman

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-GEN-01 | Seluruh teks berbahasa Indonesia. | P0 | Semua | ✅ |
| FR-GEN-02 | Navigasi yang sama ada di setiap halaman. Halaman baru didaftarkan di `web/app/Nav.tsx`. | P0 | Abel | ✅ |
| FR-GEN-03 | Halaman 1 dan 2 menyediakan pilihan tahun, jenis daerah, provinsi, dan bidang. Memilih provinsi mencakup pemerintah provinsi dan kab/kota di dalamnya. | P0 | Abel | ✅ |
| FR-GEN-04 | Pilihan "Dengan gaji / Tanpa gaji" ada di halaman 1–4 dan tidak berubah saat pindah halaman. Halaman 5 selalu tanpa gaji dan halaman 6 selalu dengan gaji, dan keduanya menyebutkan hal itu. Halaman membaca dan menulis `gaji=tanpa` di alamat, dan navigasi meneruskannya. | P0 | Abel | ✅ |
| FR-GEN-05 | Pilihan tersimpan di alamat halaman, sehingga tautannya membuka tampilan yang sama. | P0 | Semua | ✅ halaman 1–4, 6, dan jenis daerah di halaman 5. Pakai `setQuery` di `web/app/url.ts`. |
| FR-GEN-06 | Angka memakai format Indonesia (Rp1.249,3 triliun; 30,2%; +1,49 poin) lewat fungsi di `web/lib/calc.ts`. | P0 | Semua | ✅ |
| FR-GEN-07 | Sumber, tanggal cetak data, dan "Anggaran, bukan realisasi" tampil di setiap halaman. | P0 | Abel | ✅ |
| FR-GEN-08 | Keadaan memuat, kosong, dan gagal punya pesan yang jelas. Pesan gagal menyediakan tombol "Coba lagi". | P0 | Semua | ✅ halaman 4–6; halaman 1–3 dibuat, pesan gagal belum diuji di browser |
| FR-GEN-09 | Warna tiap bidang sama di semua halaman. | P0 | Abel | ✅ |

### 5.2 Halaman 1: Ringkasan & Tren

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-RNG-01 | Empat kartu: total belanja, jumlah daerah, bidang dengan porsi terbesar, dan bidang yang paling naik. Untuk 2023, kartu terakhir berisi "tidak sebanding". Untuk 2022, isinya "belum ada data pembanding". | P0 | Abel | ✅ |
| FR-RNG-02 | Grafik batang bertumpuk porsi sembilan bidang, 2022–2026. | P0 | Abel | ✅ |
| FR-RNG-03 | Grafik garis untuk bidang yang dipilih. | P0 | Abel | ✅ |
| FR-RNG-04 | Batas antara 2022 dan 2023 ditandai di kedua grafik. | P0 | Abel | ✅ |
| FR-RNG-05 | Bila Pelayanan Umum terbesar, tampilkan berapa bagiannya yang berupa Belanja Lainnya. | P0 | Abel | ✅ |
| FR-RNG-06 | Bila total mencakup beberapa daerah, tampilkan catatan transfer yang terhitung dua kali. | P0 | Abel | ✅ |

### 5.3 Halaman 2: Deteksi Pergeseran

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-PRG-01 | Tabel warna dengan baris bidang dan kolom tahun. Biru berarti turun, kuning berarti naik, hampir putih berarti tetap. Angkanya tertulis di setiap kotak. | P0 | Abel | ✅ |
| FR-PRG-02 | Kolom 2023 bergaris dengan teks "tidak sebanding". | P0 | Abel | ✅ |
| FR-PRG-03 | Klik satu kotak menampilkan 10 daerah yang paling menaikkan dan 10 yang paling menurunkan porsi itu. | P0 | Abel | ✅ |
| FR-PRG-04 | Grafik batang perubahan rupiah tiap bidang, dipisah menjadi gaji dan nongaji. | P0 | Abel | ✅ |
| FR-PRG-05 | Daftar 10 daerah dengan indeks pergeseran terbesar untuk 2024–2026. Nama daerah membuka profilnya. | P0 | Abel | ✅ |

### 5.4 Halaman 3: Profil Daerah

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-PRO-01 | Pencarian nama tidak membedakan huruf besar, dan hasilnya menampilkan provinsi. | P0 | Abel | ✅ |
| FR-PRO-02 | Kartu total belanja, porsi gaji, kemandirian keuangan, dan kelompok daerah. | P0 | Abel | ✅ |
| FR-PRO-03 | Grafik porsi sembilan bidang untuk setiap tahun yang tersedia. | P0 | Abel | ✅ |
| FR-PRO-04 | Perbandingan dengan nilai tengah daerah sejenis. | P0 | Abel | ✅ |
| FR-PRO-05 | Tabel per bidang dan jenis belanja, dalam rupiah dan porsi. | P0 | Abel | ✅ |
| FR-PRO-06 | Unduhan CSV semua tahun. | P0 | Abel | ✅ |
| FR-PRO-07 | Tautan ke simulasi dan ke perbandingan untuk daerah ini. | P0 | Abel | ✅ |
| FR-PRO-08 | Empat provinsi baru di Papua diberi keterangan "Data mulai 2023", dan dua provinsi induk diberi penjelasan pemekaran. | P0 | Abel | ✅ |
| FR-PRO-09 | Catatan bahwa kemandirian sebelum dan sesudah 2025 dipengaruhi aturan opsen. | P0 | Abel | ✅ |
| FR-PRO-10 | Garis acuan gaji 30%, dengan catatan bahwa ini bukan penilaian kepatuhan. | P2 | Abel | ✅ |

### 5.5 Halaman 4: Perbandingan Daerah

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-BND-01 | Pengguna bisa menambah dan menghapus daerah, dari 2 sampai 4 daerah. | P1 | Kukuh | ✅ |
| FR-BND-02 | Grafik batang per bidang dengan pilihan rupiah atau porsi. Tampilan awalnya porsi. | P1 | Kukuh | ✅ |
| FR-BND-03 | Tabel selisih porsi terhadap daerah pertama. | P1 | Kukuh | ✅ |
| FR-BND-04 | Pemberitahuan bila jenis daerah yang dipilih berbeda. | P1 | Kukuh | ✅ |

### 5.6 Halaman 5: Kelompok Daerah

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-KLP-01 | Grafik sebar kemandirian keuangan dan porsi belanja nongaji, berwarna sesuai kelompok, terpisah untuk provinsi dan kab/kota. | P1 | Jose | ✅ |
| FR-KLP-02 | Rata-rata porsi dan kemandirian tiap kelompok. | P1 | Jose | ✅ |
| FR-KLP-03 | Tabel anggota yang bisa dicari dan disaring. | P1 | Jose | ✅ |
| FR-KLP-04 | Klik titik atau nama membuka Profil Daerah. | P1 | Jose | ✅ |

### 5.7 Halaman 6: Simulasi 2027

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-SIM-01 | Cakupan: seluruh daerah, satu kelompok, atau satu daerah. | P0 | Jose | ✅ |
| FR-SIM-02 | Penggeser −30% sampai +20% dengan langkah 1, mulai dari 0%, dan kotak untuk mengetik angka. | P0 | Jose | ✅ |
| FR-SIM-03 | Porsi 2026 dan 2027 per bidang, dengan rentang kesalahan sesuai 4.8. | P0 | Jose | ✅ |
| FR-SIM-04 | Tabel rupiah 2026, rupiah 2027, selisih, dan rupiah 2027 jika porsi tetap. | P0 | Jose | ✅ |
| FR-SIM-05 | Judul "Skenario 2027" dan teks tetap "Skenario berdasarkan pola 2024–2026, bukan prediksi." | P0 | Jose | ✅ |
| FR-SIM-06 | Pada 0%, porsi 2027 sama dengan porsi 2026. | P0 | Jose | ✅ |
| FR-SIM-07 | Unduhan CSV yang memuat persentase skenario. | P1 | Jose | ✅ |
| FR-SIM-08 | Penjelasan metode, hasil backtest, dan batasannya di halaman yang sama. | P0 | Jose | ✅ |

### 5.8 Halaman Metodologi & Catatan Data

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| FR-MET-01 | Penjelasan setiap indikator dalam bahasa sederhana, dengan satu contoh hitungan. | P0 | Kukuh | ✅ |
| FR-MET-02 | Daftar sumber dan tanggal cetak, serta keterangan bahwa tahap anggaran (murni atau perubahan) tidak diketahui. | P0 | Kukuh | ✅ |
| FR-MET-03 | Penjelasan data 2022, isi Pelayanan Umum, opsen, dan transfer yang terhitung dua kali. | P0 | Kukuh | ✅ |

## 6. API

Semua endpoint memakai `GET` dan menghasilkan JSON, kecuali CSV.

**Parameter saringan bersama:**

- `type`: `semua` (bawaan), `provinsi`, `kabupaten`, atau `kota`
- `province`: dua angka pertama kode daerah, misalnya `01` untuk Aceh
- `payroll`: `include` (bawaan) atau `exclude`

| Endpoint | Parameter | Hasil | Dipakai |
|---|---|---|---|
| `/api/meta` | – | Tahun, bidang, provinsi, sumber, hasil backtest | Pilihan, metodologi |
| `/api/regions` | `q`, `type`, `province` | Daerah yang cocok: kode, nama, jenis, provinsi | Pencarian |
| `/api/overview` | Saringan bersama | Per tahun: total, jumlah daerah, rupiah dan porsi tiap bidang, dan `publicServiceOther` (Belanja Lainnya di Pelayanan Umum) | Halaman 1 |
| `/api/shifts` | Saringan bersama | Per tahun: `comparable`, perubahan porsi, perubahan rupiah gaji dan nongaji | Halaman 2 |
| `/api/shifts/drivers` | `year`, `function`, saringan bersama | Perubahan porsi, daerah yang menaikkan (`up`) dan menurunkan (`down`) | Halaman 2 |
| `/api/shifts/ranking` | `year`, `limit` (1–50, bawaan 10), saringan bersama | Daerah dengan indeks pergeseran terbesar | Halaman 2 |
| `/api/regions/{kode}` | `payroll` | Indikator, porsi, nilai tengah daerah sejenis, jenis belanja, kelompok | Halaman 3, 4 |
| `/api/regions/{kode}/csv` | – | CSV semua tahun | Halaman 3 |
| `/api/groups` | `scope`: `kabkota` (bawaan) atau `provinsi` | Profil dan anggota kelompok | Halaman 5 |
| `/api/simulation` | `scope`: `all` (bawaan), `group`, `region`; `id` | Dasar 2026, respons `b`, rentang kesalahan | Halaman 6 |

Kode bidang: 1 Pelayanan Umum, 3 Ketertiban dan Keamanan, 4 Ekonomi, 5 Lingkungan Hidup, 6 Perumahan dan Fasilitas Umum, 7 Kesehatan, 8 Pariwisata, 10 Pendidikan, 11 Perlindungan Sosial.

**Contoh untuk Abel dan Kukuh:**

```
/api/overview?type=kabupaten&province=13&payroll=exclude
/api/shifts/drivers?year=2026&function=10
/api/regions/01.01
```

| ID | Kebutuhan | Prioritas | Penanggung jawab | Status |
|---|---|---|---|---|
| API-01 | Setiap parameter diperiksa. Masukan salah menghasilkan status 400, dan daerah atau kelompok yang tidak ada menghasilkan 404. | P0 | Jose | ✅ |
| API-02 | Bentuk kesalahan: `{"error": {"code": "INVALID_YEAR", "message": "Tahun harus 2022–2026."}}`. | P0 | Jose | ✅ |
| API-03 | Kesalahan tak terduga menghasilkan status 500 tanpa rincian internal. | P0 | Jose | ✅ |
| API-04 | Peringkat dan daerah penyebab untuk 2022 dan 2023 ditolak dengan kode `NOT_COMPARABLE`. | P0 | Jose | ✅ |
| API-05 | Hasil disimpan sementara di jaringan Vercel. Publikasi baru harus menampilkan data baru. | P0 | Jose | Diperiksa setelah publikasi |
| API-06 | CSV memakai UTF-8, baris judul, dan nilai rupiah utuh. | P0 | Jose | ✅ |

## 7. Kebutuhan kualitas

| ID | Bidang | Kebutuhan | Penanggung jawab | Status |
|---|---|---|---|---|
| NFR-01 | Kecepatan | Isi utama tampil dalam 2,5 detik pada uji Lighthouse mode ponsel. | Abel | Diuji setelah publikasi |
| NFR-02 | Kecepatan | Hasil simulasi berubah dalam 100 ms setelah penggeser digerakkan. | Jose | ✅ 42 ms di laptop |
| NFR-03 | Kecepatan | Pengolahan data selesai dalam 2 menit. | Kukuh | ✅ beberapa detik |
| NFR-04 | Aksesibilitas | Memenuhi WCAG 2.2 tingkat AA: bisa dipakai dengan papan ketik, fokus terlihat, kontras cukup. | Semua | Skor Lighthouse 100 di halaman 4–6 dan metodologi; uji papan ketik manual belum |
| NFR-05 | Aksesibilitas | Warna tidak pernah menjadi satu-satunya penanda. Setiap grafik punya angka atau tabel. | Semua | ✅ halaman 1–6 |
| NFR-06 | Perangkat | Berfungsi pada lebar 360 sampai 1440 piksel tanpa geser ke samping. Tabel lebar bergeser di dalam areanya. | Semua | ✅ halaman 1–6, metodologi |
| NFR-07 | Keamanan | Tidak ada kunci rahasia di repositori, dan tidak ada data pribadi yang dikumpulkan. | Semua | ✅ |
| NFR-08 | Keandalan | Situs tidak bergantung pada layanan lain selain Vercel. | Jose | ✅ |
| NFR-09 | Perawatan | Pengujian berjalan otomatis di GitHub pada setiap pull request. | Jose | Dibuat, belum pernah berjalan di GitHub |
| NFR-10 | Perawatan | Menambah tahun baru cukup dengan dua berkas dan satu baris di `FILES`, serta menyesuaikan tahun dasar dan tahun latih model. | Kukuh, Jose | |

## 8. Pengujian

### 8.1 Nilai acuan

Dihitung dari berkas mentah pada 19 Desember 2026.

| ID | Yang diperiksa | Hasil yang benar |
|---|---|---|
| TC-01 | Daerah dengan data lengkap lima tahun | 542 dari 546 |
| TC-02 | Total belanja 2022, 2023, 2024, 2025, 2026 | Rp1.200,9 / 1.278,1 / 1.382,3 / 1.400,0 / 1.249,3 triliun |
| TC-03 | Selisih terbesar antara total bidang dan ringkasan | Rp1.252 |
| TC-04 | Total belanja Kab. Aceh Barat (01.01) 2026 | Rp1.381.511.332.957 |
| TC-05 | Kemandirian dan porsi gaji Kab. Aceh Barat 2026 | 14,93% dan 46,86% |
| TC-06 | Indeks pergeseran Kab. Aceh Barat 2026, dengan dan tanpa gaji | 4,53 dan 5,96 |
| TC-07 | Nilai tengah indeks pergeseran 2023, 2024, 2025, 2026 | 10,51 / 5,30 / 4,60 / 5,99 |
| TC-08 | Tiga indeks terbesar 2026 | Kab. Pulau Taliabu 22,85; Kab. Nias Utara 22,01; Kab. Konawe Kepulauan 21,50 |
| TC-09 | Daerah yang anggaran 2026-nya lebih kecil daripada 2025 | 502 |
| TC-10 | Perubahan porsi Pendidikan nasional 2025→2026 dan jumlah sumbangan daerahnya | Keduanya +1,49 poin |

Porsi acuan 2026 (%):

| ID | Cakupan | Pel. Umum | Ketertiban | Ekonomi | Lingk. Hidup | Perumahan | Kesehatan | Pariwisata | Pendidikan | Perl. Sosial |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-11 | Nasional | 30,20 | 1,45 | 14,18 | 2,26 | 2,95 | 18,20 | 0,33 | 29,41 | 1,02 |
| TC-12 | Aceh Barat | 33,01 | 1,60 | 12,55 | 1,29 | 2,80 | 21,24 | 0,04 | 26,72 | 0,75 |
| TC-13 | Aceh Barat tanpa gaji | 48,72 | 2,00 | 16,76 | 1,70 | 3,98 | 16,30 | 0,08 | 9,83 | 0,64 |
| TC-14 | Aceh Barat, skenario −10% (±0,05) | 33,37 | 1,62 | 11,29 | 1,25 | 2,71 | 21,25 | 0,04 | 27,72 | 0,75 |

Semua nilai ini diuji otomatis di `tests/test_build.py` dan `web/test/calc.test.ts`.

**Pemeriksaan dengan sumber kedua.** Berkas 2023–2026 juga punya sheet berbentuk baris yang tidak dipakai oleh pengolahan data. `python src/check_sources.py` mencocokkan 93.912 nilai tahun-tahun itu dengan sheet tersebut: 78.624 nilai belanja dan 15.288 nilai akun ringkasan. Tidak ada selisih di atas Rp1. Pemeriksaan ini juga berjalan di `tests/test_sources.py`. Data 2022 tidak punya sheet kedua, jadi hanya dicocokkan dengan totalnya di ringkasan.

**Pemeriksaan isi `apbd.json`.** `tests/test_apbd_data.py` mencocokkan setiap angka di `web/data/apbd.json` dengan berkas mentah, serta sidik SHA-256 setiap sumber. Karena semua halaman membaca berkas ini, angka di halaman 1–6 berasal dari nilai yang sudah dicocokkan.

### 8.2 Uji perilaku

| ID | Uji | Hasil yang benar | Penanggung jawab | Status |
|---|---|---|---|---|
| TC-20 | Bidang tidak dikenal di berkas | Proses berhenti dan menyebut berkas serta bidangnya | Kukuh | ✅ otomatis |
| TC-21 | Satu nilai diubah Rp1 juta | Pemeriksaan total gagal | Kukuh | ✅ otomatis |
| TC-22 | API menerima tahun 2030, kode asing, dan teks SQL | 400, 404, dan hasil kosong | Jose | ✅ otomatis |
| TC-23 | Simulasi pada −30%, 0%, dan +20% | Jumlah porsi 100%, dan 0% sama dengan 2026 | Jose | ✅ otomatis |
| TC-24 | Backtest | Aturan rilis di 4.8 lulus | Jose | ✅ otomatis |
| TC-25 | Koneksi gagal di halaman 6 | Pesan jelas, dan "Coba lagi" memulihkan halaman | Jose | ✅ di browser |
| TC-26 | Tautan dengan pilihan dibuka di jendela baru | Tampilan sama | Abel | ✅ halaman 1–4, 6 |
| TC-27 | Klik kotak 2023 di halaman 2 | Penjelasan tampil, tanpa daftar daerah | Abel | ✅ di browser |
| TC-28 | Buka Provinsi Papua Selatan | "Data mulai 2023", tanpa kesalahan | Abel | ✅ di browser |
| TC-29 | Halaman 1–4 hanya dengan papan ketik dan pada lebar 360 piksel | Semua fungsi terjangkau, tanpa geser ke samping | Abel, Kukuh | ✅ halaman 1–4: tanpa geser ke samping pada 360 piksel; pencarian profil dan tabel warna bisa dipakai dengan papan ketik |

### 8.3 Uji pengguna

Tiga orang di luar tim, Senin 21 Desember sore, dipimpin Abel.

1. Temukan porsi gaji Kab. Sleman.
2. Sebutkan bidang yang porsinya paling naik di daerah itu pada 2026.
3. Cari daerah yang paling menaikkan porsi Pendidikan nasional pada 2026. (Jawaban: Provinsi DKI Jakarta.)
4. Coba skenario anggaran turun 10% untuk daerah itu, lalu jelaskan artinya dengan kata-kata sendiri.

Catat berhasil atau tidak, lamanya, dan bagian yang membingungkan.

### 8.4 Syarat siap dikumpulkan

- Semua kebutuhan P0 berjalan di alamat publik dengan data asli.
- Semua pengujian otomatis dan TC-25 sampai TC-29 lulus.
- Tidak ada kesalahan yang diketahui menampilkan angka salah.
- Halaman metodologi lengkap.

## 9. Keterlacakan

| Tujuan (PRD) | Kebutuhan | Uji |
|---|---|---|
| G1 Porsi sebanding | DR, 4.1, 4.2, FR-RNG, FR-BND, FR-KLP | TC-01 sampai TC-05, TC-11 sampai TC-13, TC-20, TC-21 |
| G2 Menemukan pergeseran | 4.3 sampai 4.6, FR-PRG | TC-06 sampai TC-10, TC-27 |
| G3 Memahami satu daerah | FR-PRO, FR-GEN | TC-26, TC-28, TC-29, uji pengguna 1 dan 2 |
| G4 Skenario 2027 | 4.8, FR-SIM | TC-14, TC-23 sampai TC-25, uji pengguna 4 |
| G5 Angka bisa ditelusuri | DR-04, DR-07, FR-GEN-07, FR-PRO-06, FR-MET, API-06 | TC-03, TC-21 |

## 10. Batasan untuk laporan akhir

1. Data menunjukkan anggaran, bukan belanja yang benar-benar terjadi.
2. Tanggal cetak berbeda tiap tahun, dan berkas tidak menyebut apakah anggarannya murni atau perubahan.
3. Penyebab perubahan besar 2022→2023 adalah dugaan kuat tim (lihat K3 di PRD), belum dikonfirmasi dokumen resmi.
4. Tiga perubahan tahunan cukup untuk menggambarkan perilaku rata-rata, tetapi tidak untuk perilaku satu daerah.
5. Kesalahan simulasi hanya 2–7% lebih kecil daripada anggapan porsi tetap. Manfaat utamanya adalah menunjukkan bidang yang cenderung dipertahankan atau dipotong.
6. Simulasi menganggap keputusan 2027 mengikuti pola 2024–2026. Aturan baru bisa mengubahnya.
7. Porsi menunjukkan pembagian uang, bukan mutu layanan.
8. Uji dengan tiga pengguna tidak mewakili semua pengguna.
