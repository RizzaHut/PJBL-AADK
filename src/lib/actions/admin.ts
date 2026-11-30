"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { ATURAN_FOTO_KARTU, galatBerkas, galatEmail, galatNamaWajib, galatTahunRilis, galatUsername } from "@/lib/validasi";
import {
  hapusBerkasMilik,
  pathDariUrlPublik,
  unggahBerkas,
} from "@/lib/supabase/storage";
import type { BucketSupabase } from "@/lib/supabase/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { gagal, sukses, type ActionResult } from "./hasil";
import type { KeadaanForm } from "./profil";
import type { Merek, PeranPengguna, TipeKonsol } from "@/types/domain";

function segarkan(...jalur: string[]) {
  revalidatePath("/[locale]/admin", "layout");
  for (const path of jalur) revalidatePath(path, "page");
}

function teks(data: FormData, kunci: string) {
  return String(data.get(kunci) ?? "").trim();
}

function berkas(v: FormDataEntryValue | null): File | null {
  return v instanceof File && v.size > 0 ? v : null;
}

async function hapusPathPunyaku(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bucket: "listing-photos",
  pemilik: string,
  paths: string[],
) {
  const milik = paths
    .map((path) => pathDariUrlPublik(bucket, path))
    .filter((path) => path.startsWith(`${pemilik}/`));
  await hapusBerkasMilik(supabase, bucket, pemilik, milik);
}

