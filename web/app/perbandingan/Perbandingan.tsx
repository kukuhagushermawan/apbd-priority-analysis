"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { pct, points, rupiah, sum, type RegionType } from "../../lib/calc.ts";
import { findRegion } from "../../lib/search.ts";
import { setQuery } from "../url.ts";

const MAX = 4;
const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)"];
const TYPE_NAMES: Record<RegionType, string> = { provinsi: "provinsi", kabupaten: "kabupaten", kota: "kota" };
type Year = {
  year: number; spending: number; payrollShare: number; selfReliance: number;
  shares: { code: number; name: string; value: number }[];
  types: { code: number; amounts: Record<string, number> }[];
};
type Profile = { code: string; name: string; type: RegionType; years: Year[] };
type Picked = { code: string; slot: number }; // slot menjaga warna tetap saat daerah lain dihapus
type Props = {
  regions: { code: string; name: string }[]; years: number[]; functions: { code: number; name: string }[];
  initial: { codes: string[]; year: number; payroll: boolean; money: boolean };
};

export function Perbandingan({ regions, years, functions, initial }: Props) {
  const [picked, setPicked] = useState<Picked[]>(initial.codes.map((code, slot) => ({ code, slot })));
  const [year, setYear] = useState(initial.year);
  const [payroll, setPayroll] = useState(initial.payroll);
  const [money, setMoney] = useState(initial.money);
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const codes = picked.map((p) => p.code).join(",");

  useEffect(() => {
    setQuery({ daerah: codes, tahun: String(year), gaji: payroll ? "" : "tanpa", ukuran: money ? "rupiah" : "" });
  }, [codes, year, payroll, money]);

  useEffect(() => {
    setProfiles(null);
    setError(false);
    if (!codes) return;
    const abort = new AbortController();
    Promise.all(codes.split(",").map(async (code) => {
      const r = await fetch(`/api/regions/${code}?payroll=${payroll ? "include" : "exclude"}`, { signal: abort.signal });
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Profile>;
    })).then(setProfiles).catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, [codes, payroll, attempt]);

  function add(e: FormEvent) {
    e.preventDefault();
    const region = findRegion(regions, text);
    if (Array.isArray(region)) {
      return setHint(region.length
        ? `Ada ${region.length} daerah yang cocok: ${region.slice(0, 5).map((r) => r.name).join(", ")}${region.length > 5 ? ", …" : ""}. Tulis lebih lengkap.`
        : "Nama tidak ditemukan. Pilih salah satu nama dari daftar.");
    }
    if (picked.some((p) => p.code === region.code)) return setHint(`${region.name} sudah dipilih.`);
    const slot = COLORS.findIndex((_, i) => !picked.some((p) => p.slot === i));
    setPicked([...picked, { code: region.code, slot }]);
    setText("");
    setHint("");
  }
  const nameOf = (code: string) => regions.find((r) => r.code === code)!.name;

  return (
    <>
      <div className="card">
        <form className="controls" onSubmit={add}>
          <div>
            <label htmlFor="daerah">Tambah daerah (paling banyak {MAX})</label>
            <div className="row">
              <input id="daerah" list="daftar-daerah" value={text} disabled={picked.length >= MAX} placeholder="Contoh: Kab. Sleman" autoComplete="off" aria-describedby="petunjuk" style={{ flex: 1, minWidth: 160 }} onChange={(e) => setText(e.target.value)} />
              <button disabled={picked.length >= MAX}>Tambah</button>
            </div>
            <datalist id="daftar-daerah">{regions.map((r) => <option key={r.code} value={r.name} />)}</datalist>
          </div>
          <div>
            <label htmlFor="tahun">Tahun</label>
            <select id="tahun" value={year} onChange={(e) => setYear(+e.target.value)}>{years.map((y) => <option key={y}>{y}</option>)}</select>
          </div>
        </form>
        <p id="petunjuk" role="status" className="muted" style={{ margin: "8px 0" }}>{hint || (picked.length >= MAX ? "Hapus satu daerah untuk menambah yang lain." : "")}</p>
        <ul className="legend" aria-label="Daerah yang dibandingkan">
          {picked.map((p) => (
            <li key={p.code} className="row">
              <span><span className="key" style={{ background: COLORS[p.slot] }} /><Link prefetch={false} href={`/profil/${p.code}`}>{nameOf(p.code)}</Link></span>
              <button aria-label={`Hapus ${nameOf(p.code)}`} onClick={() => { setPicked(picked.filter((q) => q.code !== p.code)); setHint(""); }}>Hapus</button>
            </li>
          ))}
        </ul>
        <div className="row">
          <div className="row" role="group" aria-label="Ukuran">
            <button aria-pressed={!money} onClick={() => setMoney(false)}>Porsi</button>
            <button aria-pressed={money} onClick={() => setMoney(true)}>Rupiah</button>
          </div>
          <div className="row" role="group" aria-label="Gaji">
            <button aria-pressed={payroll} onClick={() => setPayroll(true)}>Dengan gaji</button>
            <button aria-pressed={!payroll} onClick={() => setPayroll(false)}>Tanpa gaji</button>
          </div>
        </div>
      </div>

      {picked.length < 2 && <p className="card" role="status">Pilih paling sedikit dua daerah untuk mulai membandingkan.</p>}
      {picked.length >= 2 && error && <div className="card" role="alert"><p>Data gagal dimuat. Periksa koneksi Anda.</p><button onClick={() => setAttempt(attempt + 1)}>Coba lagi</button></div>}
      {picked.length >= 2 && !error && !profiles && <p className="card" role="status">Memuat data…</p>}
      {picked.length >= 2 && !error && profiles && <Hasil {...{ profiles, year, payroll, money, functions }} colors={picked.map((p) => COLORS[p.slot])} />}
    </>
  );
}

function Hasil({ profiles, colors, year, payroll, money, functions }: { profiles: Profile[]; colors: string[]; year: number; payroll: boolean; money: boolean; functions: Props["functions"] }) {
  const columns = profiles.map((p, i) => {
    const y = p.years.find((v) => v.year === year);
    const amounts = y?.types.map((t) => sum(Object.entries(t.amounts).map(([type, v]) => (payroll || type !== "51" ? v : 0))));
    return { name: p.name, type: p.type, color: colors[i], y, values: money ? amounts : y?.shares.map((s) => s.value), shares: y?.shares.map((s) => s.value) };
  });
  const missing = columns.filter((c) => !c.y).map((c) => c.name);
  const types = [...new Set(columns.map((c) => TYPE_NAMES[c.type]))];
  const peak = Math.max(1e-9, ...columns.flatMap((c) => c.values ?? []));
  const show = money ? rupiah : pct;
  const base = columns[0];

  return (
    <>
      {types.length > 1 && <p className="note">Jenis daerah yang dipilih berbeda ({types.join(", ")}). {types.includes("provinsi") ? "Urusan yang ditangani provinsi tidak sama dengan kabupaten atau kota" : "Kebutuhan kabupaten dan kota tidak selalu sama"}, jadi perbedaan porsinya wajar.</p>}
      {missing.length > 0 && <p className="note">Data {year} belum ada untuk {missing.join(", ")}, karena daerah ini baru tercatat mulai 2023.</p>}

      <section className="card" aria-labelledby="judul-banding">
        <h2 id="judul-banding">{money ? "Belanja" : "Porsi belanja"} tiap bidang, {year}{payroll ? "" : " (tanpa gaji)"}</h2>
        <ul className="legend">{columns.map((c) => <li key={c.name}><span className="key" style={{ background: c.color }} />{c.name}</li>)}</ul>
        <div className="bars">
          {functions.map((f, i) => (
            <div className="group-row" key={f.code}>
              <span>{f.name}</span>
              <div>
                {columns.map((c) => c.values && (
                  <div className="group-bar" key={c.name} title={`${c.name}: ${show(c.values[i])}`}>
                    <i style={{ width: `${(c.values[i] / peak) * 100}%`, background: c.color }} />
                    <span>{show(c.values[i])}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card" aria-labelledby="judul-selisih">
        <h2 id="judul-selisih">Selisih porsi terhadap {base.name}, {year}{payroll ? "" : " (tanpa gaji)"}</h2>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-selisih">
          <table className="wrap">
            <thead><tr><th scope="col">Bidang</th>{columns.map((c) => <th scope="col" key={c.name}>{c.name}</th>)}</tr></thead>
            <tbody>
              {functions.map((f, i) => (
                <tr key={f.code}><td>{f.name}</td>{columns.map((c, j) => (
                  <td key={c.name}>{c.shares ? pct(c.shares[i]) : "–"}{j > 0 && c.shares && base.shares && <><br /><span className="muted">{points(c.shares[i] - base.shares[i])}</span></>}</td>
                ))}</tr>
              ))}
              <tr><td>Total belanja (dengan gaji)</td>{columns.map((c) => <td key={c.name}>{c.y ? rupiah(c.y.spending) : "–"}</td>)}</tr>
              <tr><td>Porsi gaji</td>{columns.map((c) => <td key={c.name}>{c.y ? pct(c.y.payrollShare) : "–"}</td>)}</tr>
              <tr><td>Kemandirian keuangan</td>{columns.map((c) => <td key={c.name}>{c.y ? pct(c.y.selfReliance) : "–"}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
