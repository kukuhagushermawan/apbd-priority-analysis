"use client";
// Komponen bersama: warna bidang, pemuatan data, pesan keadaan, pilihan gaji, dan grafik.
import { useEffect, useState, type ReactNode } from "react";
import { FIRST_COMPARABLE_YEAR, pct } from "../lib/calc.ts";
import { Icon } from "./icons.tsx";
import { Term } from "./ui.tsx";

export type Fn = { code: number; name: string };

/**
 * Warna tetap per kode bidang (FR-GEN-09). Pakai ini di setiap grafik yang diwarnai per bidang.
 * Navy, biru, teal, emas, dan abu dengan saturasi rendah; warna bertetangga di grafik tumpuk dibuat kontras.
 */
export const FUNCTION_COLORS: Record<number, string> = {
  1: "#1f3d5e", 3: "#8794a3", 4: "#d2a149", 5: "#a9cbc2", 6: "#4f8a7e",
  7: "#a5bfdc", 8: "#e6d3a8", 10: "#3d6fa8", 11: "#8b7763",
};

/** Warna teks (hitam atau putih) dengan kontras terbaik di atas warna latar. */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#191919" : "#fff";
}

export function FunctionLegend({ functions }: { functions: Fn[] }) {
  return (
    <ul className="legend">
      {functions.map((f) => <li key={f.code}><span className="key" style={{ background: FUNCTION_COLORS[f.code] }} />{f.name}</li>)}
    </ul>
  );
}

/** Tiga bidang dengan porsi terbesar, ditulis di bawah grafik komposisi. */
export function PriorityLine({ functions, values, label }: { functions: Fn[]; values: number[]; label: string }) {
  const top = functions.map((f, i) => ({ ...f, value: values[i] })).sort((a, b) => b.value - a.value).slice(0, 3);
  return (
    <ul className="priority-line" aria-label={label}>
      <li className="muted">{label}</li>
      {top.map((f, i) => <li key={f.code}>{i + 1}.&nbsp;<span className="key" style={{ background: FUNCTION_COLORS[f.code] }} />{f.name}<strong>{pct(f.value)}</strong></li>)}
    </ul>
  );
}

class ApiFailure extends Error {}

/** Mengambil JSON dari API. Data lama tetap ditampilkan selama data baru dimuat, supaya tampilan tidak berkedip. */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<{ url: string | null; data: T | null; error: string }>({ url: null, data: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!url) return;
    const abort = new AbortController();
    setState((s) => ({ ...s, error: "" }));
    fetch(url, { signal: abort.signal })
      .then(async (r) => {
        const body = await r.json().catch(() => null);
        if (!r.ok) throw new ApiFailure(body?.error?.message ?? "Data gagal dimuat.");
        setState({ url, data: body as T, error: "" });
      })
      .catch((e) => {
        if (!abort.signal.aborted) setState({ url, data: null, error: e instanceof ApiFailure ? e.message : "Data gagal dimuat. Periksa koneksi Anda." });
      });
    return () => abort.abort();
  }, [url, attempt]);
  return {
    data: url ? state.data : null,
    error: url && state.url === url ? state.error : "",
    loading: !!url && state.url !== url,
    retry: () => setAttempt((a) => a + 1),
  };
}

/** Pesan memuat dan gagal (FR-GEN-08). Mengembalikan null bila data siap. */
export function Status({ error, loading, hasData, retry, tall }: { error: string; loading: boolean; hasData: boolean; retry: () => void; tall?: boolean }) {
  if (error) return <ErrorBox message={error} retry={retry} />;
  if (!hasData && loading) return <Loading tall={tall} />;
  return null;
}

/** `tall` menyisakan ruang setinggi layar untuk hasil yang panjang, supaya
 *  isi di bawahnya tidak melompat saat data tiba (layout shift). */
export function Loading({ text = "Memuat data…", tall }: { text?: string; tall?: boolean }) {
  return <div className={tall ? "card state tall" : "card state"} role="status"><span className="spinner" aria-hidden="true" />{text}</div>;
}

