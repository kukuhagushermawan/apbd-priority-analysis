"""Nilai acuan SRS Lampiran C. Jalankan: python -m unittest discover tests"""
import sys
import unittest
from collections import Counter
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import apbd_data  # noqa: E402
import build  # noqa: E402


class TestBuild(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.budget, cls.summary, *_ = apbd_data.load()
        cls.data, cls.warnings = build.build()
        cls.table = build.function_table(cls.budget)

    def test_five_year_regions(self):  # TC-01
        self.assertEqual((self.budget.groupby("region").year.nunique() == 5).sum(), 542)

    def test_totals(self):  # TC-02, TC-04
        t = self.budget.groupby("year").amount.sum() / 1e12
        self.assertEqual([round(v, 1) for v in t], [1200.9, 1278.1, 1382.3, 1400.0, 1249.3])
        self.assertEqual(round(self.table.loc[(2026, "01.01")].sum()), 1381511332957)

    def test_totals_match_summary(self):  # TC-03
        gap = (self.table.sum(axis=1) - self.summary.set_index(["year", "region"])["5"]).abs()
        self.assertEqual(int(gap.max()), 1252)

    def test_regions_with_smaller_budget(self):  # TC-09
        change = self.table.sum(axis=1).groupby(level=1).diff().loc[2026]
        self.assertEqual((change < 0).sum(), 502)

    def test_shares_without_payroll(self):  # TC-13
        s = build.shares(build.function_table(self.budget, payroll=False)).loc[(2026, "01.01")].round(2).tolist()
        self.assertEqual(s, [48.72, 2.0, 16.76, 1.7, 3.98, 16.3, 0.08, 9.83, 0.64])

    def test_shift_index(self):  # TC-07
        s = build.shares(self.table)
        d = s.groupby(level=1).diff().abs().sum(axis=1, min_count=9).dropna() / 2
        self.assertEqual([round(v, 2) for v in d.groupby("year").median()], [10.51, 5.30, 4.60, 5.99])

    def test_shares(self):  # TC-12
        s = build.shares(self.table).loc[(2026, "01.01")].round(2).tolist()
        self.assertEqual(s, [33.01, 1.6, 12.55, 1.29, 2.8, 21.24, 0.04, 26.72, 0.75])

    def test_model_release_rule(self):  # TC-24
        self.assertTrue(self.data["modelPassed"])
        got = [round(t["model"], 3) for t in self.data["backtest"]]
        self.assertEqual(got, [1.568, 1.639, 1.092, 1.385])
        self.assertAlmostEqual(self.data["response"]["kabkota"][4]["b"], 1.98, 2)

    def test_groups(self):
        n = Counter(r["group"] for r in self.data["regions"])
        self.assertEqual(n, {"A": 199, "B": 78, "C": 67, "D": 164, "rendah": 13, "sedang": 12, "tinggi": 13})

    def test_group_count_selection(self):
        chosen, table = self.data["kSelection"]["chosen"], self.data["kSelection"]["table"]
        by_k = {t["k"]: t for t in table}
        self.assertEqual(chosen, 4)
        # Siku kurva ada di k=3 dan k=4; k=4 dipilih karena lebih stabil
        self.assertEqual(sorted(sorted(by_k, key=lambda k: -by_k[k]["elbow"])[:2]), [3, 4])
        self.assertGreater(by_k[4]["stability"], by_k[3]["stability"])
        # Peta kemiripan: kelompok C di kanan, D di atas, B di bawah, A di kiri
        center = {g: np.mean([r["pos"] for r in self.data["regions"] if r["group"] == g], axis=0) for g in "ABCD"}
        self.assertEqual([max(center, key=lambda g: center[g][0]), min(center, key=lambda g: center[g][0])], ["C", "A"])
        self.assertEqual([max(center, key=lambda g: center[g][1]), min(center, key=lambda g: center[g][1])], ["D", "B"])
        inertia = [t["inertia"] for t in table]
        self.assertEqual(inertia, sorted(inertia, reverse=True))

    def test_only_known_warning(self):
        self.assertEqual(len(self.warnings), 1)
        self.assertIn("04.10", self.warnings[0])

    def test_changed_amount_is_rejected(self):  # TC-21
        bad = self.budget.copy()
        bad.loc[0, "amount"] += 1_000_000
        with self.assertRaises(apbd_data.DataError):
            apbd_data.check(bad, self.summary)

    def test_unknown_function_is_rejected(self):  # TC-20
        known = dict(apbd_data.FUNCTIONS)
        try:
            del apbd_data.FUNCTIONS[8]
            with self.assertRaisesRegex(apbd_data.DataError, "Fungsi_2022.*Pariwisata"):
                apbd_data.load()
        finally:
            apbd_data.FUNCTIONS.clear()
            apbd_data.FUNCTIONS.update(known)


if __name__ == "__main__":
    unittest.main()
