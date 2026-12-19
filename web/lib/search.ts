// Pencarian nama daerah dari teks yang diketik pengguna.

/**
 * Nama lengkap selalu menang; bila tidak ada, potongan nama (misalnya "sleman")
 * diterima asal hanya cocok dengan satu daerah.
 * Mengembalikan daftar kandidat bila hasilnya kosong atau lebih dari satu.
 */
export function findRegion<T extends { name: string }>(regions: T[], text: string): T | T[] {
  const q = text.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return [];
  const exact = regions.find((r) => r.name.toLowerCase() === q);
  if (exact) return exact;
  const partial = regions.filter((r) => r.name.toLowerCase().includes(q));
  return partial.length === 1 ? partial[0] : partial;
}
