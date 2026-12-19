# Dokumen Kebutuhan Produk (PRD)

**Produk:** Dashboard Prioritas Belanja Daerah
**Proyek:** Analisis Temporal dan Prediksi Pergeseran Prioritas Belanja Pemerintah Daerah di Indonesia Berdasarkan Struktur APBD
**Tim:** Kukuh Agus Hermawan (Kukuh), Christiano Jose Intoro (Jose), Rafaela Anabel Purba (Abel)
**Versi:** 1.1, 19 Desember 2026
**Tenggat:** Selasa, 22 Desember 2026
**Dasar:** Laporan Progres #1 (revisi) dan 10 berkas mentah di `data/raw/`
**Pasangan:** [SRS.md](SRS.md) menjelaskan bagaimana sistem harus bekerja. Dokumen ini menjelaskan apa yang dibuat, untuk siapa, dan mengapa.

## 1. Ringkasan

Anggaran daerah (APBD) terbit setahun sekali, dalam rupiah, di berkas Excel yang terpisah. Akibatnya, sulit melihat apakah prioritas suatu daerah berubah, dan sulit membandingkan daerah besar dengan daerah kecil.

Kami membuat dashboard web publik berbahasa Indonesia yang mengubah data APBD 2022–2026 dari 546 pemerintah daerah menjadi **porsi belanja per bidang**. Pengguna bisa melihat pergeseran prioritas, membandingkan daerah secara adil, dan mencoba skenario pembagian anggaran 2027.

Saat menyusun dokumen ini, rencana di Laporan Progres #1 diuji pada data asli. Sebagian besar rencana tetap berlaku, tetapi lima hal perlu diubah (bagian 3). Dengan sisa waktu tiga hari, basis data Supabase juga ditunda agar semua halaman bisa selesai (bagian 10).

## 2. Masalah

**Rumusan masalah:** bagaimana cara mengukur dan membandingkan perubahan prioritas anggaran pemerintah daerah dari tahun ke tahun secara adil, padahal besar anggaran tiap daerah sangat berbeda?

| Masalah | Bukti |
|---|---|
| Data sulit dibandingkan | Nama sheet, posisi judul, dan kode akun di 10 berkas berubah antartahun. Sebanyak 26 daerah di Papua berganti kode pada 2023. |
| Perubahan belum diukur | Pembahasan publik umumnya naratif. Tim belum menemukan kajian yang memantau pembagian anggaran semua daerah dan memisahkan gaji. |
| Prioritas bisa berubah cepat | Transfer ke daerah turun 24,7% pada APBN 2026, dari Rp919,9 triliun menjadi Rp693,0 triliun. Di data kami, anggaran 502 dari 546 daerah lebih kecil daripada 2025, dengan nilai tengah perubahan −12,3%. |

**Mengapa sekarang:** 2026 adalah tahun pertama dalam data dengan pemotongan yang merata, sehingga terlihat bidang apa yang dipertahankan daerah. Rata-rata porsi gaji naik dari 40,4% menjadi 45,7% antara 2025 dan 2026, sedangkan total belanja modal turun dari Rp208,1 triliun menjadi Rp144,7 triliun.

> **Asumsi yang perlu diuji:** kebutuhan mahasiswa, jurnalis, dan perencana masih berdasarkan penilaian tim. Belum ada wawancara yang tercatat. Asumsi ini diperiksa lewat uji pengguna di bagian 8.

## 3. Perbaikan dari Laporan Progres #1

