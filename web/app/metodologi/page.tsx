import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { aggregate, drivers, kindOf, median, priorities, pct, points, rupiah, shares, shiftIndex, sum, amounts, type YearData } from "../../lib/calc.ts";
import { BASE_YEAR, byCode, data, groupLabel } from "../../lib/data.ts";
import { PageHead } from "../ui.tsx";

export const metadata: Metadata = { title: "Metodologi & Catatan Data" };

// Semua angka contoh dihitung dari data, supaya tidak tertinggal saat data diperbarui.
const example = byCode.get("01.01")!;
const now = example.years[BASE_YEAR], before = example.years[BASE_YEAR - 1];
const EDU = data.functions.findIndex((f) => f.code === 10), PUBLIC = data.functions.findIndex((f) => f.code === 1);
const value = amounts(now, true), share = shares(value), shareBefore = shares(amounts(before, true));
const valueNoPay = amounts(now, false);
// Nilai tengah porsi Pendidikan semua daerah yang sejenis dengan contoh
const peers = data.regions.filter((r) => r.type === example.type && r.years[BASE_YEAR]);
const peerMedian = median(peers.map((r) => shares(amounts(r.years[BASE_YEAR], true))[EDU]))!;
// Daerah penyebab perubahan porsi Pendidikan nasional; jumlah sumbangannya = perubahan porsi
const eduDrivers = drivers(data.regions, BASE_YEAR, EDU, true);
const eduChange = sum(eduDrivers.map((d) => d.contribution));

const [priority] = priorities([example], BASE_YEAR, true);

const medianShift = (year: number) => median(data.regions.map((r) => shiftIndex(r, year, true)).filter((v) => v !== null))!;
const dropped = (() => {
  const d = data.regions.filter((r) => r.years[2022] && r.years[2023])
    .map((r) => shares(amounts(r.years[2023], true))[PUBLIC] - shares(amounts(r.years[2022], true))[PUBLIC]);
  return (d.filter((v) => v < 0).length / d.length) * 100;
})();
// Bukti untuk K3: indeks pergeseran yang sama, tetapi menurut jenis belanja, bukan bidang.
// Bila uangnya benar-benar berpindah, pembagian menurut jenis juga ikut bergeser.
const byType = (y: YearData) => data.types.map((_, j) => sum(y.b.map((f) => f[j])));
const medianTypeShift = (year: number) => median(data.regions.filter((r) => r.years[year] && r.years[year - 1]).map((r) => {
  const a = shares(byType(r.years[year])), b = shares(byType(r.years[year - 1]));
  return sum(a.map((v, i) => Math.abs(v - b[i]))) / 2;
}))!;
const national = aggregate(data.regions, BASE_YEAR, true);
const publicOther = sum(data.regions.map((r) => r.years[BASE_YEAR].b[PUBLIC][3]));
// s[6] = akun 4202, dana yang diterima dari daerah lain. Dana ini juga tercatat sebagai belanja daerah pengirim.
const transfers = sum(data.regions.map((r) => r.years[BASE_YEAR].s[6]));
const kabkota = data.regions.filter((r) => kindOf(r.type) === "kabkota");
const growth = (column: number) => (sum(kabkota.map((r) => r.years[BASE_YEAR].s[column])) / sum(kabkota.map((r) => r.years[BASE_YEAR - 1].s[column])) - 1) * 100;
const decimal = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Bukti untuk K4: tahun yang kedua berkasnya dicetak pada tanggal berbeda.
// Totalnya tetap sama (diperiksa saat build), jadi anggaran tidak berubah di antara kedua tanggal itu.
const printedApart = data.years.flatMap((year) => {
  const [fungsi, ringkas] = data.sources.filter((s) => s.year === year);
  return fungsi && ringkas && fungsi.printed !== ringkas.printed ? [{ year, fungsi: fungsi.printed, ringkas: ringkas.printed }] : [];
});

// Contoh hitungan memakai satuan dan desimal yang sama, agar hasilnya cocok bila dihitung ulang
const two = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const billion = (v: number) => `Rp${decimal.format(v / 1e9)} miliar`;

