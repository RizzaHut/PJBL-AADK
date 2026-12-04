import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

const ALLOWED_TARGET_TYPES = new Set([
  "postingan_forum",
  "komentar_forum",
  "komentar_tutorial",
  "tutorial",
]);

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Format payload laporan tidak valid.",
      },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Format payload laporan tidak valid." }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;
  const targetId = typeof payload.target_id === "string" ? payload.target_id : "";
  const targetType = typeof payload.target_type === "string" ? payload.target_type : "";
  const alasan = typeof payload.alasan === "string" ? payload.alasan.trim() : "";
  if (!targetId || !targetType || !alasan) {
    return NextResponse.json(
      { error: "Field target_id, target_type, dan alasan wajib diisi." },
      { status: 400 },
    );
  }
  if (!ALLOWED_TARGET_TYPES.has(targetType)) {
    return NextResponse.json({ error: "Jenis target laporan tidak valid." }, { status: 400 });
  }
  if (alasan.length > 500) {
    return NextResponse.json({ error: "Alasan maksimal 500 karakter." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return NextResponse.json({ error: "Login diperlukan untuk melaporkan konten." }, { status: 401 });
  }
  const { data, error } = await supabase.rpc("buat_laporan", {
    p_target: targetType as Database["public"]["Enums"]["target_laporan"],
    p_target_id: targetId,
    p_alasan: alasan,
  });
  if (error) {
    return NextResponse.json({ error: "Laporan tidak dapat dikirim." }, { status: 400 });
  }
  return NextResponse.json(
    { message: "Laporan berhasil dikirim ke moderator.", data: { id: data } },
    { status: 201 },
  );
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("laporan")
    .select("id, target_type, target_id, alasan, status, dibuat_pada")
    .order("dibuat_pada", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
