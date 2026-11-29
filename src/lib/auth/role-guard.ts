import type { Peran } from "@/types/domain";

/**
 * Aturan akses per route. Murni (tanpa I/O) supaya bisa dipakai di proxy.ts dan
 * dites terpisah. `pathname` TANPA prefix locale, contoh "/admin/user".
 *
 * Ini lapisan 1 (pengalihan cepat). Lapisan 2 adalah requireRole() di layout dan
 * Server Action; lapisan 3 (penegak sebenarnya) adalah RLS di database.
 */

const adalah = (pathname: string, dasar: string) =>
  pathname === dasar || pathname.startsWith(`${dasar}/`);

export const adalahStaf = (peran: Peran) =>
  peran === "moderator" || peran === "super_admin";

/** Halaman beranda tiap peran. */
export function rumahPeran(peran: Peran): string {
  switch (peran) {
    case "super_admin":
      return "/admin";
    case "moderator":
      return "/moderator";
    default:
      return "/profil";
  }
}

export function canAccessRoute(pathname: string, peran: Peran): boolean {
  if (adalah(pathname, "/admin")) return peran === "super_admin";
  if (adalah(pathname, "/moderator")) return adalahStaf(peran);

  if (adalah(pathname, "/profil")) {
    if (adalah(pathname, "/profil/tutorial")) return peran === "teknisi";
    if (adalah(pathname, "/profil/jadi-teknisi")) return peran === "anggota";
    return peran === "anggota" || peran === "teknisi";
  }

  // Staf tidak membuka halaman umum situs (keputusan skema: dua pintu, satu login).
  if (adalahStaf(peran)) return false;

  return true;
}

/** Tujuan pengalihan saat akses ditolak. */
export function alihanDitolak(pathname: string, peran: Peran): string {
  if (adalahStaf(peran)) return rumahPeran(peran);
  return adalah(pathname, "/profil") ? "/profil" : "/";
}
