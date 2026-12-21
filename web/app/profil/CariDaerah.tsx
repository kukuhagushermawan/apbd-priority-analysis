"use client";
import Link from "next/link";
import { useState } from "react";
import type { RegionType } from "../../lib/calc.ts";
import { Icon } from "../icons.tsx";

export type Brief = { code: string; name: string; province: string; type: RegionType };
const TYPE_NAMES: Record<RegionType, string> = { provinsi: "Provinsi", kabupaten: "Kabupaten", kota: "Kota" };
const LIMIT = 20;

/** Pencarian nama daerah tanpa membedakan huruf besar, dengan provinsinya (FR-PRO-01). */
export function CariDaerah({ regions, gaji }: { regions: Brief[]; gaji: boolean }) {
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  const found = q ? regions.filter((r) => r.name.toLowerCase().includes(q)) : [];
  const suffix = gaji ? "" : "?gaji=tanpa";
  return (
    <div className="card">
      <label htmlFor="cari">Nama provinsi, kabupaten, atau kota</label>
      <input id="cari" type="search" value={text} placeholder="Contoh: Sleman" autoComplete="off" aria-describedby="cari-hasil" onChange={(e) => setText(e.target.value)} />
      <p id="cari-hasil" role="status" className="muted" style={{ margin: "8px 0" }}>
        {!q ? "Ketik sebagian nama kabupaten, kota, atau provinsi." : found.length === 0 ? `Tidak ada daerah bernama “${text.trim()}”.` : found.length > LIMIT ? `${found.length} daerah cocok. Menampilkan ${LIMIT} pertama; ketik lebih lengkap untuk mempersempit.` : `${found.length} daerah cocok.`}
      </p>
      {found.length > 0 && (
        <ul className="results">
          {found.slice(0, LIMIT).map((r) => (
            <li key={r.code}><Link prefetch={false} href={`/profil/${r.code}${suffix}`}><Icon name="profile" size={16} />{r.name}</Link> <span className="muted">{TYPE_NAMES[r.type]}, {r.province}</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}
