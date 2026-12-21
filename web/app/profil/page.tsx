import type { Metadata } from "next";
import { data } from "../../lib/data.ts";
import type { Params } from "../filters.ts";
import { CariDaerah } from "./CariDaerah.tsx";
import { PageHead } from "../ui.tsx";

export const metadata: Metadata = { title: "Profil Daerah" };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const { gaji } = await searchParams;
  return (
    <>
      <PageHead title="Profil Daerah" lead="Komposisi anggaran satu pemerintah daerah selama lima tahun beserta perbandingannya dengan daerah sejenis." />
      <CariDaerah regions={data.regions.map(({ code, name, province, type }) => ({ code, name, province, type }))} gaji={gaji !== "tanpa"} />
    </>
  );
}
