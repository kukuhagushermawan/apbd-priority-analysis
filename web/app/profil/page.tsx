import type { Metadata } from "next";
import { data } from "../../lib/data.ts";
import type { Params } from "../filters.ts";
import { CariDaerah } from "./CariDaerah.tsx";

export const metadata: Metadata = { title: "Profil Daerah" };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const { gaji } = await searchParams;
  return (
    <>
      <h1>Profil Daerah</h1>
      <p>Cari satu daerah untuk melihat pembagian anggarannya selama lima tahun dan membandingkannya dengan daerah sejenis.</p>
      <CariDaerah regions={data.regions.map(({ code, name, province, type }) => ({ code, name, province, type }))} gaji={gaji !== "tanpa"} />
    </>
  );
}
