// Rumus SRS bagian 5.3. Tanpa akses data, sehingga bisa dipakai di server maupun browser.
export type RegionType = "provinsi" | "kabupaten" | "kota";
export type Kind = "provinsi" | "kabkota";
export type YearData = { b: number[][]; s: number[] };
export type Region = {
  code: string; name: string; province: string; type: RegionType; group: string;
  pos?: [number, number]; // letak di peta kemiripan, hanya kabupaten dan kota
  years: Record<string, YearData>;
};
export type SimFunction = { code: number; name: string; amount2026: number; share2026: number; b: number; errorRange: number };
export type SimPart = { regionType: Kind; total2026: number; functions: SimFunction[] };
export type SimRow = {
  code: number; name: string; amount2026: number; amount2027: number; amountConstant: number;
  share2026: number; share2027: number; low: number | null; high: number | null;
};

export const FIRST_COMPARABLE_YEAR = 2024; // 2022 -> 2023 tidak sebanding (SRS 5.3)
export const kindOf = (t: RegionType): Kind => (t === "provinsi" ? "provinsi" : "kabkota");
export const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);

/** Nilai per bidang satu daerah; kolom 0 pada tiap bidang adalah belanja pegawai. */
export const amounts = (y: YearData, payroll: boolean) => y.b.map((t) => sum(payroll ? t : t.slice(1)));

export function shares(v: number[]) {
  const total = sum(v);
  return v.map((x) => (total > 0 ? (x / total) * 100 : 0));
}

/** Rupiah dijumlahkan dulu, baru dibagi (SRS 5.3). */
export function aggregate(regions: Region[], year: number, payroll: boolean) {
  const out: number[] = Array(9).fill(0);
  for (const r of regions) {
    const y = r.years[year];
    if (y) amounts(y, payroll).forEach((v, i) => (out[i] += v));
  }
  return out;
}

export function shiftIndex(r: Region, year: number, payroll: boolean) {
  const now = r.years[year], before = r.years[year - 1];
  if (!now || !before) return null;
  const a = shares(amounts(now, payroll)), b = shares(amounts(before, payroll));
  return sum(a.map((v, i) => Math.abs(v - b[i]))) / 2;
}

// Perubahan porsi di bawah batas ini disebut relatif tetap (dalam poin)
export const STABLE_LIMIT = 0.5;
export type Direction = "naik" | "tetap" | "turun";
export const direction = (change: number): Direction => (Math.abs(change) < STABLE_LIMIT ? "tetap" : change > 0 ? "naik" : "turun");

/** Sumbangan tiap daerah terhadap perubahan porsi; jumlahnya sama dengan perubahan porsi (SRS 5.3). */
export function drivers(regions: Region[], year: number, index: number, payroll: boolean) {
  const now = sum(aggregate(regions, year, payroll)), before = sum(aggregate(regions, year - 1, payroll));
  const part = (r: Region, y: number, total: number) => {
    const d = r.years[y];
    return d && total > 0 ? (amounts(d, payroll)[index] / total) * 100 : 0;
  };
  return regions
    .map((r) => ({ code: r.code, name: r.name, contribution: part(r, year, now) - part(r, year - 1, before) }))
    .sort((a, b) => b.contribution - a.contribution);
}

export function median(v: number[]) {
  const s = [...v].sort((a, b) => a - b), m = s.length >> 1;
  return s.length === 0 ? null : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Prioritas belanja tiap daerah pada satu tahun: `order` = urutan bidang dari porsi terbesar. */
export function priorities(regions: Region[], year: number, payroll: boolean) {
  return regions.filter((r) => r.years[year]).map((r) => {
    const s = shares(amounts(r.years[year], payroll));
    return { code: r.code, name: r.name, type: r.type, province: r.province, shares: s, order: s.map((_, i) => i).sort((a, b) => s[b] - s[a]) };
  });
}

/** Skenario 2027 (SRS 5.3). growth: -0.1 berarti total turun 10%. */
export function simulate(parts: SimPart[], growth: number): SimRow[] {
  const total2026 = sum(parts.map((p) => p.total2026));
  const results = parts.map((p) => {
    const raw = p.functions.map((f) => f.share2026 * Math.pow(1 + growth, f.b));
    const all = sum(raw);
    return raw.map((x) => (x / all) * p.total2026 * (1 + growth));
  });
  return parts[0].functions.map((f, i) => {
    const amount2026 = sum(parts.map((p) => p.functions[i].amount2026));
    const amount2027 = sum(results.map((r) => r[i]));
    const share2027 = (amount2027 / (total2026 * (1 + growth))) * 100;
    // Rentang diukur per jenis daerah, jadi tidak berlaku untuk gabungan dua jenis
    const range = parts.length === 1 ? f.errorRange : null;
    return {
      code: f.code, name: f.name, amount2026, amount2027, amountConstant: amount2026 * (1 + growth),
      share2026: (amount2026 / total2026) * 100, share2027,
      low: range === null ? null : Math.max(0, share2027 - range),
      high: range === null ? null : Math.min(100, share2027 + range),
    };
  });
}

const num = (d: number) => new Intl.NumberFormat("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const one = num(1), two = num(2);
export const pct = (v: number) => `${one.format(v)}%`;
/** Indeks pergeseran dengan dua desimal, misalnya 22,85. */
export const indexValue = (v: number) => two.format(v);
export const points = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${two.format(Math.abs(r))} poin`;
};
export function rupiah(v: number, signed = false) {
  const a = Math.abs(v), sign = v < 0 ? "−" : signed && v > 0 ? "+" : "";
  if (a < 0.5) return "Rp0";
  const [div, unit] = a >= 1e12 ? [1e12, "triliun"] : a >= 1e9 ? [1e9, "miliar"] : [1e6, "juta"];
  const digits = div === 1e12 && a < 1e14 ? two : one; // total satu daerah perlu dua desimal agar selisihnya terbaca
  return `${sign}Rp${digits.format(a / div)} ${unit}`;
}

export function csv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((c) => {
    const s = String(c);
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  }).join(",")).join("\r\n") + "\r\n";
}
