import "server-only";

import type { ForumPostCardProps } from "@/components/forum/ForumPostCard";
import type { ConsoleDetail, ConsoleModelDetail, ConsoleTutorialDetail } from "@/lib/console-data";
import type { ForumComment, ForumPostDetail } from "@/lib/forum-data";
import type { TutorialCommentDetail, TutorialDetail } from "@/lib/tutorial-data";
import { createClient } from "@/lib/supabase/server";
import { urlBerkasPublik } from "@/lib/supabase/storage";
import type { Database } from "@/types/database";

const PER_PAGE = 8;
const TUTORIAL_COMMENTS_PER_PAGE = 20;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Brand = Database["public"]["Enums"]["merek_konsol"];
type ConsoleType = Database["public"]["Enums"]["tipe_konsol"];
type Topic = Database["public"]["Enums"]["tag_topik"];

export interface ConsoleCatalogItem {
  id: string;
  name: string;
  brand: Brand;
  type: ConsoleType;
  year: number;
  imageUrl: string | null;
}

export interface ConsoleCatalogFilters {
  query: string;
  brands: Brand[];
  types: ConsoleType[];
  minYear: number;
  maxYear: number;
  page: number;
}

export interface ConsoleCatalogResult {
  consoles: ConsoleCatalogItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ForumListResult {
  posts: ForumPostCardProps[];
  total: number;
}

function assertNoError(error: { message: string } | null, operation: string): void {
  if (error) throw new Error(`${operation}: ${error.message}`);
}

function localeTag(locale: string): string {
  return locale === "id" ? "id-ID" : "en-US";
}

function formatDate(value: string, locale: string, withTime = true): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(localeTag(locale), {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" as const } : {}),
  }).format(date);
}