const CSV_COLUMNS = [
  ["tahun", "Tahun anggaran", "2026"],
  ["kode", "Kode daerah, dibaca sebagai teks", "01.01"],
  ["daerah", "Nama daerah menurut data 2026", "Kab. Aceh Barat"],
  ["bidang", "Salah satu dari sembilan bidang", "Pendidikan"],
  ["jenis_belanja", "Pegawai, barang dan jasa, modal, atau lainnya", "Belanja Pegawai"],
  ["nilai_rupiah", "Anggaran dalam rupiah penuh", String(now.b[EDU][0])],
  ["porsi_persen", "Nilai dibagi total belanja daerah pada tahun itu", ((now.b[EDU][0] / sum(value)) * 100).toFixed(4)],
];

const SECTIONS = [["catatan", "Catatan Interpretasi Data"], ["rumus", "Definisi dan Rumus Indikator"], ["sumber", "Sumber dan Validasi Data"], ["kamus", "Struktur Berkas CSV"]];
const shiftRange = [2024, 2025, 2026].map(medianShift);

/** Satu kartu penjelasan: judul, isi singkat, dan contoh hitungan bila ada. */
function Item({ title, children, example, more }: { title: string; children: ReactNode; example?: ReactNode; more?: ReactNode }) {
  return (
    <article className="info-item">
      <h3>{title}</h3>
      <p>{children}</p>
      {example && <p className="example">{example}</p>}
      {more}
    </article>
  );
}

