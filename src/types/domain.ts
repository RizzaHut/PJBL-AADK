/**
 * Tipe domain AADK, ditulis tangan dari SKEMA_DATABASE.md (skema 0001 + 0002).
 * Nama kolom mengikuti database (Bahasa Indonesia, snake_case).
 * Nanti diganti/dilengkapi oleh `supabase gen types typescript` saat fase backend.
 */

export type Peran = "anggota" | "teknisi" | "moderator" | "super_admin";
export type PeranPengguna = "anggota" | "teknisi";
export type PeranStaf = "moderator" | "super_admin";

export type JenisKelamin = "laki_laki" | "perempuan";

export type Merek = "Nintendo" | "Playstation" | "Xbox";
export type TipeKonsol = "home_console" | "hybrid_console" | "handheld_console";

export type StatusPengajuan = "pending" | "approved" | "rejected";
export type StatusLaporan = "pending" | "reviewed" | "dismissed";

export type TargetLaporan =
  | "postingan_forum"
  | "komentar_tutorial"
  | "komentar_forum"
  | "tutorial";

export type TingkatKesulitan = "mudah" | "sedang" | "sulit";

/** Baris `pengguna` seperti yang dikembalikan `profil_saya()` / `daftar_pengguna_staf()`. */
export interface Pengguna {
  id: string;
  username: string;
  email: string;
  jenis_kelamin: JenisKelamin | null;
  pfp_url: string | null;
  tanggal_lahir: string | null;
  peran: PeranPengguna;
  terakhir_aktif_pada: string | null;
  dibuat_pada: string;
}

export interface Staf {
  id: string;
  username: string;
  email: string;
  pfp_url: string | null;
  peran: PeranStaf;
  /** Dari mana akun berasal: diundang lewat email atau dipromosikan dari anggota. */
  asal: "undangan" | "promosi";
  dibuat_pada: string;
}

export interface PengajuanTeknisi {
  id: string;
  pengguna_id: string;
  /** Hasil join ke `pengguna` untuk tampilan. */
  username: string;
  email: string;
  /** Hasil join ke `staf` untuk tampilan. */
  ditinjau_oleh_username: string | null;
  url_bukti: string;
  jenis_bukti: "video" | "foto" | "tautan";
  nama_berkas: string;
  status: StatusPengajuan;
  diajukan_pada: string;
  ditinjau_oleh: string | null;
  ditinjau_pada: string | null;
  alasan_penolakan: string | null;
  cooldown_sampai: string | null;
  /** Jumlah pengajuan sebelumnya (riwayat) dari pemohon yang sama. */
  riwayat_sebelumnya: number;
}

export interface Laporan {
  id: string;
  target_type: TargetLaporan;
  target_id: string;
  status: StatusLaporan;
  pelapor_id: string | null;
  pelapor_username: string | null;
  alasan: string;
  judul_konten: string;
  cuplikan_konten: string;
  konten_dibuat_pada: string;
  terlapor_id: string | null;
  terlapor_username: string | null;
  ditinjau_oleh: string | null;
  ditinjau_oleh_username?: string | null;
  ditinjau_pada: string | null;
  dibuat_pada: string;
}

/** Satu entri antrean moderator: laporan digabung per (target_type, target_id). */
export interface AntreanLaporan {
  kunci: string; // `${target_type}:${target_id}`
  target_type: TargetLaporan;
  target_id: string;
  status: StatusLaporan;
  judul_konten: string;
  cuplikan_konten: string;
  konten_dibuat_pada: string;
  terlapor_id: string | null;
  terlapor_username: string | null;
  jumlah_pelapor: number;
  pelapor: { username: string | null; alasan: string; dibuat_pada: string }[];
  /** Teks ringkas untuk kolom dan pencarian: "sarahwdy +2". */
  pelapor_teks: string;
  /** Label jenis konten untuk kolom dan pencarian. */
  jenis_label: string;
  pertama_dilaporkan_pada: string;
  terakhir_dilaporkan_pada: string;
  ditinjau_oleh_username: string | null;
  ditinjau_pada: string | null;
}

