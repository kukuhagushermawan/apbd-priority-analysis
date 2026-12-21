// Ikon garis khusus dashboard ini: 24×24, satu warna, ketebalan 1,7.
// Dipisah dari ui.tsx agar komponen klien bisa memakainya tanpa impor melingkar.
const ICONS = {
  overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.2" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.2" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.2" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.2" /></>,
  shift: <><path d="M3.5 17.5 9 12l3.8 3.8L20.5 7.5" /><path d="M14.8 7.5h5.7v5.7" /></>,
  profile: <><path d="M19 10.2c0 5.1-7 10.3-7 10.3S5 15.3 5 10.2a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
  compare: <path d="M12 4v16M5 7h14M7 7l-3 7h6L7 7Zm10 0-3 7h6l-3-7ZM8 20h8" />,
  groups: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2.8 19c.5-3 2.4-4.6 5.2-4.6s4.7 1.6 5.2 4.6M14.2 15c2.9-.8 5.8.7 6.8 3.5" /></>,
  simulation: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" className="fill" /><circle cx="15" cy="12" r="2" className="fill" /><circle cx="8" cy="18" r="2" className="fill" /></>,
  methodology: <><path d="M4.5 5.5A3 3 0 0 1 7.5 3H20v17H7.5a3 3 0 0 0-3 1.5Z" /><path d="M4.5 5.5v16M8 7h8M8 10.5h8M8 14h6" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 5 5" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 10.5v5M12 7.5h.01" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17M8 13h2M13 13h2M8 16.5h2" /></>,
  download: <path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4 17v3h16v-3" />,
  external: <><path d="M13 4h7v7M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></>,
  arrow: <path d="M4 12h15M13 6l6 6-6 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  // Dibuat dengan gaya yang sama untuk tindakan yang tidak ada di set aslinya
  link: <path d="M10 14a3.5 3.5 0 0 0 5 0l3.5-3.5a3.5 3.5 0 0 0-5-5L12 7M14 10a3.5 3.5 0 0 0-5 0l-3.5 3.5a3.5 3.5 0 0 0 5 5L12 17" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  menu: <path d="M4 6.5h16M4 12h16M4 17.5h16" />,
  refresh: <><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4v4.5H15" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONS[name]}</svg>
  );
}
