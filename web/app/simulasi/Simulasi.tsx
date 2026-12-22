"use client";
import { useEffect, useState } from "react";
import { setQuery } from "../url.ts";
import { csv, pct, points, rupiah, simulate, sum, type SimPart } from "../../lib/calc.ts";
import { Empty, ErrorBox, Loading } from "../shared.tsx";
import { Icon } from "../icons.tsx";
import { Delta, Kpi, Note } from "../ui.tsx";

type Scope = "all" | "group" | "region";
type Result = { name: string; modelPassed: boolean; parts: SimPart[] };
type Props = {
  regions: { code: string; name: string }[];
  groups: { key: string; name: string }[];
  initial: { scope: Scope; id: string; change: number };
};
export const MIN = -30, MAX = 20;
const clamp = (v: number) => Math.min(MAX, Math.max(MIN, Math.round(v) || 0));

export function Simulasi({ regions, groups, initial }: Props) {
  const [scope, setScope] = useState(initial.scope);
  const [id, setId] = useState(initial.id);
  const [change, setChange] = useState(initial.change);
  const [typed, setTyped] = useState(String(initial.change));
  const [search, setSearch] = useState(regions.find((r) => r.code === initial.id)?.name ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const ready = scope === "all" || id !== "";

  useEffect(() => {
    const timer = setTimeout(() => setQuery({ scope, id, ubah: String(change) }), 200); // Safari membatasi replaceState beruntun
    return () => clearTimeout(timer);
  }, [scope, id, change]);

  useEffect(() => {
    setResult(null);
    setError("");
    if (!ready) return;
    const abort = new AbortController();
    fetch(`/api/simulation?${new URLSearchParams({ scope, id })}`, { signal: abort.signal })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error.message);
        setResult(body);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e instanceof Error && !(e instanceof TypeError || e instanceof SyntaxError) ? e.message : "Data gagal dimuat. Periksa koneksi Anda.");
      });
    return () => abort.abort();
  }, [scope, id, ready, attempt]);

  function changeScope(next: Scope) {
    setScope(next);
    setSearch("");
    setId(next === "group" ? groups[0].key : "");
  }
  function update(v: number) {
    setChange(clamp(v));
    setTyped(String(clamp(v)));
  }
  function pickRegion(text: string) {
    setSearch(text);
    setId(regions.find((r) => r.name.toLowerCase() === text.trim().toLowerCase())?.code ?? "");
  }

  return (
    <>
      <div className="card filters controls">
        <div>
          <label htmlFor="cakupan">Cakupan</label>
          <select id="cakupan" value={scope} onChange={(e) => changeScope(e.target.value as Scope)}>
            <option value="all">Seluruh daerah</option>
            <option value="group">Satu kelompok daerah</option>
            <option value="region">Satu daerah</option>
          </select>
        </div>
        {scope === "group" && (
          <div>
            <label htmlFor="kelompok">Kelompok</label>
            <select id="kelompok" value={id} onChange={(e) => setId(e.target.value)}>
              {groups.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}
            </select>
          </div>
        )}
        {scope === "region" && (
          <div>
            <label htmlFor="daerah">Nama daerah</label>
            <input id="daerah" list="daftar-daerah" value={search} placeholder="Contoh: Kab. Sleman" autoComplete="off" onChange={(e) => pickRegion(e.target.value)} />
            <datalist id="daftar-daerah">{regions.map((r) => <option key={r.code} value={r.name} />)}</datalist>
          </div>
        )}
        <div>
          <label htmlFor="geser">Perubahan total anggaran 2027</label>
          <div className="row">
            <input id="geser" type="range" min={MIN} max={MAX} step={1} value={change} aria-valuetext={`${change} persen`} style={{ flex: 1, minWidth: 120 }} onChange={(e) => update(+e.target.value)} />
            <input className="num" type="number" min={MIN} max={MAX} step={1} value={typed} aria-label="Perubahan total anggaran dalam persen"
              onChange={(e) => { setTyped(e.target.value); if (e.target.value !== "" && e.target.value !== "-") setChange(clamp(+e.target.value)); }}
              onBlur={() => setTyped(String(change))} /> %
          </div>
        </div>
      </div>
      <Note title="Skenario, bukan prediksi.">Hasil di bawah menjawab “bagaimana jika” dengan pola perubahan anggaran 2024–2026. Porsi dihitung dengan gaji.</Note>

      {!ready && <Empty>{search ? "Pilih salah satu nama dari daftar." : "Ketik nama daerah untuk memulai."}</Empty>}
      {ready && error && <ErrorBox message={error} retry={() => setAttempt(attempt + 1)} />}
      {ready && !error && !result && <Loading tall />}
      {ready && result && <Hasil result={result} change={change} scope={scope} id={id} />}
    </>
  );
}

