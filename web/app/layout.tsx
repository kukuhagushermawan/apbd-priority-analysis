import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { data } from "../lib/data.ts";
import { Nav } from "./Nav.tsx";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dashboard Prioritas Belanja Daerah", template: "%s | Prioritas Belanja Daerah" },
  description: "Porsi belanja per bidang pada APBD 546 pemerintah daerah di Indonesia, 2022–2026.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a className="skip" href="#isi">Langsung ke isi</a>
        <header>
          <div><strong>Prioritas Belanja Daerah</strong><Suspense><Nav /></Suspense></div>
        </header>
        <main id="isi">{children}</main>
        <footer>
          Sumber: Portal Data APBD, DJPK Kementerian Keuangan. Data 2026 dicetak {data.sources.at(-1)!.printed}.{" "}
          <strong>Anggaran, bukan realisasi.</strong>
        </footer>
      </body>
    </html>
  );
}
