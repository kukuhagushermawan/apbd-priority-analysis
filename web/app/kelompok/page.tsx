import type { Metadata } from "next";
import { groupProfiles } from "../../lib/data.ts";
import { Kelompok } from "./Kelompok.tsx";

export const metadata: Metadata = { title: "Kelompok Daerah" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { jenis } = await searchParams;
  return (
    <>
      <h1>Kelompok Daerah</h1>
      <p>Daerah mana yang pola anggaran dan kondisi keuangannya mirip?</p>
      <Kelompok profiles={{ kabkota: groupProfiles("kabkota"), provinsi: groupProfiles("provinsi") }} initial={jenis === "provinsi" ? "provinsi" : "kabkota"} />
    </>
  );
}