function Hasil({ result, change, scope, id }: { result: Result; change: number; scope: Scope; id: string }) {
  const rows = simulate(result.parts, change / 100);
  const total2026 = sum(rows.map((r) => r.amount2026)), total2027 = sum(rows.map((r) => r.amount2027));
  const sorted = [...rows].sort((a, b) => b.share2027 - b.share2026 - (a.share2027 - a.share2026));
  // Skala tetap untuk seluruh rentang penggeser, supaya batang tidak melompat saat digeser
  const peak = Math.max(...[-30, 0, 20].flatMap((g) => simulate(result.parts, g / 100).flatMap((r) => [r.share2026, r.high ?? r.share2027])));
  const width = (v: number) => `${(v / peak) * 100}%`;
  const hasRange = rows[0].low !== null;

  function download() {
    const head = ["cakupan", "perubahan_total_persen", "bidang", "porsi_2026", "porsi_2027", "rentang_bawah", "rentang_atas", "rupiah_2026", "rupiah_2027", "rupiah_2027_porsi_tetap"];
    const body = rows.map((r) => [result.name, change, r.name, r.share2026.toFixed(4), r.share2027.toFixed(4), r.low?.toFixed(4) ?? "", r.high?.toFixed(4) ?? "", Math.round(r.amount2026), Math.round(r.amount2027), Math.round(r.amountConstant)]);
    const url = URL.createObjectURL(new Blob([csv([head, ...body])], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `skenario-2027-${scope === "all" ? "semua" : id}-${change}persen.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {!result.modelPassed && <Note>Metode belum lebih baik daripada porsi tetap, jadi skenario ini memakai porsi 2026 tanpa perubahan.</Note>}
      <div className="stats">
        <Kpi label="Total belanja 2026" value={rupiah(total2026)} detail={result.name} />
        <Kpi label="Skenario total 2027" value={rupiah(total2027)} detail={`${change > 0 ? "+" : ""}${change}% dari 2026 (${rupiah(total2027 - total2026, true)})`} />
        <Kpi label="Porsi paling naik" value={change ? sorted[0].name : "–"} small detail={change ? <><Delta value={sorted[0].share2027 - sorted[0].share2026} text={points(sorted[0].share2027 - sorted[0].share2026)} /> dari 2026</> : "Geser penggeser untuk memulai"} />
        <Kpi label="Porsi paling turun" value={change ? sorted[8].name : "–"} small detail={change ? <><Delta value={sorted[8].share2027 - sorted[8].share2026} text={points(sorted[8].share2027 - sorted[8].share2026)} /> dari 2026</> : "Geser penggeser untuk memulai"} />
      </div>

      <section className="card" aria-labelledby="judul-porsi">
        <div className="card-head"><div><h2 id="judul-porsi">Porsi Belanja per Bidang: 2026 dan Skenario 2027</h2>
          <p className="sub">Batang abu-abu adalah porsi 2026, batang biru adalah skenario 2027.</p></div></div>
        <ul className="legend">
          <li><span className="key" style={{ background: "var(--base)" }} />2026</li>
          <li><span className="key" style={{ background: "var(--s1)" }} />Skenario 2027</li>
          {hasRange && <li><span className="key" style={{ background: "var(--ink)", height: 3, width: 20, verticalAlign: 4 }} />{scope === "region" ? "Rentang kesalahan" : "Rentang untuk satu daerah"}</li>}
        </ul>
        <div className="bars">
          {rows.map((r) => (
            <div className="bar-row" key={r.code}>
              <span>{r.name}</span>
              <div className="track" aria-hidden="true">
                <i className="now" style={{ width: width(r.share2026) }} />
                <i className="next" style={{ width: width(r.share2027) }} />
                {r.low !== null && r.high !== null && <i className="range" style={{ left: width(r.low), width: width(r.high - r.low) }} />}
              </div>
              <span className="values">
                {pct(r.share2026)} → <strong>{pct(r.share2027)}</strong>
                {r.low !== null && r.high !== null && <><br /><span className="muted">{pct(r.low)} – {pct(r.high)}</span></>}
              </span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 12 }}>
          {hasRange
            ? "Saat metode ini diuji untuk menebak porsi 2026, hasil 80% daerah berada di dalam rentang tersebut."
            : "Rentang kesalahan hanya tersedia untuk satu daerah atau satu kelompok."}
        </p>
      </section>

      <section className="card" aria-labelledby="judul-rupiah">
        <div className="card-head">
          <div><h2 id="judul-rupiah">Nominal Anggaran per Bidang dalam Skenario</h2><p className="sub">Anggaran 2026 dan hasil skenario 2027 dalam rupiah.</p></div>
          <button type="button" onClick={download}><Icon name="download" size={16} />Unduh CSV</button>
        </div>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-rupiah">
          <table>
            <thead><tr><th scope="col">Bidang</th><th scope="col">2026</th><th scope="col">Skenario 2027</th><th scope="col">Selisih</th><th scope="col">2027 jika porsi tetap</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.code}><td>{r.name}</td><td>{rupiah(r.amount2026)}</td><td>{rupiah(r.amount2027)}</td><td>{rupiah(r.amount2027 - r.amount2026, true)}</td><td>{rupiah(r.amountConstant)}</td></tr>
            ))}</tbody>
            <tfoot><tr><td>Total</td><td>{rupiah(total2026)}</td><td>{rupiah(total2027)}</td><td>{rupiah(total2027 - total2026, true)}</td><td>{rupiah(total2027)}</td></tr></tfoot>
          </table>
        </div>
      </section>
    </>
  );
}
