import type { Metadata } from "next";
import { data } from "../../lib/data.ts";
import { parseFilters, type Params } from "../filters.ts";
import { functionCodes, provinceCodes, provinces, regionKeys } from "../options.ts";
import { Pergeseran } from "./Pergeseran.tsx";
import { PageHead, Term } from "../ui.tsx";

export const metadata: Metadata = { title: "Deteksi Pergeseran" };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const years = data.years.slice(1); // Perubahan pertama adalah 2022→2023
  const initial = parseFilters(await searchParams, years, functionCodes, provinceCodes);
  return (
    <>
      <PageHead title="Deteksi Pergeseran"
        lead={<>Perubahan <Term k="porsi">porsi belanja</Term> tiap bidang dibanding tahun sebelumnya, beserta daerah yang paling banyak menggeser anggarannya.</>} />
      <Pergeseran initial={initial} options={{ years, functions: data.functions, provinces }} regionKeys={regionKeys} />
    </>
  );
}
