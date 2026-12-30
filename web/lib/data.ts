// Satu-satunya tempat yang membaca data. Bila nanti pindah ke Supabase, cukup ubah berkas ini.
import raw from "../data/apbd.json" with { type: "json" };
import { aggregate, kindOf, shares, sum, type Kind, type Region, type SimPart } from "./calc.ts";

type Data = {
  years: number[];
  functions: { code: number; name: string }[];
  types: number[];
  sources: { year: number; file: string; printed: string; sha256: string }[];
  groupNames: Record<string, string>;
  kSelection: { chosen: number; mapShare: number; table: { k: number; inertia: number; elbow: number; silhouette: number | null; stability: number | null }[] };
  response: Record<Kind, Record<string, { b: number; range: number }>>;
  backtest: { kind: Kind; year: number; noChange: number; model: number }[];
  modelPassed: boolean;
  regions: Region[];
};

export const data = raw as unknown as Data;
export const BASE_YEAR = 2026;
export const byCode = new Map(data.regions.map((r) => [r.code, r]));
export const PROVINCE_GROUPS = ["rendah", "sedang", "tinggi"];
export const KABKOTA_GROUPS = ["A", "B", "C", "D"];
export const groupLabel = (k: string) => (KABKOTA_GROUPS.includes(k) ? `Kelompok ${k}: ${data.groupNames[k]}` : `Provinsi: ${data.groupNames[k]}`);

export function simulationParts(regions: Region[]): SimPart[] {
  return (["provinsi", "kabkota"] as Kind[]).flatMap((kind) => {
    const members = regions.filter((r) => kindOf(r.type) === kind);
    if (!members.length) return [];
    const v = aggregate(members, BASE_YEAR, true), s = shares(v);
    return [{
      regionType: kind, total2026: sum(v),
      functions: data.functions.map((f, i) => ({
        ...f, amount2026: v[i], share2026: s[i],
        b: data.response[kind][f.code].b, errorRange: data.response[kind][f.code].range,
      })),
    }];
  });
}

const topFunction = (s: number[]) => { const i = s.indexOf(Math.max(...s)); return { ...data.functions[i], share: s[i] }; };

export function groupProfiles(kind: Kind) {
  return (kind === "provinsi" ? PROVINCE_GROUPS : KABKOTA_GROUPS).map((key) => {
    const members = data.regions.filter((r) => r.group === key).map((r) => {
      const y = r.years[BASE_YEAR];
      const all = sum(y.b.flat()), nonPayroll = y.b.map((t) => sum(t.slice(1)));
      return {
        code: r.code, name: r.name, province: r.province, pos: r.pos, top: topFunction(shares(nonPayroll)),
        selfReliance: (y.s[1] / y.s[0]) * 100, nonPayroll: (sum(nonPayroll) / all) * 100, shares: shares(nonPayroll),
      };
    });
    const mean = (pick: (m: (typeof members)[number]) => number) => sum(members.map(pick)) / members.length;
    return {
      key, name: groupLabel(key), count: members.length, selfReliance: mean((m) => m.selfReliance),
      shares: data.functions.map((f, i) => ({ ...f, share: mean((m) => m.shares[i]) })),
      members: members.map(({ shares: _, ...m }) => m),
    };
  });
}
export type GroupProfile = ReturnType<typeof groupProfiles>[number];