| # | Rencana di laporan | Temuan pada data | Perubahan |
|---|---|---|---|
| 1 | Membandingkan semua tahun, 2022–2026 | **Perubahan 2022→2023 tidak sebanding.** Porsi Pelayanan Umum turun di 88% daerah sekaligus, dan nilai tengah indeks pergeseran mencapai 10,5, sedangkan tahun berikutnya hanya 4,6–6,0. Pola ini lebih cocok dengan perubahan klasifikasi daripada perubahan prioritas 542 daerah secara bersamaan. | Data 2022 tetap ditampilkan, tetapi perubahan 2022→2023 ditandai "tidak sebanding" dan tidak masuk peringkat maupun simulasi. |
| 2 | Mencocokkan daerah berdasarkan kode | 26 daerah di Papua berganti kode pada 2023. Tanpa pemetaan, hanya 516 daerah yang datanya lengkap lima tahun. Dengan pemetaan, jumlahnya 542. | Menambahkan tabel pemetaan kode. |
| 3 | Menghitung respons anggaran sampai tingkat satu daerah | Respons yang dihitung **untuk tiap daerah sendiri-sendiri** sekitar 3 kali lebih meleset daripada anggapan "porsi tidak berubah" (rata-rata kesalahan 5,15 banding 1,50 poin untuk kab/kota pada 2026), karena data tiap daerah terlalu sedikit. | Memakai satu respons untuk semua provinsi dan satu untuk semua kab/kota, lalu menerapkannya pada porsi 2026 daerah yang dipilih. Hasilnya disebut skenario, bukan prediksi, dan disertai rentang kesalahan. |
| 4 | Mengelompokkan provinsi dan kab/kota secara terpisah | Tiga kelompok kab/kota stabil. Kelompok provinsi berubah-ubah tergantung titik awal acak, karena hanya ada 38 provinsi. | Pengelompokan otomatis hanya untuk kab/kota. Provinsi dibagi menjadi tiga tingkat kemandirian keuangan. |
| 5 | Penggeser simulasi ±20% | Pada 2026 saja, anggaran 94 daerah turun lebih dari 20%. | Rentang penggeser menjadi −30% sampai +20%. |

Empat catatan berikut wajib tampil di dashboard agar angkanya tidak salah dibaca:

- **Pelayanan Umum tidak hanya berisi administrasi.** Pada 2026, Rp181,0 triliun dari Rp377,3 triliun di bidang ini adalah Belanja Lainnya, yang sebagian besar berupa dana untuk desa dan pemerintah daerah lain. Tanpa bagian itu, porsinya turun dari 30,2% menjadi 18,4%.
- **Kemandirian keuangan sebelum dan sesudah 2025 tidak sepenuhnya sebanding.** Sejak 2025, opsen pajak kendaraan masuk ke pendapatan asli kab/kota, sebelumnya berupa bagi hasil dari provinsi. Kenaikan pada 2026 terutama terjadi karena transfer mengecil: pendapatan asli kab/kota naik sekitar 8%, sedangkan pendapatan transfer turun sekitar 18%.
- **Total nasional menghitung dua kali sebagian dana.** Sekitar Rp46,6 triliun (3,7% dari total 2026) dianggarkan satu pemerintah daerah lalu diteruskan ke pemerintah daerah lain.
- **Data ini adalah anggaran, bukan realisasi,** dan tanggal cetaknya berbeda tiap tahun (antara Mei dan September).

## 4. Tujuan dan batasan

| ID | Tujuan |
|---|---|
| G1 | Prioritas belanja bisa dibandingkan antardaerah dan antartahun lewat porsi, bukan rupiah. |
| G2 | Bidang dan daerah yang paling bergeser mudah ditemukan, dengan dan tanpa gaji. |
| G3 | Siapa pun bisa memahami kondisi satu daerah dalam waktu kurang dari dua menit. |
| G4 | Pengguna bisa mencoba skenario 2027 dengan ketidakpastian yang ditunjukkan secara jujur. |
| G5 | Setiap angka bisa ditelusuri ke berkas resmi DJPK. |

**Tidak termasuk dalam proyek ini:**

- Realisasi belanja, karena berkas sumber hanya berisi anggaran.
- Penilaian apakah suatu prioritas benar atau salah, dan alasan suatu daerah berubah.
- Pemeriksaan kepatuhan hukum, misalnya batas belanja pegawai 30%. Berkas sumber tidak memisahkan tunjangan guru yang dikecualikan aturan itu.
- Akun pengguna, komentar, halaman admin, dan unggah data lewat web.
- Aplikasi ponsel, pilihan bahasa lain, dan pengunduhan otomatis dari portal DJPK.

## 5. Pengguna

