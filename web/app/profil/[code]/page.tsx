import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { byCode, data, groupLabel } from "../../../lib/data.ts";
import type { Params } from "../../filters.ts";
import { Profil } from "../Profil.tsx";

type Props = { params: Promise<{ code: string }>; searchParams: Promise<Params> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const region = byCode.get((await params).code);
  return { title: region ? region.name : "Daerah tidak ditemukan" };
}

export default async function Page({ params, searchParams }: Props) {
  const region = byCode.get((await params).code);
  if (!region) notFound();
  const { gaji, tahun } = await searchParams;
  const years = data.years.filter((y) => region.years[y]);
  return (
    <Profil
      region={{ code: region.code, name: region.name, province: region.province, type: region.type, group: region.group, groupName: groupLabel(region.group) }}
      functions={data.functions}
      initial={{ payroll: gaji !== "tanpa", year: years.includes(Number(tahun)) ? Number(tahun) : years.at(-1)! }}
    />
  );
}
