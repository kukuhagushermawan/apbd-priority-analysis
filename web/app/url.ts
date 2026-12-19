/** Menyimpan pilihan di alamat halaman tanpa menghapus pilihan lain, misalnya gaji. Nilai kosong dihapus. */
export function setQuery(values: Record<string, string>) {
  const q = new URLSearchParams(location.search);
  for (const [key, value] of Object.entries(values)) value ? q.set(key, value) : q.delete(key);
  history.replaceState(null, "", q.size ? `?${q}` : location.pathname);
}
