import type { Metadata } from "next";
import { data, groupProfiles } from "../../lib/data.ts";
import { Kelompok } from "./Kelompok.tsx";
import { PageHead, Term } from "../ui.tsx";

export const metadata: Metadata = { title: "Kelompok Daerah" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { jenis } = await searchParams;
  return (
    <>
      <PageHead title="Kelompok Daerah" lead={<>Pengelompokan daerah berdasarkan kemiripan pola anggaran dan <Term k="kemandirian">kemandirian keuangan</Term>. Kelompok dibentuk otomatis, bukan kategori resmi.</>} />
      <Kelompok profiles={{ kabkota: groupProfiles("kabkota"), provinsi: groupProfiles("provinsi") }} mapShare={data.kSelection.mapShare} initial={jenis === "provinsi" ? "provinsi" : "kabkota"} />
    </>
  );
}
