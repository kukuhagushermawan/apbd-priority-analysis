"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setQuery } from "../url.ts";
import { pct, type Kind } from "../../lib/calc.ts";
import type { GroupProfile } from "../../lib/data.ts";
import { Seg } from "../shared.tsx";
import { Note, Term } from "../ui.tsx";

const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)"];
const W = 900, H = 440, L = 64, R = 16, T = 16, B = 52;

export function Kelompok({ profiles, initial }: { profiles: Record<Kind, GroupProfile[]>; initial: Kind }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(initial);
  const [only, setOnly] = useState("");
  const [search, setSearch] = useState("");
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const groups = profiles[kind];
  const all = groups.flatMap((g, i) => g.members.map((m) => ({ ...m, group: g, color: COLORS[i] })));
  const maxX = Math.ceil(Math.max(...all.map((m) => m.selfReliance)) / 10) * 10;
  const minY = Math.floor(Math.min(...all.map((m) => m.nonPayroll)) / 10) * 10;
  const maxY = Math.ceil(Math.max(...all.map((m) => m.nonPayroll)) / 10) * 10;
  const x = (v: number) => L + (v / maxX) * (W - L - R);
  const y = (v: number) => T + ((maxY - v) / (maxY - minY)) * (H - T - B);
  const ticks = (from: number, to: number) => Array.from({ length: (to - from) / 10 + 1 }, (_, i) => from + i * 10);
  const shown = all.filter((m) => !only || m.group.key === only);
  const rows = shown.filter((m) => `${m.name} ${m.province}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "id"));

  function changeKind(k: Kind) {
    setKind(k);
    setOnly("");
    setTip(null);
    setQuery({ jenis: k });
  }

  return (
    <>
      <div className="card filters row">
        <span className="muted">Jenis daerah</span>
        <Seg label="Jenis daerah" value={kind} onChange={changeKind} options={[["kabkota", "Kabupaten dan kota"], ["provinsi", "Provinsi"]]} />
      </div>
      <Note>
        {kind === "kabkota"
          ? "Kelompok menunjukkan pola anggaran 2026 yang mirip, bukan kategori resmi. Batas antarkelompok tidak tegas."
          : "38 provinsi terlalu sedikit untuk dikelompokkan otomatis, jadi provinsi dibagi menjadi tiga tingkat kemandirian keuangan."}
        {" "}Porsi bidang di halaman ini dihitung tanpa gaji.
      </Note>

      <section className="card" aria-labelledby="judul-sebar">
        <div className="card-head"><div><h2 id="judul-sebar">Sebaran Kemandirian Keuangan dan Porsi Belanja Nongaji, 2026</h2>
          <p className="sub">Setiap titik adalah satu daerah. Makin ke kanan makin mandiri, makin ke atas makin besar belanja di luar gaji. Klik titik untuk membuka profilnya.</p></div></div>
        <ul className="legend">{groups.map((g, i) => <li key={g.key}><span className="key" style={{ background: COLORS[i], borderRadius: 6 }} />{g.name} ({g.count})</li>)}</ul>
        <div className="plot" onMouseLeave={() => setTip(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik sebar kemandirian keuangan dan porsi belanja nongaji. Data lengkap ada di tabel anggota.">
            {ticks(minY, maxY).map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 5} textAnchor="end">{v}%</text></g>)}
            {ticks(0, maxX).map((v) => <text key={v} x={x(v)} y={H - B + 22} textAnchor="middle">{v}%</text>)}
            <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--line-strong)" />
            <text x={(L + W) / 2} y={H - 6} textAnchor="middle">Kemandirian keuangan (% pendapatan)</text>
            <text x={16} y={(H - B) / 2} textAnchor="middle" transform={`rotate(-90 16 ${(H - B) / 2})`}>Belanja nongaji (% belanja)</text>
            {shown.map((m) => (
              <circle key={m.code} cx={x(m.selfReliance)} cy={y(m.nonPayroll)} r={5.5} fill={m.color} fillOpacity={0.85}
                onMouseEnter={() => setTip({ x: x(m.selfReliance) / W, y: y(m.nonPayroll) / H, text: `${m.name}: kemandirian ${pct(m.selfReliance)}, nongaji ${pct(m.nonPayroll)}` })}
                onClick={() => router.push(`/profil/${m.code}`)} />
            ))}
          </svg>
          {tip && <div className="tip" style={{ left: `${Math.min(75, Math.max(25, tip.x * 100))}%`, top: `${tip.y * 100}%` }}>{tip.text}</div>}
        </div>
      </section>

      <section className="card" aria-labelledby="judul-profil">
        <div className="card-head"><div><h2 id="judul-profil">Profil Rata-rata per <Term k="kelompok">Kelompok</Term>, 2026</h2>
          <p className="sub">Ciri utama tiap kelompok. Porsi bidang dihitung tanpa gaji.</p></div></div>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-profil">
          <table className="wrap">
            <thead><tr><th scope="col">Ukuran</th>{groups.map((g) => <th scope="col" key={g.key}>{g.name}</th>)}</tr></thead>
            <tbody>
              <tr><td>Jumlah daerah</td>{groups.map((g) => <td key={g.key}>{g.count}</td>)}</tr>
              <tr><td>Kemandirian keuangan</td>{groups.map((g) => <td key={g.key}>{pct(g.selfReliance)}</td>)}</tr>
              {groups[0].shares.map((s, i) => <tr key={s.code}><td>Porsi {s.name}</td>{groups.map((g) => <td key={g.key}>{pct(g.shares[i].share)}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="judul-anggota">
        <div className="card-head"><div><h2 id="judul-anggota">Daftar Anggota Kelompok</h2><p className="sub">Cari daerah untuk melihat kelompoknya.</p></div></div>
        <div className="controls" style={{ margin: "12px 0" }}>
          <div><label htmlFor="cari">Cari daerah atau provinsi</label><input id="cari" type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div><label htmlFor="pilih">Kelompok (grafik dan tabel)</label>
            <select id="pilih" value={only} onChange={(e) => { setOnly(e.target.value); setTip(null); }}>
              <option value="">Semua kelompok</option>{groups.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}
            </select></div>
        </div>
        <p className="muted" role="status">{rows.length ? `${rows.length} daerah` : "Tidak ada daerah yang cocok. Coba kata lain."}</p>
        {rows.length > 0 && (
          <div className="scroll tall" tabIndex={0} role="region" aria-labelledby="judul-anggota">
            <table>
              <thead><tr><th scope="col">Daerah</th><th scope="col" className="left">Provinsi</th><th scope="col" className="left">Kelompok</th><th scope="col">Kemandirian</th><th scope="col">Nongaji</th></tr></thead>
              <tbody>{rows.map((m) => (
                <tr key={m.code}><td><Link prefetch={false} href={`/profil/${m.code}`}>{m.name}</Link></td><td className="left">{m.province}</td><td className="left">{m.group.name}</td><td>{pct(m.selfReliance)}</td><td>{pct(m.nonPayroll)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
