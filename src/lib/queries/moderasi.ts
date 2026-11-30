import { cache } from "react";
import { requireRole } from "@/lib/auth/session";
import { LABEL_TARGET } from "@/lib/labels";
import { hariSejak } from "@/lib/waktu";
import type { Database, Json } from "@/types/database";
import {
  halamanEfektif,
  hasilPaginasi,
  type HasilTabel,
  type KonfigTabel,
  type ParamTabel,
} from "@/lib/table-params";
import { namaBerkas, urlBerkasSementara } from "@/lib/supabase/storage";
import { createClient } from "@/lib/supabase/server";
import type {
  AntreanLaporan,
  Laporan,
  PengajuanTeknisi,
  Peringatan,
  RingkasanPengguna,
} from "@/types/domain";

export const KONFIG_PENGAJUAN: KonfigTabel = {
  kunciCari: ["username", "email"],
  kunciStatus: "status",
  statusBawaan: "pending",
  perHalaman: 8,
  urutBawaan: "diajukan_pada",
  arahBawaan: "asc",
};

export const KONFIG_LAPORAN: KonfigTabel = {
  kunciCari: ["cuplikan_konten", "judul_konten", "terlapor_username", "jenis_label", "pelapor_teks"],
  kunciStatus: "status",
  statusBawaan: "pending",
  kunciFilter: ["jenis_label"],
  perHalaman: 8,
  urutBawaan: "terakhir_dilaporkan_pada",
  arahBawaan: "asc",
};

export const KONFIG_PERINGATAN: KonfigTabel = {
  kunciCari: ["penerima_username", "penerima_email", "alasan"],
  perHalaman: 8,
  urutBawaan: "dibuat_pada",
  arahBawaan: "desc",
};

export interface ListHasil<T> {
  hasil: HasilTabel<T>;
  hitung: Record<string, number>;
  totalSemua: number;
}

const clientModerator = cache(async () => {
  await requireRole("moderator", "super_admin");
  return createClient();
});

const urutTanggal = (a: string, b: string) => a.localeCompare(b);

function ringkasPelapor(pelapor: { username: string | null }[]): string {
  const pertama = pelapor[0]?.username ?? "akun dihapus";
  return pelapor.length > 1 ? `${pertama} +${pelapor.length - 1}` : pertama;
}

