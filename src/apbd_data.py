"""Membaca dan memeriksa 10 berkas APBD mentah (SRS bagian 3)."""
import re
from collections import Counter
from pathlib import Path

import openpyxl
import pandas as pd

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
FILES = {  # tahun: (berkas fungsi, sheet, berkas ringkas, sheet)
    2022: ("Anggaran-Belanja-Fungsi_2022.xlsx", "Sheet3", "Anggaran_APBD_Ringkas_2022.xlsx", "APBD 2022_FINAL"),
    2023: ("Anggaran_Belanja_Fungsi_2023.xlsx", "Fungsi_Kepmen050", "Anggaran_APBD_Ringkas_2023.xlsx", "Sheet2"),
    2024: ("Anggaran_Belanja_Fungsi_2024.xlsx", "Fungsi Kepmen", "Anggaran_APBD_Ringkas_2024.xlsx", "Sheet2"),
    2025: ("Anggaran_Belanja_Fungsi_2025.xlsx", "Fungsi Kepmen", "Anggaran_APBD_Ringkas_2025.xlsx", "Tabel"),
    2026: ("Anggaran_Belanja_Fungsi_2026.xlsx", "Fungsi Kepmen", "Anggaran_APBD_Ringkas_2026.xlsx", "Tabel"),
}
FUNCTIONS = {
    1: "Pelayanan Umum", 3: "Ketertiban dan Keamanan", 4: "Ekonomi", 5: "Lingkungan Hidup",
    6: "Perumahan dan Fasilitas Umum", 7: "Kesehatan", 8: "Pariwisata", 10: "Pendidikan",
    11: "Perlindungan Sosial",
}
TYPES = [51, 52, 53, 54]  # pegawai, barang dan jasa, modal, lainnya (kode berkas fungsi)
ACCOUNTS = ["4", "41", "42", "5", "5101", "52"]  # kode berkas ringkas; 52 di sini = belanja modal
# Kode lama (2022) -> kode baru (2023+) setelah pemekaran Papua
ALIAS = {
    "26.04": "35.01", "26.16": "35.02", "26.17": "35.03", "26.18": "35.04",
    "26.05": "36.01", "26.06": "36.02", "26.07": "36.03", "26.08": "36.04",
    "26.26": "36.05", "26.27": "36.06", "26.28": "36.07", "26.29": "36.08",
    "26.03": "37.01", "26.13": "37.02", "26.14": "37.03", "26.15": "37.04",
    "26.22": "37.05", "26.23": "37.06", "26.24": "37.07", "26.25": "37.08",
    "32.03": "38.01", "32.04": "38.02", "32.05": "38.03", "32.06": "38.04",
    "32.10": "38.05", "32.11": "38.06",
}
TOLERANCE = 10_000  # rupiah


class DataError(Exception):
    pass


def _rows(path, sheet):
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    if sheet not in wb.sheetnames:
        raise DataError(f"{path.name}: sheet '{sheet}' tidak ada")
    return list(wb[sheet].iter_rows(values_only=True))


def _header(rows, names, path):
    for i, r in enumerate(rows[:20]):
        if str(r[0]).replace(" ", "").lower() in names:
            return i
    raise DataError(f"{path.name}: baris judul tidak ditemukan")


def _is_code(v):
    return bool(re.fullmatch(r"\d\d\.\d\d", str(v)))


def _amount(v, path, where):
    if v is None:
        return 0.0  # sel kosong = nol; totalnya cocok dengan ringkasan
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise DataError(f"{path.name}: nilai bukan angka di {where}: {v!r}")
    return float(v)


def _region(code, year):
    if year == 2022:
        return ALIAS.get(code, code)
    if code in ALIAS:
        raise DataError(f"{year}: kode lama {code} tidak terduga")
    return code


def read_functions(path, sheet, year):
    rows = _rows(path, sheet)
    h = _header(rows, {"kodepemda"}, path)
    cols, func = [], None
    for j in range(2, len(rows[h])):
        func = rows[h][j] or func
        label = rows[h + 1][j]
        if not label:
            continue
        fm, tm = re.match(r"\s*(\d+)\.", str(func)), re.match(r"\s*(\d+)\.", str(label))
        if not fm or int(fm[1]) not in FUNCTIONS or not tm or int(tm[1]) not in TYPES:
            raise DataError(f"{path.name}: bidang atau jenis belanja tidak dikenal: {func!r} / {label!r}")
        cols.append((j, int(fm[1]), int(tm[1])))
    if len({c[1:] for c in cols}) != 36 or len(cols) != 36:
        raise DataError(f"{path.name}: harus ada 36 kolom nilai, ditemukan {len(cols)}")
    data = [r for r in rows[h + 2:] if _is_code(r[0])]
    _check_stated_count(rows[:h], len(data), path)
    out = [
        (year, _region(r[0], year), str(r[1]).strip(), f, t, _amount(r[j], path, f"{r[0]} {f}/{t}"))
        for r in data for j, f, t in cols
    ]
    return pd.DataFrame(out, columns=["year", "region", "name", "function", "type", "amount"]), str(rows[1][0])