function splitParagraphs(value: string | null): string[] {
  return (value ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function publicImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bucket: "listing-photos" | "profile-photos" | "tutorial-media",
  path: string | null,
): string | null {
  return urlBerkasPublik(supabase, bucket, path);
}

export async function getConsoleCatalog(
  filters: ConsoleCatalogFilters,
): Promise<ConsoleCatalogResult> {
  const supabase = await createClient();
  const minYear = Math.max(1970, Math.min(2026, filters.minYear));
  const maxYear = Math.max(minYear, Math.min(2026, filters.maxYear));
  const makeQuery = () => {
    let query = supabase
      .from("konsol_dengan_jumlah")
      .select("id,nama,merek,tipe,tahun_rilis,url_gambar_kartu", { count: "exact" });
    if (filters.query.trim()) query = query.ilike("nama", `%${filters.query.trim().slice(0, 100)}%`);
    if (filters.brands.length) query = query.in("merek", filters.brands);
    if (filters.types.length) query = query.in("tipe", filters.types);
    return query.gte("tahun_rilis", minYear).lte("tahun_rilis", maxYear);
  };

  const requestedPage = Math.max(1, Math.floor(filters.page) || 1);
  let page = requestedPage;
  let result = await makeQuery()
    .order("nama", { ascending: true })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  assertNoError(result.error, "Daftar konsol gagal dimuat");

  const total = result.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (page > totalPages) {
    page = totalPages;
    result = await makeQuery()
      .order("nama", { ascending: true })
      .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
    assertNoError(result.error, "Daftar konsol gagal dimuat");
  }

  return {
    consoles: (result.data ?? []).map((row) => ({
      id: row.id,
      name: row.nama,
      brand: row.merek,
      type: row.tipe,
      year: row.tahun_rilis,
      imageUrl: publicImage(supabase, "listing-photos", row.url_gambar_kartu),
    })),
    total,
    page,
    totalPages,
  };
}

export async function getConsoleDetailById(id: string): Promise<ConsoleDetail | null> {
  if (!UUID_PATTERN.test(id)) return null;
  const supabase = await createClient();
  const { data: consoleRow, error: consoleError } = await supabase
    .from("konsol")
    .select("id,nama,merek,tipe,tahun_rilis,deskripsi,url_gambar_banner")
    .eq("id", id)
    .maybeSingle();
  assertNoError(consoleError, "Detail konsol gagal dimuat");
  if (!consoleRow) return null;

  const [modelsResult, tutorialsResult] = await Promise.all([
    supabase
      .from("model_konsol")
      .select("id,nama,kode_model,tahun_rilis,url_gambar_banner,opsi_warna,konektivitas,performa,media_penyimpanan")
      .eq("konsol_id", id)
      .order("urutan", { ascending: true })
      .order("nama", { ascending: true }),
    supabase
      .from("tutorial")
      .select("id,judul,penulis_id,tingkat_kesulitan,estimasi_waktu")
      .eq("konsol_id", id)
      .order("dibuat_pada", { ascending: false }),
  ]);
  assertNoError(modelsResult.error, "Model konsol gagal dimuat");
  assertNoError(tutorialsResult.error, "Tutorial konsol gagal dimuat");

  const tutorialRows = tutorialsResult.data ?? [];
  const authorIds = [...new Set(tutorialRows.map((tutorial) => tutorial.penulis_id))];
  const authorsResult = authorIds.length
    ? await supabase.from("pengguna").select("id,username").in("id", authorIds)
    : { data: [], error: null };
  const { data: authors, error: authorsError } = authorsResult;
  assertNoError(authorsError, "Nama penulis tutorial gagal dimuat");
  const authorNames = new Map((authors ?? []).map((author) => [author.id, author.username]));

  const models: ConsoleModelDetail[] = (modelsResult.data ?? []).map((model) => ({
    id: model.id,
    name: model.nama,
    modelId: model.kode_model,
    releaseYear: model.tahun_rilis,
    imageUrl: publicImage(supabase, "listing-photos", model.url_gambar_banner),
    colorOptions: model.opsi_warna ?? [],
    connectivity: model.konektivitas ?? [],
    performance: model.performa ? [model.performa] : [],
    storageMedia: model.media_penyimpanan ? [model.media_penyimpanan] : [],
  }));
  const tutorials: ConsoleTutorialDetail[] = tutorialRows.map((tutorial) => ({
    id: tutorial.id,
    title: tutorial.judul,
    authorName: authorNames.get(tutorial.penulis_id) ?? "Pengguna",
    difficulty: tutorial.tingkat_kesulitan,
    estimatedTime: tutorial.estimasi_waktu,
  }));

  return {
    id: consoleRow.id,
    name: consoleRow.nama,
    brand: consoleRow.merek,
    type: consoleRow.tipe,
    releaseYear: consoleRow.tahun_rilis,
    heroImage: publicImage(supabase, "listing-photos", consoleRow.url_gambar_banner),
    description: splitParagraphs(consoleRow.deskripsi),
    models,
    tutorials,
  };
}

interface ForumRow {
  id: string;
  judul: string;
  isi: string;
  gambar: string[];
  deskripsi_gambar: string[];
  topik: Topic;
  dibuat_pada: string;
  penulis_id: string;
  penulis_nama: string;
  penulis_foto: string | null;
  jumlah_suka: number;
  jumlah_komentar: number;
  jumlah_pembaca: number;
  disukai_oleh_saya: boolean;
  total_count: number;
}

function mapForumRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  row: ForumRow,
  locale: string,
): ForumPostCardProps {
  const plainExcerpt = row.isi.trim().replace(/\s+/g, " ");
  return {
    id: row.id,
    title: row.judul,
    excerpt: plainExcerpt.length > 180 ? `${plainExcerpt.slice(0, 177)}...` : plainExcerpt,
    tags: [row.topik],
    topic: row.topik,
    authorName: row.penulis_nama,
    authorAvatar: publicImage(supabase, "profile-photos", row.penulis_foto) ?? undefined,
    likes: row.jumlah_suka,
    comments: row.jumlah_komentar,
    readers: row.jumlah_pembaca,
    createdAt: formatDate(row.dibuat_pada, locale),
    thumbnail: publicImage(supabase, "listing-photos", row.gambar[0] ?? null),
  };
}

export async function getForumPosts(
  options: {
    query: string;
    topic: string | null;
    sort: string;
    page: number;
    limit?: number;
    onlyWithImages?: boolean;
  },
  locale: string,
): Promise<ForumListResult> {
  const supabase = await createClient();
  const limit = Math.max(1, Math.min(50, options.limit ?? 6));
  const requestedPage = Math.max(1, Math.floor(options.page) || 1);
  const sort = ["popular", "comments", "readers"].includes(options.sort)
    ? options.sort
    : "latest";
  const { data, error } = await supabase.rpc("daftar_postingan_forum", {
    p_post_ids: null,
    p_q: options.query.trim().slice(0, 100) || null,
    p_topik: options.topic,
    p_urut: sort,
    p_limit: limit,
    p_offset: (requestedPage - 1) * limit,
    p_hanya_gambar: options.onlyWithImages ?? false,
  });
  assertNoError(error, "Daftar post forum gagal dimuat");
  const rows = data ?? [];
  const total = rows[0]?.total_count ?? 0;
  let totalForPage = total;

  if (rows.length === 0 && requestedPage > 1) {
    const countResult = await supabase.rpc("daftar_postingan_forum", {
      p_post_ids: null,
      p_q: options.query.trim().slice(0, 100) || null,
      p_topik: options.topic,
      p_urut: sort,
      p_limit: 1,
      p_offset: 0,
      p_hanya_gambar: options.onlyWithImages ?? false,
    });
    assertNoError(countResult.error, "Jumlah post forum gagal dimuat");
    totalForPage = countResult.data?.[0]?.total_count ?? 0;
  }
  const totalPages = Math.max(1, Math.ceil(totalForPage / limit));
  if (requestedPage > totalPages && totalForPage > 0) {
    return getForumPosts(
      { ...options, page: totalPages, limit },
      locale,
    );
  }

  return {
    posts: rows.map((row) => mapForumRow(supabase, row, locale)),
    total: totalForPage,
  };
}

