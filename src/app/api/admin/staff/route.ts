import { NextRequest, NextResponse } from "next/server";
import { galatEmail, galatUsername } from "@/lib/validasi";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type CreateStaffBody = {
  username?: unknown;
  email?: unknown;
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user: currentUser },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) {
    return NextResponse.json({ error: "Sesi tidak dapat diverifikasi." }, { status: 401 });
  }
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: currentStaff, error: staffError } = await supabase
    .from("staf")
    .select("peran")
    .eq("id", currentUser.id)
    .maybeSingle();
  if (staffError) {
    return NextResponse.json({ error: "Akses staf tidak dapat diperiksa." }, { status: 500 });
  }
  if (currentStaff?.peran !== "super_admin") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  let body: CreateStaffBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }
    body = parsed as CreateStaffBody;
  } catch {
    return NextResponse.json({ error: "Format payload tidak valid." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const errorUsername = galatUsername(username);
  const errorEmail = galatEmail(email);
  if (errorUsername || errorEmail) {
    return NextResponse.json(
      { error: "Username atau email tidak valid.", fields: { username: errorUsername, email: errorEmail } },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { tipe_akun: "staf", username },
  });
  if (inviteError || !invited.user) {
    return NextResponse.json({ error: "Undangan moderator tidak dapat dibuat." }, { status: 409 });
  }

  const { data, error: staffRowError } = await admin
    .from("staf")
    .insert({
      id: invited.user.id,
      username,
      email,
      peran: "moderator",
    })
    .select("id, username, email, peran")
    .single();
  if (staffRowError || !data) {
    const { error: cleanupError } = await admin.auth.admin.deleteUser(invited.user.id);
    if (cleanupError) {
      console.error("Undangan staf gagal dibersihkan:", staffRowError, cleanupError);
      return NextResponse.json({ error: "Undangan gagal disimpan dan akun sementara gagal dibersihkan." }, { status: 500 });
    }
    return NextResponse.json(
      { error: staffRowError?.code === "23505" ? "Username sudah dipakai." : "Undangan moderator tidak dapat disimpan." },
      { status: staffRowError?.code === "23505" ? 409 : 500 },
    );
  }

  return NextResponse.json({ data }, { status: 201 });
}
