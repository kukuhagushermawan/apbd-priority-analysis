"""Uji pembacaan berkas mentah (SRS 5.1 dan 6.1). Jalankan: python -m unittest discover tests"""
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
import apbd_data  # noqa: E402


def summary_file(folder, codes, accounts):
    """Membuat berkas ringkas kecil dengan bentuk yang sama seperti aslinya."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["APBD 2026"])
    ws.append(["*Data dicetak pada tanggal 1 Januari 2026"])
    ws.append([])
    ws.append(["Akun", *codes])
    ws.append([None, *["Daerah"] * len(codes)])
    for acc in accounts:
        ws.append([f"{acc}. Akun", *[1.0] * len(codes)])
    path = Path(folder) / "ringkas.xlsx"
    wb.save(path)
    return path


class TestRawFiles(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.budget, cls.summary, cls.names, cls.sources, _ = apbd_data.load()

    def test_papua_codes_are_mapped_in_2022(self):  # T6
        y2022 = set(self.budget[self.budget.year == 2022].region)
        self.assertIn("35.01", y2022)
        self.assertTrue(y2022.isdisjoint(apbd_data.ALIAS))

    def test_2022_payroll_account_is_read(self):  # T2: 511 -> 5101
        row = self.summary[(self.summary.year == 2022) & (self.summary.region == "01.01")]
        self.assertEqual(row["5101"].item(), 503457718806)

    def test_grand_total_column_is_skipped(self):  # T9
        n = self.summary.groupby("year").region.nunique().tolist()
        self.assertEqual(n, [542, 546, 546, 546, 546])

    def test_latest_names_are_used(self):  # T7
        self.assertEqual(self.names["02.13"], "Kab. Toba")

    def test_decimals_are_kept(self):  # T10
        y2026 = self.budget[self.budget.year == 2026].amount
        self.assertEqual((y2026 % 1 != 0).sum(), 2473)

    def test_print_dates(self):  # DR-07
        got = [s["printed"] for s in self.sources]
        self.assertEqual(got, [
            "22 Agustus 2022", "09 Juni 2022", "12 Mei 2023", "12 Mei 2023", "4 Juli 2024",
            "4 Juli 2024", "18 September 2025", "28 Mei 2025", "6 Agustus 2026", "6 Agustus 2026",
        ])

    def test_dashboard_data_matches_raw_files(self):  # DR-07, DR-10
        built = json.loads((ROOT / "web" / "data" / "apbd.json").read_text(encoding="utf-8"))
        for s in built["sources"]:
            raw = (apbd_data.RAW / str(s["year"]) / s["file"]).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(), s["sha256"], s["file"])

    def test_every_dashboard_value_matches_raw_files(self):
        # Semua halaman membaca apbd.json, jadi angka di sini = angka di layar
        built = json.loads((ROOT / "web" / "data" / "apbd.json").read_text(encoding="utf-8"))
        b = self.budget.set_index(["region", "year", "function", "type"]).amount
        s = self.summary.set_index(["region", "year"])
        functions, checked = [f["code"] for f in built["functions"]], 0
        for r in built["regions"]:
            for year, y in r["years"].items():
                for i, f in enumerate(functions):
                    for j, t in enumerate(built["types"]):
                        self.assertAlmostEqual(y["b"][i][j], b[(r["code"], int(year), f, t)], delta=0.01)
                        checked += 1
                for k, acc in enumerate(apbd_data.ACCOUNTS):
                    self.assertAlmostEqual(y["s"][k], s.loc[(r["code"], int(year)), acc], delta=0.01)
                    checked += 1
        self.assertEqual(checked, (542 + 4 * 546) * (36 + len(apbd_data.ACCOUNTS)))


class TestChecks(unittest.TestCase):
    def test_stated_count_must_match(self):  # DR-06
        top = [("BELANJA FUNGSI",), ("Per 1 Januari 2026",), ("Jumlah: 546 daerah",)]
        apbd_data._check_stated_count(top, 546, Path("fungsi.xlsx"))
        with self.assertRaisesRegex(apbd_data.DataError, "tertulis 546 daerah, terbaca 545"):
            apbd_data._check_stated_count(top, 545, Path("fungsi.xlsx"))

    def test_duplicate_region_column_is_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = summary_file(folder, ["01.00", "01.00"], apbd_data.ACCOUNTS)
            with self.assertRaisesRegex(apbd_data.DataError, "kolom daerah ganda"):
                apbd_data.read_summary(path, "Sheet", 2026)

    def test_duplicate_account_is_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = summary_file(folder, ["01.00"], [*apbd_data.ACCOUNTS, "5"])
            with self.assertRaisesRegex(apbd_data.DataError, "akun 5 muncul dua kali"):
                apbd_data.read_summary(path, "Sheet", 2026)

    def test_small_summary_file_is_read(self):
        with tempfile.TemporaryDirectory() as folder:
            path = summary_file(folder, ["01.00", "01.01", "Grand Total"], apbd_data.ACCOUNTS)
            df, printed = apbd_data.read_summary(path, "Sheet", 2026)
        self.assertEqual(df.region.tolist(), ["01.00", "01.01"])
        self.assertIn("1 Januari 2026", printed)


if __name__ == "__main__":
    unittest.main()