| Pengguna | Situasi | Kebutuhan |
|---|---|---|
| **Mahasiswa dan peneliti** (utama) | Menulis makalah atau skripsi tentang keuangan daerah | Data bersih yang bisa diunduh, definisi jelas, sumber yang bisa dikutip |
| **Jurnalis** | Menulis tentang pemotongan anggaran atau satu daerah | Jawaban cepat, peringkat, tautan yang bisa dibagikan |
| **Perencana dan pengelola keuangan daerah** | Menyusun anggaran berikutnya | Perbandingan dengan daerah sejenis, porsi gaji, skenario 2027 |

### Cerita pengguna

| ID | Sebagai | Saya ingin | Supaya | Tujuan |
|---|---|---|---|---|
| US-1 | jurnalis | melihat bidang yang porsinya naik dan turun secara nasional | bisa menjelaskan tren dengan angka | G1, G2 |
| US-2 | jurnalis | mengeklik satu perubahan dan melihat daerah penyebabnya | tahu daerah mana yang perlu ditelusuri | G2 |
| US-3 | perencana | melihat daerah saya di samping daerah sejenis | tahu apakah pembagian anggaran kami tidak biasa | G1, G3 |
| US-4 | perencana | menghilangkan gaji dari hitungan | hanya melihat belanja yang lebih mungkin diubah | G2 |
| US-5 | peneliti | mengunduh data satu daerah sebagai CSV | bisa menganalisisnya sendiri | G5 |
| US-6 | perencana | melihat pembagian 2027 jika anggaran turun sekian persen | bisa menyiapkan pilihan | G4 |
| US-7 | mahasiswa | membandingkan 2 sampai 4 daerah | bisa menulis perbandingan | G1 |
| US-8 | peneliti | menemukan daerah dengan pola anggaran mirip | bisa memilih kasus yang sebanding | G1 |

## 6. Fitur, prioritas, dan status

**P0** wajib ada saat tenggat. **P1** dijanjikan di laporan dan dikerjakan setelah P0. **P2** hanya bila ada sisa waktu.

| Fitur | Isi | Prioritas | Penanggung jawab | Status 19 Des |
|---|---|---|---|---|
| Pengolahan data | Data bersih dan terperiksa dengan satu perintah | P0 | Kukuh | Selesai, ditinjau Kukuh |
| API | Semua endpoint di SRS | P0 | Jose | Selesai |
| 1. Ringkasan & Tren | Kartu angka, porsi per tahun, garis tren satu bidang | P0 | Abel | Selesai, perlu ditinjau |
| 2. Deteksi Pergeseran | Tabel warna, gaji dan nongaji, 10 daerah teratas, daerah penyebab | P0 | Abel | Selesai, perlu ditinjau |
| 3. Profil Daerah | Pencarian, kartu angka, porsi lima tahun, nilai tengah daerah sejenis, CSV | P0 | Abel | Selesai, perlu ditinjau |
| 6. Simulasi 2027 | Penggeser, porsi 2026 dan 2027, rentang kesalahan, tabel rupiah, CSV | P0 | Jose | Selesai |
| Metodologi & Catatan Data *(baru)* | Definisi, sumber, tanggal cetak, catatan dari bagian 3 | P0 | Kukuh | Selesai, ditinjau Kukuh |
| 4. Perbandingan Daerah | 2 sampai 4 daerah, rupiah atau porsi, tabel selisih | P1 | Kukuh | Selesai, ditinjau Kukuh |
| 5. Kelompok Daerah | Grafik sebar, profil kelompok, daftar anggota | P1 | Jose | Selesai |
| Garis acuan gaji 30% | Garis konteks di Profil Daerah, bukan penilaian kepatuhan | P2 | Abel | Selesai, perlu ditinjau |

**Bila waktu tidak cukup, hilangkan** garis acuan 30%. Pemeriksaan data, halaman metodologi, dan rentang kesalahan tidak boleh dihilangkan.

## 7. Alur pengguna

