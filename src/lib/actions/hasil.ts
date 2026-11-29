/**
 * Bentuk hasil semua Server Action. Dibuat serializable supaya bisa melewati
 * batas server-klien dan dipakai `useActionState`.
 */
export type ActionResult<T = undefined> =
  | { ok: true; pesan?: string; data?: T }
  | {
      ok: false;
      /** Pesan umum (tampil sebagai toast). */
      pesan: string;
      /** Galat per kolom (tampil inline di bawah input). */
      kolom?: Record<string, string>;
    };

export const sukses = <T = undefined>(pesan?: string, data?: T): ActionResult<T> => ({
  ok: true,
  pesan,
  data,
});

export const gagal = (
  pesan: string,
  kolom?: Record<string, string>,
): ActionResult<never> => ({ ok: false, pesan, kolom });
