import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import type { Peran, Sesi } from "@/types/domain";
import { alihanDitolak, canAccessRoute } from "./role-guard";

/**
 * Sesi untuk Server Component dan Server Action.
 * Dibungkus React.cache() supaya layout + page + action dalam satu request
 * hanya membaca sesi sekali.
 */
export const getSesi = cache(async (): Promise<Sesi | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();
  if (errorAuth?.name === "AuthSessionMissingError") return null;
  if (errorAuth) throw errorAuth;
  if (!user) return null;

  const [
    { data: staf, error: errorStaf },
    { data: pengguna, error: errorPengguna },
  ] = await Promise.all([
    supabase
      .from("staf")
      .select("id, username, email, peran")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("pengguna")
      .select("id, username, email, peran")
      .eq("id", user.id)
      .maybeSingle(),
  ]);
  if (errorStaf) throw errorStaf;
  if (staf) return { ...staf };
  if (errorPengguna) throw errorPengguna;

  return pengguna ? { ...pengguna } : null;
});

async function keLogin(): Promise<never> {
  const locale = await getLocale();
  return redirect({ href: "/login", locale });
}

export async function requireUser(): Promise<Sesi> {
  const sesi = await getSesi();
  return sesi ?? keLogin();
}

/**
 * Pastikan sesi punya salah satu peran. Dipakai di layout dan di awal Server Action
 * (jangan hanya bergantung pada proxy).
 */
export async function requireRole(...diizinkan: Peran[]): Promise<Sesi> {
  const sesi = await requireUser();
  if (!diizinkan.includes(sesi.peran)) {
    const locale = await getLocale();
    redirect({ href: alihanDitolak("/", sesi.peran), locale });
  }
  return sesi;
}

/** Cek berbasis path, untuk layout yang menjaga banyak sub-route. */
export async function requireRoute(pathname: string): Promise<Sesi> {
  const sesi = await requireUser();
  if (!canAccessRoute(pathname, sesi.peran)) {
    const locale = await getLocale();
    redirect({ href: alihanDitolak(pathname, sesi.peran), locale });
  }
  return sesi;
}