1. Pengguna membuka **Ringkasan & Tren** dan melihat gambaran nasional.
2. Pengguna memilih tahun, jenis daerah, provinsi, bidang, serta dengan atau tanpa gaji.
3. Pengguna mengikuti salah satu pertanyaan:
   - *Bidang apa yang berubah?* → Deteksi Pergeseran → klik kotak → daerah penyebab → Profil Daerah
   - *Bagaimana daerah saya?* → cari nama → Profil Daerah → bandingkan, simulasikan, unduh, atau bagikan tautan
   - *Daerah mana yang mirip?* → Kelompok Daerah → Profil Daerah
   - *Bagaimana jika anggaran berubah?* → Simulasi 2027 → unduh hasil

Pilihan tampilan tersimpan di alamat halaman, sehingga setiap tampilan bisa dibagikan sebagai tautan.

## 8. Ukuran keberhasilan

| Ukuran | Target | Cara mengukur |
|---|---|---|
| Ketepatan data | Semua 2.726 total daerah-tahun cocok dengan ringkasan DJPK, selisih paling besar Rp10.000 | Pemeriksaan otomatis (lulus) |
| Cakupan | 546 daerah untuk 2023–2026, dan 542 daerah lengkap lima tahun | Pemeriksaan otomatis (lulus) |
| Kelayakan simulasi | Kesalahan lebih kecil daripada "porsi tetap" untuk kedua jenis daerah, pada uji 2025 dan 2026 | Backtest (lulus) |
| Kemudahan | Minimal 2 dari 3 penguji menemukan porsi gaji dan perubahan terbesar suatu daerah dalam 2 menit | Uji dengan 3 orang di luar tim |
| Pemahaman | Minimal 2 dari 3 penguji bisa menjelaskan bahwa simulasi adalah skenario, bukan prediksi | Pertanyaan dalam uji yang sama |
| Kecepatan | Isi utama tampil dalam 2,5 detik di ponsel | Lighthouse mode ponsel |

Dengan tiga penguji, hasilnya hanya menunjukkan masalah yang mencolok dan tidak mewakili semua pengguna. Tulis batasan ini di laporan akhir.

## 9. Pembagian peran

Pembagian ini sudah disetujui ketiga anggota tim.

### Kukuh: Data dan Metodologi

- Meninjau dan mengambil alih `src/apbd_data.py`, yaitu pembacaan 10 berkas, pemetaan kode, dan pemeriksaan data.
- Meninjau halaman **Metodologi & Catatan Data** dan halaman 4 **Perbandingan Daerah** *(versi pertama selesai)*.
- Mencocokkan angka di halaman Abel dengan berkas mentah.
- Memindahkan data ke Supabase setelah tenggat, bila masih diperlukan.

**Selesai bila:** semua pemeriksaan data lulus, dan setiap indikator dijelaskan di halaman metodologi.

### Jose: Analisis, Backend, dan Koordinasi

- Membuat respons anggaran, backtest, rentang kesalahan, dan kelompok daerah *(selesai)*.
- Membuat API, pemeriksaan masukan, dan unduhan CSV *(selesai)*.
- Membuat halaman 6 **Simulasi 2027** dan halaman 5 **Kelompok Daerah** *(selesai)*.
- Mempublikasikan situs ke Vercel.
- Memantau jadwal dan membantu halaman 2 bila belum selesai pada Minggu malam.

**Selesai bila:** situs bisa dibuka publik dan semua pengujian lulus.

### Abel: Frontend dan Pengalaman Pengguna

- Mengatur kerangka halaman, navigasi, warna, dan komponen bersama.
- Membuat halaman 1 **Ringkasan & Tren**, halaman 2 **Deteksi Pergeseran**, dan halaman 3 **Profil Daerah**.
- Memastikan situs nyaman di ponsel dan bisa dipakai dengan papan ketik.
- Memimpin uji pengguna dan mencatat hasilnya.

**Selesai bila:** halaman 1–3 berjalan dengan data asli di ponsel dan laptop, dan uji pengguna selesai.

### Ringkasan tanggung jawab

**U** = penanggung jawab utama, **B** = membantu, **T** = meninjau hasilnya.