export function ErrorBox({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="card state error" role="alert">
      <p><strong>Data belum bisa ditampilkan.</strong> {message}</p>
      <button type="button" onClick={retry}><Icon name="refresh" size={16} />Coba lagi</button>
    </div>
  );
}

/** Pesan bila pilihan tidak menghasilkan data. */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="card state" role="status"><Icon name="info" />{children}</div>;
}

export function PayrollToggle({ payroll, onChange }: { payroll: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="row">
      <span className="muted"><Term k="gaji">Gaji</Term></span>
      <Seg label="Gaji" value={payroll} onChange={onChange} options={[[true, "Dengan gaji"], [false, "Tanpa gaji"]]} />
    </div>
  );
}

/** Pilihan beberapa tombol, misalnya Porsi / Rupiah. */
export function Seg<T>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, name]) => <button type="button" key={name} aria-pressed={v === value} onClick={() => onChange(v)}>{name}</button>)}
    </div>
  );
}

/** Kartu berjudul. "sub" adalah satu kalimat yang menjelaskan cara membaca isinya. */
export function Section({ id, title, sub, children, actions, className }: {
  id: string; title: ReactNode; sub?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string;
}) {
  return (
    <section className={className ? `card ${className}` : "card"} aria-labelledby={id}>
      <div className="card-head">
        <div><h2 id={id}>{title}</h2>{sub && <p className="sub">{sub}</p>}</div>
        {actions}
      </div>
      {children}
    </section>
  );
}

const BREAK_LABEL = "Tidak sebanding: klasifikasi berubah";
/** Posisi x garis batas 2022|2023 bila kedua tahun ada (FR-RNG-04). */
function breakX(years: number[], x: (i: number) => number) {
  const i = years.indexOf(FIRST_COMPARABLE_YEAR - 1);
  return i > 0 && years[i - 1] === FIRST_COMPARABLE_YEAR - 2 ? (x(i - 1) + x(i)) / 2 : null;
}

/** Batang bertumpuk porsi sembilan bidang per tahun. */
export function StackedShares({ rows, functions, highlight, label }: {
  rows: { year: number; shares: number[] }[]; functions: Fn[]; highlight?: number; label: string;
}) {
  const W = 640, H = 340, L = 44, R = 12, T = 30, B = 34, plotH = H - T - B;
  const step = (W - L - R) / rows.length, bar = Math.min(84, step * 0.62);
  const x = (i: number) => L + step * i + step / 2;
  const y = (v: number) => T + plotH - (v / 100) * plotH;
  const cut = breakX(rows.map((r) => r.year), x);
  return (
    <div className="plot stack">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}%</text></g>
        ))}
        {rows.map((r, i) => {
          let acc = 0;
          return (
            <g key={r.year}>
              {r.shares.map((s, j) => {
                const top = y(acc + s), h = y(acc) - top, color = FUNCTION_COLORS[functions[j].code];
                acc += s;
                return (
                  <g key={j}>
                    <rect x={x(i) - bar / 2} y={top} width={bar} height={Math.max(0, h)} fill={color} stroke="var(--surface)" strokeWidth={0.75}>
                      <title>{`${functions[j].name} ${r.year}: ${pct(s)}`}</title>
                    </rect>
                    {h >= 22 && <text className="seg" x={x(i)} y={top + h / 2 + 4} textAnchor="middle" style={{ fill: inkOn(color) }}>{pct(s)}</text>}
                  </g>
                );
              })}
              {r.year === highlight && <rect x={x(i) - bar / 2 - 3} y={T - 3} width={bar + 6} height={plotH + 6} fill="none" stroke="var(--ink)" strokeWidth={2} rx={3} />}
              <text x={x(i)} y={H - 10} textAnchor="middle" style={r.year === highlight ? { fill: "var(--ink)", fontWeight: 700 } : undefined}>{r.year}</text>
            </g>
          );
        })}
        {cut !== null && <BreakLine x={cut} top={T - 4} bottom={H - B + 4} />}
      </svg>
    </div>
  );
}

function BreakLine({ x, top, bottom }: { x: number; top: number; bottom: number }) {
  return (
    <g>
      <line x1={x} x2={x} y1={top} y2={bottom} stroke="var(--ink)" strokeDasharray="5 4" strokeWidth={1.5} />
      <text x={x + 6} y={top - 8} style={{ fill: "var(--ink)" }}>{BREAK_LABEL}</text>
    </g>
  );
}