async function hapusGambarKonsol(
  supabase: Awaited<ReturnType<typeof createClient>>,
  gambar: (string | null | undefined)[],
) {
  const paths = [...new Set(
    gambar
      .filter((path): path is string => Boolean(path))
      .map((path) => pathDariUrlPublik("listing-photos", path))
      .filter((path) => !/^https?:\/\//i.test(path)),
  )];
  if (!paths.length) return;
  const { error } = await supabase.storage.from("listing-photos").remove(paths);
  if (error) throw error;
}

const MEREK: Merek[] = ["Nintendo", "Playstation", "Xbox"];
const TIPE: TipeKonsol[] = ["home_console", "hybrid_console", "handheld_console"];

export async function simpanKonsol(_sebelumnya: KeadaanForm<{ id: string }>, data: FormData): Promise<ActionResult<{ id: string }>> {
  const sesi = await requireRole("super_admin");
  const supabase = await createClient();
  const id = teks(data, "id");
  const merek = teks(data, "merek") as Merek;
  const tipe = teks(data, "tipe") as TipeKonsol;
  const nama = teks(data, "nama");
  const deskripsi = teks(data, "deskripsi");
  const tahun = teks(data, "tahun");
  const foto = berkas(data.get("foto"));
  const banner = berkas(data.get("banner"));
  const hapusFoto = data.get("hapus_foto") === "true";
  const hapusBanner = data.get("hapus_banner") === "true";
  const kolom: Record<string, string> = {};
  if (!MEREK.includes(merek)) kolom.merek = "Pilih merek.";
  if (!TIPE.includes(tipe)) kolom.tipe = "Pilih tipe.";
  const errorNama = galatNamaWajib(nama, "Nama konsol wajib diisi.");
  if (errorNama) kolom.nama = errorNama;
  if (deskripsi.length > 1000) kolom.deskripsi = "Maksimal 1000 karakter.";
  const errorTahun = galatTahunRilis(tahun);
  if (errorTahun) kolom.tahun = errorTahun;
  if (foto) {
    const errorFoto = galatBerkas(foto, ATURAN_FOTO_KARTU);
    if (errorFoto) kolom.foto = errorFoto;
  }
  if (banner) {
    const errorBanner = galatBerkas(banner, ATURAN_FOTO_KARTU);
    if (errorBanner) kolom.banner = errorBanner;
  }
  if (Object.keys(kolom).length) return gagal("Periksa kolom yang ditandai.", kolom);

  const { data: duplikat, error: errorDuplikat } = await supabase
    .from("konsol")
    .select("id")
    .ilike("nama", nama)
    .neq("id", id || "00000000-0000-0000-0000-000000000000")
    .maybeSingle();
  if (errorDuplikat) return gagal("Nama konsol tidak dapat diperiksa.");
  if (duplikat) return gagal("Nama konsol sudah ada.", { nama: "Nama konsol sudah ada." });
  const { data: lama, error: errorLama } = id
    ? await supabase.from("konsol").select("url_gambar_kartu,url_gambar_banner").eq("id", id).maybeSingle()
    : { data: null, error: null };
  if (errorLama) return gagal("Konsol tidak dapat dimuat.");
  if (id && !lama) return gagal("Konsol tidak ditemukan.");

  let pathFoto: string | null = null;
  let pathBanner: string | null = null;
  try {
    if (foto) pathFoto = await unggahBerkas(supabase, "listing-photos", sesi.id, foto);
    if (banner) pathBanner = await unggahBerkas(supabase, "listing-photos", sesi.id, banner);
  } catch {
    await hapusPathPunyaku(
      supabase,
      "listing-photos",
      sesi.id,
      [pathFoto, pathBanner].filter((path): path is string => Boolean(path)),
    );
    return gagal("Gambar konsol tidak dapat diunggah.");
  }
  const values = {
    nama,
    merek,
    tipe,
    deskripsi: deskripsi || null,
    tahun_rilis: Number(tahun),
    ...(pathFoto ? { url_gambar_kartu: pathFoto } : hapusFoto ? { url_gambar_kartu: null } : {}),
    ...(pathBanner ? { url_gambar_banner: pathBanner } : hapusBanner ? { url_gambar_banner: null } : {}),
  };
  const hasil = id
    ? await supabase.from("konsol").update(values).eq("id", id).select("id").maybeSingle()
    : await supabase.from("konsol").insert(values).select("id").single();
  if (hasil.error || !hasil.data) {
    await hapusPathPunyaku(
      supabase,
      "listing-photos",
      sesi.id,
      [pathFoto, pathBanner].filter((path): path is string => Boolean(path)),
    );
    return gagal("Konsol tidak dapat disimpan.");
  }
  await hapusGambarKonsol(supabase, [
    ...(pathFoto || hapusFoto ? [lama?.url_gambar_kartu] : []),
    ...(pathBanner || hapusBanner ? [lama?.url_gambar_banner] : []),
  ]);
  segarkan("/[locale]/consoles");
  return sukses(id ? "Konsol diperbarui." : "Konsol ditambahkan.", { id: hasil.data.id });
}

export async function hapusKonsol(id: string): Promise<ActionResult> {
  await requireRole("super_admin");
  const supabase = await createClient();
  const { data: konsol, error: errorKonsol } = await supabase
    .from("konsol")
    .select("url_gambar_kartu,url_gambar_banner")
    .eq("id", id)
    .maybeSingle();
  if (errorKonsol) return gagal("Konsol tidak dapat dimuat.");
  if (!konsol) return gagal("Konsol tidak ditemukan.");
  const { data: models, error: errorModels } = await supabase
    .from("model_konsol")
    .select("url_gambar_banner")
    .eq("konsol_id", id);
  if (errorModels) return gagal("Gambar model konsol tidak dapat dimuat.");
  const { error } = await supabase.from("konsol").delete().eq("id", id);
  if (error) return gagal("Konsol tidak dapat dihapus. Hapus atau pindahkan tutorial terkait terlebih dahulu.");
  await hapusGambarKonsol(supabase, [
    konsol.url_gambar_kartu,
    konsol.url_gambar_banner,
    ...(models ?? []).map((model) => model.url_gambar_banner),
  ]);
  segarkan("/[locale]/consoles");
  return sukses("Konsol dihapus.");
}

export async function simpanModel(_sebelumnya: KeadaanForm<{ id: string }>, data: FormData): Promise<ActionResult<{ id: string }>> {
  const sesi = await requireRole("super_admin");
  const supabase = await createClient();
  const id = teks(data, "id");
  const konsolId = teks(data, "konsol_id");
  const nama = teks(data, "nama");
  const tahun = teks(data, "tahun");
  const kode = teks(data, "kode");
  const banner = berkas(data.get("banner"));
  const hapusBanner = data.get("hapus_banner") === "true";
  const warna = data.getAll("warna").map(String).map((value) => value.trim()).filter(Boolean);
  const konektivitas = data.getAll("konektivitas").map(String).map((value) => value.trim()).filter(Boolean);
  const kolom: Record<string, string> = {};
  const errorNama = galatNamaWajib(nama, "Nama model wajib diisi.");
  const errorTahun = galatTahunRilis(tahun);
  if (errorNama) kolom.nama = errorNama;
  if (errorTahun) kolom.tahun = errorTahun;
  if (kode.length > 40) kolom.kode = "Maksimal 40 karakter.";
  if (banner) {
    const errorBanner = galatBerkas(banner, ATURAN_FOTO_KARTU);
    if (errorBanner) kolom.banner = errorBanner;
  }
  if (Object.keys(kolom).length) return gagal("Periksa kolom yang ditandai.", kolom);

  const { data: konsol, error: errorKonsol } = await supabase.from("konsol").select("id").eq("id", konsolId).maybeSingle();
  if (errorKonsol) return gagal("Konsol tidak dapat dimuat.");
  if (!konsol) return gagal("Konsol tidak ditemukan.");
  const { data: lama, error: errorLama } = id
    ? await supabase.from("model_konsol").select("url_gambar_banner").eq("id", id).eq("konsol_id", konsolId).maybeSingle()
    : { data: null, error: null };
  if (errorLama) return gagal("Model tidak dapat dimuat.");
  if (id && !lama) return gagal("Model tidak ditemukan.");
  let pathBanner: string | null = null;
  if (banner) {
    try {
      pathBanner = await unggahBerkas(supabase, "listing-photos", sesi.id, banner);
    } catch {
      return gagal("Gambar model tidak dapat diunggah.");
    }
  }
  const values = {
    konsol_id: konsolId,
    nama,
    kode_model: kode || null,
    tahun_rilis: Number(tahun),
    performa: teks(data, "performa") || null,
    media_penyimpanan: teks(data, "media") || null,
    opsi_warna: warna,
    konektivitas,
    ...(pathBanner ? { url_gambar_banner: pathBanner } : hapusBanner ? { url_gambar_banner: null } : {}),
  };
  const hasil = id
    ? await supabase.from("model_konsol").update(values).eq("id", id).eq("konsol_id", konsolId).select("id").maybeSingle()
    : await supabase.from("model_konsol").insert(values).select("id").single();
  if (hasil.error || !hasil.data) {
    if (pathBanner) await hapusPathPunyaku(supabase, "listing-photos", sesi.id, [pathBanner]);
    return gagal("Model tidak dapat disimpan.");
  }
  if (pathBanner || hapusBanner) {
    await hapusGambarKonsol(supabase, [lama?.url_gambar_banner]);
  }
  segarkan("/[locale]/consoles");
  return sukses(id ? "Model diperbarui." : "Model ditambahkan.", { id: hasil.data.id });
}

export async function hapusModel(id: string): Promise<ActionResult> {
  await requireRole("super_admin");
  const supabase = await createClient();
  const { data: model, error: errorModel } = await supabase.from("model_konsol").select("url_gambar_banner").eq("id", id).maybeSingle();
  if (errorModel) return gagal("Model tidak dapat dimuat.");
  if (!model) return gagal("Model tidak ditemukan.");
  const { error } = await supabase.from("model_konsol").delete().eq("id", id);
  if (error) return gagal("Model tidak dapat dihapus.");
  if (model.url_gambar_banner) {
    await hapusGambarKonsol(supabase, [model.url_gambar_banner]);
  }
  segarkan("/[locale]/consoles");
  return sukses("Model dihapus.");
}

export async function ubahPeranUser(id: string, peran: PeranPengguna): Promise<ActionResult> {
  await requireRole("super_admin");
  if (peran !== "anggota" && peran !== "teknisi") return gagal("Peran tidak valid.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("ubah_peran_pengguna", { p_id: id, p_peran: peran });
  if (error) return gagal("Peran pengguna tidak dapat diperbarui.");
  revalidatePath("/[locale]/moderator", "layout");
  segarkan();
  return sukses("Peran diperbarui.");
}

export async function jadikanModerator(id: string): Promise<ActionResult> {
  await requireRole("super_admin");
  const supabase = await createClient();
  const { data: pengguna, error: errorPengguna } = await supabase
    .from("pengguna")
    .select("id,username,email,pfp_url")
    .eq("id", id)
    .maybeSingle();
  if (errorPengguna) return gagal("Pengguna tidak dapat dimuat.");
  if (!pengguna) return gagal("Pengguna tidak ditemukan.");
  const { data: existing, error: errorExisting } = await supabase.from("staf").select("id").eq("id", id).maybeSingle();
  if (errorExisting) return gagal("Status staf tidak dapat diperiksa.");
  if (existing) return gagal("Akun ini sudah menjadi staf.");
  const { error } = await supabase.from("staf").insert({
    id: pengguna.id,
    username: pengguna.username,
    email: pengguna.email,
    pfp_url: pengguna.pfp_url,
    peran: "moderator",
  });
  if (error) return gagal("Akun tidak dapat dijadikan moderator.");
  segarkan();
  return sukses("Akun dijadikan moderator.");
}

export async function hapusUser(id: string): Promise<ActionResult> {
  await requireRole("super_admin");
  const admin = createAdminClient();
  const { data: staf, error: errorStaf } = await admin.from("staf").select("id").eq("id", id).maybeSingle();
  if (errorStaf) return gagal("Status akun tidak dapat diperiksa.");
  if (staf) return gagal("Akun staf tidak dapat dihapus sebagai pengguna.");

  const [
    { data: pengguna, error: errorPengguna },
    { data: pengajuan, error: errorPengajuan },
    { data: tutorial, error: errorTutorial },
    { data: postingan, error: errorPost },
  ] = await Promise.all([
    admin.from("pengguna").select("pfp_url").eq("id", id).maybeSingle(),
    admin.from("pengajuan_teknisi").select("url_bukti").eq("pengguna_id", id),
    admin.from("tutorial").select("id").eq("penulis_id", id),
    admin.from("postingan_forum").select("gambar").eq("penulis_id", id),
  ]);
  if (errorPengguna || errorPengajuan || errorTutorial || errorPost) {
    return gagal("Berkas akun tidak dapat diperiksa.");
  }
  if (!pengguna) return gagal("Pengguna tidak ditemukan.");

  const tutorialIds = (tutorial ?? []).map((item) => item.id);
  const { data: langkah, error: errorLangkah } = tutorialIds.length
    ? await admin.from("langkah_tutorial").select("url_gambar").in("tutorial_id", tutorialIds)
    : { data: [], error: null };
  if (errorLangkah) return gagal("Berkas tutorial tidak dapat diperiksa.");

  const berkasAkun: Record<BucketSupabase, string[]> = {
    "profile-photos": pengguna.pfp_url ? [pengguna.pfp_url] : [],
    "technician-evidence": (pengajuan ?? []).map((item) => item.url_bukti),
    "tutorial-media": (langkah ?? [])
      .map((item) => item.url_gambar)
      .filter((path): path is string => Boolean(path)),
    "listing-photos": (postingan ?? []).flatMap((item) => item.gambar ?? []),
  };
  const berkasMilik = (bucket: BucketSupabase, paths: string[]) =>
    paths.filter((path) => pathDariUrlPublik(bucket, path).startsWith(`${id}/`));
  const berkasMilikAkun: Record<BucketSupabase, string[]> = {
    "profile-photos": berkasMilik("profile-photos", berkasAkun["profile-photos"]),
    "technician-evidence": berkasMilik("technician-evidence", berkasAkun["technician-evidence"]),
    "tutorial-media": berkasMilik("tutorial-media", berkasAkun["tutorial-media"]),
    "listing-photos": berkasMilik("listing-photos", berkasAkun["listing-photos"]),
  };

  const { error: errorHapusAkun } = await admin.auth.admin.deleteUser(id);
  if (errorHapusAkun) return gagal("Akun tidak dapat dihapus.");

  try {
    const buckets: BucketSupabase[] = [
      "profile-photos",
      "technician-evidence",
      "tutorial-media",
      "listing-photos",
    ];
    await Promise.all(buckets.map((bucket) => hapusBerkasMilik(admin, bucket, id, berkasMilikAkun[bucket])));
  } catch (error) {
    console.error("Berkas akun gagal dibersihkan:", error);
    segarkan();
    return gagal("Akun dihapus, tetapi berkas media tidak dapat dibersihkan.");
  }
  segarkan();
  return sukses("Akun dihapus.");
}

export async function undangModerator(_sebelumnya: KeadaanForm, data: FormData): Promise<ActionResult> {
  await requireRole("super_admin");
  const username = teks(data, "username");
  const email = teks(data, "email");
  const kolom: Record<string, string> = {};
  const errorUsername = galatUsername(username);
  const errorEmail = galatEmail(email);
  if (errorUsername) kolom.username = errorUsername;
  if (errorEmail) kolom.email = errorEmail;
  if (Object.keys(kolom).length) return gagal("Periksa kolom yang ditandai.", kolom);

  const admin = createAdminClient();
  const [{ data: pengguna, error: errorPengguna }, { data: staf, error: errorStaf }] =
    await Promise.all([
      admin.from("pengguna").select("username,email"),
      admin.from("staf").select("username,email"),
    ]);
  if (errorPengguna || errorStaf) return gagal("Akun terdaftar tidak dapat diperiksa.");
  const accounts = [...(pengguna ?? []), ...(staf ?? [])];
  if (accounts.some((item) => item.username.toLowerCase() === username.toLowerCase())) {
    return gagal("Username sudah dipakai.", { username: "Username sudah dipakai." });
  }
  if (accounts.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
    return gagal("Email sudah terdaftar.", { email: "Email sudah terdaftar." });
  }
  const { data: invited, error: errorInvite } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { username, tipe_akun: "staf" },
  });
  if (errorInvite) return gagal("Undangan tidak dapat dikirim.");
  if (!invited.user) return gagal("Undangan tidak menghasilkan akun.");
  const { error: errorInsert } = await admin.from("staf").insert({
    id: invited.user.id,
    username,
    email,
    peran: "moderator",
  });
  if (errorInsert) {
    const { error: errorCleanup } = await admin.auth.admin.deleteUser(invited.user.id);
    if (errorCleanup) throw new AggregateError([errorInsert, errorCleanup], "Undangan moderator gagal dibersihkan.");
    return gagal("Undangan tidak dapat disimpan sebagai staf.");
  }
  segarkan();
  return sukses(`Undangan dikirim ke ${email}.`);
}

export async function cabutModerator(id: string): Promise<ActionResult> {
  await requireRole("super_admin");
  const supabase = await createClient();
  const { data: hasil, error } = await supabase.rpc("cabut_moderator", { p_id: id });
  if (error) return gagal("Akun moderator tidak dapat dicabut.");
  if (hasil === "undangan") {
    const admin = createAdminClient();
    const { error: errorHapusAuth } = await admin.auth.admin.deleteUser(id);
    if (errorHapusAuth) return gagal("Akun undangan tidak dapat dihapus.");
  } else if (hasil !== "promosi") {
    return gagal("Akun moderator tidak ditemukan.");
  }
  segarkan();
  return sukses(hasil === "promosi" ? "Moderator dikembalikan menjadi anggota." : "Akun moderator undangan dihapus.");
}
