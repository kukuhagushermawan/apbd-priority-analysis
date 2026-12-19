"use client";
// Halaman 3: Profil Daerah (SRS 5.4).
import Link from "next/link";
import { useEffect, useState } from "react";
import { indexValue, pct, points, rupiah, sum, type RegionType } from "../../lib/calc.ts";
import { FUNCTION_COLORS, FunctionLegend, PayrollToggle, Section, SharesTable, StackedShares, Status, useApi, type Fn } from "../shared.tsx";
import { setQuery } from "../url.ts";

type Named = { code: number; name: string; value: number };
type Year = {
  year: number; revenue: number; ownRevenue: number; transferRevenue: number; spending: number; payroll: number; capital: number;
  payrollShare: number; selfReliance: number; comparable: boolean; shiftIndex: number | null;
  shares: Named[]; peerMedian: Named[]; types: { code: number; name: string; amounts: Record<string, number> }[];
};
type Profile = { years: Year[] };
type RegionInfo = { code: string; name: string; province: string; type: RegionType; group: string; groupName: string };

const TYPE_NAMES: Record<RegionType, string> = { provinsi: "Provinsi", kabupaten: "Kabupaten", kota: "Kota" };
const SPENDING_TYPES: [string, string][] = [["51", "Pegawai"], ["52", "Barang dan jasa"], ["53", "Modal"], ["54", "Lainnya"]];
const PAYROLL_REFERENCE = 30;

// Pemekaran Papua 2022 (SRS 3.3, FR-PRO-08)
const NEW_PROVINCES: Record<string, string> = { "35.00": "Papua", "36.00": "Papua", "37.00": "Papua", "38.00": "Papua Barat" };
const PARENT_PROVINCES: Record<string, { children: string; drop: number }> = {
  "26.00": { children: "Provinsi Papua Selatan, Papua Tengah, dan Papua Pegunungan", drop: 64 },
  "32.00": { children: "Provinsi Papua Barat Daya", drop: 19 },
};

