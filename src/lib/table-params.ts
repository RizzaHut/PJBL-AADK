/**
 * Status tabel disimpan di URL (search params), jadi bisa dibagikan, dibookmark,
 * dan tetap utuh saat refresh. Modul ini murni: tidak mengimpor React atau Next.
 *
 * Kunci URL:  q = pencarian, urut = kolom, arah = asc|desc, hal = halaman,
 *             status = pil status, f_<kunci> = filter select, detail = id drawer.
 */

export type SearchParams = Record<string, string | string[] | undefined>;
export type Arah = "asc" | "desc";

export interface ParamTabel {
  q: string;
  urut: string | null;
  arah: Arah;
  hal: number;
  status: string;
  filter: Record<string, string>;
  detail: string | null;
}

export interface KonfigTabel {
  /** Kolom yang dicari oleh kotak pencarian. */
  kunciCari: string[];
  /** Kolom bernilai angka (urut numerik). */
  kunciAngka?: string[];
  /** Kolom pil status (satu nilai persis). */
  kunciStatus?: string;
  /** Status yang dipakai bila URL tidak memuat `status` (mis. "pending" untuk antrean). */
  statusBawaan?: string;
  /** Kolom yang boleh difilter lewat select (`f_<kunci>`). */
  kunciFilter?: string[];
  perHalaman?: number;
  urutBawaan?: string;
  arahBawaan?: Arah;
}

export interface HasilTabel<T> {
  baris: T[];
  total: number;
  halaman: number;
  jumlahHalaman: number;
  mulai: number;
  akhir: number;
}

export function halamanEfektif(total: number, p: ParamTabel, konfig: KonfigTabel): number {
  const perHalaman = konfig.perHalaman ?? BAWAAN_PER_HALAMAN;
  return Math.min(p.hal, Math.max(1, Math.ceil(total / perHalaman)));
}

export function hasilPaginasi<T>(
  baris: T[],
  total: number,
  p: ParamTabel,
  konfig: KonfigTabel,
): HasilTabel<T> {
  const perHalaman = konfig.perHalaman ?? BAWAAN_PER_HALAMAN;
  const halaman = halamanEfektif(total, p, konfig);
  const mulai = (halaman - 1) * perHalaman;
  return {
    baris,
    total,
    halaman,
    jumlahHalaman: Math.max(1, Math.ceil(total / perHalaman)),
    mulai: total ? mulai + 1 : 0,
    akhir: Math.min(mulai + baris.length, total),
  };
}

const BAWAAN_PER_HALAMAN = 8;

function satu(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export function bacaParam(sp: SearchParams, konfig: KonfigTabel): ParamTabel {
  const filter: Record<string, string> = {};
  for (const k of konfig.kunciFilter ?? []) {
    const v = satu(sp[`f_${k}`]);
    if (v) filter[k] = v;
  }
  const arahMentah = satu(sp.arah);
  const hal = Number.parseInt(satu(sp.hal), 10);
  return {
    q: satu(sp.q).trim(),
    urut: satu(sp.urut) || konfig.urutBawaan || null,
    arah:
      arahMentah === "asc" || arahMentah === "desc"
        ? arahMentah
        : (konfig.arahBawaan ?? "desc"),
    hal: Number.isFinite(hal) && hal > 0 ? hal : 1,
    status: satu(sp.status) || konfig.statusBawaan || "",
    filter,
    detail: satu(sp.detail) || null,
  };
}

function bandingkan(a: unknown, b: unknown, angka: boolean): number {
  if (angka) return Number(a) - Number(b);
  return String(a ?? "").localeCompare(String(b ?? ""), "id");
}

export function terapkanTabel<T extends object>(
  semua: readonly T[],
  p: ParamTabel,
  konfig: KonfigTabel,
): HasilTabel<T> {
  const perHalaman = konfig.perHalaman ?? BAWAAN_PER_HALAMAN;
  const nilai = (r: T, k: string): unknown => (r as Record<string, unknown>)[k];

  let hasil = semua.slice();

  for (const [k, v] of Object.entries(p.filter)) {
    hasil = hasil.filter((r) => String(nilai(r, k)) === v);
  }
  if (p.status && konfig.kunciStatus) {
    const kunci = konfig.kunciStatus;
    hasil = hasil.filter((r) => String(nilai(r, kunci)) === p.status);
  }
  if (p.q) {
    const q = p.q.toLowerCase();
    hasil = hasil.filter((r) =>
      konfig.kunciCari.some((k) => String(nilai(r, k) ?? "").toLowerCase().includes(q)),
    );
  }
  if (p.urut) {
    const kunci = p.urut;
    const angka = (konfig.kunciAngka ?? []).includes(kunci);
    const tanda = p.arah === "asc" ? 1 : -1;
    // slice() sudah membuat salinan; sort stabil menjaga urutan sumber untuk nilai sama.
    hasil.sort((a, b) => tanda * bandingkan(nilai(a, kunci), nilai(b, kunci), angka));
  }

  const total = hasil.length;
  const jumlahHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const halaman = Math.min(p.hal, jumlahHalaman);
  const mulai = (halaman - 1) * perHalaman;
  return {
    baris: hasil.slice(mulai, mulai + perHalaman),
    total,
    halaman,
    jumlahHalaman,
    mulai: total ? mulai + 1 : 0,
    akhir: Math.min(mulai + perHalaman, total),
  };
}

/** Hitung jumlah baris per nilai pil status (untuk angka di samping pil). */
export function hitungStatus<T extends object>(
  semua: readonly T[],
  kunci: string,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of semua) {
    const v = String((r as Record<string, unknown>)[kunci]);
    out[v] = (out[v] ?? 0) + 1;
  }
  return out;
}

/**
 * Bangun URL dengan menimpa sebagian parameter. Nilai kosong/null menghapus kunci.
 * Mengubah filter/pencarian/status mengembalikan ke halaman 1 kecuali `hal` ikut diberikan.
 */
export function buatHref(
  basePath: string,
  p: ParamTabel,
  ubah: Partial<{
    q: string;
    urut: string | null;
    arah: Arah;
    hal: number;
    status: string;
    detail: string | null;
    filter: Record<string, string>;
  }>,
): string {
  const next = { ...p, ...ubah, filter: { ...p.filter, ...(ubah.filter ?? {}) } };
  const resetHal = ubah.hal === undefined && (ubah.q !== undefined || ubah.status !== undefined || ubah.filter !== undefined || ubah.urut !== undefined || ubah.arah !== undefined);
  if (resetHal) next.hal = 1;

  const u = new URLSearchParams();
  if (next.q) u.set("q", next.q);
  if (next.urut) u.set("urut", next.urut);
  if (next.urut) u.set("arah", next.arah);
  if (next.hal > 1) u.set("hal", String(next.hal));
  if (next.status) u.set("status", next.status);
  for (const [k, v] of Object.entries(next.filter)) if (v) u.set(`f_${k}`, v);
  if (next.detail) u.set("detail", next.detail);
  const s = u.toString();
  return s ? `${basePath}?${s}` : basePath;
}
