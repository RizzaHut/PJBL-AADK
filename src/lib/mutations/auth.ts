"use server";

import { createClient } from "@/lib/supabase/server";

export type RegisterInput = {
  username: string;
  email: string;
  password: string;
  jenisKelamin: "laki_laki" | "perempuan";
  tanggalLahir?: string;
};

type RegisterFailure =
  | "invalid_input"
  | "username_taken"
  | "email_taken"
  | "email_confirmation_required"
  | "registration_failed";

export async function signUp(input: RegisterInput) {
  const username =
    typeof input?.username === "string" ? input.username.trim() : "";
  const email =
    typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input?.password === "string" ? input.password : "";
  const jenisKelamin = input?.jenisKelamin;
  const tanggalLahir =
    typeof input?.tanggalLahir === "string"
      ? input.tanggalLahir.trim()
      : input?.tanggalLahir === undefined
        ? undefined
        : "";

  if (
    !username ||
    !email ||
    !email.includes("@") ||
    password.length < 6 ||
    (jenisKelamin !== "laki_laki" && jenisKelamin !== "perempuan") ||
    (tanggalLahir !== undefined &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalLahir) ||
        Number.isNaN(Date.parse(`${tanggalLahir}T00:00:00.000Z`)) ||
        new Date(`${tanggalLahir}T00:00:00.000Z`)
          .toISOString()
          .slice(0, 10) !== tanggalLahir))
  ) {
    return { success: false as const, reason: "invalid_input" as const };
  }

  const supabase = await createClient();
  const { data: existingUser, error: usernameLookupError } = await supabase
    .from("pengguna")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (usernameLookupError) {
    return {
      success: false as const,
      reason: "registration_failed" as const,
    };
  }

  if (existingUser) {
    return { success: false as const, reason: "username_taken" as const };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        tipe_akun: "pengguna",
        username,
        jenis_kelamin: jenisKelamin,
        ...(tanggalLahir ? { tanggal_lahir: tanggalLahir } : {}),
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    const reason: RegisterFailure = message.includes("username")
      ? "username_taken"
      : message.includes("already registered") ||
          message.includes("already been registered")
        ? "email_taken"
        : "registration_failed";
    return { success: false as const, reason };
  }

  if (!data.user) {
    return {
      success: false as const,
      reason: "registration_failed" as const,
    };
  }

  if (!data.session) {
    return {
      success: false as const,
      reason: "email_confirmation_required" as const,
    };
  }

  let warning: "profile_date_not_saved" | undefined;
  if (tanggalLahir) {
    const { error: profileError } = await supabase
      .from("pengguna")
      .update({ tanggal_lahir: tanggalLahir })
      .eq("id", data.user.id);

    if (profileError) {
      warning = "profile_date_not_saved";
    }
  }

  return {
    success: true as const,
    user: { id: data.user.id },
    warning,
  };
}