| Pekerjaan | Kukuh | Jose | Abel |
|---|---|---|---|
| Pengolahan dan pemeriksaan data | U | T | |
| Model simulasi dan kelompok daerah | T | U | |
| API dan publikasi | T | U | |
| Kerangka dan komponen bersama | | T | U |
| Halaman 1, 2, 3 | T (angka) | T (kode), B | U |
| Halaman 4 dan metodologi | U | T | B (tampilan) |
| Halaman 5 dan 6 | T | U | B (tampilan) |
| Uji pengguna | B | B | U |
| Laporan akhir dan presentasi | B | U | B |

**Aturan peninjauan:** tidak ada yang menggabungkan pekerjaannya sendiri tanpa ditinjau anggota lain.

## 10. Jadwal sampai 22 Desember

| Hari | Kukuh | Jose | Abel | Hasil hari itu |
|---|---|---|---|---|
| **Sab 19** | Pengolahan data, metodologi, dan halaman 4 (versi pertama selesai) | Model, API, halaman 5 dan 6 (selesai) | Menjalankan proyek, mengatur kerangka, mulai halaman 1 | API siap dipakai semua halaman |
| **Min 20** | Meninjau pengolahan data, metodologi, dan halaman 4; membantu halaman 3 | Publikasi ke Vercel, meninjau kode, membantu halaman 2 bila perlu | Halaman 1 dan 3, mulai halaman 2 | Halaman 1, 3, dan metodologi tampil di situs publik |
| **Sen 21** | Mencocokkan angka halaman 1–3 dengan berkas mentah | Memperbaiki temuan, menyiapkan laporan dan salindia | Menyelesaikan halaman 2 sebelum siang, uji 3 pengguna sore hari | **Fitur dibekukan pukul 18.00** |
| **Sel 22** | Pemeriksaan angka terakhir | Publikasi akhir dan pengumpulan | Tangkapan layar dan pemeriksaan di ponsel | **Pengumpulan** |

Aturan kerja selama tiga hari ini:

- Semua halaman memakai API yang sudah ada, jadi Abel dan Kukuh tidak perlu saling menunggu.
- Setiap orang menggabungkan pekerjaan paling tidak sekali sehari.
- Setelah fitur dibekukan, hanya kesalahan yang diperbaiki.

### Mengapa Supabase ditunda

Laporan Progres #1 merencanakan PostgreSQL di Supabase. Datanya hanya 1,6 MB dan berubah sekali setahun, sehingga hasil olahan disimpan sebagai satu berkas di dalam situs. Cara ini menghemat waktu, tidak memerlukan kunci rahasia, dan menghilangkan risiko basis data gratis berhenti sementara menjelang penilaian. Bila dosen mewajibkan basis data, hanya `web/lib/data.ts` yang perlu disesuaikan (keputusan K1).

## 11. Risiko

| Risiko | Peluang | Dampak | Tindakan | Penanggung jawab |
|---|---|---|---|---|
| Halaman 1–3 tidak selesai dalam dua hari | Tinggi | Tinggi | Jose mengambil halaman 2 bila belum selesai pada Minggu malam | Jose |
| Dosen mewajibkan basis data | Sedang | Tinggi | Ditanyakan pada Minggu, sebelum fitur dibekukan | Jose |
| Simulasi dianggap prediksi | Tinggi | Tinggi | Judul "Skenario", keterangan tetap, dan rentang kesalahan | Jose |
| Perubahan 2022→2023 dianggap pergeseran nyata | Tinggi | Tinggi | Ditandai, ditolak API untuk peringkat, dan dijelaskan di metodologi | Kukuh |
| Simulasi hanya sedikit lebih baik daripada porsi tetap (kesalahan 2–7% lebih kecil) | Pasti | Sedang | Ditulis terbuka di halaman dan laporan akhir | Jose |
| Pekerjaan hilang atau bentrok | Sedang | Tinggi | Push setiap hari, satu folder per halaman | Semua |

## 12. Keputusan

