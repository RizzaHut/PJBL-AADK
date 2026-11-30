import { cache } from "react";
import { requireRole } from "@/lib/auth/session";
import {
  halamanEfektif,
  hasilPaginasi,
  type KonfigTabel,
  type ParamTabel,
} from "@/lib/table-params";
import { urlBerkasPublik } from "@/lib/supabase/storage";
import { createClient } from "@/lib/supabase/server";
import { sekarangIso } from "@/lib/waktu";
import type {
  Konsol,
  Merek,
  ModelKonsol,
  Pengguna,
  Staf,
  TipeKonsol,
} from "@/types/domain";
import type { ListHasil } from "./moderasi";

export const KONFIG_KONSOL: KonfigTabel = {
  kunciCari: ["nama", "merek"],
  kunciAngka: ["tahun_rilis", "jumlah_model"],
  kunciFilter: ["merek", "tipe"],
  perHalaman: 8,
  urutBawaan: "tahun_rilis",
  arahBawaan: "desc",
};

export const KONFIG_MODEL: KonfigTabel = {
  kunciCari: ["nama", "kode"],
  kunciAngka: ["tahun_rilis"],
  perHalaman: 6,
  urutBawaan: "tahun_rilis",
  arahBawaan: "asc",
};

export const KONFIG_USER: KonfigTabel = {
  kunciCari: ["username", "email"],
  kunciFilter: ["peran"],
  perHalaman: 8,
  urutBawaan: "dibuat_pada",
  arahBawaan: "desc",
};

export const KONFIG_STAF: KonfigTabel = {
  kunciCari: ["username", "email"],
  perHalaman: 8,
  urutBawaan: "username",
  arahBawaan: "asc",
};

const clientAdmin = cache(async () => {
  await requireRole("super_admin");
  return createClient();
});

async function semuaStafId(): Promise<Set<string>> {
  const supabase = await clientAdmin();
  const { data, error } = await supabase.from("staf").select("id");
  if (error) throw error;
  return new Set(data.map((staf) => staf.id));
}

function polaCari(q: string): string {
  const aman = q.replace(/[\\%_]/g, "\\$&").replace(/"/g, '\\"');
  return `"%${aman}%"`;
}

function tanpaStaf<T extends { not: (column: string, operator: string, value: string) => T }>(
  query: T,
  ids: Set<string>,
): T {
  return ids.size ? query.not("id", "in", `(${[...ids].join(",")})`) : query;
}

function modelDariBaris(row: {
  id: string;
  konsol_id: string;
  nama: string;
  kode_model: string | null;
  tahun_rilis: number;
  opsi_warna: string[] | null;
  konektivitas: string[] | null;
  performa: string | null;
  media_penyimpanan: string | null;
  url_gambar_banner: string | null;
}): ModelKonsol {
  return {
    id: row.id,
    konsol_id: row.konsol_id,
    nama: row.nama,
    kode: row.kode_model ?? "",
    tahun_rilis: row.tahun_rilis,
    warna: row.opsi_warna ?? [],
    konektivitas: row.konektivitas ?? [],
    performa: row.performa ?? "",
    media_penyimpanan: row.media_penyimpanan ?? "",
    url_banner: row.url_gambar_banner,
  };
}

export interface RangkumanAdmin {
  tanggalIso: string;
  totalPengguna: number;
  totalKonsol: number;
  totalTutorial: number;
  totalPostForum: number;
  grafik: {
    bulan: string[];
    tutorialBaru: number[];
    penggunaBaru: number[];
    forumBaru: number[];
    peranPengguna: {
      anggota: number;
      teknisi: number;
    };
  };
}

function bulanBerjalan(jumlah: number): { kunci: string; label: string }[] {
  const sekarang = new Date();
  const formatter = new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "UTC",
  });
  return Array.from({ length: jumlah }, (_, index) => {
    const tanggal = new Date(
      Date.UTC(sekarang.getUTCFullYear(), sekarang.getUTCMonth() - jumlah + index + 1, 1),
    );
    return {
      kunci: tanggal.toISOString().slice(0, 7),
      label: formatter.format(tanggal),
    };
  });
}

