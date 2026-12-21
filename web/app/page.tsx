import type { Metadata } from "next";
import { data } from "../lib/data.ts";
import { parseFilters, type Params } from "./filters.ts";
import { functionCodes, provinceCodes, provinces, regionKeys, transfers } from "./options.ts";
import { Ringkasan } from "./Ringkasan.tsx";
import { PageHead, Term } from "./ui.tsx";

export const metadata: Metadata = { title: "Ringkasan & Tren" };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const initial = parseFilters(await searchParams, data.years, functionCodes, provinceCodes);
  return (
    <>
      <PageHead title="Prioritas Belanja Daerah"
        lead={<>Pembagian <Term k="apbd">APBD</Term> {data.regions.length} pemerintah daerah ke sembilan bidang, {data.years[0]}–{data.years.at(-1)}.</>} />
      <Ringkasan initial={initial} options={{ years: data.years, functions: data.functions, provinces }} regionKeys={regionKeys} transfers={transfers} />
    </>
  );
}
