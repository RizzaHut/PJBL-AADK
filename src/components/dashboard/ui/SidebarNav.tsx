"use client";

import { usePathname, Link } from "@/i18n/navigation";
import { Icon } from "./Icon";
import type { NamaIkon } from "./icons";

export interface ItemNav {
  href: string;
  label: string;
  ikon: NamaIkon;
  /** Angka kecil di kanan (mis. jumlah antrean). */
  lencana?: number;
  /** Aktif hanya bila path persis sama (untuk halaman Rangkuman). */
  tepat?: boolean;
}

export interface GrupNav {
  judul?: string;
  item: ItemNav[];
}

function aktif(pathname: string, i: ItemNav): boolean {
  if (i.tepat) return pathname === i.href;
  return pathname === i.href || pathname.startsWith(`${i.href}/`);
}

/** Satu-satunya bagian shell yang Client Component: penanda halaman aktif. */
export function SidebarNav({
  grup,
  label,
  onPilih,
}: {
  grup: GrupNav[];
  label: string;
  /** Dipanggil saat tautan diklik (menutup menu mobile). */
  onPilih?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label={label}>
      {grup.map((g, gi) => (
        <div key={g.judul ?? gi} style={{ display: "contents" }}>
          {g.judul ? <div className="nav-group">{g.judul}</div> : null}
          {g.item.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className="nav-item"
              aria-current={aktif(pathname, i) ? "page" : undefined}
              onClick={onPilih}
            >
              <Icon nama={i.ikon} />
              <span>{i.label}</span>
              {i.lencana ? <span className="nav-count">{i.lencana}</span> : null}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
