"use client";
// Halaman 2: Deteksi Pergeseran (SRS 5.3).
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { FIRST_COMPARABLE_YEAR, indexValue, points, rupiah, type RegionType } from "../../lib/calc.ts";
import { apiQuery, countMatching, filterQuery, type FilterValue, type RegionKey } from "../filters.ts";
import { Filters, type FilterOptions } from "../Filters.tsx";
import { Empty, FUNCTION_COLORS, Section, inkOn, Status, useApi } from "../shared.tsx";
import { Note, Term } from "../ui.tsx";
import { setQuery } from "../url.ts";

type ShiftFn = { code: number; name: string; change: number; payrollChange: number; nonPayrollChange: number };
type ShiftYear = { year: number; comparable: boolean; functions: ShiftFn[] };
type Driver = { code: string; name: string; contribution: number };
type Drivers = { year: number; change: number; up: Driver[]; down: Driver[] };
type Ranked = { code: string; name: string; type: RegionType; province: string; shiftIndex: number };

const NOT_COMPARABLE = "tidak sebanding";
const TYPE_NAMES: Record<RegionType, string> = { provinsi: "Provinsi", kabupaten: "Kabupaten", kota: "Kota" };

/** Biru berarti turun, emas naik, hampir putih tetap (FR-PRG-01). */
function heat(v: number, max: number) {
  const t = Math.max(-1, Math.min(1, max > 0 ? v / max : 0));
  const base = [248, 247, 244], to = t < 0 ? [29, 75, 125] : [222, 160, 40];
  const hex = `#${base.map((b, i) => Math.round(b + (to[i] - b) * Math.abs(t)).toString(16).padStart(2, "0")).join("")}`;
  return { background: hex, color: inkOn(hex) };
}

export function Pergeseran({ initial, options, regionKeys }: { initial: FilterValue; options: FilterOptions; regionKeys: RegionKey[] }) {
  const [f, setF] = useState(initial);
  const lastYear = options.years.at(-1)!;
  useEffect(() => setQuery(filterQuery(f, lastYear)), [f, lastYear]);
  const empty = countMatching(regionKeys, f) === 0;
  const comparable = f.year >= FIRST_COMPARABLE_YEAR;
  const shifts = useApi<ShiftYear[]>(empty ? null : `/api/shifts?${apiQuery(f)}`);
  const drivers = useApi<Drivers>(empty || !comparable ? null : `/api/shifts/drivers?${apiQuery(f, { year: String(f.year), function: String(f.fn) })}`);
  const ranking = useApi<Ranked[]>(empty || !comparable ? null : `/api/shifts/ranking?${apiQuery(f, { year: String(f.year), limit: "10" })}`);
  const fnName = options.functions.find((x) => x.code === f.fn)!.name;
  const gaji = f.payroll ? "" : "?gaji=tanpa";

  if (empty) {
    return <><Filters value={f} onChange={setF} options={options} yearLabel="Tahun perubahan" />
      <Empty>Tidak ada daerah yang cocok dengan pilihan ini. Ubah jenis daerah atau provinsi.</Empty></>;
  }
  const skipped = <p className="muted">Tidak ditampilkan untuk perubahan {f.year - 1}→{f.year} karena tidak sebanding. Pilih tahun 2024, 2025, atau 2026.</p>;

  return (
    <>
      <Filters value={f} onChange={setF} options={options} yearLabel="Tahun perubahan" />
      <Status error={shifts.error} loading={shifts.loading} hasData={!!shifts.data} retry={shifts.retry} />
      {shifts.data && !shifts.error && (
        <div aria-busy={shifts.loading} style={{ opacity: shifts.loading ? 0.6 : 1 }}>
          <Heatmap years={shifts.data} f={f} onPick={(year, fn) => setF({ ...f, year, fn })} />
          {!comparable && (
            <Note title={`Perubahan ${f.year - 1}→${f.year} tidak sebanding.`}>
              Klasifikasi bidang berubah mulai 2023, jadi perubahan tahun ini terutama karena cara pencatatan, bukan perubahan prioritas.
            </Note>
          )}
          <Section id="judul-penyebab" title={`Kontribusi Daerah terhadap Perubahan Porsi ${fnName}, ${f.year - 1}→${f.year}${f.payroll ? "" : " (tanpa gaji)"}`}>
            {!comparable ? skipped : (
              <>
                <Status error={drivers.error} loading={drivers.loading} hasData={!!drivers.data} retry={drivers.retry} />
                {drivers.data && !drivers.error && <DriverLists d={drivers.data} gaji={gaji} />}
              </>
            )}
          </Section>
          <RupiahChange year={shifts.data.find((y) => y.year === f.year)!} skipped={skipped} />
        </div>
      )}
      <Section id="judul-peringkat" title={<>Sepuluh Daerah dengan <Term k="indeks">Indeks Pergeseran</Term> Tertinggi, {f.year}{f.payroll ? "" : " (tanpa gaji)"}</>}
        sub="Nilai 10 berarti sekitar 10% anggaran daerah itu berpindah antarbidang dibanding tahun sebelumnya.">
        {!comparable ? skipped : (
          <>
            <Status error={ranking.error} loading={ranking.loading} hasData={!!ranking.data} retry={ranking.retry} />
            {ranking.data && !ranking.error && <Ranking rows={ranking.data} gaji={gaji} />}
          </>
        )}
      </Section>
    </>
  );
}

