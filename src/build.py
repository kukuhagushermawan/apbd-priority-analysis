"""Menghitung respons anggaran, backtest, dan kelompok daerah, lalu menulis web/data/apbd.json.

Jalankan: python src/build.py
"""
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import StandardScaler

from apbd_data import ACCOUNTS, FILES, FUNCTIONS, RAW, TYPES, load

OUT = Path(__file__).resolve().parents[1] / "web" / "data" / "apbd.json"
BASE = 2026
TRAIN = [2024, 2025, 2026]  # 2022->2023 tidak sebanding (SRS 5.3)
GROUP_NAMES = {
    "A": "Pelayanan umum dominan", "B": "Ekonomi dan perumahan menonjol",
    "C": "Kemandirian tinggi", "D": "Kesehatan menonjol", "rendah": "Kemandirian rendah", "sedang": "Kemandirian sedang",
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
    """Satu respons per bidang untuk seluruh daerah sejenis (SRS 5.3)."""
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


def choose_k(x, k_max=10, repeats=30):
    """Memilih jumlah kelompok: elbow menyaring calon, kestabilan menentukan pilihan akhir."""
    fits = {k: KMeans(k, n_init=10, random_state=42).fit(x) for k in range(1, k_max + 1)}
    first, last = fits[1].inertia_, fits[k_max].inertia_
    table = []
    for k, fit in fits.items():
        # Jarak kurva inersia ke garis lurus antara k=1 dan k=k_max; titik terjauh adalah siku
        distance = (1 - (k - 1) / (k_max - 1) - (fit.inertia_ - last) / (first - last)) / 2 ** 0.5
        again = [KMeans(k, n_init=10, random_state=s).fit_predict(x) for s in range(repeats)] if k > 1 else []
        table.append({
            "k": k, "inertia": round(float(fit.inertia_), 2), "elbow": round(float(distance), 4),
            "silhouette": round(float(silhouette_score(x, fit.labels_)), 4) if k > 1 else None,
            "stability": round(float(np.mean([adjusted_rand_score(fit.labels_, a) for a in again])), 4) if k > 1 else None,
        })
    peak = max(t["elbow"] for t in table)
    candidates = [t for t in table if t["elbow"] >= 0.95 * peak]
    return max(candidates, key=lambda t: t["stability"])["k"], table


def similarity_map(x):
    """Peta dua sumbu (PCA) dari semua ukuran, supaya jarak antartitik mencerminkan kemiripan pola."""
    pca = PCA(2).fit(x)
    # Tanda sumbu PCA bebas, jadi dikunci: kanan = lebih mandiri, atas = porsi Kesehatan lebih besar
    sign = np.sign([pca.components_[0][9], pca.components_[1][5]])
    return pca.transform(x) * sign, float(pca.explained_variance_ratio_.sum() * 100)


def build_groups(budget, summary):
    s = shares(function_table(budget, payroll=False)).loc[BASE]
    a = summary[summary.year == BASE].set_index("region")
    selfrel = a["41"] / a["4"] * 100
    kab = [r for r in s.index if kind(r) == "kabkota"]
    x = StandardScaler().fit_transform(np.c_[s.loc[kab], selfrel.loc[kab]])
    k, k_table = choose_k(x)
    if k != 4:
        raise ValueError(f"Jumlah kelompok terpilih {k}, sedangkan GROUP_NAMES ditulis untuk 4 kelompok. Periksa kembali nama kelompok.")
    label = pd.Series(KMeans(k, n_init=10, random_state=42).fit_predict(x), index=kab)
    # Nomor kelompok bisa tertukar antar-run, jadi huruf ditentukan dari profilnya
    c = selfrel.loc[kab].groupby(label).mean().idxmax()
    b = s.loc[kab, 4].groupby(label).mean().drop(c).idxmax()
    d = s.loc[kab, 7].groupby(label).mean().drop([c, b]).idxmax()
    groups = label.map(lambda v: {c: "C", b: "B", d: "D"}.get(v, "A"))
    prov = selfrel[[r for r in s.index if kind(r) == "provinsi"]]
    levels = pd.qcut(prov, 3, labels=["rendah", "sedang", "tinggi"]).astype(str)
    points, explained = similarity_map(x)
    position = {r: [round(float(v), 3) for v in p] for r, p in zip(kab, points)}
    return pd.concat([levels, groups]).to_dict(), {"chosen": k, "table": k_table, "mapShare": round(explained, 1)}, position


def build(raw=RAW):
    budget, summary, names, sources, warnings = load(raw)
    table = function_table(budget)
    response, tests, passed = build_response(table)
    groups, k_selection, position = build_groups(budget, summary)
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
            "group": groups[code], **({"pos": position[code]} if code in position else {}), "years": years,
        })
    for s in sources:
        s["sha256"] = hashlib.sha256((Path(raw) / str(s["year"]) / s["file"]).read_bytes()).hexdigest()
    return {
        "years": list(FILES), "functions": [{"code": c, "name": n} for c, n in FUNCTIONS.items()], "types": TYPES,
        "sources": sources, "groupNames": GROUP_NAMES, "kSelection": k_selection, "response": response, "backtest": tests,
        "modelPassed": passed, "regions": regions,
    }, warnings


if __name__ == "__main__":
    data, warnings = build()
    for w in warnings:
        print("PERINGATAN:", w)
    for t in data["backtest"]:
        print(f"backtest {t['kind']} {t['year']}: porsi tetap {t['noChange']:.3f}, model {t['model']:.3f}")
    print("jumlah kelompok terpilih:", data["kSelection"]["chosen"])
    print("aturan rilis model:", "LULUS" if data["modelPassed"] else "GAGAL, memakai porsi tetap")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(OUT)  # tidak pernah meninggalkan berkas setengah jadi
    print(f"{OUT} ({OUT.stat().st_size / 1e6:.1f} MB, {len(data['regions'])} daerah)")
