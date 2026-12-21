import type { Metadata } from "next";
import { PROVINCE_GROUPS, KABKOTA_GROUPS, byCode, data, groupLabel } from "../../lib/data.ts";
import { Simulasi } from "./Simulasi.tsx";
import { PageHead, Term } from "../ui.tsx";

export const metadata: Metadata = { title: "Simulasi 2027" };
const num = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { scope, id, ubah } = await searchParams;
  const groups = [...KABKOTA_GROUPS, ...PROVINCE_GROUPS].map((key) => ({ key, name: groupLabel(key) }));
  const valid = typeof id === "string" && (scope === "region" ? byCode.has(id) : scope === "group" && groups.some((g) => g.key === id));
  const change = Math.min(20, Math.max(-30, Math.round(Number(ubah)) || 0));
  return (
    <>
      <PageHead title="Simulasi 2027"
        lead={<>Gambaran perubahan komposisi anggaran bila total belanja daerah naik atau turun. Hasilnya <Term k="skenario">skenario, bukan prediksi</Term>.</>} />
      <Simulasi regions={data.regions.map(({ code, name }) => ({ code, name }))} groups={groups}
        initial={valid ? { scope: scope as "region" | "group", id, change } : { scope: "all", id: "", change }} />
      <section className="card" aria-labelledby="judul-metode">
        <div className="card-head"><div>
          <h2 id="judul-metode">Metode dan Keterbatasan Skenario</h2>
          <p className="sub">Dasar perhitungan skenario, hasil pengujiannya, dan hal yang belum diperhitungkan.</p>
        </div></div>
        <div className="info-grid">
          <article className="info-item">
            <h3>Metode Perhitungan</h3>
            <p>Dari perubahan anggaran 2024–2026 dihitung seberapa besar porsi tiap bidang biasanya berubah saat total anggaran berubah 1%. Provinsi dan kabupaten/kota dihitung terpisah. Hasilnya diterapkan pada porsi 2026, lalu disesuaikan agar jumlahnya tetap 100%.</p>
          </article>
          <article className="info-item">
            <h3>Hasil Pengujian</h3>
            <p>Rata-rata selisih tebakan terhadap porsi sebenarnya. Makin kecil makin baik; pembandingnya adalah anggapan porsi tidak berubah.</p>
            <div className="scroll"><table>
              <thead><tr><th scope="col" className="left">Pengujian</th><th scope="col">Porsi tetap</th><th scope="col">Metode ini</th></tr></thead>
              <tbody>{data.backtest.map((t) => <tr key={t.kind + t.year}><td className="left">{t.kind === "provinsi" ? "Provinsi" : "Kabupaten/kota"}, {t.year}</td><td>{num.format(t.noChange)} poin</td><td>{num.format(t.model)} poin</td></tr>)}</tbody>
            </table></div>
          </article>
          <article className="info-item">
            <h3>Keterbatasan</h3>
            <p>Skenario tidak memperhitungkan aturan baru atau dana yang penggunaannya sudah ditentukan. Total seluruh daerah juga menghitung dua kali sebagian transfer antardaerah.</p>
          </article>
        </div>
      </section>
    </>
  );
}