export default function Page() {
  return (
    <>
      <PageHead title="Metodologi & Catatan Data" lead="Sumber data, definisi setiap indikator, dan catatan penting untuk menafsirkan angka di dashboard ini." />
      <nav className="toc" aria-label="Isi halaman">
        {SECTIONS.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
      </nav>

      <section className="card" aria-labelledby="catatan">
        <div className="card-head"><div><h2 id="catatan">Catatan Interpretasi Data</h2><p className="sub">Tujuh kondisi data yang perlu diperhatikan sebelum menarik kesimpulan.</p></div></div>
        <div className="info-grid">
          <Item title="Data Anggaran, Bukan Realisasi">Angka adalah rencana belanja dalam APBD. Uang yang benar-benar dibelanjakan bisa berbeda.</Item>
          <Item title="Perubahan Klasifikasi Fungsi Tahun 2023"
            more={(
              <details>
                <summary>Lihat bukti pendukung</summary>
                <p>Porsi Pelayanan Umum turun di {Math.round(dropped)}% daerah sekaligus. Nilai tengah indeks pergeseran 2023 adalah {decimal.format(medianShift(2023))}, sedangkan 2024–2026 hanya {decimal.format(Math.min(...shiftRange))}–{decimal.format(Math.max(...shiftRange))}. Bila dihitung menurut jenis belanja (pegawai, barang dan jasa, modal, lainnya), pergeseran 2023 hanya {decimal.format(medianTypeShift(2023))}, setara dengan 2024 ({decimal.format(medianTypeShift(2024))}). Berkas 2023 juga memakai penomoran bidang baru dan sheet <i>Fungsi_Kepmen050</i>. Dokumen resmi yang menjelaskannya belum ditemukan, jadi ini dugaan kuat.</p>
              </details>
            )}>
            Mulai 2023 cara menggolongkan belanja ke bidang berubah. Lonjakan pergeseran pada 2023 terutama karena pencatatan, bukan perubahan prioritas. Perubahan 2022→2023 tidak masuk peringkat dan simulasi.
          </Item>
          <Item title="Cakupan Fungsi Pelayanan Umum">Pada {BASE_YEAR}, {rupiah(publicOther)} dari {rupiah(national[PUBLIC])} di bidang ini adalah Belanja Lainnya, sebagian besar dana untuk desa dan pemerintah daerah lain.</Item>
          <Item title="Dampak Kebijakan Opsen Pajak 2025"
            more={<p className="item-link"><a href="https://djpk.kemenkeu.go.id/wp-content/uploads/2025/08/Modul_PDRD_Opsen_Pajak_Daerah_Edisi_Revisi_upload.pdf">Modul opsen pajak DJPK</a></p>}>
            Sejak 5 Januari 2025, opsen pajak kendaraan langsung masuk ke pendapatan asli kabupaten dan kota. Pada {BASE_YEAR}, pendapatan asli kabupaten dan kota berubah {growth(1) > 0 ? "+" : "−"}{decimal.format(Math.abs(growth(1)))}%, sedangkan pendapatan transfer {growth(2) > 0 ? "+" : "−"}{decimal.format(Math.abs(growth(2)))}%. Kenaikan kemandirian terutama karena transfer mengecil.
          </Item>
          <Item title="Penghitungan Ganda Transfer Antardaerah">Dana yang diteruskan dari satu daerah ke daerah lain tercatat di kedua anggaran. Pada {BASE_YEAR} nilainya {rupiah(transfers)}, atau {decimal.format((transfers / sum(national)) * 100)}% dari total belanja semua daerah.</Item>
          <Item title="Pemekaran Wilayah Papua">Empat provinsi baru (Papua Selatan, Papua Tengah, Papua Pegunungan, Papua Barat Daya) punya data mulai 2023. Kode 26 kabupaten dan kota di sana berubah dan data 2022-nya sudah disambungkan.</Item>
          <Item title="Tahap Penetapan Anggaran">
            Berkas sumber tidak menyebut APBD murni atau perubahan. {printedApart.map((p) => `Pada ${p.year}, berkas ringkas dicetak ${p.ringkas} dan berkas fungsi ${p.fungsi}, tetapi totalnya sama. `).join("")}Karena itu data ini kemungkinan besar APBD murni.
          </Item>
        </div>
      </section>

      <section className="card" aria-labelledby="rumus">
        <div className="card-head"><div><h2 id="rumus">Definisi dan Rumus Indikator</h2><p className="sub">Setiap contoh perhitungan memakai data {example.name} tahun {BASE_YEAR}.</p></div></div>
        <div className="info-grid">
          <Item title="Porsi Belanja" example={<>Pendidikan: {billion(value[EDU])} ÷ {billion(sum(value))} = {pct(share[EDU])}</>}>
            Anggaran satu bidang dibagi total belanja daerah. Untuk gabungan daerah, rupiahnya dijumlahkan dulu, baru dibagi.
          </Item>
          <Item title="Porsi Belanja Tanpa Gaji" example={<>Pendidikan: {billion(valueNoPay[EDU])} ÷ {billion(sum(valueNoPay))} = {pct(shares(valueNoPay)[EDU])}</>}>
            Sama seperti porsi belanja, tetapi gaji dikeluarkan dari bidang dan total. Menunjukkan belanja yang lebih bebas dipilih daerah.
          </Item>
          <Item title="Perubahan Porsi" example={<>Pendidikan: {two.format(share[EDU])}% − {two.format(shareBefore[EDU])}% = {points(share[EDU] - shareBefore[EDU])}</>}>
            Porsi tahun ini dikurangi porsi tahun lalu. Satuannya poin, yaitu selisih dua persentase.
          </Item>
          <Item title="Indeks Pergeseran" example={<>{example.name}: {decimal.format(shiftIndex(example, BASE_YEAR, true)!)}, sekitar {decimal.format(shiftIndex(example, BASE_YEAR, true)!)}% anggaran berpindah bidang</>}>
            Setengah dari jumlah perubahan porsi semua bidang, tanpa melihat naik atau turun. Artinya, berapa persen anggaran yang berpindah antarbidang.
          </Item>
          <Item title="Porsi Belanja Pegawai" example={<>{billion(now.s[4])} ÷ {billion(now.s[3])} = {pct((now.s[4] / now.s[3]) * 100)}</>}>
            Belanja pegawai dibagi total belanja daerah.
          </Item>
          <Item title="Rasio Kemandirian Keuangan" example={<>{billion(now.s[1])} ÷ {billion(now.s[0])} = {pct((now.s[1] / now.s[0]) * 100)}</>}>
            Pendapatan asli daerah, seperti pajak dan retribusi, dibagi total pendapatan daerah.
          </Item>
          <Item title="Nilai Tengah Daerah Sejenis" example={<>Pendidikan, {peers.length} {example.type}: nilai tengah {pct(peerMedian)}; {example.name} {pct(share[EDU])}</>}>
            Porsi yang berada tepat di tengah bila semua daerah sejenis diurutkan. Tiap bidang dihitung sendiri, jadi jumlahnya tidak selalu 100%.
          </Item>
          <Item title="Kontribusi Daerah terhadap Perubahan" example={<>Pendidikan nasional {BASE_YEAR} berubah {points(eduChange)}; terbesar dari {eduDrivers[0].name} ({points(eduDrivers[0].contribution)})</>}>
            Sumbangan tiap daerah terhadap naik atau turunnya porsi satu bidang. Jumlah semua sumbangan sama dengan perubahan porsinya.
          </Item>
          <Item title="Prioritas Utama Daerah" example={<>{example.name}: {data.functions[priority.order[0]].name}, {pct(share[priority.order[0]])} dari total belanja</>}
            more={<p className="item-link"><Link href="/#judul-prioritas">Lihat prioritas daerah</Link></p>}>
            Bidang dengan porsi belanja terbesar di suatu daerah. Prioritas 2 dan 3 adalah porsi terbesar berikutnya.
          </Item>
          <Item title="Pengelompokan Daerah" example={<>{example.name}: kemandirian {pct((now.s[1] / now.s[0]) * 100)}, Pelayanan Umum tanpa gaji {pct(shares(valueNoPay)[PUBLIC])}, masuk {groupLabel(example.group)}</>}
            more={<p className="item-link"><Link href="/kelompok">Lihat kelompok daerah</Link></p>}>
            Kabupaten dan kota dikelompokkan otomatis (k-means) dari porsi tanpa gaji dan kemandirian {BASE_YEAR}. Provinsi dibagi menjadi tiga tingkat kemandirian.
          </Item>
          <Item title="Skenario 2027" more={<p className="item-link"><Link href="/simulasi">Buka simulasi</Link></p>}>
            Skenario dari pola perubahan 2024–2026, bukan prediksi. Metode, hasil pengujian, dan batasannya ada di halaman simulasi.
          </Item>
        </div>
      </section>

      <section className="card" aria-labelledby="sumber">
        <div className="card-head"><div>
          <h2 id="sumber">Sumber dan Validasi Data</h2>
          <p className="sub">Semua data dari <a href="https://djpk.kemenkeu.go.id/?p=5412">Portal Data APBD, DJPK Kementerian Keuangan</a>. Total belanja setiap daerah dicocokkan antarberkas untuk semua tahun; untuk 2023–2026 setiap nilai juga dicocokkan dengan sheet rinci, tanpa selisih di atas Rp1. Sidik SHA-256 memastikan berkasnya sama dengan yang kami pakai.</p>
        </div></div>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="sumber">
          <table>
            <thead><tr><th scope="col">Tahun</th><th scope="col" className="left">Berkas</th><th scope="col" className="left">Tanggal cetak</th><th scope="col">Jumlah daerah</th><th scope="col" className="left">Sidik SHA-256</th></tr></thead>
            <tbody>{data.sources.map((s) => (
              <tr key={s.file}><td>{s.year}</td><td className="left">{s.file}</td><td className="left">{s.printed}</td><td>{data.regions.filter((r) => r.years[s.year]).length}</td><td className="left"><code title={s.sha256}>{s.sha256.slice(0, 12)}…</code></td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="kamus">
        <div className="card-head"><div>
          <h2 id="kamus">Struktur Berkas CSV</h2>
          <p className="sub">Setiap profil daerah menyediakan unduhan CSV. Di Excel, atur kolom kode sebagai teks agar 01.01 tidak berubah menjadi angka.</p>
        </div></div>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="kamus">
          <table>
            <thead><tr><th scope="col">Kolom</th><th scope="col" className="left">Arti</th><th scope="col" className="left">Contoh</th></tr></thead>
            <tbody>{CSV_COLUMNS.map(([name, meaning, sample]) => <tr key={name}><td><code>{name}</code></td><td className="left">{meaning}</td><td className="left">{sample}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
