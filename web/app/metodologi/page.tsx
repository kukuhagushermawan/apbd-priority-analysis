import type { Metadata } from "next";
import Link from "next/link";
import { aggregate, drivers, kindOf, median, pct, points, rupiah, shares, shiftIndex, sum, amounts, type YearData } from "../../lib/calc.ts";
import { BASE_YEAR, byCode, data, groupLabel } from "../../lib/data.ts";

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

export default function Page() {
  return (
    <>
      <h1>Metodologi & Catatan Data</h1>
      <p>Halaman ini menjelaskan asal data, cara menghitung setiap angka, dan hal yang perlu diperhatikan saat membacanya.</p>

      <section className="card" aria-labelledby="catatan">
        <h2 id="catatan">Yang perlu diperhatikan</h2>
        <dl>
          <dt>Ini anggaran, bukan realisasi</dt>
          <dd>Data menunjukkan rencana belanja. Uang yang benar-benar dibelanjakan bisa berbeda.</dd>

          <dt>Perubahan 2022 ke 2023 tidak sebanding</dt>
          <dd>Porsi Pelayanan Umum turun di {Math.round(dropped)}% daerah sekaligus. Nilai tengah indeks pergeseran pada 2023 adalah {decimal.format(medianShift(2023))}, sedangkan pada 2024–2026 antara {decimal.format(Math.min(...[2024, 2025, 2026].map(medianShift)))} dan {decimal.format(Math.max(...[2024, 2025, 2026].map(medianShift)))}. Sebaliknya, bila belanja dikelompokkan menurut jenisnya (pegawai, barang dan jasa, modal, lainnya), nilai tengah pergeserannya pada 2023 hanya {decimal.format(medianTypeShift(2023))}, setara dengan 2024 ({decimal.format(medianTypeShift(2024))}). Artinya, uangnya tidak banyak berpindah. Yang berubah adalah bidang tempat belanja itu dicatat. Mulai 2023, berkas sumber juga memakai penomoran bidang baru dan nama sheet <i>Fungsi_Kepmen050</i>, yang merujuk pada aturan penggolongan baru. Karena itu kami menyimpulkan perubahan ini terutama berasal dari cara menggolongkan belanja, bukan perubahan prioritas. Dokumen resmi yang menjelaskannya belum kami temukan, sehingga kesimpulan ini tetap ditulis sebagai dugaan kuat. Perubahan 2022 ke 2023 tidak masuk peringkat dan simulasi.</dd>

          <dt>Pelayanan Umum tidak hanya berisi administrasi</dt>
          <dd>Pada {BASE_YEAR}, {rupiah(publicOther)} dari {rupiah(national[PUBLIC])} di bidang ini adalah Belanja Lainnya. Sebagian besar berupa dana untuk desa dan pemerintah daerah lain.</dd>

          <dt>Kemandirian keuangan dipengaruhi aturan baru sejak 2025</dt>
          <dd>Sejak 5 Januari 2025, sebagian pajak kendaraan (opsen) langsung masuk ke pendapatan asli kabupaten dan kota. Sebelumnya, dana itu berupa bagi hasil dari provinsi. Pada {BASE_YEAR}, pendapatan asli kabupaten dan kota berubah {growth(1) > 0 ? "+" : "−"}{decimal.format(Math.abs(growth(1)))}%, sedangkan pendapatan transfer berubah {growth(2) > 0 ? "+" : "−"}{decimal.format(Math.abs(growth(2)))}%. Jadi, kenaikan kemandirian pada tahun itu terutama terjadi karena transfer mengecil. <a href="https://djpk.kemenkeu.go.id/wp-content/uploads/2025/08/Modul_PDRD_Opsen_Pajak_Daerah_Edisi_Revisi_upload.pdf">Modul opsen DJPK</a></dd>

          <dt>Total beberapa daerah menghitung dua kali sebagian dana</dt>
          <dd>Dana yang diteruskan dari satu pemerintah daerah ke pemerintah daerah lain tercatat di anggaran keduanya. Pada {BASE_YEAR}, nilainya {rupiah(transfers)}, atau {decimal.format((transfers / sum(national)) * 100)}% dari total belanja semua daerah.</dd>

          <dt>Pemekaran Papua</dt>
          <dd>Empat provinsi baru (Papua Selatan, Papua Tengah, Papua Pegunungan, dan Papua Barat Daya) punya data mulai 2023. Kode 26 kabupaten dan kota di sana berubah, dan kami sudah menyambungkan data 2022-nya. Anggaran Provinsi Papua dan Papua Barat turun tajam pada 2023 karena pemekaran ini.</dd>

          <dt>Tahap anggaran belum pasti</dt>
          <dd>Berkas sumber tidak menyebut apakah isinya APBD murni atau APBD perubahan, dan tanggal cetaknya berbeda tiap tahun. Ada satu petunjuk. {printedApart.map((p) => `Pada ${p.year}, berkas ringkas dicetak ${p.ringkas}, sedangkan berkas fungsi ${p.fungsi}. `).join("")}Meski tanggalnya berjauhan, total belanja setiap daerah di kedua berkas tetap sama. Jadi, anggaran tidak berubah selama berbulan-bulan itu, sedangkan APBD perubahan biasanya baru disahkan menjelang akhir tahun. Kemungkinan besar data ini adalah APBD murni, tetapi hal ini belum bisa dipastikan.</dd>
        </dl>
      </section>

      <section className="card" aria-labelledby="rumus">
        <h2 id="rumus">Cara menghitung</h2>
        <p>Contoh memakai {example.name} tahun {BASE_YEAR}.</p>
        <dl>
          <dt>Porsi belanja</dt>
          <dd>Anggaran satu bidang dibagi total belanja daerah. Untuk gabungan beberapa daerah, rupiahnya dijumlahkan dulu, baru dibagi.
            <span className="example">Pendidikan: {billion(value[EDU])} ÷ {billion(sum(value))} = {pct(share[EDU])}</span></dd>

          <dt>Porsi tanpa gaji</dt>
          <dd>Sama seperti porsi belanja, tetapi gaji dikeluarkan dari bidang dan dari total. Gaji sulit dipotong, jadi porsi ini lebih menunjukkan belanja yang bisa dipilih daerah.
            <span className="example">Pendidikan: {billion(valueNoPay[EDU])} ÷ {billion(sum(valueNoPay))} = {pct(shares(valueNoPay)[EDU])}</span></dd>

          <dt>Perubahan porsi</dt>
          <dd>Porsi tahun ini dikurangi porsi tahun lalu. Satuannya poin, yaitu selisih dua persentase.
            <span className="example">Pendidikan: {two.format(share[EDU])}% − {two.format(shareBefore[EDU])}% = {points(share[EDU] - shareBefore[EDU])}</span></dd>

          <dt>Indeks pergeseran</dt>
          <dd>Setengah dari jumlah perubahan porsi semua bidang, tanpa melihat naik atau turun. Artinya, berapa persen anggaran yang berpindah antarbidang.
            <span className="example">{example.name}: {decimal.format(shiftIndex(example, BASE_YEAR, true)!)}, atau sekitar {decimal.format(shiftIndex(example, BASE_YEAR, true)!)}% anggaran berpindah bidang</span></dd>

          <dt>Porsi gaji</dt>
          <dd>Belanja pegawai dibagi total belanja daerah.
            <span className="example">{billion(now.s[4])} ÷ {billion(now.s[3])} = {pct((now.s[4] / now.s[3]) * 100)}</span></dd>

          <dt>Kemandirian keuangan</dt>
          <dd>Pendapatan asli daerah, seperti pajak dan retribusi, dibagi total pendapatan daerah.
            <span className="example">{billion(now.s[1])} ÷ {billion(now.s[0])} = {pct((now.s[1] / now.s[0]) * 100)}</span></dd>

          <dt>Nilai tengah daerah sejenis</dt>
          <dd>Porsi yang berada tepat di tengah bila semua provinsi, kabupaten, atau kota diurutkan. Setiap bidang dihitung sendiri, jadi jumlah semua bidang tidak selalu 100%.
            <span className="example">Pendidikan, {peers.length} {example.type} tahun {BASE_YEAR}: nilai tengah {pct(peerMedian)}, sedangkan {example.name} {pct(share[EDU])}</span></dd>

          <dt>Daerah penyebab</dt>
          <dd>Sumbangan tiap daerah terhadap naik atau turunnya porsi satu bidang. Bila semua sumbangan dijumlahkan, hasilnya sama dengan perubahan porsinya.
            <span className="example">Porsi Pendidikan nasional {BASE_YEAR} berubah {points(eduChange)}. Sumbangan terbesar dari {eduDrivers[0].name} ({points(eduDrivers[0].contribution)}). Sumbangan {eduDrivers.length} daerah bila dijumlahkan juga {points(eduChange)}.</span></dd>

          <dt>Kelompok daerah</dt>
          <dd>Kabupaten dan kota dikelompokkan otomatis (k-means) berdasarkan porsi tanpa gaji dan kemandirian keuangan {BASE_YEAR}. Provinsi dibagi menjadi tiga tingkat kemandirian, karena jumlahnya terlalu sedikit untuk dikelompokkan secara stabil. <Link href="/kelompok">Lihat kelompok daerah</Link>
            <span className="example">{example.name}: kemandirian {pct((now.s[1] / now.s[0]) * 100)} dan porsi Pelayanan Umum tanpa gaji {pct(shares(valueNoPay)[PUBLIC])}, sehingga masuk {groupLabel(example.group)}</span></dd>

          <dt>Simulasi 2027</dt>
          <dd>Skenario berdasarkan pola perubahan 2024–2026, bukan prediksi. Metode, hasil pengujian, dan batasannya dijelaskan di halaman simulasi. <Link href="/simulasi">Buka simulasi</Link></dd>
        </dl>
      </section>

      <section className="card" aria-labelledby="sumber">
        <h2 id="sumber">Sumber data</h2>
        <p>Semua data berasal dari <a href="https://djpk.kemenkeu.go.id/?p=5412">Portal Data APBD, DJPK Kementerian Keuangan</a>. Total belanja setiap daerah di kedua jenis berkas sudah dicocokkan untuk semua tahun. Untuk 2023–2026, setiap nilai juga dicocokkan dengan sheet berbentuk baris di berkas yang sama, dan tidak ada selisih di atas Rp1.</p>
        <p className="muted">Sidik SHA-256 menandai isi berkas. Bila berkas diubah sedikit saja, sidiknya berbeda, jadi siapa pun bisa memastikan berkasnya sama dengan yang kami pakai.</p>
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
        <h2 id="kamus">Isi berkas CSV</h2>
        <p>Setiap profil daerah menyediakan unduhan CSV. Saat membukanya di Excel, atur kolom kode sebagai teks agar 01.01 tidak berubah menjadi angka.</p>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="kamus">
          <table>
            <thead><tr><th scope="col">Kolom</th><th scope="col" className="left">Arti</th><th scope="col" className="left">Contoh</th></tr></thead>
            <tbody>{CSV_COLUMNS.map(([name, meaning, sample]) => <tr key={name}><td>{name}</td><td className="left">{meaning}</td><td className="left">{sample}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
