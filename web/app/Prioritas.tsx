"use client";
// Bagian prioritas daerah di halaman Ringkasan & Tren. Setiap kartu menjawab satu pertanyaan.
import Link from "next/link";
import { useState } from "react";
import { pct, type RegionType } from "../lib/calc.ts";
import { apiQuery, type FilterValue } from "./filters.ts";
import { FUNCTION_COLORS, Section, Seg, Status, useApi } from "./shared.tsx";
import { Term } from "./ui.tsx";

type PriorityFn = {
  code: number; name: string; share: number; median: number | null; topCount: number;
  highest: { code: string; name: string; share: number } | null;
};
type PriorityRegion = { code: string; name: string; type: RegionType; province: string; shares: number[]; order: number[] };
type Priorities = { year: number; regionCount: number; functions: PriorityFn[]; regions: PriorityRegion[] };

const PAGE = 10;
const Key = ({ code }: { code: number }) => <span className="key" style={{ background: FUNCTION_COLORS[code] }} />;

export function Prioritas({ f, firstFunction, suffix, onPick }: { f: FilterValue; firstFunction: number; suffix: string; onPick: (fn: number) => void }) {
  // Semua porsi dikirim sekaligus, jadi mengganti bidang cukup mengurutkan ulang di browser
  const api = useApi<Priorities>(`/api/priorities?${apiQuery(f, { year: String(f.year), function: String(firstFunction) })}`);
  const d = api.data;
  if (!d || api.error) return <div className="priority-wait"><Status error={api.error} loading={api.loading} hasData={!!d} retry={api.retry} /></div>;
  const gaji = f.payroll ? "" : "?gaji=tanpa";
  return (
    <div aria-busy={api.loading} style={{ opacity: api.loading ? 0.6 : 1 }}>
      <MainPriority d={d} suffix={suffix} />
      <TopRegions d={d} suffix={suffix} gaji={gaji} picked={f.fn} onPick={onPick} />
      <RegionTable d={d} suffix={suffix} gaji={gaji} />
    </div>
  );
}

/** Pertanyaan 1: bidang apa yang paling banyak diutamakan daerah? */
function MainPriority({ d, suffix }: { d: Priorities; suffix: string }) {
  const rows = d.functions.filter((x) => x.topCount > 0).sort((a, b) => b.topCount - a.topCount);
  const others = d.functions.length - rows.length;
  return (
    <Section id="judul-prioritas" title={`Prioritas Utama Daerah, ${d.year}${suffix}`}
      sub={<><Term k="prioritas">Prioritas utama</Term> adalah bidang yang mendapat porsi belanja terbesar di suatu daerah.</>}>
      <div className="share-bar" aria-hidden="true">{rows.map((x) => <i key={x.code} style={{ flexGrow: x.topCount, background: FUNCTION_COLORS[x.code] }} />)}</div>
      <ul className="share-list">
        {rows.map((x) => (
          <li key={x.code}>
            <span><Key code={x.code} />{x.name}</span>
            <strong>{x.topCount} daerah</strong>
            <span className="muted">{pct((x.topCount / d.regionCount) * 100)} dari {d.regionCount} daerah</span>
          </li>
        ))}
      </ul>
      {others > 0 && <p className="chart-foot">{others} bidang lain tidak menjadi porsi terbesar di daerah mana pun.</p>}
    </Section>
  );
}

