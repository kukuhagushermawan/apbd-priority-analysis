// Komponen tampilan bersama semua halaman: judul halaman, kartu angka, catatan, label, dan istilah.
// Tanpa "use client", jadi bisa dipakai di komponen server maupun klien.
import { useId, type ReactNode } from "react";
import { Icon } from "./icons.tsx";
import { ShareButton } from "./ShareButton.tsx";

/** Judul halaman: nama, satu kalimat tentang isi halaman, dan tombol salin tautan. */
export function PageHead({ title, lead, kicker, actions }: { title: ReactNode; lead: ReactNode; kicker?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
      </div>
      <div className="page-actions">{actions}<ShareButton /></div>
    </div>
  );
}

/** Kartu angka utama: label, nilai, dan pembanding atau keterangan singkat. */
export function Kpi({ label, value, detail, small }: { label: ReactNode; value: ReactNode; detail?: ReactNode; small?: boolean }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className={small ? "kpi-value small" : "kpi-value"}>{value}</div>
      {detail && <div className="kpi-detail">{detail}</div>}
    </div>
  );
}

/** Naik atau turun dengan tanda yang jelas, misalnya "▲ +2,7%". */
export function Delta({ value, text }: { value: number; text: string }) {
  return <span className={value >= 0 ? "delta up" : "delta down"}>{value >= 0 ? "▲" : "▼"} {text}</span>;
}

/** Catatan data yang tenang: ikon kecil, judul tebal, lalu satu atau dua kalimat. */
export function Note({ title, children, action }: { title?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="note" role="note">
      <Icon name="info" size={18} />
      <div className="note-body">
        {title && <strong>{title} </strong>}
        {children}
      </div>
      {action}
    </div>
  );
}

/** Label kecil, misalnya "Tidak sebanding" atau "Skenario, bukan prediksi". */
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}

// Penjelasan istilah dalam bahasa sehari-hari
export const TERMS = {
  apbd: "Anggaran Pendapatan dan Belanja Daerah: rencana keuangan tahunan pemerintah daerah.",
  porsi: "Bagian anggaran untuk satu bidang dari total belanja daerah, dalam persen.",
  prioritas: "Bidang dengan porsi belanja terbesar di suatu daerah.",
  poin: "Poin persentase: selisih dua persentase. Dari 20% menjadi 23% berarti naik 3 poin.",
  indeks: "Persentase anggaran yang berpindah antarbidang dibanding tahun sebelumnya. Nilai 10 berarti sekitar 10% anggaran berpindah.",
  kemandirian: "Pendapatan asli daerah (pajak dan retribusi) dibagi total pendapatan. Makin tinggi, makin sedikit bergantung pada dana transfer.",
  kelompok: "Daerah dengan pola anggaran dan kemandirian yang mirip, dikelompokkan otomatis. Bukan kategori resmi.",
  gaji: "Belanja pegawai. Pilihan “Tanpa gaji” mengeluarkannya, sehingga terlihat belanja yang lebih bebas dipilih daerah.",
  tengah: "Angka yang berada di tengah bila semua daerah sejenis diurutkan (median).",
  sebanding: "Klasifikasi bidang berubah mulai 2023, jadi angka 2022 tidak bisa dibandingkan langsung dengan 2023.",
  skenario: "Perhitungan “bagaimana jika” dari pola 2024–2026. Bukan prediksi resmi.",
} as const;

/** Istilah bergaris titik-titik. Arahkan kursor atau fokus untuk membaca penjelasannya. */
export function Term({ k, children }: { k: keyof typeof TERMS; children: ReactNode }) {
  const id = useId();
  return (
    <span className="term" tabIndex={0} aria-describedby={id}>
      {children}
      <span className="term-tip" role="tooltip" id={id}>{TERMS[k]}</span>
    </span>
  );
}
