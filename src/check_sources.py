"""Mencocokkan data olahan dengan sumber kedua di berkas yang sama (SRS Lampiran C, TC-31).

Berkas 2023-2026 punya sheet berbentuk baris (satu nilai per baris) selain tabel
yang dibaca apbd_data.py. Keduanya disusun dari data yang sama, jadi semua nilai
harus sama. Data 2022 tidak punya sheet kedua.

Jalankan: python src/check_sources.py
"""
import re
import sys
from collections import defaultdict

import openpyxl

from apbd_data import ACCOUNTS, RAW, load

YEARS = [2023, 2024, 2025, 2026]
TOLERANCE = 1  # rupiah; sisa pembulatan desimal


def _row_sheet(path, prefix):
    """Membaca sheet baris pertama yang namanya diawali `prefix` (nama sheet 2025 diawali spasi)."""
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    try:
        name = next(n for n in wb.sheetnames if n.strip().lower().startswith(prefix))
        rows = wb[name].iter_rows(values_only=True)
        head = [str(h or "").strip().lower() for h in next(rows)]
        return name, head, list(rows)
    finally:
        wb.close()


def _number(label):
    """'05. Lingkungan Hidup' -> 5, '5101. Belanja Pegawai' -> '5101'."""
    m = re.match(r"\s*(\d+)\.", str(label or ""))
    return m[1] if m else None


def spending_by_row(year):
    """Belanja per (daerah, bidang, jenis) dari sheet "Datarow Fungsi"."""
    path = RAW / str(year) / f"Anggaran_Belanja_Fungsi_{year}.xlsx"
    _, head, rows = _row_sheet(path, "datarow fungsi")
    col = {k: next(i for i, h in enumerate(head) if h.startswith(k)) for k in ("akun", "kodepemda", "standarfungsi", "nilai")}
    out = defaultdict(float)
    for r in rows:
        if r[col["kodepemda"]]:
            key = (r[col["kodepemda"]], int(_number(r[col["standarfungsi"]])), int(_number(r[col["akun"]])))
            out[key] += r[col["nilai"]] or 0  # satu kombinasi bisa muncul di beberapa baris
    return out


def accounts_by_row(year):
    """Akun ringkasan per daerah dari sheet mentah berkas ringkas."""
    path = RAW / str(year) / f"Anggaran_APBD_Ringkas_{year}.xlsx"
    prefix = {2023: "sheet1", 2024: "sheet1", 2025: "raw", 2026: "raw"}[year]
    _, head, rows = _row_sheet(path, prefix)
    code = head.index("kodepemda")
    value = next(i for i, h in enumerate(head) if h in ("nilaianggaran", "sum"))
    levels = [head.index(h) for h in ("standarutama", "standarkelompok", "standarjenis")]
    out = defaultdict(float)
    for r in rows:
        for i in levels:  # satu baris dihitung di akun utama, kelompok, dan jenisnya
            if (acc := _number(r[i])) in ACCOUNTS:
                out[(r[code], acc)] += r[value] or 0
    return out


def compare():
    """Mengembalikan (jumlah nilai yang dicocokkan, daftar selisih)."""
    budget, summary, *_ = load()
    checked, problems = 0, []
    for year in YEARS:
        rows = spending_by_row(year)
        table = budget[budget.year == year].set_index(["region", "function", "type"]).amount
        for key, v in table.items():
            checked += 1
            if abs(v - rows.get(key, 0)) > TOLERANCE:
                problems.append(f"{year} belanja {key}: tabel {v:,.0f}, baris {rows.get(key, 0):,.0f}")
        if extra := set(rows) - set(table.index):
            problems.append(f"{year} belanja: {len(extra)} kombinasi hanya ada di sheet baris")

        rows = accounts_by_row(year)
        table = summary[summary.year == year].set_index("region")[ACCOUNTS]
        for region, accounts in table.iterrows():
            for acc, v in accounts.items():
                checked += 1
                if abs(v - rows.get((region, acc), 0)) > TOLERANCE:
                    problems.append(f"{year} akun {acc} {region}: tabel {v:,.0f}, baris {rows.get((region, acc), 0):,.0f}")
    return checked, problems


if __name__ == "__main__":
    checked, problems = compare()
    for p in problems[:20]:
        print("SELISIH:", p)
    print(f"{checked:,} nilai dicocokkan, {len(problems)} selisih di atas Rp{TOLERANCE}")
    sys.exit(1 if problems else 0)