/** Pertanyaan 2: daerah mana yang porsinya paling besar di tiap bidang? Bidang di kiri mengatur peringkat di kanan. */
function TopRegions({ d, suffix, gaji, picked, onPick }: { d: Priorities; suffix: string; gaji: string; picked: number; onPick: (fn: number) => void }) {
  const [lowest, setLowest] = useState(false);
  const at = d.functions.findIndex((x) => x.code === picked), fn = d.functions[at];
  const ranked = [...d.regions].sort((a, b) => (lowest ? a.shares[at] - b.shares[at] : b.shares[at] - a.shares[at]));
  const shown = ranked.slice(0, PAGE), max = Math.max(1e-9, ...shown.map((r) => r.shares[at]));
  return (
    <Section id="judul-bidang" title={`Peringkat Daerah per Bidang, ${d.year}${suffix}`} sub="Pilih bidang untuk melihat daerah yang memberi porsi paling besar atau paling kecil.">
      <div className="pick-rank">
        <div className="pick-list" role="group" aria-label="Pilih bidang">
          {d.functions.map((x) => (
            <button type="button" key={x.code} aria-pressed={x.code === picked} onClick={() => onPick(x.code)}>
              <Key code={x.code} /><span>{x.name}<small>{x.highest && `Tertinggi: ${x.highest.name}`}</small></span>
            </button>
          ))}
        </div>
        <div>
          <div className="rank-head">
            <div><h3>{fn.name}</h3><p className="muted">Nilai tengah {d.regionCount} daerah: {pct(fn.median ?? 0)}</p></div>
            <Seg label="Urutan" value={lowest} onChange={setLowest} options={[[false, "Tertinggi"], [true, "Terendah"]]} />
          </div>
          <div className="bars tight">
            {shown.map((r, i) => (
              <div className="rank-row" key={r.code}>
                <span className="rank-name"><span className="rank-no">{i + 1}</span><Link prefetch={false} href={`/profil/${r.code}${gaji}`}>{r.name}</Link></span>
                <div className="track" aria-hidden="true"><i style={{ width: `${(r.shares[at] / max) * 100}%`, background: FUNCTION_COLORS[fn.code] }} /></div>
                <span className="values">{pct(r.shares[at])}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

/** Pertanyaan 3: apa prioritas suatu daerah? */
function RegionTable({ d, suffix, gaji }: { d: Priorities; suffix: string; gaji: string }) {
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState("");
  const [count, setCount] = useState(PAGE);
  const text = search.trim().toLowerCase();
  const rows = d.regions.filter((r) => (!only || r.order[0] === +only) && `${r.name} ${r.province}`.toLowerCase().includes(text))
    .sort((a, b) => a.code.localeCompare(b.code));
  const index = new Map(d.functions.map((x, i) => [x.code, i]));
  return (
    <Section id="judul-daftar" title={`Tiga Prioritas Teratas Setiap Daerah, ${d.year}${suffix}`} sub="Ketik nama daerah atau provinsi untuk melihat prioritasnya.">
      <div className="controls" style={{ margin: "12px 0" }}>
        <div><label htmlFor="cari-prioritas">Cari daerah atau provinsi</label><input id="cari-prioritas" type="search" placeholder="Misalnya Aceh" value={search} onChange={(e) => { setSearch(e.target.value); setCount(PAGE); }} /></div>
        <div><label htmlFor="pilih-prioritas">Prioritas utama</label>
          <select id="pilih-prioritas" value={only} onChange={(e) => { setOnly(e.target.value); setCount(PAGE); }}>
            <option value="">Semua bidang</option>{d.functions.filter((x) => x.topCount > 0).map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
          </select></div>
      </div>
      {rows.length > 0 && (
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="judul-daftar">
          <table className="priority-table">
            <thead><tr><th scope="col">Daerah</th><th scope="col" className="left">Prioritas 1</th><th scope="col" className="left">Prioritas 2</th><th scope="col" className="left">Prioritas 3</th></tr></thead>
            <tbody>{rows.slice(0, count).map((r) => (
              <tr key={r.code}>
                <td><Link prefetch={false} href={`/profil/${r.code}${gaji}`}>{r.name}</Link></td>
                {r.order.map((code) => <td className="left" key={code}><Key code={code} />{d.functions[index.get(code)!].name} <strong>{pct(r.shares[index.get(code)!])}</strong></td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="more">
        <p className="muted" role="status">{rows.length ? `Menampilkan ${Math.min(count, rows.length)} dari ${rows.length} daerah` : "Tidak ada daerah yang cocok. Coba kata lain."}</p>
        {rows.length > count && <button type="button" onClick={() => setCount(count + 20)}>Tampilkan lebih banyak</button>}
      </div>
    </Section>
  );
}
