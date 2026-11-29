/**
 * Pemformat tampilan. Semua fungsi murni dan deterministik (zona waktu tetap
 * Asia/Jakarta) supaya hasil render server dan klien sama, tanpa hydration mismatch.
 */

const BULAN = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const;

const ZONA = "Asia/Jakarta";

/** `harga` dari Supabase bertipe numeric dan datang sebagai string; selalu lewat Number(). */
export function rupiah(nilai: number | string): string {
  const n = Number(nilai);
  if (!Number.isFinite(n)) return "Rp 0";
  return "Rp " + n.toLocaleString("id-ID");
}

export function angka(nilai: number | string): string {
  const n = Number(nilai);
  return Number.isFinite(n) ? n.toLocaleString("id-ID") : "0";
}

function bagianTanggal(iso: string): { t: number; b: number; y: number; j: number; m: number } | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    t: Number(p.day),
    b: Number(p.month),
    y: Number(p.year),
    j: Number(p.hour),
    m: Number(p.minute),
  };
}

/** "9 Okt 2026" */
export function tanggal(iso: string | null | undefined): string {
  if (!iso) return "-";
  const p = bagianTanggal(iso);
  return p ? `${p.t} ${BULAN[p.b - 1]} ${p.y}` : iso;
}

/** "9 Okt 2026, 14.05" */
export function tanggalWaktu(iso: string | null | undefined): string {
  if (!iso) return "-";
  const p = bagianTanggal(iso);
  if (!p) return iso;
  const jam = String(p.j).padStart(2, "0");
  const menit = String(p.m).padStart(2, "0");
  return `${p.t} ${BULAN[p.b - 1]} ${p.y}, ${jam}.${menit}`;
}

/** "RK" dari "rizky kurnia" / "rizky_kurnia" */
export function inisial(nama: string): string {
  return nama
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

const BULAN_PANJANG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const;

/** "9 Oktober 2026" */
export function tanggalPanjang(iso: string | null | undefined): string {
  if (!iso) return "-";
  const p = bagianTanggal(iso);
  return p ? `${p.t} ${BULAN_PANJANG[p.b - 1]} ${p.y}` : iso;
}

/** "7 jam 30 menit lagi" atau "Waktu habis". */
export function sisaWaktu(menit: number): string {
  if (menit <= 0) return "Waktu habis";
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  if (jam === 0) return `${sisa} menit lagi`;
  return sisa === 0 ? `${jam} jam lagi` : `${jam} jam ${sisa} menit lagi`;
}

/** Waktu relatif singkat dalam bahasa Indonesia. */
export function waktuLalu(
  iso: string | null | undefined,
  acuanIso: string = new Date().toISOString(),
): string {
  if (!iso) return "—";
  const dibuat = new Date(iso).getTime();
  const acuan = new Date(acuanIso).getTime();
  if (!Number.isFinite(dibuat) || !Number.isFinite(acuan)) return "—";
  const menit = Math.max(0, Math.floor((acuan - dibuat) / 60_000));
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  return hari === 1 ? "kemarin" : `${hari} hari lalu`;
}
