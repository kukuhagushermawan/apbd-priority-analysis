"use client";
// Halaman 1: Ringkasan & Tren (SRS 5.2).
import { useEffect, useState } from "react";
import { FIRST_COMPARABLE_YEAR, pct, points, rupiah } from "../lib/calc.ts";
import { apiQuery, countMatching, filterQuery, type FilterValue, type RegionKey } from "./filters.ts";
import type { Transfer } from "./options.ts";
import { Filters, type FilterOptions } from "./Filters.tsx";
import { FUNCTION_COLORS, FunctionLegend, Section, SharesTable, StackedShares, Status, TrendLine, useApi } from "./shared.tsx";
import { setQuery } from "./url.ts";

type Year = {
  year: number; regionCount: number; total: number; publicServiceOther: number;
  functions: { code: number; name: string; amount: number; share: number }[];
};

export function Ringkasan({ initial, options, regionKeys, transfers }: {
  initial: FilterValue; options: FilterOptions; regionKeys: RegionKey[]; transfers: Record<number, Transfer>;
}) {
  const [f, setF] = useState(initial);
  const lastYear = options.years.at(-1)!;
  useEffect(() => setQuery(filterQuery(f, lastYear)), [f, lastYear]);
  const empty = countMatching(regionKeys, f) === 0;
  const api = useApi<Year[]>(empty ? null : `/api/overview?${apiQuery(f)}`);

  return (
    <>
      <Filters value={f} onChange={setF} options={options} />
      {empty
        ? <p className="card" role="status">Tidak ada daerah yang cocok dengan pilihan ini. Ubah jenis daerah atau provinsi.</p>
        : <>
            <Status error={api.error} loading={api.loading} hasData={!!api.data} retry={api.retry} />
            {api.data && !api.error && <div aria-busy={api.loading} style={{ opacity: api.loading ? 0.6 : 1 }}><Hasil years={api.data} f={f} options={options} transfer={transfers[f.year]} /></div>}
          </>}
    </>
  );
}

function Hasil({ years, f, options, transfer }: { years: Year[]; f: FilterValue; options: FilterOptions; transfer: Transfer }) {
  const present = years.filter((y) => y.regionCount > 0);
  const cur = years.find((y) => y.year === f.year), prev = years.find((y) => y.year === f.year - 1);
  const fnIndex = options.functions.findIndex((x) => x.code === f.fn);
  const fnName = options.functions[fnIndex].name;
  const suffix = f.payroll ? "" : " (tanpa gaji)";

  if (!cur || cur.regionCount === 0) {
    return <p className="card" role="status">Belum ada data {f.year} untuk pilihan ini. Daerah ini baru tercatat mulai {present[0]?.year ?? "tahun berikutnya"}.</p>;
  }
  const largest = cur.functions.reduce((a, b) => (b.share > a.share ? b : a));
  let rise: { title: string; detail: string };
  if (f.year === options.years[0]) rise = { title: "–", detail: "Belum ada data pembanding" };
  else if (f.year < FIRST_COMPARABLE_YEAR || !prev || prev.regionCount === 0) rise = { title: "Tidak sebanding", detail: `Perubahan ${f.year - 1}→${f.year} tidak sebanding karena klasifikasi bidang berubah` };
  else {
    const changes = cur.functions.map((x, i) => ({ name: x.name, change: x.share - prev.functions[i].share }));
    const top = changes.reduce((a, b) => (b.change > a.change ? b : a));
    rise = { title: top.name, detail: `${points(top.change)} dibanding ${f.year - 1}` };
  }
  const pu = cur.functions[0];

  return (
    <>
      <div className="stats">
        <div className="card">Total belanja {f.year}{suffix}<b>{rupiah(cur.total)}</b>{prev && prev.total > 0 && <span className="muted">{cur.total >= prev.total ? "+" : "−"}{pct(Math.abs((cur.total - prev.total) / prev.total) * 100)} dibanding {f.year - 1}</span>}</div>
        <div className="card">Jumlah daerah<b>{cur.regionCount.toLocaleString("id-ID")}</b><span className="muted">Pemerintah daerah dengan data {f.year}</span></div>
        <div className="card">Porsi terbesar<b>{largest.name}</b><span className="muted">{pct(largest.share)} dari total belanja{suffix}</span></div>
        <div className="card">Porsi paling naik<b>{rise.title}</b><span className="muted">{rise.detail}</span></div>
      </div>

      {largest.code === pu.code && pu.amount > 0 && (
        <p className="note" style={{ marginTop: 16 }}>
          <strong>Pelayanan Umum bukan hanya biaya administrasi.</strong> {rupiah(cur.publicServiceOther)} dari {rupiah(pu.amount)} ({pct((cur.publicServiceOther / pu.amount) * 100)}) berupa Belanja Lainnya, sebagian besar dana yang diteruskan ke desa dan pemerintah daerah lain.
          Tanpa bagian itu, porsi Pelayanan Umum menjadi {pct(((pu.amount - cur.publicServiceOther) / (cur.total - cur.publicServiceOther)) * 100)}.
        </p>
      )}
      {cur.regionCount > 1 && (
        <p className="note" style={{ marginTop: 16 }}>
          Total ini menjumlahkan anggaran beberapa daerah, jadi dana yang dianggarkan satu daerah lalu diteruskan ke daerah lain terhitung dua kali. Secara nasional pada {f.year}, jumlahnya {rupiah(transfer.amount)} atau {pct(transfer.share)} dari total belanja semua daerah.
        </p>
      )}

      <Section id="judul-tumpuk" title={`Porsi belanja tiap bidang, ${present[0].year}–${present.at(-1)!.year}${suffix}`}>
        <FunctionLegend functions={options.functions} />
        <StackedShares rows={present.map((y) => ({ year: y.year, shares: y.functions.map((x) => x.share) }))} functions={options.functions} highlight={f.year}
          label={`Grafik batang bertumpuk porsi sembilan bidang per tahun. Angka lengkap ada di tabel di bawahnya.`} />
        <p className="muted" style={{ marginTop: 8 }}>Garis putus-putus menandai perubahan klasifikasi bidang antara 2022 dan 2023, sehingga perubahan di antaranya tidak sebanding. Tahun yang dipilih diberi bingkai.</p>
        <details>
          <summary>Lihat angka</summary>
          <SharesTable rows={present.map((y) => ({ year: y.year, shares: y.functions.map((x) => x.share) }))} functions={options.functions} caption="Porsi belanja tiap bidang per tahun" />
        </details>
      </Section>

      <Section id="judul-garis" title={`Porsi ${fnName}${suffix}, ${present[0].year}–${present.at(-1)!.year}`}>
        <p className="muted">Ganti bidang lewat pilihan Bidang di atas.</p>
        <TrendLine points={present.map((y) => ({ year: y.year, value: y.functions[fnIndex].share }))} color={FUNCTION_COLORS[f.fn]}
          label={`Grafik garis porsi ${fnName}: ${present.map((y) => `${y.year} ${pct(y.functions[fnIndex].share)}`).join(", ")}.`} />
        <p className="muted" style={{ marginTop: 8 }}>
          Rupiah {fnName}: {present.map((y) => `${y.year} ${rupiah(y.functions[fnIndex].amount)}`).join(" · ")}
        </p>
      </Section>
    </>
  );
}
