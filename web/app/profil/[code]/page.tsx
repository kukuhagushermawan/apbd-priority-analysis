import Link from "next/link";
import { notFound } from "next/navigation";
import { byCode, groupLabel } from "../../../lib/data.ts";

// Sementara: halaman Profil Daerah lengkap dikerjakan Abel dengan data dari /api/regions/{code}.
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const region = byCode.get((await params).code);
  if (!region) notFound();
  return (
    <>
      <h1>{region.name}</h1>
      <p>{groupLabel(region.group)}. Profil lengkap sedang disiapkan.</p>
      <p><Link href={`/simulasi?scope=region&id=${region.code}`}>Coba simulasi untuk daerah ini</Link></p>
      <p><Link href={`/perbandingan?daerah=${region.code}`}>Bandingkan dengan daerah lain</Link></p>
      <p><a href={`/api/regions/${region.code}/csv`}>Unduh data (CSV)</a></p>
    </>
  );
}
