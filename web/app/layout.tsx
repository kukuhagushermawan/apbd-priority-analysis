import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { data } from "../lib/data.ts";
import { GlobalSearch } from "./GlobalSearch.tsx";
import { Icon } from "./icons.tsx";
import { MenuButton, MenuClose, Nav } from "./Nav.tsx";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dashboard Prioritas Belanja Daerah", template: "%s | Prioritas Belanja Daerah" },
  description: "Porsi belanja per bidang pada APBD 546 pemerintah daerah di Indonesia, 2022–2026.",
};

const period = `${data.years[0]}–${data.years.at(-1)}`;
const regions = data.regions.map(({ code, name, province }) => ({ code, name, province }));

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a className="skip" href="#isi">Langsung ke isi</a>
        <div className="shell">
          <aside className="side" aria-label="Menu utama">
            <MenuClose />
            <Link href="/" className="brand" aria-label="Prioritas Belanja Daerah, ke halaman awal">
              <img src="/logo.png" alt="" width={540} height={420} />
            </Link>
            <Suspense><Nav /></Suspense>
            <div className="side-foot">
              <p>APBD {period}</p>
              <p>Data: DJPK Kemenkeu RI</p>
              <p>Anggaran, bukan realisasi</p>
            </div>
          </aside>

          <div className="frame">
            <header className="top">
              <MenuButton />
              <Link href="/" className="top-brand" aria-label="Halaman awal">
                <img src="/icon.png" alt="" width={32} height={32} />
              </Link>
              <GlobalSearch regions={regions} />
              <div className="top-meta">
                <span className="data-pill"><Icon name="calendar" size={18} />Data: APBD {period}</span>
              </div>
            </header>
            <main id="isi">{children}</main>
            <footer>
              Sumber: Portal Data APBD, DJPK Kementerian Keuangan.
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
