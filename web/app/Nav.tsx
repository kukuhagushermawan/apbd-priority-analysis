"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

// Tambahkan halaman lain di sini saat selesai dibuat.
const PAGES = [
  ["/", "Ringkasan & Tren"], ["/pergeseran", "Deteksi Pergeseran"], ["/profil", "Profil Daerah"],
  ["/perbandingan", "Perbandingan Daerah"], ["/kelompok", "Kelompok Daerah"], ["/simulasi", "Simulasi 2027"], ["/metodologi", "Metodologi"],
];

export function Nav() {
  const path = usePathname();
  // Pilihan "Tanpa gaji" ikut terbawa ke halaman lain
  const query = useSearchParams().get("gaji") === "tanpa" ? "?gaji=tanpa" : "";
  const current = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  return <nav aria-label="Halaman">{PAGES.map(([href, name]) => <Link key={href} href={href + query} aria-current={current(href) ? "page" : undefined}>{name}</Link>)}</nav>;
}
