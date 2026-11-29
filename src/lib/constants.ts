// Mapping nilai enum database -> label tampilan.
// Konsisten dengan casing di 0001_init.sql (mis. 'Playstation', bukan 'PlayStation').

export const CONSOLE_BRAND_LABELS: Record<string, string> = {
  Nintendo: "Nintendo",
  Playstation: "Playstation",
  Xbox: "Xbox",
};

export const CONSOLE_TYPE_LABELS: Record<string, string> = {
  home_console: "Home Console",
  hybrid_console: "Hybrid Console",
  handheld_console: "Handheld Console",
};

export const TUTORIAL_DIFFICULTY_LABELS: Record<string, string> = {
  mudah: "Mudah",
  sedang: "Sedang",
  sulit: "Sulit",
};

export const TUTORIAL_EST_TIME_LABELS: Record<string, string> = {
  "15_menit": "15 menit",
  "30_menit": "30 menit",
  "1_jam": "1 jam",
  "2_jam": "2 jam",
  lebih_2_jam: "Lebih dari 2 jam",
};

export const LISTING_STATUS_LABELS: Record<string, string> = {
  available: "Tersedia",
  pending: "Menunggu Konfirmasi",
  sold: "Terjual",
  cancelled: "Dibatalkan",
};

// TODO: tambahkan mapping lain sesuai kebutuhan (tag_category, item_category, dst)