export interface Peringatan {
  id: string;
  pengguna_id: string | null;
  staf_username: string | null;
  penerima_username: string;
  penerima_email: string;
  laporan_id: string | null;
  /** Kunci antrean laporan terkait (`target_type:target_id`) dan label singkatnya. */
  laporan_kunci: string | null;
  laporan_label: string;
  alasan: string;
  jenis_konten: TargetLaporan | null;
  cuplikan_konten: string | null;
  dibuat_pada: string;
}

export interface Konsol {
  id: string;
  nama: string;
  merek: Merek;
  tipe: TipeKonsol;
  deskripsi: string;
  tahun_rilis: number;
  url_gambar_kartu: string | null;
  url_gambar_banner?: string | null;
  jumlah_model: number;
  jumlah_tutorial: number;
}

/** Hasil kolom `peran` untuk akun Supabase yang sedang masuk. */
export interface Sesi {
  id: string;
  username: string;
  email: string;
  peran: Peran;
}

/** Ringkasan akun untuk drawer moderator (hasil agregasi, bukan baris `pengguna` mentah). */
export interface RingkasanPengguna {
  id: string;
  username: string;
  email: string;
  dibuat_pada: string;
  jumlah_post: number;
  jumlah_komentar: number;
  jumlah_peringatan: number;
  jumlah_laporan_ditindak: number;
}

/* ---------- profil Anggota / Teknisi ---------- */

/** Hasil `profil_saya()`. */
export interface ProfilSaya {
  id: string;
  username: string;
  email: string;
  jenis_kelamin: JenisKelamin | null;
  pfp_url: string | null;
  tanggal_lahir: string | null;
  peran: PeranPengguna;
  terakhir_aktif_pada: string;
  dibuat_pada: string;
}

export type JenisBaca = "tutorial" | "postingan_forum";

export interface RiwayatBaca {
  id: string;
  jenis: JenisBaca;
  judul: string;
  /** Merek/konsol untuk tutorial, topik untuk post forum. */
  keterangan: string;
  dibaca_pada: string;
}

export interface PostSaya {
  id: string;
  judul: string;
  topik: string;
  isi: string;
  gambar: string[];
  deskripsi_gambar: string[];
  jumlah_suka: number;
  jumlah_komentar: number;
  dibuat_pada: string;
}

export interface PostDisukai {
  id: string;
  judul: string;
  penulis_username: string;
  topik: string;
  jumlah_suka: number;
  disukai_pada: string;
}

export type JenisKomentar = "komentar_tutorial" | "komentar_forum";

export interface KomentarSaya {
  id: string;
  jenis: JenisKomentar;
  isi: string;
  /** Judul tutorial atau post tempat komentar ditulis. */
  terkait: string;
  dibuat_pada: string;
}

export interface PeringatanSaya {
  id: string;
  alasan: string;
  jenis_konten: TargetLaporan | null;
  cuplikan_konten: string | null;
  dibuat_pada: string;
}

export interface PengajuanSaya {
  id: string;
  status: StatusPengajuan;
  diajukan_pada: string;
  jenis_bukti: "video" | "foto" | "tautan";
  nama_berkas: string;
  ditinjau_pada: string | null;
  alasan_penolakan: string | null;
  cooldown_sampai: string | null;
}

export type KeadaanPengajuan = "teknisi" | "baru" | "menunggu" | "tunggu" | "bisa";

export type WaktuPengerjaan = "15_menit" | "30_menit" | "1_jam" | "2_jam" | "lebih_2_jam";

export interface LangkahTutorial {
  judul: string;
  teks: string;
  /** Nama berkas foto langkah; kosong bila tanpa foto. */
  foto: string;
}

export interface TutorialSaya {
  id: string;
  judul: string;
  konsol: string;
  tingkat: TingkatKesulitan;
  waktu: WaktuPengerjaan;
  pembaca: number;
  jumlah_komentar: number;
  dibuat_pada: string;
  alat: string[];
  peringatan: string;
  langkah: LangkahTutorial[];
}

/* ---------- dashboard Admin ---------- */

export interface ModelKonsol {
  id: string;
  konsol_id: string;
  nama: string;
  kode: string;
  tahun_rilis: number;
  warna: string[];
  konektivitas: string[];
  performa: string;
  media_penyimpanan: string;
  url_banner: string | null;
}

