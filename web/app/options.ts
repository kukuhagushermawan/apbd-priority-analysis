// Data pilihan yang dikirim dari server ke halaman 1 dan 2.
// Mengimpor seluruh data, jadi hanya boleh dipakai di komponen server.
import { sum } from "../lib/calc.ts";
import { data } from "../lib/data.ts";
import type { RegionKey } from "./filters.ts";

export const provinces = data.regions.filter((r) => r.type === "provinsi").map((r) => ({ code: r.code.slice(0, 2), name: r.province }));
export const provinceCodes = provinces.map((p) => p.code);
export const functionCodes = data.functions.map((f) => f.code);

export const regionKeys: RegionKey[] = data.regions.map((r) => [r.code.slice(0, 2), r.type, data.years.filter((y) => r.years[y])]);

/** Dana antardaerah yang terhitung dua kali per tahun (akun 4202 di s[6]; FR-RNG-06). */
export type Transfer = { amount: number; share: number };
export const transfers: Record<number, Transfer> = Object.fromEntries(data.years.map((year) => {
  const present = data.regions.filter((r) => r.years[year]);
  const amount = sum(present.map((r) => r.years[year].s[6]));
  return [year, { amount, share: (amount / sum(present.map((r) => r.years[year].s[3]))) * 100 }];
}));

