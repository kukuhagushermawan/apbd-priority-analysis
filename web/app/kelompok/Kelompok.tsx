"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setQuery } from "../url.ts";
import { pct, type Kind } from "../../lib/calc.ts";
import type { GroupProfile } from "../../lib/data.ts";
import { Section, Seg } from "../shared.tsx";
import { Note, Term } from "../ui.tsx";

const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s5)"];
type Member = GroupProfile["members"][number] & { group: GroupProfile; color: string };

export function Kelompok({ profiles, mapShare, initial }: { profiles: Record<Kind, GroupProfile[]>; mapShare: number; initial: Kind }) {
  const [kind, setKind] = useState<Kind>(initial);
  const [only, setOnly] = useState("");
  const [search, setSearch] = useState("");
  const groups = profiles[kind];
  const all = groups.flatMap((g, i) => g.members.map((m) => ({ ...m, group: g, color: COLORS[i] })));
  const shown = all.filter((m) => !only || m.group.key === only);
  const rows = shown.filter((m) => `${m.name} ${m.province}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "id"));

  function changeKind(k: Kind) {
    setKind(k);
    setOnly("");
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

      <Section id="judul-sebar" title={kind === "kabkota" ? "Peta Kemiripan Pola Anggaran, 2026" : "Tingkat Kemandirian Keuangan Provinsi, 2026"}
        sub={kind === "kabkota"
          ? "Setiap titik adalah satu daerah. Makin dekat dua titik, makin mirip pola anggarannya. Pilih kelompok untuk menyorotnya, atau klik titik untuk membuka profil."
          : "Setiap titik adalah satu provinsi. Pilih kelompok untuk menyorotnya, atau klik titik untuk membuka profil."}>
        <div className="picks" role="group" aria-label="Sorot kelompok">
          <button type="button" aria-pressed={!only} onClick={() => setOnly("")}>Semua</button>
          {groups.map((g, i) => <button type="button" key={g.key} aria-pressed={only === g.key} onClick={() => setOnly(only === g.key ? "" : g.key)}><span className="key" style={{ background: COLORS[i], borderRadius: 6 }} />{g.name.replace(/^(Kelompok|Provinsi:) /, "")} ({g.count})</button>)}
        </div>
        <Sebaran members={all} only={only} kind={kind} />
        {kind === "kabkota" && <p className="chart-foot">Peta ini meringkas 10 ukuran menjadi dua sumbu (analisis komponen utama) dan menangkap {pct(mapShare)} perbedaan antardaerah. Titik di perbatasan memang punya pola campuran.</p>}
      </Section>

      <section className="card" aria-labelledby="judul-profil">
        <div className="card-head"><div><h2 id="judul-profil">Profil Rata-rata per <Term k="kelompok">Kelompok</Term>, 2026</h2>
          <p className="sub">Angka tertinggi di setiap baris ditebalkan. Porsi bidang dihitung tanpa gaji.</p></div></div>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-profil">
          <table className="wrap">
            <thead><tr><th scope="col">Ukuran</th>{groups.map((g) => <th scope="col" key={g.key}>{g.name}</th>)}</tr></thead>
            <tbody>
              <tr><td>Jumlah daerah</td>{groups.map((g) => <td key={g.key}>{g.count}</td>)}</tr>
              <ProfileRow name="Kemandirian keuangan" values={groups.map((g) => g.selfReliance)} />
              {groups[0].shares.map((s, i) => <ProfileRow key={s.code} name={`Porsi ${s.name}`} values={groups.map((g) => g.shares[i].share)} />)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="judul-anggota">
        <div className="card-head"><div><h2 id="judul-anggota">Daftar Anggota Kelompok</h2><p className="sub">Cari daerah untuk melihat kelompoknya.</p></div></div>
        <div className="controls" style={{ margin: "12px 0" }}>
          <div><label htmlFor="cari">Cari daerah atau provinsi</label><input id="cari" type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div><label htmlFor="pilih">Kelompok (grafik dan tabel)</label>
            <select id="pilih" value={only} onChange={(e) => { setOnly(e.target.value); }}>
              <option value="">Semua kelompok</option>{groups.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}
            </select></div>
        </div>
        <p className="muted" role="status">{rows.length ? `${rows.length} daerah` : "Tidak ada daerah yang cocok. Coba kata lain."}</p>
        {rows.length > 0 && (
          <div className="scroll tall" tabIndex={0} role="region" aria-labelledby="judul-anggota">
            <table>
              <thead><tr><th scope="col">Daerah</th><th scope="col" className="left">Provinsi</th><th scope="col" className="left">Kelompok</th><th scope="col">Kemandirian</th><th scope="col" className="left">Prioritas utama (tanpa gaji)</th></tr></thead>
              <tbody>{rows.map((m) => (
                <tr key={m.code}><td><Link prefetch={false} href={`/profil/${m.code}`}>{m.name}</Link></td><td className="left">{m.province}</td><td className="left">{m.group.name}</td><td>{pct(m.selfReliance)}</td><td className="left">{m.top.name} <span className="muted">{pct(m.top.share)}</span></td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

/** Satu ukuran untuk semua kelompok; nilai tertinggi ditebalkan. */
function ProfileRow({ name, values }: { name: string; values: number[] }) {
  const max = Math.max(...values);
  return <tr><td>{name}</td>{values.map((v, i) => <td key={i}>{v === max ? <strong>{pct(v)}</strong> : pct(v)}</td>)}</tr>;
}

/** Kabupaten/kota: peta kemiripan (PCA). Provinsi: kemandirian keuangan dan porsi Pelayanan Umum. */
function Sebaran({ members, only, kind }: { members: Member[]; only: string; kind: Kind }) {
  const router = useRouter();
  const [tip, setTip] = useState<{ x: number; y: number; m: Member } | null>(null);
  const map = kind === "kabkota";
  const at = (m: Member) => (map ? m.pos! : [m.selfReliance, m.nonPayroll]);
  const xs = members.map((m) => at(m)[0]), ys = members.map((m) => at(m)[1]);
  const pad = map ? 0.4 : 3;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const W = 900, H = map ? 560 : 420, L = 48, R = 16, T = 34, B = 40;
  const x = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R), y = (v: number) => T + ((y1 - v) / (y1 - y0)) * (H - T - B);
  // Titik yang disorot digambar terakhir supaya tidak tertutup titik abu-abu
  const drawn = only ? [...members].sort((a, b) => +(a.group.key === only) - +(b.group.key === only)) : members;
  const midX = (L + W - R) / 2, midY = (T + H - B) / 2;
  return (
    <div className="plot" onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik sebaran daerah menurut kelompok. Daftar lengkap ada di tabel anggota.">
        <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="none" stroke="var(--line)" />
        {map ? <>
          <text x={midX} y={T - 12} textAnchor="middle">↑ Porsi Kesehatan lebih besar</text>
          <text x={midX} y={H - 12} textAnchor="middle">↓ Porsi Ekonomi dan Perumahan lebih besar</text>
          <text x={L - 16} y={midY} textAnchor="middle" transform={`rotate(-90 ${L - 16} ${midY})`}>← Porsi Pelayanan Umum lebih besar</text>
          <text x={W - 2} y={midY} textAnchor="middle" transform={`rotate(-90 ${W - 2} ${midY})`}>Lebih mandiri →</text>
        </> : <>
          <text x={midX} y={H - 12} textAnchor="middle">Kemandirian keuangan makin tinggi →</text>
          <text x={L - 16} y={midY} textAnchor="middle" transform={`rotate(-90 ${L - 16} ${midY})`}>Belanja di luar gaji makin besar →</text>
        </>}
        {drawn.map((m) => {
          const [px, py] = at(m), off = !!only && m.group.key !== only;
          return (
            <circle key={m.code} cx={x(px)} cy={y(py)} r={off ? 3.5 : 5} fill={off ? "var(--line-strong)" : m.color} fillOpacity={off ? 0.6 : 0.75}
              onMouseEnter={() => setTip({ x: x(px) / W, y: y(py) / H, m })} onClick={() => router.push(`/profil/${m.code}`)} />
          );
        })}
      </svg>
      {tip && (
        <div className="tip" style={{ left: `${Math.min(75, Math.max(25, tip.x * 100))}%`, top: `${tip.y * 100}%` }}>
          <strong>{tip.m.name}</strong><br />{tip.m.group.name}<br />Prioritas utama tanpa gaji: {tip.m.top.name} {pct(tip.m.top.share)}<br />Kemandirian: {pct(tip.m.selfReliance)}
        </div>
      )}
    </div>
  );
}
