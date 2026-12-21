"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon, type IconName } from "./icons.tsx";

const PAGES: [string, string, IconName][] = [
  ["/", "Ringkasan & Tren", "overview"], ["/pergeseran", "Deteksi Pergeseran", "shift"], ["/profil", "Profil Daerah", "profile"],
  ["/perbandingan", "Perbandingan", "compare"], ["/kelompok", "Kelompok Daerah", "groups"], ["/simulasi", "Simulasi 2027", "simulation"],
  ["/metodologi", "Metodologi", "methodology"],
];

/** Membuka atau menutup menu samping di layar kecil. */
const setMenu = (open: boolean) => { document.body.dataset.menu = open ? "open" : ""; };

export function Nav() {
  const path = usePathname();
  // Pilihan "Tanpa gaji" ikut terbawa ke halaman lain
  const query = useSearchParams().get("gaji") === "tanpa" ? "?gaji=tanpa" : "";
  const current = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  return (
    <nav aria-label="Halaman">
      {PAGES.map(([href, name, icon]) => (
        <Link key={href} href={href + query} aria-current={current(href) ? "page" : undefined} onClick={() => setMenu(false)}>
          <Icon name={icon} />{name}
        </Link>
      ))}
    </nav>
  );
}

export function MenuButton() {
  return (
    <button type="button" className="btn icon-only menu-btn" aria-label="Buka menu" onClick={() => setMenu(document.body.dataset.menu !== "open")}>
      <Icon name="menu" size={22} />
    </button>
  );
}

export function MenuClose() {
  return (
    <>
      <button type="button" className="btn icon-only menu-close" aria-label="Tutup menu" onClick={() => setMenu(false)}><Icon name="close" size={20} /></button>
      <div className="scrim" onClick={() => setMenu(false)} aria-hidden="true" />
    </>
  );
}
