"""Uji pencocokan dengan sumber kedua (SRS Lampiran C, TC-31). Jalankan: python -m unittest discover tests"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import check_sources  # noqa: E402


class TestSecondSource(unittest.TestCase):
    def test_all_values_match_row_sheets(self):
        checked, problems = check_sources.compare()
        # 4 tahun x 546 daerah x (36 nilai belanja + akun ringkasan)
        self.assertEqual(checked, 4 * 546 * (36 + len(check_sources.ACCOUNTS)))
        self.assertEqual(problems, [])


if __name__ == "__main__":
    unittest.main()
