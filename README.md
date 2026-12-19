# Dashboard Prioritas Belanja Daerah

Dashboard porsi belanja per bidang pada APBD 546 pemerintah daerah di Indonesia, 2022–2026.
Rencana produk ada di [docs/PRD.md](docs/PRD.md) dan spesifikasinya di [docs/SRS.md](docs/SRS.md).

## Menjalankan

Perlu Python 3.14 dan Node.js 22.18 atau lebih baru.

```bash
# 1. Olah data (hanya bila berkas di data/raw berubah)
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python src/build.py          # menulis web/data/apbd.json

# 2. Jalankan web
cd web
npm ci
npm run dev                            # http://localhost:3000
```

## Menguji

```bash
.venv/bin/python -m unittest discover tests
cd web && npm test && npm run build
```

Tes Python juga mencocokkan setiap angka di `web/data/apbd.json` dengan berkas mentah. Untuk mencocokkan data dengan sheet kedua di berkas 2023–2026 secara terpisah:

```bash
.venv/bin/python src/check_sources.py   # mencetak jumlah nilai yang dicocokkan dan selisihnya
```

## Isi repositori

| Lokasi | Isi | Penanggung jawab |
|---|---|---|
| `src/apbd_data.py` | Membaca dan memeriksa berkas Excel | Kukuh |
| `src/check_sources.py` | Mencocokkan data dengan sheet kedua | Kukuh |
| `src/build.py` | Respons anggaran, backtest, kelompok daerah | Jose |
| `web/lib/calc.ts` | Rumus porsi, pergeseran, dan simulasi | Jose |
| `web/lib/data.ts` | Satu-satunya pembaca data untuk web | Jose |
| `web/app/api/` | Semua endpoint API | Jose |
| `web/app/simulasi/`, `web/app/kelompok/` | Halaman 6 dan 5 | Jose |
| `web/app/perbandingan/`, `web/app/metodologi/` | Halaman 4 dan metodologi | Kukuh |
| `web/app/page.tsx`, `web/app/pergeseran/`, `web/app/profil/` | Halaman 1, 2, dan 3 | Abel |
| `web/app/shared.tsx`, `web/app/Filters.tsx`, `web/app/filters.ts` | Warna bidang, grafik, dan pilihan bersama halaman 1–3 | Abel |
| `web/app/layout.tsx`, `web/app/globals.css`, `web/app/Nav.tsx` | Kerangka dan gaya bersama | Abel |

Untuk menambah halaman, buat folder di `web/app/` dan tambahkan tautannya di `web/app/Nav.tsx`. Simpan pilihan pengguna di alamat halaman dengan `setQuery` dari `web/app/url.ts`.

## Publikasi ke Vercel

1. Di Vercel, pilih **Add New > Project** lalu impor repositori ini.
2. Isi **Root Directory** dengan `web`. Pengaturan lain biarkan bawaan.
3. Pilih **Deploy**. Tidak ada kunci rahasia yang perlu diisi.

Setiap push ke `main` memperbarui situs. Bila data berubah, jalankan `src/build.py` dan sertakan `web/data/apbd.json` dalam commit.