export async function rangkumanAdmin(): Promise<RangkumanAdmin> {
  const supabase = await clientAdmin();
  const bulan = bulanBerjalan(12);
  const awal = `${bulan[0].kunci}-01T00:00:00.000Z`;
  const [
    { count: totalAnggota, error: errorAnggota },
    { count: totalTeknisi, error: errorTeknisi },
    { data: idsStaf, error: errorStaf },
    { count: totalKonsol, error: errorKonsol },
    { count: totalTutorial, error: errorTutorial },
    { count: totalPostForum, error: errorPostForum },
    { data: tutorialBaru, error: errorTutorialBaru },
    { data: penggunaBaru, error: errorPenggunaBaru },
    { data: forumBaru, error: errorForumBaru },
  ] = await Promise.all([
    supabase.from("pengguna").select("id", { count: "exact", head: true }).eq("peran", "anggota"),
    supabase.from("pengguna").select("id", { count: "exact", head: true }).eq("peran", "teknisi"),
    supabase.from("staf").select("id"),
    supabase.from("konsol").select("id", { count: "exact", head: true }),
    supabase.from("tutorial").select("id", { count: "exact", head: true }),
    supabase.from("postingan_forum").select("id", { count: "exact", head: true }),
    supabase.from("tutorial").select("dibuat_pada").gte("dibuat_pada", awal),
    supabase.from("pengguna").select("dibuat_pada").gte("dibuat_pada", awal),
    supabase.from("postingan_forum").select("dibuat_pada").gte("dibuat_pada", awal),
  ]);
  if (errorAnggota) throw errorAnggota;
  if (errorTeknisi) throw errorTeknisi;
  if (errorStaf) throw errorStaf;
  if (errorKonsol) throw errorKonsol;
  if (errorTutorial) throw errorTutorial;
  if (errorPostForum) throw errorPostForum;
  if (errorTutorialBaru) throw errorTutorialBaru;
  if (errorPenggunaBaru) throw errorPenggunaBaru;
  if (errorForumBaru) throw errorForumBaru;

  const staffIds = new Set((idsStaf ?? []).map((staf) => staf.id));
  let anggotaStaf = 0;
  let teknisiStaf = 0;
  if (staffIds.size) {
    const { data: penggunaStaf, error } = await supabase
      .from("pengguna")
      .select("peran")
      .in("id", [...staffIds]);
    if (error) throw error;
    for (const row of penggunaStaf ?? []) {
      if (row.peran === "anggota") anggotaStaf += 1;
      if (row.peran === "teknisi") teknisiStaf += 1;
    }
  }
  const peranPengguna = {
    anggota: Math.max(0, (totalAnggota ?? 0) - anggotaStaf),
    teknisi: Math.max(0, (totalTeknisi ?? 0) - teknisiStaf),
  };

  const tutorialPerBulan = new Map(bulan.map((b) => [b.kunci, 0]));
  const penggunaSebelumnya = new Map(bulan.map((b) => [b.kunci, 0]));
  const forumPerBulan = new Map(bulan.map((b) => [b.kunci, 0]));
  for (const row of tutorialBaru ?? []) {
    const kunci = row.dibuat_pada.slice(0, 7);
    if (tutorialPerBulan.has(kunci)) {
      tutorialPerBulan.set(kunci, (tutorialPerBulan.get(kunci) ?? 0) + 1);
    }
  }
  for (const row of penggunaBaru ?? []) {
    const kunci = row.dibuat_pada.slice(0, 7);
    if (penggunaSebelumnya.has(kunci)) {
      penggunaSebelumnya.set(kunci, (penggunaSebelumnya.get(kunci) ?? 0) + 1);
    }
  }
  for (const row of forumBaru ?? []) {
    const kunci = row.dibuat_pada.slice(0, 7);
    if (forumPerBulan.has(kunci)) {
      forumPerBulan.set(kunci, (forumPerBulan.get(kunci) ?? 0) + 1);
    }
  }

  return {
    tanggalIso: sekarangIso(),
    totalPengguna: peranPengguna.anggota + peranPengguna.teknisi,
    totalKonsol: totalKonsol ?? 0,
    totalTutorial: totalTutorial ?? 0,
    totalPostForum: totalPostForum ?? 0,
    grafik: {
      bulan: bulan.map((item) => item.label),
      tutorialBaru: bulan.map((item) => tutorialPerBulan.get(item.kunci) ?? 0),
      penggunaBaru: bulan.map((item) => penggunaSebelumnya.get(item.kunci) ?? 0),
      forumBaru: bulan.map((item) => forumPerBulan.get(item.kunci) ?? 0),
      peranPengguna,
    },
  };
}

