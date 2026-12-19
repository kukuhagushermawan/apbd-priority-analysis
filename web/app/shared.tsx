"use client";
// Komponen bersama halaman 1–3: warna bidang, pemuatan data, pesan keadaan, dan grafik.
import { useEffect, useState, type ReactNode } from "react";
import { FIRST_COMPARABLE_YEAR, pct } from "../lib/calc.ts";

export type Fn = { code: number; name: string };

/** Warna tetap per kode bidang (FR-GEN-09). Pakai ini di setiap grafik yang diwarnai per bidang. */
export const FUNCTION_COLORS: Record<number, string> = {
  1: "#4e79a7", 3: "#9c755f", 4: "#f28e2b", 5: "#59a14f", 6: "#b07aa1",
  7: "#e15759", 8: "#edc948", 10: "#76b7b2", 11: "#ff9da7",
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
export function Status({ error, loading, hasData, retry }: { error: string; loading: boolean; hasData: boolean; retry: () => void }) {
  if (error) return <div className="card" role="alert"><p>{error}</p><button onClick={retry}>Coba lagi</button></div>;
  if (!hasData && loading) return <p className="card" role="status">Memuat data…</p>;
  return null;
}

export function PayrollToggle({ payroll, onChange }: { payroll: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="row" role="group" aria-label="Gaji">
      <button aria-pressed={payroll} onClick={() => onChange(true)}>Dengan gaji</button>
      <button aria-pressed={!payroll} onClick={() => onChange(false)}>Tanpa gaji</button>
    </div>
  );
}

export function Section({ id, title, children, actions }: { id: string; title: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card" aria-labelledby={id}>
      <div className="row" style={{ justifyContent: "space-between" }}><h2 id={id}>{title}</h2>{actions}</div>
      {children}
    </section>
  );
}

const BREAK_LABEL = "Klasifikasi berubah";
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
    <div className="plot">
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

/** Grafik garis satu bidang. Ruas 2022→2023 digambar putus-putus karena tidak sebanding. */
export function TrendLine({ points, color, label }: { points: { year: number; value: number }[]; color: string; label: string }) {
  const W = 640, H = 260, L = 52, R = 24, T = 34, B = 34, plotH = H - T - B;
  const values = points.map((p) => p.value);
  const min = Math.min(...values), max = Math.max(...values), pad = Math.max((max - min) * 0.3, 1);
  const lo = Math.max(0, min - pad), hi = max + pad;
  const step = (W - L - R) / Math.max(1, points.length);
  const x = (i: number) => L + step * i + step / 2;
  const y = (v: number) => T + plotH - ((v - lo) / (hi - lo)) * plotH;
  const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);
  const cut = breakX(points.map((p) => p.year), x);
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{pct(v)}</text></g>)}
        {points.slice(1).map((p, i) => {
          const broken = p.year === FIRST_COMPARABLE_YEAR - 1;
          return <line key={p.year} x1={x(i)} y1={y(points[i].value)} x2={x(i + 1)} y2={y(p.value)} stroke={broken ? "var(--axis)" : color} strokeWidth={3} strokeDasharray={broken ? "6 5" : undefined} />;
        })}
        {points.map((p, i) => (
          <g key={p.year}>
            <circle cx={x(i)} cy={y(p.value)} r={5} fill={color} style={{ cursor: "default", stroke: "var(--ink)" }} />
            <text x={x(i)} y={y(p.value) - 12} textAnchor="middle" style={{ fill: "var(--ink)" }}>{pct(p.value)}</text>
            <text x={x(i)} y={H - 10} textAnchor="middle">{p.year}</text>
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
