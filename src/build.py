"""Menghitung respons anggaran, backtest, dan kelompok daerah, lalu menulis web/data/apbd.json.

Jalankan: python src/build.py
"""
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

from apbd_data import ACCOUNTS, FILES, FUNCTIONS, RAW, TYPES, load

OUT = Path(__file__).resolve().parents[1] / "web" / "data" / "apbd.json"
BASE = 2026
TRAIN = [2024, 2025, 2026]  # 2022->2023 tidak sebanding (SRS 4.5)
GROUP_NAMES = {
    "A": "Pelayanan umum dan kesehatan dominan", "B": "Ekonomi dan perumahan dominan",
    "C": "Kemandirian tinggi", "rendah": "Kemandirian rendah", "sedang": "Kemandirian sedang",
    "tinggi": "Kemandirian tinggi",
}


def kind(region):
    return "provinsi" if region.endswith(".00") else "kabkota"


def shares(table):
    return table.div(table.sum(axis=1), axis=0) * 100


def function_table(budget, payroll=True):
    b = budget if payroll else budget[budget.type != 51]
    return b.pivot_table(index=["year", "region"], columns="function", values="amount", aggfunc="sum")


def fit_response(table, kinds, years):
    """Satu respons per bidang untuk seluruh daerah sejenis (SRS 4.8 langkah 1)."""
    total = np.log(table.sum(axis=1))
    dt = total.groupby(level=1).diff().clip(-0.7, 0.7)
    df = np.log(table.where(table > 0)).groupby(level=1).diff().clip(-1.5, 1.5)
    use = table.index.get_level_values(0).isin(years) & kinds & dt.notna().values
    b = {}
    for f in table:
        m = use & df[f].notna().values
        b[f] = np.polyfit(dt[m], df[f][m], 1)[0]
    return pd.Series(b)


def simulate(share, growth, b):
    raw = share * np.exp(np.outer(np.log1p(growth), b))
    return raw.div(raw.sum(axis=1), axis=0) * 100


def backtest(table, kinds, year):
    """Memperkirakan `year` hanya dari perubahan tahun-tahun sebelumnya."""
    b = fit_response(table, kinds, [y for y in TRAIN if y < year])
    s, total = shares(table), table.sum(axis=1)
    regions = [r for r in table.loc[year].index if kinds[table.index.get_loc((year, r))]]
    before, actual = s.loc[year - 1].loc[regions], s.loc[year].loc[regions]
    growth = total.loc[year].loc[regions] / total.loc[year - 1].loc[regions] - 1
    error = (simulate(before, growth, b) - actual).abs()
    return {"year": year, "noChange": (before - actual).abs().mean().mean(), "model": error.mean().mean()}, error.quantile(0.8)


def build_response(table):
    out, tests, passed = {}, [], True
    kind_of = np.array([kind(r) for r in table.index.get_level_values(1)])
    for k in ("provinsi", "kabkota"):
        for year in (2025, 2026):
            result, band = backtest(table, kind_of == k, year)
            tests.append({"kind": k, **result})
            passed &= result["model"] < result["noChange"]
        b = fit_response(table, kind_of == k, TRAIN)
        out[k] = {int(f): {"b": b[f], "range": band[f]} for f in table}
    if not passed:  # aturan rilis: jangan tampilkan model yang kalah dari "porsi tetap"
        out = {k: {f: {"b": 1.0, "range": v["range"]} for f, v in d.items()} for k, d in out.items()}
    return out, tests, bool(passed)


def build_groups(budget, summary):
    s = shares(function_table(budget, payroll=False)).loc[BASE]
    a = summary[summary.year == BASE].set_index("region")
    selfrel = a["41"] / a["4"] * 100
    kab = [r for r in s.index if kind(r) == "kabkota"]
    x = StandardScaler().fit_transform(np.c_[s.loc[kab], selfrel.loc[kab]])
    label = pd.Series(KMeans(3, n_init=10, random_state=42).fit_predict(x), index=kab)
    # Nomor kelompok bisa tertukar antar-run, jadi huruf ditentukan dari profilnya
    c = selfrel.loc[kab].groupby(label).mean().idxmax()
    b = s.loc[kab, 4].groupby(label).mean().drop(c).idxmax()
    groups = label.map(lambda v: "C" if v == c else "B" if v == b else "A")
    prov = selfrel[[r for r in s.index if kind(r) == "provinsi"]]
    levels = pd.qcut(prov, 3, labels=["rendah", "sedang", "tinggi"]).astype(str)
    return pd.concat([levels, groups]).to_dict()


def build(raw=RAW):
    budget, summary, names, sources, warnings = load(raw)
    table = function_table(budget)
    response, tests, passed = build_response(table)
    groups = build_groups(budget, summary)
    amounts = budget.sort_values(["year", "region", "function", "type"]).groupby(["region", "year"]).amount
    acc = summary.set_index(["region", "year"])[ACCOUNTS]  # urutan isi "s" di apbd.json
    regions = []
    for code in sorted(names.index):
        word = names[code].split()[0]
        years = {}
        for year in FILES:
            if (code, year) in acc.index:
                v = [round(x, 2) for x in amounts.get_group((code, year))]
                years[year] = {"b": [v[i:i + 4] for i in range(0, 36, 4)], "s": [round(x, 2) for x in acc.loc[(code, year)]]}
        regions.append({
            "code": code, "name": names[code], "province": names[code[:2] + ".00"].removeprefix("Provinsi "),
            "type": {"Provinsi": "provinsi", "Kab.": "kabupaten", "Kota": "kota"}[word],
            "group": groups[code], "years": years,
        })
    for s in sources:
        s["sha256"] = hashlib.sha256((Path(raw) / str(s["year"]) / s["file"]).read_bytes()).hexdigest()
    return {
        "years": list(FILES), "functions": [{"code": c, "name": n} for c, n in FUNCTIONS.items()], "types": TYPES,
        "sources": sources, "groupNames": GROUP_NAMES, "response": response, "backtest": tests,
        "modelPassed": passed, "regions": regions,
    }, warnings


if __name__ == "__main__":
    data, warnings = build()
    for w in warnings:
        print("PERINGATAN:", w)
    for t in data["backtest"]:
        print(f"backtest {t['kind']} {t['year']}: porsi tetap {t['noChange']:.3f}, model {t['model']:.3f}")
    print("aturan rilis model:", "LULUS" if data["modelPassed"] else "GAGAL, memakai porsi tetap")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(OUT)  # tidak pernah meninggalkan berkas setengah jadi
    print(f"{OUT} ({OUT.stat().st_size / 1e6:.1f} MB, {len(data['regions'])} daerah)")
