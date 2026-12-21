"use client";
import { useRouter } from "next/navigation";
import { useId, useState, type KeyboardEvent } from "react";
import { Icon } from "./icons.tsx";

type Region = { code: string; name: string; province: string };
const LIMIT = 8;

/** Kotak cari di bagian atas: ketik nama daerah, lalu buka profilnya. */
export function GlobalSearch({ regions }: { regions: Region[] }) {
  const router = useRouter();
  const id = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = text.trim().toLowerCase();
  const found = q ? regions.filter((r) => r.name.toLowerCase().includes(q) || r.province.toLowerCase().includes(q)).slice(0, LIMIT) : [];

  function go(r: Region) {
    setText("");
    setOpen(false);
    router.push(`/profil/${r.code}`);
  }
  function onKey(e: KeyboardEvent) {
    if (!found.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % found.length); setOpen(true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((active - 1 + found.length) % found.length); }
    else if (e.key === "Enter") { e.preventDefault(); go(found[active]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div className="gsearch">
      <Icon name="search" size={18} />
      <input type="search" role="combobox" aria-label="Cari daerah" aria-expanded={open && found.length > 0} aria-controls={id}
        aria-activedescendant={open && found.length ? `${id}-${active}` : undefined} autoComplete="off"
        placeholder="Cari provinsi, kabupaten, atau kota…" value={text}
        onChange={(e) => { setText(e.target.value); setActive(0); setOpen(true); }} onKeyDown={onKey}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
      {open && q && (
        <ul id={id} role="listbox" className="gsearch-list">
          {found.length === 0 && <li className="empty">Tidak ada daerah bernama “{text.trim()}”.</li>}
          {found.map((r, i) => (
            <li key={r.code} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); go(r); }} onMouseEnter={() => setActive(i)}>
              <span>{r.name}</span><small>{r.province}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