export function Profil({ region, functions, initial }: { region: RegionInfo; functions: Fn[]; initial: { payroll: boolean; year: number } }) {
  const [payroll, setPayroll] = useState(initial.payroll);
  const [year, setYear] = useState(initial.year);
  const api = useApi<Profile>(`/api/regions/${region.code}?payroll=${payroll ? "include" : "exclude"}`);
  const lastYear = api.data?.years.at(-1)?.year;
  useEffect(() => setQuery({ gaji: payroll ? "" : "tanpa", tahun: year === lastYear || !lastYear ? "" : String(year) }), [payroll, year, lastYear]);
  const gaji = payroll ? "" : "&gaji=tanpa";

  return (
    <>
      <p className="muted" style={{ margin: "8px 0 0" }}><Link href={`/profil${payroll ? "" : "?gaji=tanpa"}`}>Profil Daerah</Link> › {region.province}</p>
      <h1>{region.name}</h1>
      <p>{TYPE_NAMES[region.type]} di {region.province}.</p>

      {NEW_PROVINCES[region.code] && <p className="note"><strong>Data mulai 2023.</strong> Provinsi ini dibentuk dari pemekaran Provinsi {NEW_PROVINCES[region.code]} pada 2022, jadi belum punya APBD 2022.</p>}
      {PARENT_PROVINCES[region.code] && (
        <p className="note"><strong>Pemekaran wilayah.</strong> Pada 2022, sebagian wilayah provinsi ini menjadi {PARENT_PROVINCES[region.code].children}. Karena itu, anggaran 2023 sekitar {PARENT_PROVINCES[region.code].drop}% lebih kecil daripada 2022. Penurunan itu bukan pemotongan anggaran biasa.</p>
      )}

      <div className="card row" style={{ justifyContent: "space-between" }}>
        <div className="row">
          <label htmlFor="p-tahun" style={{ margin: 0 }}>Tahun</label>
          <select id="p-tahun" value={year} style={{ width: "auto" }} onChange={(e) => setYear(+e.target.value)}>
            {(api.data?.years ?? [{ year }]).map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
          </select>
        </div>
        <PayrollToggle payroll={payroll} onChange={setPayroll} />
      </div>

      <Status error={api.error} loading={api.loading} hasData={!!api.data} retry={api.retry} />
      {api.data && !api.error && (
        <div aria-busy={api.loading} style={{ opacity: api.loading ? 0.6 : 1 }}>
          <Hasil region={region} years={api.data.years} year={year} payroll={payroll} functions={functions} />
        </div>
      )}

      <Section id="judul-lanjut" title="Lanjutkan">
        <ul className="links">
          <li><Link href={`/simulasi?scope=region&id=${region.code}`}>Coba skenario 2027 untuk daerah ini</Link></li>
          <li><Link href={`/perbandingan?daerah=${region.code}${gaji}`}>Bandingkan dengan daerah lain</Link></li>
          <li><a href={`/api/regions/${region.code}/csv`} download>Unduh data semua tahun (CSV)</a></li>
          <li><Link href={`/profil${payroll ? "" : "?gaji=tanpa"}`}>Cari daerah lain</Link></li>
        </ul>
      </Section>
    </>
  );
}

function Hasil({ region, years, year, payroll, functions }: { region: RegionInfo; years: Year[]; year: number; payroll: boolean; functions: Fn[] }) {
  const cur = years.find((y) => y.year === year) ?? years.at(-1)!;
  const prev = years.find((y) => y.year === cur.year - 1);
  const suffix = payroll ? "" : " (tanpa gaji)";
  const rows = years.map((y) => ({ year: y.year, shares: y.shares.map((s) => s.value) }));
  const peers = region.type === "provinsi" ? "provinsi" : region.type;

  let rise: { title: string; detail: string };
  if (!prev) rise = { title: "–", detail: "Belum ada data pembanding" };
  else if (!cur.comparable) rise = { title: "Tidak sebanding", detail: `Perubahan ${prev.year}→${cur.year} tidak sebanding karena klasifikasi bidang berubah` };
  else {
    const changes = cur.shares.map((s, i) => ({ name: s.name, change: s.value - prev.shares[i].value }));
    const top = changes.reduce((a, b) => (b.change > a.change ? b : a));
    rise = { title: top.name, detail: `${points(top.change)} dibanding ${prev.year}${suffix}` };
  }

  return (
    <>
      <div className="stats">
        <div className="card">Total belanja {cur.year}<b>{rupiah(cur.spending)}</b>
          <span className="muted">{prev ? `${cur.spending >= prev.spending ? "+" : "−"}${pct(Math.abs((cur.spending - prev.spending) / prev.spending) * 100)} dibanding ${prev.year}` : "Dengan gaji"}</span></div>
        <div className="card">Porsi gaji<b>{pct(cur.payrollShare)}</b><span className="muted">Belanja pegawai {rupiah(cur.payroll)}</span></div>
        <div className="card">Kemandirian keuangan<b>{pct(cur.selfReliance)}</b><span className="muted">Pendapatan asli daerah ÷ pendapatan</span></div>
        <div className="card">Kelompok daerah<b style={{ fontSize: "1.05rem" }}>{region.groupName}</b>
          <Link className="muted" href={`/kelompok${region.type === "provinsi" ? "?jenis=provinsi" : ""}`}>Lihat daerah yang mirip</Link></div>
        <div className="card">Porsi paling naik<b>{rise.title}</b><span className="muted">{rise.detail}</span></div>
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        Kemandirian sebelum dan sesudah 2025 tidak sepenuhnya sebanding: sejak 5 Januari 2025, opsen pajak kendaraan bermotor masuk ke pendapatan asli kabupaten dan kota, bukan lagi bagi hasil dari provinsi. Pendapatan transfer juga mencakup transfer antardaerah, bukan hanya dana dari pusat.
      </p>

      <Section id="judul-tahunan" title={`Porsi belanja tiap bidang, ${years[0].year}–${years.at(-1)!.year}${suffix}`}>
        <FunctionLegend functions={functions} />
        <StackedShares rows={rows} functions={functions} highlight={cur.year} label={`Grafik batang bertumpuk porsi sembilan bidang ${region.name} per tahun. Angka lengkap ada di tabel di bawahnya.`} />
        {years[0].year < 2023 && <p className="muted" style={{ marginTop: 8 }}>Garis putus-putus menandai perubahan klasifikasi bidang antara 2022 dan 2023.</p>}
        <details>
          <summary>Lihat angka</summary>
          <SharesTable rows={rows} functions={functions} caption={`Porsi belanja tiap bidang ${region.name} per tahun`} />
        </details>
      </Section>

      <PeerComparison cur={cur} peers={peers} suffix={suffix} name={region.name} />
      <TypeTable cur={cur} payroll={payroll} name={region.name} />
      <PayrollTrend years={years} />
      <Indicators years={years} suffix={suffix} />
    </>
  );
}

function PeerComparison({ cur, peers, suffix, name }: { cur: Year; peers: string; suffix: string; name: string }) {
  const peak = Math.max(1e-9, ...cur.shares.map((s) => s.value), ...cur.peerMedian.map((s) => s.value));
  const bar = (v: number) => `${(v / peak) * 100}%`;
  return (
    <Section id="judul-sejenis" title={`Dibanding nilai tengah ${peers} lain, ${cur.year}${suffix}`}>
      <ul className="legend">
        <li><span className="key" style={{ background: "var(--s1)" }} />{name}</li>
        <li><span className="key" style={{ background: "var(--base)" }} />Nilai tengah semua {peers}</li>
      </ul>
      <div className="bars">
        {cur.shares.map((s, i) => {
          const m = cur.peerMedian[i].value;
          return (
            <div className="group-row" key={s.code}>
              <span><span className="key" style={{ background: FUNCTION_COLORS[s.code] }} />{s.name}</span>
              <div>
                <div className="group-bar"><i style={{ width: bar(s.value), background: "var(--s1)" }} /><span>{pct(s.value)} <span className="muted">({points(s.value - m)})</span></span></div>
                <div className="group-bar"><i style={{ width: bar(m), background: "var(--base)" }} /><span>{pct(m)}</span></div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>Nilai tengah dihitung terpisah untuk tiap bidang dari semua {peers} pada {cur.year}, jadi jumlah kesembilannya tidak selalu 100%. Angka dalam kurung adalah selisih terhadap nilai tengah.</p>
    </Section>
  );
}

function TypeTable({ cur, payroll, name }: { cur: Year; payroll: boolean; name: string }) {
  const [asShare, setAsShare] = useState(false);
  const types = payroll ? SPENDING_TYPES : SPENDING_TYPES.slice(1);
  const rowTotal = (t: Year["types"][number]) => sum(types.map(([k]) => t.amounts[k]));
  const total = sum(cur.types.map(rowTotal));
  const show = (v: number) => (asShare ? pct(total > 0 ? (v / total) * 100 : 0) : rupiah(v));
  const column = (k: string) => sum(cur.types.map((t) => t.amounts[k]));
  return (
    <Section id="judul-jenis" title={`Belanja per bidang dan jenis, ${cur.year}${payroll ? "" : " (tanpa gaji)"}`}
      actions={<div className="row" role="group" aria-label="Ukuran"><button aria-pressed={!asShare} onClick={() => setAsShare(false)}>Rupiah</button><button aria-pressed={asShare} onClick={() => setAsShare(true)}>Porsi</button></div>}>
      <p className="muted">{asShare ? `Setiap angka adalah porsi dari total belanja ${name}${payroll ? "" : " tanpa gaji"}.` : "Nilai anggaran dalam rupiah."}{payroll ? "" : " Belanja pegawai tidak dihitung."}</p>
      <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-jenis">
        <table className="wrap">
          <thead><tr><th scope="col">Bidang</th>{types.map(([k, n]) => <th scope="col" key={k}>{n}</th>)}<th scope="col">Total</th><th scope="col">Porsi</th></tr></thead>
          <tbody>{cur.types.map((t) => (
            <tr key={t.code}>
              <th scope="row" className="left"><span className="key" style={{ background: FUNCTION_COLORS[t.code] }} />{t.name}</th>
              {types.map(([k]) => <td key={k}>{show(t.amounts[k])}</td>)}
              <td>{rupiah(rowTotal(t))}</td>
              <td>{pct(total > 0 ? (rowTotal(t) / total) * 100 : 0)}</td>
            </tr>
          ))}</tbody>
          <tfoot><tr><td>Total</td>{types.map(([k]) => <td key={k}>{show(column(k))}</td>)}<td>{rupiah(total)}</td><td>{pct(100)}</td></tr></tfoot>
        </table>
      </div>
    </Section>
  );
}

/** Porsi gaji per tahun dengan garis acuan 30% (FR-PRO-10). */
function PayrollTrend({ years }: { years: Year[] }) {
  const scale = Math.max(60, ...years.map((y) => y.payrollShare)) * 1.05;
  const x = (v: number) => `${(v / scale) * 100}%`;
  return (
    <Section id="judul-gaji" title="Porsi gaji per tahun">
      <div className="bars">
        {years.map((y) => (
          <div className="bar-row ref-row" key={y.year}>
            <span>{y.year}</span>
            <div className="track ref-track" aria-hidden="true">
              <i className="now" style={{ width: x(y.payrollShare), top: 6 }} />
              <b className="ref" style={{ left: x(PAYROLL_REFERENCE) }} />
            </div>
            <span className="values">{pct(y.payrollShare)}</span>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        Garis tegak menandai {PAYROLL_REFERENCE}%, batas belanja pegawai dalam UU HKPD. Garis ini hanya acuan, <strong>bukan penilaian kepatuhan</strong>: data tidak memisahkan tunjangan guru yang dikecualikan dari batas itu.
      </p>
    </Section>
  );
}

function Indicators({ years, suffix }: { years: Year[]; suffix: string }) {
  return (
    <Section id="judul-indikator" title="Indikator per tahun">
      <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-indikator">
        <table className="wrap">
          <thead><tr><th scope="col">Tahun</th><th scope="col">Total belanja</th><th scope="col">Pendapatan</th><th scope="col">Pendapatan transfer</th><th scope="col">Porsi gaji</th><th scope="col">Kemandirian keuangan</th><th scope="col">Indeks pergeseran{suffix}</th></tr></thead>
          <tbody>{years.map((y, i) => (
            <tr key={y.year}>
              <td>{y.year}</td><td>{rupiah(y.spending)}</td><td>{rupiah(y.revenue)}</td><td>{rupiah(y.transferRevenue)}</td>
              <td>{pct(y.payrollShare)}</td><td>{pct(y.selfReliance)}</td>
              <td>{i === 0 ? "–" : y.comparable && y.shiftIndex !== null ? indexValue(y.shiftIndex) : "tidak sebanding"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="muted" style={{ marginTop: 12 }}>Indeks pergeseran adalah persentase anggaran yang berpindah antarbidang dibanding tahun sebelumnya.</p>
    </Section>
  );
}
