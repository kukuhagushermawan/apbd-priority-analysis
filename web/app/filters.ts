// Pilihan bersama halaman 1 dan 2 (FR-GEN-03 sampai FR-GEN-05). Tanpa "use client", jadi bisa dibaca di server.
import type { RegionType } from "../lib/calc.ts";

export type TypeChoice = "semua" | RegionType;
export type FilterValue = { year: number; type: TypeChoice; province: string; fn: number; payroll: boolean };
export type Params = Record<string, string | string[] | undefined>;

export const TYPE_CHOICES: [TypeChoice, string][] = [["semua", "Semua jenis"], ["provinsi", "Provinsi"], ["kabupaten", "Kabupaten"], ["kota", "Kota"]];
export const DEFAULT_FUNCTION = 10; // Pendidikan

/** Membaca pilihan dari alamat halaman. Nilai yang tidak dikenal diganti nilai bawaan. */
export function parseFilters(p: Params, years: number[], fns: number[], provinces: string[]): FilterValue {
  const one = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  const year = Number(one("tahun")), fn = Number(one("bidang")), type = one("jenis") as TypeChoice;
  return {
    year: years.includes(year) ? year : years.at(-1)!,
    type: TYPE_CHOICES.some(([t]) => t === type) ? type : "semua",
    province: provinces.includes(one("provinsi")) ? one("provinsi") : "",
    fn: fns.includes(fn) ? fn : DEFAULT_FUNCTION,
    payroll: one("gaji") !== "tanpa",
  };
}

/** Nilai untuk setQuery: nilai bawaan dikosongkan agar alamat tetap pendek. */
export const filterQuery = (f: FilterValue, lastYear: number) => ({
  tahun: f.year === lastYear ? "" : String(f.year),
  jenis: f.type === "semua" ? "" : f.type,
  provinsi: f.province,
  bidang: f.fn === DEFAULT_FUNCTION ? "" : String(f.fn),
  gaji: f.payroll ? "" : "tanpa",
});

/** Parameter saringan bersama untuk API (SRS bagian 6.10). */
export function apiQuery(f: FilterValue, extra: Record<string, string> = {}) {
  const q = new URLSearchParams({ type: f.type, payroll: f.payroll ? "include" : "exclude", ...extra });
  if (f.province) q.set("province", f.province);
  return q.toString();
}

/** Kode provinsi, jenis, dan tahun yang tersedia untuk tiap daerah, untuk menghitung jumlah daerah di browser. */
export type RegionKey = [string, RegionType, number[]];
export const countMatching = (keys: RegionKey[], f: FilterValue) =>
  keys.filter(([p, t]) => (f.type === "semua" || t === f.type) && (!f.province || p === f.province)).length;

/** Jumlah daerah per jenis yang punya data pada satu tahun, sesuai pilihan jenis dan provinsi. */
export function countByType(keys: RegionKey[], f: FilterValue, year: number) {
  const counts: Record<RegionType, number> = { provinsi: 0, kabupaten: 0, kota: 0 };
  for (const [p, t, years] of keys) {
    if ((f.type === "semua" || t === f.type) && (!f.province || p === f.province) && years.includes(year)) counts[t]++;
  }
  return counts;
}
