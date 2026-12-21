"use client";
import { useState } from "react";
import { Icon } from "./icons.tsx";

/** Menyalin alamat halaman, lengkap dengan pilihan yang sedang aktif. */
export function ShareButton() {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      prompt("Salin tautan ini:", location.href);
    }
  }
  return (
    <button type="button" className="btn ghost" onClick={copy} aria-live="polite">
      <Icon name={done ? "check" : "link"} size={18} />{done ? "Tautan tersalin" : "Salin tautan"}
    </button>
  );
}
