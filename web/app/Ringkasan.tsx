"use client";
// Halaman 1: Ringkasan & Tren (SRS 6.3).
import Link from "next/link";
import { useEffect, useState } from "react";
import { FIRST_COMPARABLE_YEAR, STABLE_LIMIT, direction, pct, points, rupiah, type Direction } from "../lib/calc.ts";
import { apiQuery, countByType, countMatching, filterQuery, type FilterValue, type RegionKey } from "./filters.ts";
import { Filters, type FilterOptions } from "./Filters.tsx";
import { Icon } from "./icons.tsx";
import type { Transfer } from "./options.ts";
import { Prioritas } from "./Prioritas.tsx";
import { Empty, FUNCTION_COLORS, FunctionLegend, PriorityLine, Section, SharesTable, StackedShares, Status, TrendLine, useApi } from "./shared.tsx";
import { Delta, Kpi, Term } from "./ui.tsx";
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
        ? <Empty>Tidak ada daerah yang cocok dengan pilihan ini. Ubah jenis daerah atau provinsi.</Empty>
        : <>
            <Status error={api.error} loading={api.loading} hasData={!!api.data} retry={api.retry} />
            {api.data && !api.error && <div aria-busy={api.loading} style={{ opacity: api.loading ? 0.6 : 1 }}><Hasil years={api.data} f={f} options={options} transfer={transfers[f.year]} regionKeys={regionKeys} onPick={(fn) => setF({ ...f, fn })} /></div>}
          </>}
    </>
  );
}

const PUBLIC_SERVICE = 1;