| # | Pertanyaan | Keputusan atau saran | Status |
|---|---|---|---|
| K1 | Apakah hasil akhir harus memakai Supabase? | Saran: tidak, dengan alasan di bagian 10 | **Terbuka.** Jose bertanya ke dosen, 20 Des |
| K2 | Apakah penggeser −30% sampai +20% bisa diterima? | Saran: ya, dengan bukti di bagian 3 | **Terbuka.** Jose bertanya ke dosen, 20 Des |
| K3 | Apakah perubahan 2022→2023 disebabkan klasifikasi baru? Nama sheet 2023, "Kepmen050", mengarah ke sana, tetapi belum dipastikan. | Tanda "tidak sebanding" tetap dipakai, dan penyebabnya ditulis sebagai dugaan | **Dijawab.** Bila dikelompokkan menurut jenis belanja, nilai tengah pergeseran 2023 hanya 4,9, setara dengan 2024 (4,9). Menurut bidang, nilainya 10,5. Uangnya tidak berpindah; yang berubah adalah penggolongannya. Ditulis sebagai dugaan kuat di halaman metodologi, karena dokumen resminya belum ditemukan. Kukuh |
| K4 | Apakah data ini APBD murni atau perubahan? Berkas hanya mencantumkan tanggal cetak. | Tanggal cetak ditampilkan dan tahapnya ditulis "tidak diketahui" | **Dijawab sebagian.** Pada 2022 dan 2025, berkas ringkas dan berkas fungsi dicetak 2–4 bulan berselang, tetapi total belanja setiap daerah tetap sama. Jadi, kemungkinan besar APBD murni. Ditulis di halaman metodologi dengan catatan "belum bisa dipastikan". Kukuh |
| K5 | Kapan tenggatnya? | 22 Desember 2026 | Selesai |
| K6 | Bagaimana pembagian peran? | Sesuai bagian 9 | Selesai, disetujui tim |
| K7 | Apa bahasa dashboard dan dokumen? | Bahasa Indonesia | Selesai |

## 13. Istilah

| Istilah | Arti |
|---|---|
| APBD | Anggaran tahunan pemerintah daerah |
| Bidang (fungsi) | Salah satu dari sembilan urusan pemerintahan, misalnya Pendidikan |
| Gaji (belanja pegawai) | Gaji dan tunjangan pegawai pemerintah daerah |
| Porsi belanja | Anggaran satu bidang dibagi total belanja |
| Porsi tanpa gaji | Porsi yang dihitung setelah gaji dikeluarkan dari bidang dan dari total |
| Poin | Selisih antara dua persentase |
| Indeks pergeseran | Setengah jumlah perubahan porsi semua bidang, dibaca sebagai persen anggaran yang berpindah antarbidang |
| Kemandirian keuangan | Pendapatan asli daerah dibagi total pendapatan daerah |
| Backtest | Menguji metode dengan menebak tahun yang hasilnya sudah diketahui |

## 14. Sumber

- Data anggaran: [Portal Data APBD, DJPK Kementerian Keuangan](https://djpk.kemenkeu.go.id/?p=5412). Angka "di data kami" dihitung dari 10 berkas di `data/raw/`.
- Transfer ke daerah 2022–2026: Laporan Progres #1, halaman 3.
- Opsen sejak 5 Januari 2025: [modul DJPK](https://djpk.kemenkeu.go.id/wp-content/uploads/2025/08/Modul_PDRD_Opsen_Pajak_Daerah_Edisi_Revisi_upload.pdf) dan [DDTCNews](https://news.ddtc.co.id/berita/nasional/1808004/kemenkeu-sebut-pemda-siap-berlakukan-opsen-pajak-mulai-5-januari-2025).
- Batas belanja pegawai 30% dan pelonggarannya pada 2027: [DDTCNews](https://news.ddtc.co.id/berita/nasional/1821458/ruu-apbn-2027-muat-pasal-yang-merelaksasi-batas-belanja-pegawai-pemda) dan [Tirto](https://tirto.id/kemenkeu-pastikan-belanja-pegawai-daerah-2027-boleh-di-atas-30-hyuC).
- Proyek gratis yang berhenti sementara: [dokumentasi Supabase](https://supabase.com/docs/guides/platform/free-project-pausing).

Informasi peraturan dan layanan di atas berasal dari ringkasan hasil pencarian. Baca teks aslinya sebelum mengutipnya di laporan akhir.
