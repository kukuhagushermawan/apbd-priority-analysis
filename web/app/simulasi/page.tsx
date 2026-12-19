import type { Metadata } from "next";
import { PROVINCE_GROUPS, KABKOTA_GROUPS, byCode, data, groupLabel } from "../../lib/data.ts";
import { Simulasi } from "./Simulasi.tsx";

export const metadata: Metadata = { title: "Skenario 2027" };
const num = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { scope, id, ubah } = await searchParams;
  const groups = [...KABKOTA_GROUPS, ...PROVINCE_GROUPS].map((key) => ({ key, name: groupLabel(key) }));
  const valid = typeof id === "string" && (scope === "region" ? byCode.has(id) : scope === "group" && groups.some((g) => g.key === id));
  const change = Math.min(20, Math.max(-30, Math.round(Number(ubah)) || 0));
  return (
    <>
      <h1>Skenario 2027</h1>
      <p>Bagaimana pembagian anggaran bisa berubah jika total belanja daerah naik atau turun? Pilih cakupan, lalu geser perubahan total.</p>
      <Simulasi regions={data.regions.map(({ code, name }) => ({ code, name }))} groups={groups}
        initial={valid ? { scope: scope as "region" | "group", id, change } : { scope: "all", id: "", change }} />
      <details className="card">
        <summary><strong>Cara menghitung dan batasannya</strong></summary>
        <p style={{ marginTop: 12 }}>Dari perubahan anggaran 2024–2026, kami menghitung seberapa besar tiap bidang biasanya berubah saat total anggaran berubah 1%. Provinsi dan kabupaten/kota dihitung terpisah. Angka itu lalu diterapkan pada porsi 2026 dan disesuaikan agar jumlahnya tetap 100%.</p>
        <p>Tabel ini membandingkan rata-rata kesalahan metode kami dengan anggapan bahwa porsi tidak berubah. Metode kami lebih baik, tetapi selisihnya kecil.</p>
        <div className="scroll"><table>
          <thead><tr><th scope="col">Pengujian</th><th scope="col">Porsi tetap</th><th scope="col">Metode kami</th></tr></thead>
          <tbody>{data.backtest.map((t) => <tr key={t.kind + t.year}><td>{t.kind === "provinsi" ? "Provinsi" : "Kabupaten/kota"}, {t.year}</td><td>{num.format(t.noChange)} poin</td><td>{num.format(t.model)} poin</td></tr>)}</tbody>
        </table></div>
        <p style={{ marginTop: 12 }}>Skenario ini tidak memperhitungkan aturan baru atau dana yang penggunaannya sudah ditentukan. Total seluruh daerah juga menghitung dua kali sebagian transfer antardaerah.</p>
      </details>
    </>
  );
}
