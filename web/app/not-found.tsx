import Link from "next/link";
import { Icon } from "./icons.tsx";

export default function NotFound() {
  return (
    <div className="page-head">
      <div>
        <h1>Halaman tidak ditemukan</h1>
        <p className="lead">Alamat ini tidak ada atau kode daerahnya salah. Coba cari daerah lewat kotak cari di atas.</p>
        <p style={{ marginTop: 16 }}><Link className="btn primary" href="/"><Icon name="overview" size={16} />Kembali ke Ringkasan</Link></p>
      </div>
    </div>
  );
}