export async function getTrendingForumPosts(locale: string): Promise<ForumPostCardProps[]> {
  const result = await getForumPosts(
    {
      query: "",
      topic: null,
      sort: "popular",
      page: 1,
      limit: 4,
      onlyWithImages: true,
    },
    locale,
  );
  return result.posts;
}

export async function getUserAvatar(userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pengguna")
    .select("pfp_url")
    .eq("id", userId)
    .maybeSingle();
  assertNoError(error, "Foto profil pengguna gagal dimuat");
  return publicImage(supabase, "profile-photos", data?.pfp_url ?? null);
}

export async function getForumPostDetail(
  postId: string,
  locale: string,
  requestedCommentPage = 1,
): Promise<ForumPostDetail | null> {
  if (!UUID_PATTERN.test(postId)) return null;
  const supabase = await createClient();
  const { data: postRows, error: postError } = await supabase.rpc("daftar_postingan_forum", {
    p_post_ids: [postId],
    p_q: null,
    p_topik: null,
    p_urut: "latest",
    p_limit: 1,
    p_offset: 0,
  });
  assertNoError(postError, "Detail post forum gagal dimuat");
  const row = postRows?.[0] ?? null;
  if (!row) return null;

  const commentsPerPage = 20;
  const safeRequestedPage = Number.isSafeInteger(requestedCommentPage)
    ? Math.max(1, requestedCommentPage)
    : 1;
  const queryComments = (page: number) =>
    supabase
      .from("komentar_forum")
      .select("id,penulis_id,isi,dibuat_pada", { count: "exact" })
      .eq("postingan_id", postId)
      .order("dibuat_pada", { ascending: false })
      .order("id", { ascending: false })
      .range((page - 1) * commentsPerPage, page * commentsPerPage - 1);
  const initialComments = await queryComments(safeRequestedPage);
  assertNoError(initialComments.error, "Komentar forum gagal dimuat");
  const commentCount = initialComments.count ?? 0;
  const commentPageCount = Math.max(1, Math.ceil(commentCount / commentsPerPage));
  const commentPage = Math.min(safeRequestedPage, commentPageCount);
  const commentsResult =
    commentPage === safeRequestedPage
      ? initialComments
      : await queryComments(commentPage);
  assertNoError(commentsResult.error, "Komentar forum gagal dimuat");
  const comments = commentsResult.data ?? [];
  const authorIds = [...new Set(comments.map((comment) => comment.penulis_id))];
  const authorsResult = authorIds.length
    ? await supabase.from("pengguna").select("id,username,pfp_url").in("id", authorIds)
    : { data: [], error: null };
  const { data: authors, error: authorsError } = authorsResult;
  assertNoError(authorsError, "Nama penulis komentar gagal dimuat");
  const authorsById = new Map((authors ?? []).map((author) => [author.id, author]));
  const commentsData: ForumComment[] = comments.map((comment) => {
    const author = authorsById.get(comment.penulis_id);
    return {
      id: comment.id,
      authorName: author?.username ?? "Pengguna",
      authorAvatar: publicImage(supabase, "profile-photos", author?.pfp_url ?? null) ?? undefined,
      createdAt: formatDate(comment.dibuat_pada, locale),
      content: comment.isi,
    };
  }).reverse();

  return {
    ...mapForumRow(supabase, row, locale),
    content: splitParagraphs(row.isi),
    contentImages: row.gambar.flatMap((path, index) => {
      const src = publicImage(supabase, "listing-photos", path);
      if (!src) return [];
      return [{
        src,
        alt: row.deskripsi_gambar.length === row.gambar.length
          ? row.deskripsi_gambar[index] ?? ""
          : `${row.judul} — ${locale === "id" ? "gambar" : "image"} ${index + 1}`,
      }];
    }),
    commentsData,
    commentPage,
    commentPageCount,
    commentCount,
    isLiked: row.disukai_oleh_saya,
  };
}