function Heatmap({ years, f, onPick }: { years: ShiftYear[]; f: FilterValue; onPick: (year: number, fn: number) => void }) {
  // Skala warna hanya dari tahun yang sebanding (SRS 4.5)
  const max = Math.max(1e-9, ...years.filter((y) => y.comparable).flatMap((y) => y.functions.map((x) => Math.abs(x.change))));
  const functions = years[0].functions;
  return (
    <Section id="judul-peta" title={`Matriks Perubahan Porsi per Bidang${f.payroll ? "" : " (tanpa gaji)"}`}
      sub={<>Setiap kotak adalah selisih porsi dibanding tahun sebelumnya, dalam <Term k="poin">poin</Term>. Klik kotak untuk melihat daerah penyebabnya.</>}>
      <ul className="legend">
        <li><span className="key" style={heat(-max, max)} />Porsi turun (paling gelap {points(-max)})</li>
        <li><span className="key" style={{ ...heat(0, max), border: "1px solid var(--line-strong)" }} />Hampir tetap</li>
        <li><span className="key" style={heat(max, max)} />Porsi naik (paling gelap {points(max)})</li>
        <li><span className="key hatch" style={{ border: "1px solid var(--line-strong)" }} /><Term k="sebanding">Tidak sebanding</Term></li>
      </ul>
      <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-peta">
        <table className="heat">
          <thead><tr><th scope="col">Bidang</th>{years.map((y) => <th scope="col" key={y.year}>{y.year - 1}→{y.year}</th>)}</tr></thead>
          <tbody>{functions.map((fn, i) => (
            <tr key={fn.code}>
              <th scope="row" className="left"><span className="key" style={{ background: FUNCTION_COLORS[fn.code] }} />{fn.name}</th>
              {years.map((y) => {
                const v = y.functions[i].change, picked = y.year === f.year && fn.code === f.fn;
                return (
                  <td key={y.year}>
                    <button className={y.comparable ? undefined : "hatch"} style={y.comparable ? heat(v, max) : undefined} aria-pressed={picked}
                      aria-label={`${fn.name}, ${y.year - 1} ke ${y.year}: ${points(v)}${y.comparable ? "" : `, ${NOT_COMPARABLE}`}`} onClick={() => onPick(y.year, fn.code)}>
                      {points(v)}{!y.comparable && <small>{NOT_COMPARABLE}</small>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Section>
  );
}

function DriverLists({ d, gaji }: { d: Drivers; gaji: string }) {
  const list = (rows: Driver[], empty: string) => rows.length === 0 ? <p className="muted">{empty}</p> : (
    <ol className="drivers">{rows.map((r) => <li key={r.code}><div><Link prefetch={false} href={`/profil/${r.code}${gaji}`}>{r.name}</Link><span>{points(r.contribution)}</span></div></li>)}</ol>
  );
  return (
    <>
      <p className="muted">Perubahan porsi nasional: <strong>{points(d.change)}</strong>. Angka di samping nama adalah sumbangan daerah itu; jumlah semua sumbangan sama dengan perubahan porsi.</p>
      <div className="split">
        <div><h3>Kontribusi Kenaikan Terbesar</h3>{list(d.up, "Tidak ada daerah yang menaikkan porsi ini.")}</div>
        <div><h3>Kontribusi Penurunan Terbesar</h3>{list(d.down, "Tidak ada daerah yang menurunkan porsi ini.")}</div>
      </div>
    </>
  );
}

function RupiahChange({ year, skipped }: { year: ShiftYear; skipped: ReactNode }) {
  const max = Math.max(1, ...year.functions.flatMap((x) => [Math.abs(x.payrollChange), Math.abs(x.nonPayrollChange)]));
  const bar = (v: number) => {
    const w = (Math.abs(v) / max) * 50;
    return { left: `${v < 0 ? 50 - w : 50}%`, width: `${w}%` };
  };
  return (
    <Section id="judul-rupiah" title={`Perubahan Nominal Anggaran per Bidang, ${year.year - 1}→${year.year}`}>
      {!year.comparable ? skipped : (
        <>
          <p className="sub muted">Kenaikan ke kanan, penurunan ke kiri. Selalu menampilkan gaji dan nongaji, apa pun pilihan gaji di atas.</p>
          <ul className="legend">
            <li><span className="key" style={{ background: "var(--base)" }} />Gaji (belanja pegawai)</li>
            <li><span className="key" style={{ background: "var(--s1)" }} />Nongaji</li>
          </ul>
          <div className="bars">
            {year.functions.map((x) => (
              <div className="div-row" key={x.code}>
                <span>{x.name}</span>
                <div className="div-track" aria-hidden="true">
                  <i className="pay" style={bar(x.payrollChange)} />
                  <i className="non" style={bar(x.nonPayrollChange)} />
                </div>
                <span className="values">Gaji {rupiah(x.payrollChange, true)}<br />Nongaji {rupiah(x.nonPayrollChange, true)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Section>
  );
}

function Ranking({ rows, gaji }: { rows: Ranked[]; gaji: string }) {
  if (rows.length === 0) return <p className="muted">Tidak ada daerah dengan data dua tahun berturut-turut.</p>;
  return (
    <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-peringkat">
      <table>
        <thead><tr><th scope="col">No.</th><th scope="col" className="left">Daerah</th><th scope="col" className="left">Provinsi</th><th scope="col" className="left">Jenis</th><th scope="col">Indeks</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.code}>
            <td>{i + 1}</td>
            <td className="left"><Link prefetch={false} href={`/profil/${r.code}${gaji}`}>{r.name}</Link></td>
            <td className="left">{r.province}</td>
            <td className="left">{TYPE_NAMES[r.type]}</td>
            <td>{indexValue(r.shiftIndex)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