function Hasil({ years, f, options, transfer, regionKeys, onPick }: {
  years: Year[]; f: FilterValue; options: FilterOptions; transfer: Transfer; regionKeys: RegionKey[]; onPick: (fn: number) => void;
}) {
  const present = years.filter((y) => y.regionCount > 0);
  const cur = years.find((y) => y.year === f.year), prev = years.find((y) => y.year === f.year - 1);
  const fnIndex = options.functions.findIndex((x) => x.code === f.fn);
  const fnName = options.functions[fnIndex].name;
  const suffix = f.payroll ? "" : " (tanpa gaji)";

  if (!cur || cur.regionCount === 0) {
    return <Empty>Belum ada data {f.year} untuk pilihan ini. Daerah ini baru tercatat mulai {present[0]?.year ?? "tahun berikutnya"}.</Empty>;
  }
  const hasPrev = !!prev && prev.regionCount > 0;
  const comparable = hasPrev && f.year >= FIRST_COMPARABLE_YEAR;
  const largest = cur.functions.reduce((a, b) => (b.share > a.share ? b : a));
  const picked = cur.functions[fnIndex];
  const pu = cur.functions[0];
  const growth = hasPrev ? ((cur.total - prev.total) / prev.total) * 100 : null;
  const counts = countByType(regionKeys, f, f.year);
  const range = `${present[0].year}–${present.at(-1)!.year}`;
  const rows = present.map((y) => ({ year: y.year, shares: y.functions.map((x) => x.share) }));
  // Garis tren: bidang pilihan, dibandingkan dengan Pelayanan Umum sebagai porsi terbesar nasional
  const lineFor = (i: number) => ({ name: options.functions[i].name, color: FUNCTION_COLORS[options.functions[i].code], points: present.map((y) => ({ year: y.year, value: y.functions[i].share })) });
  const series = f.fn === PUBLIC_SERVICE ? [lineFor(fnIndex)] : [lineFor(0), lineFor(fnIndex)];
  const pickedChange = !hasPrev ? "Tahun pertama data" : !comparable
    ? <>Perubahan dari {f.year - 1} <Term k="sebanding">tidak sebanding</Term></>
    : <><Delta value={picked.share - prev.functions[fnIndex].share} text={points(picked.share - prev.functions[fnIndex].share)} /> dari {f.year - 1}</>;

  return (
    <>
      <div className="stats">
        <Kpi label={`Total belanja ${f.year}${suffix}`} value={rupiah(cur.total)}
          detail={growth === null ? "Tahun pertama data" : <><Delta value={growth} text={`${growth >= 0 ? "+" : "−"}${pct(Math.abs(growth))}`} /> dari {f.year - 1}</>} />
        <Kpi label={`Jumlah daerah ${f.year}`} value={cur.regionCount.toLocaleString("id-ID")}
          detail={[["provinsi", "provinsi"], ["kabupaten", "kab."], ["kota", "kota"]].filter(([k]) => counts[k as keyof typeof counts] > 0).map(([k, n]) => `${counts[k as keyof typeof counts]} ${n}`).join(" · ")} />
        <Kpi label={<><Term k="prioritas">Prioritas utama</Term> {f.year}</>} value={`${largest.name} ${pct(largest.share)}`} small detail={`Porsi terbesar dari total belanja${suffix}`} />
        <Kpi label={`Porsi ${fnName} ${f.year}`} value={pct(picked.share)} detail={pickedChange} />
      </div>

      <div className="grid-2">
        <Section id="judul-tumpuk" title={`Komposisi Belanja Daerah, ${range}${suffix}`} sub="Setiap batang adalah 100% belanja satu tahun, dibagi ke sembilan bidang.">
          <div className="chart-split">
            <StackedShares rows={rows} functions={options.functions} highlight={f.year}
              label="Grafik batang bertumpuk porsi sembilan bidang per tahun. Angka lengkap ada di tabel di bawahnya." />
            <FunctionLegend functions={options.functions} />
          </div>
          <PriorityLine functions={options.functions} values={cur.functions.map((x) => x.share)} label={`Urutan prioritas ${f.year}:`} />
          <details>
            <summary>Tampilkan tabel data</summary>
            <SharesTable rows={rows} functions={options.functions} caption="Porsi belanja tiap bidang per tahun" />
          </details>
        </Section>

        <Section id="judul-garis" title={`Tren Porsi Belanja ${fnName}, ${range}${suffix}`}
          sub={series.length > 1 ? "Dibandingkan dengan Pelayanan Umum. Ganti bidang lewat filter Bidang." : "Ganti bidang lewat filter Bidang."}>
          <TrendLine series={series} label={`Grafik garis porsi ${series.map((s) => `${s.name}: ${s.points.map((p) => `${p.year} ${pct(p.value)}`).join(", ")}`).join("; ")}.`} />
          {series.length > 1 && <ul className="legend">{series.map((s) => <li key={s.name}><span className="key" style={{ background: s.color }} />{s.name}</li>)}</ul>}
          <details>
            <summary>Tampilkan anggaran {fnName}</summary>
            <div className="scroll" tabIndex={0} role="region" aria-label={`Anggaran ${fnName} dalam rupiah`}>
              <table>
                <thead><tr><th scope="col">Tahun</th><th scope="col">Anggaran</th><th scope="col">Porsi</th></tr></thead>
                <tbody>{present.map((y) => <tr key={y.year}><td>{y.year}</td><td>{rupiah(y.functions[fnIndex].amount)}</td><td>{pct(y.functions[fnIndex].share)}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </Section>
      </div>

      <ShareChanges years={present} suffix={suffix} />

      {cur.regionCount > 1 && <Prioritas f={f} firstFunction={options.functions[0].code} suffix={suffix} onPick={onPick} />}

      <div className="grid-2">
        <Section id="judul-catatan" title="Catatan Interpretasi Data">
          <ul className="notes">
            <li><strong>Perubahan klasifikasi fungsi tahun 2023.</strong>Angka 2022 dan 2023 tidak dapat dibandingkan langsung; lonjakan porsi pada tahun itu bukan perubahan prioritas. Segmen ini ditandai garis putus-putus.</li>
            {largest.code === pu.code && pu.amount > 0 && (
              <li><strong>Cakupan fungsi Pelayanan Umum.</strong>{pct((cur.publicServiceOther / pu.amount) * 100)} anggaran fungsi ini ({rupiah(cur.publicServiceOther)}) berupa Belanja Lainnya, sebagian besar dana untuk desa dan daerah lain. Tanpa bagian itu, porsinya {pct(((pu.amount - cur.publicServiceOther) / (cur.total - cur.publicServiceOther)) * 100)}.</li>
            )}
            {cur.regionCount > 1 && (
              <li><strong>Penghitungan ganda transfer antardaerah.</strong>Dana yang diteruskan antardaerah tercatat di dua anggaran: {rupiah(transfer.amount)} atau {pct(transfer.share)} dari total belanja semua daerah pada {f.year}.</li>
            )}
          </ul>
          <p className="chart-foot"><Link href="/metodologi">Baca metodologi lengkap</Link></p>
        </Section>
        <section className="card cta" aria-labelledby="judul-cta">
          <h2 id="judul-cta">Simulasi Skenario 2027</h2>
          <p>Lihat bagaimana pembagian anggaran bisa berubah bila total belanja naik atau turun. Hasilnya skenario, bukan prediksi.</p>
          <Link className="btn primary" href="/simulasi">Mulai simulasi <Icon name="arrow" size={16} /></Link>
        </section>
      </div>
    </>
  );
}

const DIRECTIONS: [Direction, string][] = [["naik", "Porsi naik"], ["turun", "Porsi turun"], ["tetap", "Relatif tetap"]];

/** Bidang yang porsinya naik, turun, atau relatif tetap sejak 2023, tahun pertama dengan klasifikasi yang sama. */
function ShareChanges({ years, suffix }: { years: Year[]; suffix: string }) {
  const first = years.find((y) => y.year === FIRST_COMPARABLE_YEAR - 1), last = years.at(-1)!;
  if (!first || last.year === first.year) return null;
  const rows = last.functions.map((x, i) => ({ ...x, from: first.functions[i].share, change: x.share - first.functions[i].share }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  return (
    <Section id="judul-perubahan" title={`Bidang yang Porsinya Naik, Turun, dan Relatif Tetap, ${first.year}–${last.year}${suffix}`}
      sub={`Dihitung dari ${first.year} karena klasifikasi bidang pada 2022 berbeda. Relatif tetap berarti berubah kurang dari ${String(STABLE_LIMIT).replace(".", ",")} poin.`}>
      <div className="changes">
        {DIRECTIONS.map(([key, name]) => {
          const list = rows.filter((x) => direction(x.change) === key);
          return (
            <div key={key}>
              <h3>{name} <span className="muted">({list.length} bidang)</span></h3>
              {list.length === 0 ? <p className="muted">Tidak ada.</p> : (
                <ul>{list.map((x) => (
                  <li key={x.code}>
                    <span><span className="key" style={{ background: FUNCTION_COLORS[x.code] }} />{x.name}</span>
                    <strong>{points(x.change)}</strong>
                    <span className="muted">{pct(x.from)} → {pct(x.share)}</span>
                  </li>
                ))}</ul>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}