export async function getForumPostTitle(postId: string): Promise<string | null> {
  if (!UUID_PATTERN.test(postId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("daftar_postingan_forum", {
    p_post_ids: [postId],
    p_q: null,
    p_topik: null,
    p_urut: "latest",
    p_limit: 1,
    p_offset: 0,
  });
  assertNoError(error, "Judul post forum gagal dimuat");
  return data?.[0]?.judul ?? null;
}

export async function getTutorialDetailById(
  consoleId: string,
  tutorialId: string,
  locale: string,
  requestedCommentPage = 1,
): Promise<TutorialDetail | null> {
  if (!UUID_PATTERN.test(consoleId) || !UUID_PATTERN.test(tutorialId)) return null;
  const supabase = await createClient();
  const { data: tutorial, error: tutorialError } = await supabase
    .from("tutorial")
    .select("id,konsol_id,penulis_id,judul,tingkat_kesulitan,estimasi_waktu,item,konten_peringatan,dibuat_pada")
    .eq("id", tutorialId)
    .eq("konsol_id", consoleId)
    .maybeSingle();
  assertNoError(tutorialError, "Tutorial gagal dimuat");
  if (!tutorial) return null;

  const commentPageRequested = Math.max(1, Math.floor(requestedCommentPage) || 1);
  const queryComments = (page: number) =>
    supabase
      .from("komentar_tutorial")
      .select("id,penulis_id,isi,dibuat_pada", { count: "exact" })
      .eq("tutorial_id", tutorialId)
      .order("dibuat_pada", { ascending: false })
      .order("id", { ascending: false })
      .range(
        (page - 1) * TUTORIAL_COMMENTS_PER_PAGE,
        page * TUTORIAL_COMMENTS_PER_PAGE - 1,
      );
  const [consoleResult, authorResult, stepsResult, initialCommentsResult] = await Promise.all([
    supabase.from("konsol").select("nama").eq("id", tutorial.konsol_id).single(),
    supabase.from("pengguna").select("username").eq("id", tutorial.penulis_id).maybeSingle(),
    supabase
      .from("langkah_tutorial")
      .select("id,nomor_langkah,judul,deskripsi,url_gambar")
      .eq("tutorial_id", tutorialId)
      .order("nomor_langkah", { ascending: true }),
    queryComments(commentPageRequested),
  ]);
  assertNoError(consoleResult.error, "Konsol tutorial gagal dimuat");
  if (!consoleResult.data) throw new Error("Konsol tutorial tidak ditemukan");
  assertNoError(authorResult.error, "Nama teknisi gagal dimuat");
  assertNoError(stepsResult.error, "Langkah tutorial gagal dimuat");
  assertNoError(initialCommentsResult.error, "Komentar tutorial gagal dimuat");
  const commentCount = initialCommentsResult.count ?? 0;
  const commentPageCount = Math.max(
    1,
    Math.ceil(commentCount / TUTORIAL_COMMENTS_PER_PAGE),
  );
  const commentPage = Math.min(commentPageRequested, commentPageCount);
  const commentsResult =
    commentPage === commentPageRequested
      ? initialCommentsResult
      : await queryComments(commentPage);
  assertNoError(commentsResult.error, "Komentar tutorial gagal dimuat");

  const comments = commentsResult.data ?? [];
  const authorIds = [...new Set(comments.map((comment) => comment.penulis_id))];
  const commentAuthorsResult = authorIds.length
    ? await supabase.from("pengguna").select("id,username,pfp_url").in("id", authorIds)
    : { data: [], error: null };
  const { data: commentAuthors, error: commentAuthorsError } = commentAuthorsResult;
  assertNoError(commentAuthorsError, "Nama penulis komentar gagal dimuat");
  const authorsById = new Map((commentAuthors ?? []).map((author) => [author.id, author]));
  const commentDetails: TutorialCommentDetail[] = comments.map((comment) => {
    const author = authorsById.get(comment.penulis_id);
    return {
      id: comment.id,
      authorName: author?.username ?? "Pengguna",
      authorAvatar: publicImage(supabase, "profile-photos", author?.pfp_url ?? null) ?? undefined,
      createdAt: formatDate(comment.dibuat_pada, locale),
      content: comment.isi,
    };
  });

  return {
    id: tutorial.id,
    consoleId: tutorial.konsol_id,
    consoleName: consoleResult.data.nama,
    title: tutorial.judul,
    authorName: authorResult.data?.username ?? "Pengguna",
    date: tutorial.dibuat_pada,
    difficulty: tutorial.tingkat_kesulitan,
    estimatedTime: tutorial.estimasi_waktu,
    items: tutorial.item,
    warnings: (tutorial.konten_peringatan ?? "")
      .split(/\r?\n/)
      .map((warning) => warning.trim())
      .filter(Boolean),
    steps: (stepsResult.data ?? []).map((step) => ({
      number: step.nomor_langkah,
      title: step.judul || undefined,
      paragraphs: splitParagraphs(step.deskripsi),
      imageUrls: (() => {
        const image = publicImage(supabase, "tutorial-media", step.url_gambar);
        return image ? [image] : undefined;
      })(),
    })),
    comments: commentDetails,
    commentPage,
    commentPageCount,
    commentCount,
  };
}