export type Series = { name: string; color: string; points: { year: number; value: number }[] };

/** Grafik garis porsi satu atau beberapa bidang. Ruas 2022→2023 digambar putus-putus karena tidak sebanding. */
export function TrendLine({ series, label }: { series: Series[]; label: string }) {
  const W = 480, H = 250, L = 46, R = 64, T = 34, B = 30, plotH = H - T - B;
  const years = series[0].points.map((p) => p.year);
  const values = series.flatMap((s) => s.points.map((p) => p.value));
  // Garis bantu di angka bulat (kelipatan 1, 2, 5, atau 10 poin)
  const min = Math.min(...values), max = Math.max(...values);
  const tick = [1, 2, 5, 10].find((s) => (max - min) / s <= 4) ?? 20;
  const lo = Math.max(0, Math.floor(min / tick) * tick - (min % tick === 0 ? tick : 0)), hi = Math.ceil(max / tick) * tick + (max % tick === 0 ? tick : 0);
  const step = (W - L - R) / Math.max(1, years.length - 1);
  const x = (i: number) => L + step * i;
  const y = (v: number) => T + plotH - ((v - lo) / (hi - lo)) * plotH;
  const ticks = Array.from({ length: Math.round((hi - lo) / tick) + 1 }, (_, k) => lo + k * tick);
  const cut = years.length > 1 && years[1] === FIRST_COMPARABLE_YEAR - 1 && years[0] === FIRST_COMPARABLE_YEAR - 2 ? (x(0) + x(1)) / 2 : null;
  // Label nilai terakhir di kanan garis, digeser bila dua label bertumpuk
  const ends = series.map((s) => y(s.points.at(-1)!.value));
  if (ends.length === 2 && Math.abs(ends[0] - ends[1]) < 16) {
    const mid = (ends[0] + ends[1]) / 2, up = ends[0] <= ends[1] ? 0 : 1;
    ends[up] = mid - 8; ends[1 - up] = mid + 8;
  }
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R + 8} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}%</text></g>)}
        {years.map((year, i) => <text key={year} x={x(i)} y={H - 8} textAnchor="middle">{year}</text>)}
        {series.map((s, k) => (
          <g key={s.name}>
            {s.points.slice(1).map((p, i) => {
              const broken = p.year === FIRST_COMPARABLE_YEAR - 1;
              return <line key={p.year} x1={x(i)} y1={y(s.points[i].value)} x2={x(i + 1)} y2={y(p.value)} stroke={broken ? "var(--line-strong)" : s.color} strokeWidth={2.5} strokeDasharray={broken ? "5 4" : undefined} />;
            })}
            {s.points.map((p, i) => <circle key={p.year} cx={x(i)} cy={y(p.value)} r={3.5} fill={s.color} style={{ cursor: "default" }}><title>{`${s.name} ${p.year}: ${pct(p.value)}`}</title></circle>)}
            <text x={x(years.length - 1) + 10} y={ends[k] + 4} style={{ fill: s.color, fontWeight: 700 }}>{pct(s.points.at(-1)!.value)}</text>
          </g>
        ))}
        {cut !== null && <BreakLine x={cut} top={T - 4} bottom={H - B + 4} />}
      </svg>
    </div>
  );
}

/** Tabel angka porsi per bidang dan tahun, pendamping grafik (NFR-05). */
export function SharesTable({ rows, functions, caption }: { rows: { year: number; shares: number[] }[]; functions: Fn[]; caption: string }) {
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label={caption}>
      <table>
        <caption className="sr">{caption}</caption>
        <thead><tr><th scope="col">Bidang</th>{rows.map((r) => <th scope="col" key={r.year}>{r.year}</th>)}</tr></thead>
        <tbody>{functions.map((f, i) => (
          <tr key={f.code}>
            <th scope="row" className="left"><span className="key" style={{ background: FUNCTION_COLORS[f.code] }} />{f.name}</th>
            {rows.map((r) => <td key={r.year}>{pct(r.shares[i])}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
