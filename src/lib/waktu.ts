export const sekarang = (): Date => new Date();

export const sekarangIso = (): string => sekarang().toISOString();

const HARI_MS = 86_400_000;

/** Selisih hari penuh dari `iso` sampai sekarang (>= 0). */
export function hariSejak(iso: string, acuan: Date = sekarang()): number {
  return Math.max(0, Math.floor((acuan.getTime() - new Date(iso).getTime()) / HARI_MS));
}

export function tambahHari(iso: string, n: number): string {
  return new Date(new Date(iso).getTime() + n * HARI_MS).toISOString();
}

/** "2026-10" dalam zona Asia/Jakarta, untuk membandingkan bulan. */
export function kunciBulan(iso: string): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date(iso));
  return p.slice(0, 7);
}

/** Selisih menit dari sekarang sampai `iso` (negatif bila sudah lewat). */
export function menitSampai(iso: string, acuan: Date = sekarang()): number {
  return Math.round((new Date(iso).getTime() - acuan.getTime()) / 60_000);
}

export function tambahJam(iso: string, n: number): string {
  return new Date(new Date(iso).getTime() + n * 3_600_000).toISOString();
}
