import { getLocale } from "next-intl/server";
import ForumPostDetailView from "@/components/forum/ForumPostDetailView";
import { getSesi } from "@/lib/auth/session";
import { getForumPostDetail, getTrendingForumPosts } from "@/lib/queries/content";

export default async function ForumPostDetailPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const [{ postId }, locale, sesi] = await Promise.all([
    params,
    getLocale(),
    getSesi(),
  ]);
  const [post, trendingPosts] = await Promise.all([
    getForumPostDetail(postId, locale),
    getTrendingForumPosts(locale),
  ]);
  const canTrackHistory = sesi?.peran === "anggota" || sesi?.peran === "teknisi";
  return (
    <ForumPostDetailView
      key={`${post?.id ?? "not-found"}:${post?.likes ?? 0}:${post?.isLiked ?? false}`}
      post={post}
      trendingPosts={trendingPosts}
      canTrackHistory={canTrackHistory}
    />
  );
}
