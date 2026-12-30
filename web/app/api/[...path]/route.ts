// Seluruh endpoint SRS bagian 6.10.
import { FIRST_COMPARABLE_YEAR, aggregate, amounts, csv, drivers, median, priorities, shares, shiftIndex, sum, type Kind } from "../../../lib/calc.ts";
import { BASE_YEAR, byCode, data, groupLabel, groupProfiles, simulationParts } from "../../../lib/data.ts";

class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const bad = (code: string, message: string) => new ApiError(400, code, message);

// Data hanya berubah lewat deploy baru, dan deploy baru mengosongkan cache CDN.
const CACHE = { "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800" };
const provinceCodes = new Set(data.regions.filter((r) => r.type === "provinsi").map((r) => r.code.slice(0, 2)));

function choice<T extends string>(q: URLSearchParams, key: string, allowed: readonly T[], fallback?: T): T {
  const v = q.get(key) ?? fallback;
  if (!allowed.includes(v as T)) throw bad(`INVALID_${key.toUpperCase()}`, `Parameter ${key} harus salah satu dari: ${allowed.join(", ")}.`);
  return v as T;
}
const withPayroll = (q: URLSearchParams) => choice(q, "payroll", ["include", "exclude"], "include") === "include";

function filtered(q: URLSearchParams) {
  const type = choice(q, "type", ["semua", "provinsi", "kabupaten", "kota"], "semua");
  const province = q.get("province");
  if (province !== null && !provinceCodes.has(province)) throw bad("INVALID_PROVINCE", "Kode provinsi tidak dikenal. Contoh: 01.");
  return data.regions.filter((r) => (type === "semua" || r.type === type) && (province === null || r.code.startsWith(`${province}.`)));
}

function validYear(q: URLSearchParams) {
  const v = q.get("year") ?? "";
  if (!/^\d{4}$/.test(v) || !data.years.includes(Number(v))) throw bad("INVALID_YEAR", "Tahun harus 2022–2026.");
  return Number(v);
}
function comparableYear(q: URLSearchParams) {
  const year = validYear(q);
  if (year < FIRST_COMPARABLE_YEAR) throw bad("NOT_COMPARABLE", "Perubahan sebelum 2024 tidak sebanding.");
  return year;
}
function functionIndex(q: URLSearchParams) {
  const i = data.functions.findIndex((f) => String(f.code) === q.get("function"));
  if (i < 0) throw bad("INVALID_FUNCTION", `Kode bidang harus salah satu dari: ${data.functions.map((f) => f.code).join(", ")}.`);
  return i;
}

function region(code: string) {
  const r = byCode.get(code);
  if (!r) throw new ApiError(404, "REGION_NOT_FOUND", "Daerah tidak ditemukan.");
  return r;
}
const brief = (r: ReturnType<typeof region>) => ({ code: r.code, name: r.name, type: r.type, province: r.province });
const named = (v: number[]) => data.functions.map((f, i) => ({ ...f, value: v[i] }));

function overview(q: URLSearchParams) {
  const regions = filtered(q), payroll = withPayroll(q);
  return data.years.map((year) => {
    const v = aggregate(regions, year, payroll), s = shares(v);
    const present = regions.filter((r) => r.years[year]);
    return {
      year, regionCount: present.length, total: sum(v),
      functions: data.functions.map((f, i) => ({ ...f, amount: v[i], share: s[i] })),
      publicServiceOther: sum(present.map((r) => r.years[year].b[0][3])), // Belanja Lainnya di Pelayanan Umum
    };
  });
}

/** Prioritas tiap daerah dan ringkasannya per bidang, urut dari porsi tertinggi pada bidang pilihan. */
function priority(q: URLSearchParams) {
  const year = validYear(q), payroll = withPayroll(q), at = functionIndex(q), regions = filtered(q);
  const rows = priorities(regions, year, payroll).sort((a, b) => b.shares[at] - a.shares[at]);
  const total = shares(aggregate(regions, year, payroll));
  const code = (i: number) => data.functions[i].code;
  return {
    year, regionCount: rows.length,
    functions: data.functions.map((f, i) => {
      const top = rows.length ? rows.reduce((a, b) => (b.shares[i] > a.shares[i] ? b : a)) : null;
      return {
        ...f, share: total[i], median: median(rows.map((r) => r.shares[i])), topCount: rows.filter((r) => r.order[0] === i).length,
        highest: top && { code: top.code, name: top.name, share: top.shares[i] },
      };
    }),
    regions: rows.map((r) => ({
      code: r.code, name: r.name, type: r.type, province: r.province,
      shares: r.shares.map((v) => +v.toFixed(4)), order: r.order.slice(0, 3).map(code),
    })),
  };
}

function shifts(q: URLSearchParams) {
  const regions = filtered(q), payroll = withPayroll(q);
  return data.years.slice(1).map((year) => {
    const at = (y: number, p: boolean) => aggregate(regions, y, p);
    const now = shares(at(year, payroll)), before = shares(at(year - 1, payroll));
    const all = [at(year, true), at(year - 1, true)], non = [at(year, false), at(year - 1, false)];
    return {
      year, comparable: year >= FIRST_COMPARABLE_YEAR,
      functions: data.functions.map((f, i) => {
        const nonPayrollChange = non[0][i] - non[1][i];
        return { ...f, change: now[i] - before[i], payrollChange: all[0][i] - all[1][i] - nonPayrollChange, nonPayrollChange };
      }),
    };
  });
}

