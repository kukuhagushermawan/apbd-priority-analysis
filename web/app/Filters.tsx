"use client";
import { TYPE_CHOICES, type FilterValue, type TypeChoice } from "./filters.ts";
import { PayrollToggle, type Fn } from "./shared.tsx";

export type FilterOptions = { years: number[]; functions: Fn[]; provinces: { code: string; name: string }[] };

/** Pilihan tahun, jenis daerah, provinsi, bidang, dan gaji (FR-GEN-03, FR-GEN-04). */
export function Filters({ value, onChange, options, yearLabel = "Tahun" }: {
  value: FilterValue; onChange: (v: FilterValue) => void; options: FilterOptions; yearLabel?: string;
}) {
  const set = (patch: Partial<FilterValue>) => onChange({ ...value, ...patch });
  return (
    <div className="card">
      <div className="controls">
        <div>
          <label htmlFor="f-tahun">{yearLabel}</label>
          <select id="f-tahun" value={value.year} onChange={(e) => set({ year: +e.target.value })}>
            {options.years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-jenis">Jenis daerah</label>
          <select id="f-jenis" value={value.type} onChange={(e) => set({ type: e.target.value as TypeChoice })}>
            {TYPE_CHOICES.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-provinsi">Provinsi</label>
          <select id="f-provinsi" value={value.province} aria-describedby="f-provinsi-info" onChange={(e) => set({ province: e.target.value })}>
            <option value="">Semua provinsi</option>
            {options.provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-bidang">Bidang</label>
          <select id="f-bidang" value={value.fn} onChange={(e) => set({ fn: +e.target.value })}>
            {options.functions.map((f) => <option key={f.code} value={f.code}>{f.name}</option>)}
          </select>
        </div>
      </div>
      <div className="row" style={{ justifyContent: "space-between", marginTop: 12 }}>
        <PayrollToggle payroll={value.payroll} onChange={(payroll) => set({ payroll })} />
        <span id="f-provinsi-info" className="muted">Memilih provinsi mencakup pemerintah provinsi serta kabupaten dan kota di dalamnya.</span>
      </div>
    </div>
  );
}
