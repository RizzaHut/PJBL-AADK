import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import ForumPostDetailView from "@/components/forum/ForumPostDetailView";
import { getSesi } from "@/lib/auth/session";
import {
  getForumPostDetail,
  getForumPostTitle,
  getUserAvatar,
  getTrendingForumPosts,
} from "@/lib/queries/content";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ postId: string; locale: string }>;
}): Promise<Metadata> {
  const { postId, locale } = await params;
  const postTitle = await getForumPostTitle(postId);
  const productName = locale === "id" ? "Forum AADK" : "AADK Forum";
  return {
    title: postTitle
      ? `${postTitle} | ${productName}`
      : locale === "id"
        ? `Post tidak ditemukan | ${productName}`
        : `Post not found | ${productName}`,
  };
}

export default async function ForumPostDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ postId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ postId }, paramsQuery, locale, sesi] = await Promise.all([
    params,
    searchParams,
    getLocale(),
    getSesi(),
  ]);
  const requestedCommentPage = Number(first(paramsQuery.commentsPage));
  const commentPage =
    Number.isSafeInteger(requestedCommentPage) && requestedCommentPage > 0
      ? requestedCommentPage
      : 1;
  const currentUserId =
    sesi?.peran === "anggota" || sesi?.peran === "teknisi" ? sesi.id : null;
  const canTrackHistory = currentUserId !== null;
  const [post, trendingPosts, currentUserAvatar] = await Promise.all([
    getForumPostDetail(postId, locale, commentPage),
    getTrendingForumPosts(locale),
    getUserAvatar(currentUserId),
  ]);
  const canInteract = canTrackHistory;
  return (
    <ForumPostDetailView
      key={post?.id ?? "not-found"}
      post={post}
      trendingPosts={trendingPosts}
      canTrackHistory={canTrackHistory}
      canInteract={canInteract}
      currentUserAvatar={currentUserAvatar}
      loginHref={
        !sesi && post
          ? `/login?next=${encodeURIComponent(`/forum/${post.id}`)}`
          : undefined
      }
    />
  );
}