function profile(code: string, q: URLSearchParams) {
  const r = region(code), payroll = withPayroll(q);
  const peers = data.regions.filter((p) => p.type === r.type);
  return {
    ...brief(r), group: r.group, groupName: groupLabel(r.group),
    years: data.years.filter((y) => r.years[y]).map((year) => {
      const { b, s: [revenue, ownRevenue, transferRevenue, spending, payrollTotal, capital] } = r.years[year];
      const peerShares = peers.filter((p) => p.years[year]).map((p) => shares(amounts(p.years[year], payroll)));
      return {
        year, revenue, ownRevenue, transferRevenue, spending, payroll: payrollTotal, capital,
        payrollShare: (payrollTotal / spending) * 100, selfReliance: (ownRevenue / revenue) * 100,
        comparable: year >= FIRST_COMPARABLE_YEAR && !!r.years[year - 1], shiftIndex: shiftIndex(r, year, payroll),
        shares: named(shares(amounts(r.years[year], payroll))),
        peerMedian: named(data.functions.map((_, i) => median(peerShares.map((p) => p[i]))!)),
        types: data.functions.map((f, i) => ({ ...f, amounts: Object.fromEntries(data.types.map((t, j) => [t, b[i][j]])) })),
      };
    }),
  };
}

const TYPE_NAMES = ["Belanja Pegawai", "Belanja Barang dan Jasa", "Belanja Modal", "Belanja Lainnya"];
function regionCsv(code: string) {
  const r = region(code);
  const rows = data.years.filter((y) => r.years[y]).flatMap((year) => {
    const b = r.years[year].b, total = sum(b.flat());
    return b.flatMap((t, i) => t.map((v, j) => [year, r.code, r.name, data.functions[i].name, TYPE_NAMES[j], v, ((v / total) * 100).toFixed(4)]));
  });
  return new Response(csv([["tahun", "kode", "daerah", "bidang", "jenis_belanja", "nilai_rupiah", "porsi_persen"], ...rows]), {
    headers: { ...CACHE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="apbd-${r.code}.csv"` },
  });
}

function simulation(q: URLSearchParams) {
  const scope = choice(q, "scope", ["all", "group", "region"], "all"), id = q.get("id") ?? "";
  if (scope === "region") {
    const r = region(id);
    return { scope, id, name: r.name, baseYear: BASE_YEAR, modelPassed: data.modelPassed, parts: simulationParts([r]) };
  }
  if (scope === "group") {
    if (!Object.hasOwn(data.groupNames, id)) throw new ApiError(404, "GROUP_NOT_FOUND", "Kelompok tidak ditemukan.");
    return { scope, id, name: groupLabel(id), baseYear: BASE_YEAR, modelPassed: data.modelPassed, parts: simulationParts(data.regions.filter((r) => r.group === id)) };
  }
  return { scope, id: "", name: "Seluruh daerah", baseYear: BASE_YEAR, modelPassed: data.modelPassed, parts: simulationParts(data.regions) };
}

function handle(path: string[], q: URLSearchParams): unknown {
  const route = path.join("/");
  if (route === "meta") {
    return {
      years: data.years, functions: data.functions, sources: data.sources, backtest: data.backtest, modelPassed: data.modelPassed,
      provinces: data.regions.filter((r) => r.type === "provinsi").map((r) => ({ code: r.code.slice(0, 2), name: r.province })),
    };
  }
  if (route === "regions") {
    const text = (q.get("q") ?? "").trim().toLowerCase();
    return filtered(q).filter((r) => r.name.toLowerCase().includes(text)).map(brief);
  }
  if (route === "overview") return overview(q);
  if (route === "priorities") return priority(q);
  if (route === "shifts") return shifts(q);
  if (route === "shifts/drivers") {
    const year = comparableYear(q), i = functionIndex(q);
    const all = drivers(filtered(q), year, i, withPayroll(q));
    return {
      year, function: data.functions[i], change: sum(all.map((d) => d.contribution)),
      up: all.filter((d) => d.contribution > 0).slice(0, 10), down: all.filter((d) => d.contribution < 0).slice(-10).reverse(),
    };
  }
  if (route === "shifts/ranking") {
    const year = comparableYear(q), payroll = withPayroll(q), limit = q.get("limit") ?? "10";
    if (!/^\d+$/.test(limit) || +limit < 1 || +limit > 50) throw bad("INVALID_LIMIT", "Parameter limit harus 1–50.");
    return filtered(q).map((r) => ({ ...brief(r), shiftIndex: shiftIndex(r, year, payroll) }))
      .filter((r) => r.shiftIndex !== null).sort((a, b) => b.shiftIndex! - a.shiftIndex!).slice(0, +limit);
  }
  if (route === "groups") return groupProfiles(choice<Kind>(q, "scope", ["provinsi", "kabkota"], "kabkota"));
  if (route === "simulation") return simulation(q);
  if (path[0] === "regions" && path.length === 2) return profile(path[1], q);
  if (path[0] === "regions" && path.length === 3 && path[2] === "csv") return regionCsv(path[1]);
  throw new ApiError(404, "NOT_FOUND", "Alamat API tidak ditemukan.");
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const result = handle((await params).path, new URL(request.url).searchParams);
    return result instanceof Response ? result : Response.json(result, { headers: CACHE });
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status });
    console.error(e);
    return Response.json({ error: { code: "INTERNAL", message: "Terjadi kesalahan pada server." } }, { status: 500 });
  }
}
