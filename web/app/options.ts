// Data pilihan yang dikirim dari server ke halaman 1 dan 2.
// Mengimpor seluruh data, jadi hanya boleh dipakai di komponen server.
import { data } from "../lib/data.ts";
import type { RegionKey } from "./filters.ts";

export const provinces = data.regions.filter((r) => r.type === "provinsi").map((r) => ({ code: r.code.slice(0, 2), name: r.province }));
export const provinceCodes = provinces.map((p) => p.code);
export const functionCodes = data.functions.map((f) => f.code);

export const regionKeys: RegionKey[] = data.regions.map((r) => [r.code.slice(0, 2), r.type]);

