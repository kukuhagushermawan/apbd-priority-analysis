// Jalankan: npm test. Nilai acuan dari SRS Lampiran C.
import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "../app/api/[...path]/route.ts";
import { csv, direction, points, rupiah, simulate, sum } from "../lib/calc.ts";
import { byCode, data, groupProfiles, simulationParts } from "../lib/data.ts";

const aceh = simulationParts([byCode.get("01.01")!]);
async function call(url: string) {
  const u = new URL(`http://x/api/${url}`);
  const res = await GET(new Request(u), { params: Promise.resolve({ path: u.pathname.split("/").slice(2) }) });
  const text = await res.text();
  return { status: res.status, text, body: res.headers.get("content-type")?.includes("json") ? JSON.parse(text) : null };
}

test("TC-14: skenario -10% Kab. Aceh Barat", () => {
  const expected = [33.37, 1.62, 11.29, 1.25, 2.71, 21.25, 0.04, 27.72, 0.75];
  simulate(aceh, -0.1).forEach((r, i) => assert.ok(Math.abs(r.share2027 - expected[i]) < 0.05, r.name));
});

test("TC-23: porsi selalu 100%, 0% sama dengan 2026, rupiah sesuai total", () => {
  for (const parts of [aceh, simulationParts(data.regions)]) {
    const total = sum(parts.map((p) => p.total2026));
    for (const g of [-0.3, 0, 0.2]) {
      const rows = simulate(parts, g);
      assert.ok(Math.abs(sum(rows.map((r) => r.share2027)) - 100) < 1e-9);
      assert.ok(Math.abs(sum(rows.map((r) => r.amount2027)) / (total * (1 + g)) - 1) < 1e-12);
      if (g === 0) rows.forEach((r) => assert.ok(Math.abs(r.share2027 - r.share2026) < 1e-9));
    }
  }
});

test("TC-08, TC-10: peringkat dan daerah penyebab", async () => {
  const rank = (await call("shifts/ranking?year=2026&limit=3")).body;
  assert.deepEqual(rank.map((r: any) => [r.name, r.shiftIndex.toFixed(2)]), [["Kab. Pulau Taliabu", "22.85"], ["Kab. Nias Utara", "22.01"], ["Kab. Konawe Kepulauan", "21.50"]]);
  const d = (await call("shifts/drivers?year=2026&function=10")).body;
  assert.equal(d.change.toFixed(2), "1.49");
  assert.equal(d.up[0].name, "Provinsi DKI Jakarta");
  const shift = (await call("shifts")).body.find((y: any) => y.year === 2026).functions.find((f: any) => f.code === 10);
  assert.ok(Math.abs(shift.change - d.change) < 1e-9);
});

test("bidang yang porsinya naik, turun, dan relatif tetap", async () => {
  const years = (await call("overview")).body, at = (y: number) => years.find((x: any) => x.year === y).functions.map((x: any) => x.share);
  const names = (d: string) => data.functions.filter((_, i) => direction(at(2026)[i] - at(2023)[i]) === d).map((f) => f.name);
  assert.deepEqual(names("naik"), ["Kesehatan", "Pendidikan"]);
  assert.deepEqual(names("turun"), ["Pelayanan Umum", "Ekonomi", "Perumahan dan Fasilitas Umum"]);
  assert.equal(names("tetap").length, 4);
});

test("prioritas daerah: urutan, peringkat, dan jumlah per bidang", async () => {
  const d = (await call("priorities?year=2026&function=10")).body;
  assert.equal(d.regions.length, 546);
  assert.equal(sum(d.functions.map((f: any) => f.topCount)), 546);
  assert.deepEqual([d.regions[0].name, d.regions[0].shares[7].toFixed(2)], ["Kab. Maluku Tengah", "46.20"]);
  assert.equal(d.functions[7].highest.name, d.regions[0].name);
  const region = d.regions.find((r: any) => r.code === "01.01");
  assert.deepEqual(region.order, [1, 10, 7]);
  const top = (await call("priorities?year=2026&function=10&type=provinsi")).body;
  assert.deepEqual([top.regions.length, top.regionCount, top.regions[0].name], [38, 38, "Provinsi Nusa Tenggara Timur"]);
});

test("TC-05, TC-06, TC-11: profil dan ringkasan", async () => {
  const y = (await call("regions/01.01")).body.years.at(-1);
  assert.deepEqual([y.selfReliance, y.payrollShare, y.shiftIndex].map((v) => v.toFixed(2)), ["14.93", "46.86", "4.53"]);
  assert.equal((await call("regions/01.01?payroll=exclude")).body.years.at(-1).shiftIndex.toFixed(2), "5.96");
  const national = (await call("overview")).body.at(-1);
  assert.deepEqual(national.functions.map((f: any) => f.share.toFixed(2)), ["30.20", "1.45", "14.18", "2.26", "2.95", "18.20", "0.33", "29.41", "1.02"]);
  assert.equal((await call("regions/35.00")).body.years[0].year, 2023);
});

test("TC-22: masukan salah ditolak", async () => {
  const cases: [string, number, string][] = [
    ["shifts/ranking?year=2030", 400, "INVALID_YEAR"], ["shifts/ranking?year=2023", 400, "NOT_COMPARABLE"],
    ["shifts/ranking?year=2026&limit=99", 400, "INVALID_LIMIT"], ["shifts/drivers?year=2026&function=2", 400, "INVALID_FUNCTION"],
    ["priorities?year=2030&function=10", 400, "INVALID_YEAR"], ["priorities?year=2026&function=2", 400, "INVALID_FUNCTION"],
    ["overview?payroll=x", 400, "INVALID_PAYROLL"], ["overview?type=x", 400, "INVALID_TYPE"], ["overview?province=99", 400, "INVALID_PROVINCE"],
    ["regions/99.99", 404, "REGION_NOT_FOUND"], ["regions/99.99/csv", 404, "REGION_NOT_FOUND"], ["simulation?scope=region", 404, "REGION_NOT_FOUND"],
    ["simulation?scope=group&id=constructor", 404, "GROUP_NOT_FOUND"], ["tidak-ada", 404, "NOT_FOUND"],
  ];
  for (const [url, status, code] of cases) {
    const r = await call(url);
    assert.deepEqual([r.status, r.body.error.code], [status, code], url);
  }
  assert.deepEqual((await call(`regions?q=${encodeURIComponent("' OR 1=1 --")}`)).body, []);
});

test("CSV lengkap dan aman", async () => {
  const lines = (await call("regions/01.01/csv")).text.trimEnd().split("\r\n");
  assert.equal(lines.length, 1 + 5 * 36);
  assert.equal(csv([['a,"b"', 1]]), '"a,""b""",1\r\n');
});

test("kelompok dan format angka Indonesia", () => {
  assert.deepEqual(groupProfiles("kabkota").map((g) => g.count), [199, 78, 67, 164]);
  assert.equal(data.kSelection.chosen, 4);
  assert.equal(rupiah(1249309333233996), "Rp1.249,3 triliun");
  assert.equal(rupiah(1381511332957), "Rp1,38 triliun");
  assert.equal(rupiah(-2.5e9, true), "−Rp2,5 miliar");
  assert.equal(points(1.489), "+1,49 poin");
  assert.equal(points(-0.001), "0,00 poin");
});