function polaCari(q: string): string {
  const aman = q.replace(/[\\%_]/g, "\\$&").replace(/"/g, '\\"');
  return `"%${aman}%"`;
}

function objectJson(value: Json): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pelaporDariJson(value: Json): AntreanLaporan["pelapor"] {
  if (!Array.isArray(value)) throw new Error("Format pelapor laporan tidak valid.");
  return value.map((item) => {
    if (
      !objectJson(item) ||
      typeof item.alasan !== "string" ||
      typeof item.dibuat_pada !== "string" ||
      (typeof item.username !== "string" && item.username !== null)
    ) {
      throw new Error("Data pelapor laporan tidak valid.");
    }
    return {
      username: item.username,
      alasan: item.alasan,
      dibuat_pada: item.dibuat_pada,
    };
  });
}

type BarisAntreanDB = Database["public"]["Views"]["antrean_laporan"]["Row"];

function antreanDariBaris(row: BarisAntreanDB): AntreanLaporan {
  return {
    ...row,
    pelapor: pelaporDariJson(row.pelapor),
  };
}

export function gabungAntrean(
  baris: Laporan[],
  namaStaf: (id: string) => string | null,
): AntreanLaporan[] {
  const grup = new Map<string, Laporan[]>();
  for (const barisLaporan of baris) {
    const kunci = `${barisLaporan.target_type}:${barisLaporan.target_id}`;
    grup.set(kunci, [...(grup.get(kunci) ?? []), barisLaporan]);
  }

  return [...grup.entries()].map(([kunci, laporan]) => {
    const urut = [...laporan].sort((a, b) => urutTanggal(a.dibuat_pada, b.dibuat_pada));
    const pertama = urut[0];
    const terakhir = urut[urut.length - 1];
    const pelapor = [...urut].reverse().map((barisLaporan) => ({
      username: barisLaporan.pelapor_username,
      alasan: barisLaporan.alasan,
      dibuat_pada: barisLaporan.dibuat_pada,
    }));
    return {
      kunci,
      target_type: pertama.target_type,
      target_id: pertama.target_id,
      status: pertama.status,
      judul_konten: pertama.judul_konten,
      cuplikan_konten: pertama.cuplikan_konten,
      konten_dibuat_pada: pertama.konten_dibuat_pada,
      terlapor_id: pertama.terlapor_id,
      terlapor_username: pertama.terlapor_username,
      jumlah_pelapor: urut.length,
      pelapor,
      pelapor_teks: ringkasPelapor(urut.map((barisLaporan) => ({ username: barisLaporan.pelapor_username }))),
      jenis_label: LABEL_TARGET[pertama.target_type],
      pertama_dilaporkan_pada: pertama.dibuat_pada,
      terakhir_dilaporkan_pada: terakhir.dibuat_pada,
      ditinjau_oleh_username:
        pertama.ditinjau_oleh_username ??
        (pertama.ditinjau_oleh ? namaStaf(pertama.ditinjau_oleh) : null),
      ditinjau_pada: pertama.ditinjau_pada,
    };
  });
}

async function ringkasanPengguna(id: string): Promise<RingkasanPengguna | null> {
  const supabase = await clientModerator();
  const [{ data: pengguna, error }, { count: jumlahPost, error: errorPost }, { count: jumlahKomentarForum, error: errorKomentarForum }, { count: jumlahKomentarTutorial, error: errorKomentarTutorial }, { count: jumlahPeringatan, error: errorPeringatan }, { count: jumlahLaporan, error: errorLaporan }] =
    await Promise.all([
      supabase.from("pengguna").select("id,username,email,dibuat_pada").eq("id", id).maybeSingle(),
      supabase.from("postingan_forum").select("id", { count: "exact", head: true }).eq("penulis_id", id),
      supabase.from("komentar_forum").select("id", { count: "exact", head: true }).eq("penulis_id", id),
      supabase.from("komentar_tutorial").select("id", { count: "exact", head: true }).eq("penulis_id", id),
      supabase.from("peringatan").select("id", { count: "exact", head: true }).eq("pengguna_id", id),
      supabase.from("laporan").select("id", { count: "exact", head: true }).eq("terlapor_id", id).eq("status", "reviewed"),
    ]);
  if (error) throw error;
  if (errorPost) throw errorPost;
  if (errorKomentarForum) throw errorKomentarForum;
  if (errorKomentarTutorial) throw errorKomentarTutorial;
  if (errorPeringatan) throw errorPeringatan;
  if (errorLaporan) throw errorLaporan;
  if (!pengguna) return null;
  return {
    id: pengguna.id,
    username: pengguna.username,
    email: pengguna.email,
    dibuat_pada: pengguna.dibuat_pada,
    jumlah_post: jumlahPost ?? 0,
    jumlah_komentar: (jumlahKomentarForum ?? 0) + (jumlahKomentarTutorial ?? 0),
    jumlah_peringatan: jumlahPeringatan ?? 0,
    jumlah_laporan_ditindak: jumlahLaporan ?? 0,
  };
}

export const hitungAntrean = cache(async () => {
  const supabase = await clientModerator();
  const [{ count: pengajuan, error: errorPengajuan }, { count: laporan, error: errorLaporan }] =
    await Promise.all([
      supabase
        .from("pengajuan_teknisi")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("antrean_laporan")
        .select("kunci", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);
  if (errorPengajuan) throw errorPengajuan;
  if (errorLaporan) throw errorLaporan;
  return {
    laporan: laporan ?? 0,
    pengajuan: pengajuan ?? 0,
  };
});

export interface StatistikModerator {
  laporanMenunggu: number;
  pengajuanMenunggu: number;
  ditindakBulanIni: number;
  peringatanBulanIni: number;
  tertuaLaporanHari: number | null;
  tertuaPengajuanHari: number | null;
}

export const statistikModerator = cache(async (): Promise<StatistikModerator> => {
  const supabase = await clientModerator();
  const bulanIni = new Date();
  bulanIni.setUTCDate(1);
  bulanIni.setUTCHours(0, 0, 0, 0);
  const awalBulan = bulanIni.toISOString();
  const [
    { count: laporanMenunggu, error: errorLaporan },
    { count: pengajuanMenunggu, error: errorPengajuan },
    { count: laporanDitindak, error: errorDitindak },
    { count: peringatanBulanIni, error: errorPeringatan },
    { data: laporanTertunda, error: errorLaporanTertunda },
    { data: pengajuanTertunda, error: errorPengajuanTertunda },
  ] = await Promise.all([
    supabase.from("antrean_laporan").select("kunci", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("pengajuan_teknisi").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("antrean_laporan").select("kunci", { count: "exact", head: true }).eq("status", "reviewed").gte("ditinjau_pada", awalBulan),
    supabase.from("peringatan").select("id", { count: "exact", head: true }).gte("dibuat_pada", awalBulan),
    supabase
      .from("antrean_laporan")
      .select("pertama_dilaporkan_pada")
      .eq("status", "pending")
      .order("pertama_dilaporkan_pada", { ascending: true })
      .limit(1),
    supabase.from("pengajuan_teknisi").select("diajukan_pada").eq("status", "pending").order("diajukan_pada", { ascending: true }).limit(1),
  ]);
  if (errorLaporan) throw errorLaporan;
  if (errorPengajuan) throw errorPengajuan;
  if (errorDitindak) throw errorDitindak;
  if (errorPeringatan) throw errorPeringatan;
  if (errorLaporanTertunda) throw errorLaporanTertunda;
  if (errorPengajuanTertunda) throw errorPengajuanTertunda;

  const tertuaLaporan = laporanTertunda?.[0]?.pertama_dilaporkan_pada ?? null;
  const tertuaPengajuan = pengajuanTertunda?.[0]?.diajukan_pada ?? null;
  return {
    laporanMenunggu: laporanMenunggu ?? 0,
    pengajuanMenunggu: pengajuanMenunggu ?? 0,
    ditindakBulanIni: laporanDitindak ?? 0,
    peringatanBulanIni: peringatanBulanIni ?? 0,
    tertuaLaporanHari: tertuaLaporan ? hariSejak(tertuaLaporan) : null,
    tertuaPengajuanHari: tertuaPengajuan ? hariSejak(tertuaPengajuan) : null,
  };
});

export interface GrafikModerator {
  mingguan: { labels: string[]; nilai: number[] };
  perJenis: { label: string; nilai: number }[];
}

export const grafikModerator = cache(async (): Promise<GrafikModerator> => {
  const supabase = await clientModerator();
  const batas = new Date();
  batas.setUTCDate(batas.getUTCDate() - 56);
  const { data, error } = await supabase
    .from("laporan")
    .select("target_type,dibuat_pada")
    .gte("dibuat_pada", batas.toISOString());
  if (error) throw error;
  const awalPekan = (date: Date) => {
    const hasil = new Date(date);
    hasil.setUTCDate(hasil.getUTCDate() - ((hasil.getUTCDay() + 6) % 7));
    hasil.setUTCHours(0, 0, 0, 0);
    return hasil;
  };
  const minggu = Array.from({ length: 8 }, (_, index) => {
    const mulai = awalPekan(new Date());
    mulai.setUTCDate(mulai.getUTCDate() - (7 - index) * 7);
    return mulai;
  });
  const jumlahMingguan = new Map(minggu.map((tanggal) => [tanggal.toISOString().slice(0, 10), 0]));
  const jumlahJenis = new Map(Object.keys(LABEL_TARGET).map((key) => [key, 0]));
  for (const row of data ?? []) {
    const tanggal = awalPekan(new Date(row.dibuat_pada)).toISOString().slice(0, 10);
    if (jumlahMingguan.has(tanggal)) {
      jumlahMingguan.set(tanggal, (jumlahMingguan.get(tanggal) ?? 0) + 1);
    }
    jumlahJenis.set(row.target_type, (jumlahJenis.get(row.target_type) ?? 0) + 1);
  }
  const format = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "numeric", timeZone: "UTC" });
  return {
    mingguan: {
      labels: minggu.map((tanggal) => format.format(tanggal)),
      nilai: minggu.map((tanggal) => jumlahMingguan.get(tanggal.toISOString().slice(0, 10)) ?? 0),
    },
    perJenis: Object.entries(LABEL_TARGET).map(([jenis, label]) => ({
      label,
      nilai: jumlahJenis.get(jenis) ?? 0,
    })),
  };
});

export async function daftarPengajuan(p: ParamTabel): Promise<ListHasil<PengajuanTeknisi>> {
  const supabase = await clientModerator();
  const queryHalaman = (halaman: number) => {
    let query = supabase
      .from("pengajuan_teknisi")
      .select("*,pengguna!inner(username,email)", { count: "exact" });
    if (p.status === "pending" || p.status === "approved" || p.status === "rejected") {
      query = query.eq("status", p.status);
    } else if (p.status) {
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    }
    if (p.q) {
      const pola = polaCari(p.q);
      query = query.or(`username.ilike.${pola},email.ilike.${pola}`, {
        referencedTable: "pengguna",
      });
    }
    const kolomUrut: Record<string, "diajukan_pada" | "status" | "username" | "email"> = {
      diajukan_pada: "diajukan_pada",
      status: "status",
      username: "username",
      email: "email",
    };
    const kolom = kolomUrut[p.urut ?? ""] ?? "diajukan_pada";
    const batas = KONFIG_PENGAJUAN.perHalaman ?? 8;
    return query
      .order(kolom, {
        ascending: p.arah === "asc",
        ...(kolom === "username" || kolom === "email" ? { referencedTable: "pengguna" } : {}),
      })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };
  const [{ data, error, count }, { count: totalSemua, error: errorTotal }, ...statusCounts] =
    await Promise.all([
      queryHalaman(p.hal),
      supabase.from("pengajuan_teknisi").select("id", { count: "exact", head: true }),
      ...(["pending", "approved", "rejected"] as const).map((status) =>
        supabase
          .from("pengajuan_teknisi")
          .select("id", { count: "exact", head: true })
          .eq("status", status),
      ),
    ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;
  for (const result of statusCounts) if (result.error) throw result.error;
  const total = count ?? 0;
  const halaman = halamanEfektif(total, p, KONFIG_PENGAJUAN);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;

  const reviewerIds = [
    ...new Set((baris ?? []).flatMap((row) => (row.ditinjau_oleh ? [row.ditinjau_oleh] : []))),
  ];
  const pemohonIds = [...new Set((baris ?? []).map((row) => row.pengguna_id))];
  const [{ data: staf, error: errorStaf }, ...riwayat] = await Promise.all([
    reviewerIds.length
      ? supabase.from("staf").select("id,username").in("id", reviewerIds)
      : Promise.resolve({ data: [], error: null }),
    ...pemohonIds.map((id) =>
      supabase
        .from("pengajuan_teknisi")
        .select("id", { count: "exact", head: true })
        .eq("pengguna_id", id),
    ),
  ]);
  if (errorStaf) throw errorStaf;
  for (const result of riwayat) if (result.error) throw result.error;
  const stafById = new Map((staf ?? []).map((row) => [row.id, row.username]));
  const riwayatByUser = new Map(pemohonIds.map((id, index) => [id, riwayat[index].count ?? 1]));
  const hasil = (baris ?? []).map((row) => {
    const jenisBukti: PengajuanTeknisi["jenis_bukti"] =
      row.jenis_bukti === "video" ? "video" : row.jenis_bukti === "tautan" ? "tautan" : "foto";
    return {
      ...row,
      jenis_bukti: jenisBukti,
      username: row.pengguna?.username ?? "akun dihapus",
      email: row.pengguna?.email ?? "",
      nama_berkas:
        jenisBukti === "tautan"
          ? "Tautan portofolio"
          : namaBerkas(row.url_bukti) ?? "Berkas bukti",
      ditinjau_oleh_username:
        row.ditinjau_oleh_username ??
        (row.ditinjau_oleh ? stafById.get(row.ditinjau_oleh) ?? null : null),
      riwayat_sebelumnya: Math.max(0, (riwayatByUser.get(row.pengguna_id) ?? 1) - 1),
    };
  });
  return {
    hasil: hasilPaginasi(hasil, total, p, KONFIG_PENGAJUAN),
    hitung: {
      pending: statusCounts[0].count ?? 0,
      approved: statusCounts[1].count ?? 0,
      rejected: statusCounts[2].count ?? 0,
    },
    totalSemua: totalSemua ?? 0,
  };
}

export interface DetailPengajuan {
  pengajuan: PengajuanTeknisi;
  pemohon: RingkasanPengguna;
  riwayat: PengajuanTeknisi[];
  berikutnyaId: string | null;
  buktiTersedia: boolean;
}

function buktiStorageTidakDitemukan(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    error.statusCode === "404" &&
    "message" in error &&
    typeof error.message === "string" &&
    /object not found/i.test(error.message)
  );
}

export async function detailPengajuan(id: string): Promise<DetailPengajuan | null> {
  const supabase = await clientModerator();
  const { data: row, error } = await supabase
    .from("pengajuan_teknisi")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const [
    pemohon,
    { data: riwayatRows, error: errorRiwayat },
    { count: jumlahPengajuan, error: errorJumlah },
    { data: berikutnyaRows, error: errorBerikutnya },
  ] = await Promise.all([
    ringkasanPengguna(row.pengguna_id),
    supabase
      .from("pengajuan_teknisi")
      .select("*")
      .eq("pengguna_id", row.pengguna_id)
      .neq("id", id)
      .order("diajukan_pada", { ascending: false }),
    supabase
      .from("pengajuan_teknisi")
      .select("id", { count: "exact", head: true })
      .eq("pengguna_id", row.pengguna_id),
    supabase
      .from("pengajuan_teknisi")
      .select("id")
      .eq("status", "pending")
      .neq("id", id)
      .order("diajukan_pada", { ascending: true })
      .limit(1),
  ]);
  if (errorRiwayat) throw errorRiwayat;
  if (errorJumlah) throw errorJumlah;
  if (errorBerikutnya) throw errorBerikutnya;
  if (!pemohon) return null;
  const reviewerIds = [
    ...new Set(
      [row, ...(riwayatRows ?? [])].flatMap((item) =>
        item.ditinjau_oleh ? [item.ditinjau_oleh] : [],
      ),
    ),
  ];
  const { data: staf, error: errorStaf } = reviewerIds.length
    ? await supabase.from("staf").select("id,username").in("id", reviewerIds)
    : { data: [], error: null };
  if (errorStaf) throw errorStaf;
  const stafById = new Map((staf ?? []).map((item) => [item.id, item.username]));
  const jumlahRiwayatSebelumnya = Math.max(0, (jumlahPengajuan ?? 1) - 1);
  const mapPengajuan = (item: typeof row): PengajuanTeknisi => {
    const jenisBukti: PengajuanTeknisi["jenis_bukti"] =
      item.jenis_bukti === "video" ? "video" : item.jenis_bukti === "tautan" ? "tautan" : "foto";
    return {
      ...item,
      username: pemohon.username,
      email: pemohon.email,
      jenis_bukti: jenisBukti,
      nama_berkas:
        jenisBukti === "tautan"
          ? "Tautan portofolio"
          : namaBerkas(item.url_bukti) ?? "Berkas bukti",
      ditinjau_oleh_username:
        item.ditinjau_oleh_username ??
        (item.ditinjau_oleh ? stafById.get(item.ditinjau_oleh) ?? null : null),
      riwayat_sebelumnya: jumlahRiwayatSebelumnya,
    };
  };
  const pengajuan = mapPengajuan(row);
  let urlBukti = pengajuan.url_bukti;
  let buktiTersedia = true;
  if (pengajuan.jenis_bukti !== "tautan") {
    try {
      urlBukti = await urlBerkasSementara(
        supabase,
        "technician-evidence",
        pengajuan.url_bukti,
      );
    } catch (error) {
      if (!buktiStorageTidakDitemukan(error)) throw error;
      buktiTersedia = false;
      urlBukti = "";
    }
  }
  const pengajuanDenganLink = {
    ...pengajuan,
    url_bukti: urlBukti,
  };
  return {
    pengajuan: pengajuanDenganLink,
    pemohon,
    riwayat: (riwayatRows ?? []).map(mapPengajuan),
    berikutnyaId: berikutnyaRows?.[0]?.id ?? null,
    buktiTersedia,
  };
}

export async function daftarLaporan(p: ParamTabel): Promise<ListHasil<AntreanLaporan>> {
  const supabase = await clientModerator();
  const queryHalaman = (halaman: number) => {
    let query = supabase.from("antrean_laporan").select("*", { count: "exact" });
    if (p.status === "pending" || p.status === "reviewed" || p.status === "dismissed") {
      query = query.eq("status", p.status);
    } else if (p.status) {
      query = query.eq("kunci", "");
    }
    if (p.filter.jenis_label) {
      if (Object.values(LABEL_TARGET).includes(p.filter.jenis_label)) {
        query = query.eq("jenis_label", p.filter.jenis_label);
      } else {
        query = query.eq("kunci", "");
      }
    }
    if (p.q) {
      const pola = polaCari(p.q);
      query = query.or(
        `cuplikan_konten.ilike.${pola},judul_konten.ilike.${pola},terlapor_username.ilike.${pola},jenis_label.ilike.${pola},pelapor_teks.ilike.${pola}`,
      );
    }
    const kolomUrut: Record<
      string,
      "cuplikan_konten" | "terlapor_username" | "pelapor_teks" | "terakhir_dilaporkan_pada" | "status"
    > = {
      cuplikan_konten: "cuplikan_konten",
      terlapor_username: "terlapor_username",
      pelapor_teks: "pelapor_teks",
      terakhir_dilaporkan_pada: "terakhir_dilaporkan_pada",
      status: "status",
    };
    const kolom = kolomUrut[p.urut ?? ""] ?? "terakhir_dilaporkan_pada";
    const batas = KONFIG_LAPORAN.perHalaman ?? 8;
    return query
      .order(kolom, { ascending: p.arah === "asc", nullsFirst: p.arah === "asc" })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };
  const [{ data, error, count }, { count: totalSemua, error: errorTotal }, ...statusCounts] =
    await Promise.all([
      queryHalaman(p.hal),
      supabase.from("antrean_laporan").select("kunci", { count: "exact", head: true }),
      ...(["pending", "reviewed", "dismissed"] as const).map((status) =>
        supabase
          .from("antrean_laporan")
          .select("kunci", { count: "exact", head: true })
          .eq("status", status),
      ),
    ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;
  for (const result of statusCounts) if (result.error) throw result.error;
  const total = count ?? 0;
  const halaman = halamanEfektif(total, p, KONFIG_LAPORAN);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;
  return {
    hasil: hasilPaginasi((baris ?? []).map(antreanDariBaris), total, p, KONFIG_LAPORAN),
    hitung: {
      pending: statusCounts[0].count ?? 0,
      reviewed: statusCounts[1].count ?? 0,
      dismissed: statusCounts[2].count ?? 0,
    },
    totalSemua: totalSemua ?? 0,
  };
}

export async function opsiJenisLaporan(): Promise<string[]> {
  return Object.values(LABEL_TARGET).sort();
}

export interface DetailLaporan {
  antrean: AntreanLaporan;
  terlapor: RingkasanPengguna | null;
  peringatanTerkait: Peringatan | null;
  berikutnyaKunci: string | null;
}

export async function daftarPeringatan(p: ParamTabel): Promise<ListHasil<Peringatan>> {
  const supabase = await clientModerator();
  const queryHalaman = (halaman: number) => {
    let query = supabase.from("peringatan_dashboard").select("*", { count: "exact" });
    if (p.q) {
      const pola = polaCari(p.q);
      query = query.or(
        `penerima_username.ilike.${pola},penerima_email.ilike.${pola},alasan.ilike.${pola}`,
      );
    }
    const kolomUrut: Record<string, "penerima_username" | "penerima_email" | "alasan" | "dibuat_pada"> = {
      penerima_username: "penerima_username",
      penerima_email: "penerima_email",
      alasan: "alasan",
      dibuat_pada: "dibuat_pada",
    };
    const kolom = kolomUrut[p.urut ?? ""] ?? "dibuat_pada";
    const batas = KONFIG_PERINGATAN.perHalaman ?? 8;
    return query
      .order(kolom, { ascending: p.arah === "asc", nullsFirst: false })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };
  const [{ data, error, count }, { count: totalSemua, error: errorTotal }] = await Promise.all([
    queryHalaman(p.hal),
    supabase.from("peringatan_dashboard").select("id", { count: "exact", head: true }),
  ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;
  const total = count ?? 0;
  const halaman = halamanEfektif(total, p, KONFIG_PERINGATAN);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;
  return {
    hasil: hasilPaginasi(baris ?? [], total, p, KONFIG_PERINGATAN),
    hitung: {},
    totalSemua: totalSemua ?? 0,
  };
}

export async function detailLaporan(kunci: string): Promise<DetailLaporan | null> {
  const supabase = await clientModerator();
  const [
    { data: row, error },
    { data: berikutnya, error: errorBerikutnya },
    { data: peringatan, error: errorPeringatan },
  ] = await Promise.all([
    supabase.from("antrean_laporan").select("*").eq("kunci", kunci).maybeSingle(),
    supabase
      .from("antrean_laporan")
      .select("kunci")
      .eq("status", "pending")
      .neq("kunci", kunci)
      .order("pertama_dilaporkan_pada", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("peringatan_dashboard")
      .select("*")
      .eq("laporan_kunci", kunci)
      .limit(1)
      .maybeSingle(),
  ]);
  if (error) throw error;
  if (errorBerikutnya) throw errorBerikutnya;
  if (errorPeringatan) throw errorPeringatan;
  if (!row) return null;
  const laporan = antreanDariBaris(row);
  const terlapor = laporan.terlapor_id ? await ringkasanPengguna(laporan.terlapor_id) : null;
  return {
    antrean: laporan,
    terlapor,
    peringatanTerkait: peringatan,
    berikutnyaKunci: berikutnya?.kunci ?? null,
  };
}

export interface DetailPeringatan {
  peringatan: Peringatan;
  penerima: RingkasanPengguna | null;
  laporan: AntreanLaporan | null;
}

export async function detailPeringatan(id: string): Promise<DetailPeringatan | null> {
  const supabase = await clientModerator();
  const { data: peringatan, error } = await supabase
    .from("peringatan_dashboard")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!peringatan) return null;
  const [penerima, { data: row, error: errorLaporan }] = await Promise.all([
    peringatan.pengguna_id ? ringkasanPengguna(peringatan.pengguna_id) : Promise.resolve(null),
    peringatan.laporan_kunci
      ? supabase
          .from("antrean_laporan")
          .select("*")
          .eq("kunci", peringatan.laporan_kunci)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (errorLaporan) throw errorLaporan;
  return {
    peringatan,
    penerima,
    laporan: row ? antreanDariBaris(row) : null,
  };
}
