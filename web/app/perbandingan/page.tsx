import type { Metadata } from "next";
import { BASE_YEAR, byCode, data } from "../../lib/data.ts";
import { Perbandingan } from "./Perbandingan.tsx";
import { PageHead } from "../ui.tsx";

export const metadata: Metadata = { title: "Perbandingan Daerah" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { daerah, tahun, gaji, ukuran } = await searchParams;
  const codes = [...new Set(String(daerah ?? "").split(","))].filter((c) => byCode.has(c)).slice(0, 4);
  return (
    <>
      <PageHead title="Perbandingan Daerah" lead="Perbandingan komposisi anggaran dua sampai empat daerah pada tahun yang sama." />
      <Perbandingan regions={data.regions.map(({ code, name }) => ({ code, name }))} years={data.years} functions={data.functions}
        initial={{ codes, year: data.years.includes(Number(tahun)) ? Number(tahun) : BASE_YEAR, payroll: gaji !== "tanpa", money: ukuran === "rupiah" }} />
    </>
  );
}