export async function daftarKonsol(p: ParamTabel): Promise<ListHasil<Konsol>> {
  const supabase = await clientAdmin();
  const merekValid = (value: string): value is Merek =>
    value === "Nintendo" || value === "Playstation" || value === "Xbox";
  const tipeValid = (value: string): value is TipeKonsol =>
    value === "home_console" || value === "hybrid_console" || value === "handheld_console";
  const kolomUrut: Record<string, "nama" | "merek" | "tipe" | "tahun_rilis" | "jumlah_model"> = {
    nama: "nama",
    merek: "merek",
    tipe: "tipe",
    tahun_rilis: "tahun_rilis",
    jumlah_model: "jumlah_model",
  };
  const kolom = kolomUrut[p.urut ?? ""] ?? "tahun_rilis";
  const queryHalaman = (halaman: number) => {
    let query = supabase.from("konsol_dengan_jumlah").select("*", { count: "exact" });
    if (p.filter.merek && merekValid(p.filter.merek)) {
      query = query.eq("merek", p.filter.merek);
    } else if (p.filter.merek) {
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    }
    if (p.filter.tipe && tipeValid(p.filter.tipe)) {
      query = query.eq("tipe", p.filter.tipe);
    } else if (p.filter.tipe) {
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    }
    if (p.q) {
      const merekCocok = (["Nintendo", "Playstation", "Xbox"] as const).filter((value) =>
        value.toLowerCase().includes(p.q.toLowerCase()),
      );
      query = query.or(
        `nama.ilike.${polaCari(p.q)}${merekCocok.length ? `,merek.in.(${merekCocok.join(",")})` : ""}`,
      );
    }
    const batas = KONFIG_KONSOL.perHalaman ?? 8;
    return query
      .order(kolom, { ascending: p.arah === "asc" })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };
  const [{ data, error, count }, { count: totalSemua, error: errorTotal }] = await Promise.all([
    queryHalaman(p.hal),
    supabase.from("konsol").select("id", { count: "exact", head: true }),
  ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;
  const total = count ?? 0;
  const halaman = halamanEfektif(total, p, KONFIG_KONSOL);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;
  return {
    hasil: hasilPaginasi(
      (baris ?? []).map((row) => ({
        ...row,
        deskripsi: row.deskripsi ?? "",
        url_gambar_kartu: urlBerkasPublik(supabase, "listing-photos", row.url_gambar_kartu),
      })),
      total,
      p,
      KONFIG_KONSOL,
    ),
    hitung: {},
    totalSemua: totalSemua ?? 0,
  };
}

export async function detailKonsol(id: string): Promise<Konsol | null> {
  const supabase = await clientAdmin();
  const [{ data: row, error }, { count: jumlahModel, error: errorModel }, { count: jumlahTutorial, error: errorTutorial }] =
    await Promise.all([
      supabase.from("konsol").select("*").eq("id", id).maybeSingle(),
      supabase.from("model_konsol").select("id", { count: "exact", head: true }).eq("konsol_id", id),
      supabase.from("tutorial").select("id", { count: "exact", head: true }).eq("konsol_id", id),
    ]);
  if (error) throw error;
  if (errorModel) throw errorModel;
  if (errorTutorial) throw errorTutorial;
  return row
    ? {
        ...row,
        deskripsi: row.deskripsi ?? "",
        jumlah_model: jumlahModel ?? 0,
        jumlah_tutorial: jumlahTutorial ?? 0,
        url_gambar_kartu: urlBerkasPublik(supabase, "listing-photos", row.url_gambar_kartu),
        url_gambar_banner: urlBerkasPublik(supabase, "listing-photos", row.url_gambar_banner),
      }
    : null;
}

export async function daftarModel(
  konsolId: string,
  p: ParamTabel,
): Promise<ListHasil<ModelKonsol>> {
  const supabase = await clientAdmin();
  const kolomUrut: Record<string, "nama" | "kode_model" | "tahun_rilis"> = {
    nama: "nama",
    kode: "kode_model",
    tahun_rilis: "tahun_rilis",
  };
  const kolom = kolomUrut[p.urut ?? ""] ?? "tahun_rilis";
  const queryHalaman = (halaman: number) => {
    let query = supabase
      .from("model_konsol")
      .select("*", { count: "exact" })
      .eq("konsol_id", konsolId);
    if (p.q) {
      const pola = polaCari(p.q);
      query = query.or(`nama.ilike.${pola},kode_model.ilike.${pola}`);
    }
    const batas = KONFIG_MODEL.perHalaman ?? 6;
    return query
      .order(kolom, { ascending: p.arah === "asc" })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };
  const [{ data, error, count }, { count: totalSemua, error: errorTotal }] = await Promise.all([
    queryHalaman(p.hal),
    supabase
      .from("model_konsol")
      .select("id", { count: "exact", head: true })
      .eq("konsol_id", konsolId),
  ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;
  const total = count ?? 0;
  const halaman = halamanEfektif(total, p, KONFIG_MODEL);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;
  return {
    hasil: hasilPaginasi(
      (baris ?? []).map((row) => modelDariBaris(row)),
      total,
      p,
      KONFIG_MODEL,
    ),
    hitung: {},
    totalSemua: totalSemua ?? 0,
  };
}

export async function detailModel(id: string): Promise<ModelKonsol | null> {
  const supabase = await clientAdmin();
  const { data, error } = await supabase.from("model_konsol").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const model = modelDariBaris(data);
  return {
    ...model,
    url_banner: urlBerkasPublik(supabase, "listing-photos", model.url_banner),
  };
}

export async function daftarUser(p: ParamTabel): Promise<ListHasil<Pengguna>> {
  const supabase = await clientAdmin();
  const stafId = await semuaStafId();
  const peranValid = !p.filter.peran || p.filter.peran === "anggota" || p.filter.peran === "teknisi";
  const kolomUrut: Record<string, "username" | "email" | "peran" | "dibuat_pada" | "terakhir_aktif_pada"> = {
    username: "username",
    email: "email",
    peran: "peran",
    dibuat_pada: "dibuat_pada",
    terakhir_aktif_pada: "terakhir_aktif_pada",
  };
  const kolom = kolomUrut[p.urut ?? ""] ?? "dibuat_pada";
  const status = (peran: "anggota" | "teknisi") =>
    tanpaStaf(
      supabase.from("pengguna").select("id", { count: "exact", head: true }).eq("peran", peran),
      stafId,
    );
  const queryHalaman = (halaman: number) => {
    let query = tanpaStaf(supabase.from("pengguna").select("*", { count: "exact" }), stafId);
    if (p.filter.peran === "anggota" || p.filter.peran === "teknisi") {
      query = query.eq("peran", p.filter.peran);
    } else if (p.filter.peran) {
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    }
    if (p.q) {
      const pola = polaCari(p.q);
      query = query.or(`username.ilike.${pola},email.ilike.${pola}`);
    }
    const batas = KONFIG_USER.perHalaman ?? 8;
    return query
      .order(kolom, { ascending: p.arah === "asc" })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };

  const [
    { data, error, count },
    { count: totalSemua, error: errorTotal },
    { count: jumlahAnggota, error: errorAnggota },
    { count: jumlahTeknisi, error: errorTeknisi },
  ] = await Promise.all([
    queryHalaman(p.hal),
    tanpaStaf(supabase.from("pengguna").select("id", { count: "exact", head: true }), stafId),
    status("anggota"),
    status("teknisi"),
  ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;
  if (errorAnggota) throw errorAnggota;
  if (errorTeknisi) throw errorTeknisi;

  const total = peranValid ? count ?? 0 : 0;
  const halaman = halamanEfektif(total, p, KONFIG_USER);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;

  return {
    hasil: hasilPaginasi(
      (baris ?? []).map((u) => ({
        ...u,
        pfp_url: urlBerkasPublik(supabase, "profile-photos", u.pfp_url),
        jenis_kelamin: u.jenis_kelamin,
        terakhir_aktif_pada: u.terakhir_aktif_pada,
      })),
      total,
      p,
      KONFIG_USER,
    ),
    hitung: { anggota: jumlahAnggota ?? 0, teknisi: jumlahTeknisi ?? 0 },
    totalSemua: totalSemua ?? 0,
  };
}

export async function detailUser(id: string): Promise<Pengguna | null> {
  const supabase = await clientAdmin();
  const [{ data: staf, error: errorStaf }, { data, error }] = await Promise.all([
    supabase.from("staf").select("id").eq("id", id).maybeSingle(),
    supabase.from("pengguna").select("*").eq("id", id).maybeSingle(),
  ]);
  if (errorStaf) throw errorStaf;
  if (error) throw error;
  if (staf || !data) return null;
  return {
    ...data,
    pfp_url: urlBerkasPublik(supabase, "profile-photos", data.pfp_url),
    jenis_kelamin: data.jenis_kelamin,
    terakhir_aktif_pada: data.terakhir_aktif_pada,
  };
}

export async function daftarStaf(p: ParamTabel): Promise<ListHasil<Staf>> {
  const supabase = await clientAdmin();
  const queryHalaman = (halaman: number) => {
    let query = supabase.from("staf").select("*", { count: "exact" });
    if (p.q) {
      const pola = polaCari(p.q);
      query = query.or(`username.ilike.${pola},email.ilike.${pola}`);
    }
    const kolomUrut: Record<string, "username" | "email" | "dibuat_pada"> = {
      username: "username",
      email: "email",
      dibuat_pada: "dibuat_pada",
    };
    const kolom = kolomUrut[p.urut ?? ""] ?? "username";
    const batas = KONFIG_STAF.perHalaman ?? 8;
    return query
      .order(kolom, { ascending: p.arah === "asc" })
      .range((halaman - 1) * batas, halaman * batas - 1);
  };
  const [{ data, error, count }, { count: totalSemua, error: errorTotal }] = await Promise.all([
    queryHalaman(p.hal),
    supabase.from("staf").select("id", { count: "exact", head: true }),
  ]);
  if (error) throw error;
  if (errorTotal) throw errorTotal;

  const total = count ?? 0;
  const halaman = halamanEfektif(total, p, KONFIG_STAF);
  const { data: baris, error: errorHalaman } =
    halaman === p.hal || total === 0 ? { data, error: null } : await queryHalaman(halaman);
  if (errorHalaman) throw errorHalaman;

  const ids = (baris ?? []).map((row) => row.id);
  const { data: pengguna, error: errorPengguna } = ids.length
    ? await supabase.from("pengguna").select("id").in("id", ids)
    : { data: [], error: null };
  if (errorPengguna) throw errorPengguna;
  const penggunaId = new Set((pengguna ?? []).map((row) => row.id));
  return {
    hasil: hasilPaginasi(
      (baris ?? []).map((row) => ({
        ...row,
        pfp_url: urlBerkasPublik(supabase, "profile-photos", row.pfp_url),
        asal: penggunaId.has(row.id) ? "promosi" as const : "undangan" as const,
      })),
      total,
      p,
      KONFIG_STAF,
    ),
    hitung: {},
    totalSemua: totalSemua ?? 0,
  };
}