def _check_stated_count(top, found, path):
    """Mencocokkan jumlah baris daerah dengan tulisan "Jumlah: N daerah" di atas tabel."""
    for r in top:
        if m := re.search(r"Jumlah:\s*(\d+)\s*daerah", str(r[0] or "")):
            if int(m[1]) != found:
                raise DataError(f"{path.name}: tertulis {m[1]} daerah, terbaca {found} baris")
            return


def read_summary(path, sheet, year):
    rows = _rows(path, sheet)
    h = _header(rows, {"akun"}, path)
    codes = [(j, _region(c, year)) for j, c in enumerate(rows[h]) if _is_code(c)]
    if dup := sorted(c for c, n in Counter(c for _, c in codes).items() if n > 1):
        raise DataError(f"{path.name}: kolom daerah ganda: {dup}")
    out = {}
    for r in rows[h + 1:]:
        m = re.match(r"\s*(\d+)\.", str(r[0] or ""))
        if not m:
            continue
        acc = m[1]
        if year == 2022 and len(acc) == 3:
            acc = f"{acc[:2]}0{acc[2]}"  # 511 -> 5101
        if acc in ACCOUNTS:
            if acc in out:  # baris kedua akan diam-diam menimpa yang pertama
                raise DataError(f"{path.name}: akun {acc} muncul dua kali")
            out[acc] ={reg: _amount(r[j], path, f"{reg} {acc}") for j, reg in codes}
    if missing := set(ACCOUNTS) - set(out):
        raise DataError(f"{path.name}: akun tidak ditemukan: {sorted(missing)}")
    df = pd.DataFrame(out).rename_axis("region").reset_index()
    df.insert(0, "year", year)
    return df, str(rows[1][0])


def check(budget, summary):
    """Menghentikan proses bila data tidak cocok; mengembalikan daftar peringatan."""
    if budget.duplicated(["year", "region", "function", "type"]).any():
        raise DataError("ada baris ganda pada data belanja")
    for year, n in budget.groupby("year").region.nunique().items():
        expected = 542 if year == 2022 else 546
        if n != expected:
            raise DataError(f"{year}: {n} daerah, seharusnya {expected}")
    known = set(budget[budget.year == budget.year.max()].region)
    if unknown := set(budget.region) - known:
        raise DataError(f"kode daerah tidak dikenal: {sorted(unknown)}")
    s = summary.set_index(["year", "region"])
    total = budget.groupby(["year", "region"]).amount.sum()
    if set(total.index) != set(s.index):
        raise DataError("daftar daerah di berkas fungsi dan ringkasan berbeda")
    gap = (total - s["5"]).abs()
    if gap.max() > TOLERANCE:
        raise DataError(f"total belanja {gap.idxmax()} berselisih Rp{gap.max():,.0f} dari ringkasan")
    payroll = budget[budget.type == 51].groupby(["year", "region"]).amount.sum()
    off = (payroll / s["5101"] - 1).abs()
    return [f"belanja pegawai {i} berselisih {v:.1%} dari ringkasan" for i, v in off[off > 0.01].items()]


def load(raw=RAW):
    b, s, sources = [], [], []
    for year, (ff, fs, rf, rs) in FILES.items():
        for reader, file, sheet, sink in ((read_functions, ff, fs, b), (read_summary, rf, rs, s)):
            df, printed = reader(Path(raw) / str(year) / file, sheet, year)
            sink.append(df)
            sources.append({"year": year, "file": file, "printed": re.sub(r"(?i)^.*?(per[ -]|tanggal )", "", printed).strip()})
    budget, summary = pd.concat(b, ignore_index=True), pd.concat(s, ignore_index=True)
    warnings = check(budget, summary)
    names = budget[budget.year == budget.year.max()].drop_duplicates("region").set_index("region").name
    return budget.drop(columns="name"), summary, names, sources, warnings
