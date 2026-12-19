import type { Metadata } from "next";
import { data } from "../lib/data.ts";
import { parseFilters, type Params } from "./filters.ts";
import { functionCodes, provinceCodes, provinces, regionKeys, transfers } from "./options.ts";
import { Ringkasan } from "./Ringkasan.tsx";

export const metadata: Metadata = { title: "Ringkasan & Tren" };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const initial = parseFilters(await searchParams, data.years, functionCodes, provinceCodes);
  return (
    <>
      <h1>Ringkasan & Tren</h1>
      <p>Bagaimana anggaran daerah dibagi ke sembilan bidang, dan bagaimana pembagiannya berubah dari 2022 sampai 2026?</p>
      <Ringkasan initial={initial} options={{ years: data.years, functions: data.functions, provinces }} regionKeys={regionKeys} transfers={transfers} />
    </>
  );
}
