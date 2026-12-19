import assert from "node:assert/strict";
import test from "node:test";
import { data } from "../lib/data.ts";
import { findRegion } from "../lib/search.ts";

const regions = data.regions;

test("nama lengkap atau potongan yang unik langsung ditemukan", () => {
  assert.equal((findRegion(regions, "Kab. Sleman") as { code: string }).code, "12.04");
  assert.equal((findRegion(regions, "  sleman ") as { code: string }).code, "12.04");
});

test("nama lengkap menang walau ada nama lain yang memuatnya", () => {
  assert.equal((findRegion(regions, "kab. bandung") as { name: string }).name, "Kab. Bandung");
});

test("potongan yang cocok dengan banyak daerah mengembalikan daftar", () => {
  const hits = findRegion(regions, "bandung");
  assert.ok(Array.isArray(hits));
  assert.deepEqual(hits.map((r) => r.name).sort(), ["Kab. Bandung", "Kab. Bandung Barat", "Kota Bandung"]);
});

test("teks kosong atau tidak dikenal mengembalikan daftar kosong", () => {
  assert.deepEqual(findRegion(regions, "   "), []);
  assert.deepEqual(findRegion(regions, "atlantis"), []);
});
