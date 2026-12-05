"use client";

import { useEffect, useState, useTransition } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PixelBorder from "@/components/shared/borders/PixelBorder";
import TrendingPostCard from "@/components/forum/TrendingPostCard";
import ForumPostActions from "@/components/forum/forum_post/ForumPostActions";
import ForumPostComments from "@/components/forum/forum_post/ForumPostComments";
import ForumPostContent from "@/components/forum/forum_post/ForumPostContent";
import ForumPostHeader from "@/components/forum/forum_post/ForumPostHeader";
import { batalSuka, catatRiwayatBaca, simpanKomentar, sukaPost } from "@/lib/actions/profil";
import type { ForumPostCardProps } from "@/components/forum/ForumPostCard";
import type { ForumPostDetail } from "@/lib/forum-data";

export default function ForumPostDetailView({
  post,
  trendingPosts,
  canTrackHistory,
  canInteract,
  loginHref,
  currentUserAvatar,
}: {
  post: ForumPostDetail | null;
  trendingPosts: ForumPostCardProps[];
  canTrackHistory: boolean;
  canInteract: boolean;
  loginHref?: string;
  currentUserAvatar: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("forumDetail");
  const [isLiked, setIsLiked] = useState(post?.isLiked ?? false);
  const [likes, setLikes] = useState(post?.likes ?? 0);
  const [isPending, startTransition] = useTransition();
  const [likeError, setLikeError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const postId = post?.id;

  useEffect(() => {
    if (!postId || !canTrackHistory) return;
    let active = true;
    void catatRiwayatBaca("postingan_forum", postId)
      .then((result) => {
        if (active && !result.ok) setHistoryError(result.pesan);
      })
      .catch(() => {
        if (active) setHistoryError(t("historyError"));
      });
    return () => {
      active = false;
    };
  }, [canTrackHistory, postId, t]);

  function handleLike() {
    if (!post) return;
    const nextLiked = !isLiked;
    setLikeError("");
    startTransition(async () => {
      const result = nextLiked ? await sukaPost(post.id) : await batalSuka(post.id);
      if (!result.ok) {
        setLikeError(result.pesan);
        return;
      }
      setIsLiked(nextLiked);
      setLikes((count) => count + (nextLiked ? 1 : -1));
      router.refresh();
    });
  }

  if (!post) {
    return (
      <main
        className="min-h-screen bg-[#eef1ff] font-['Outfit',sans-serif]"
      >
        <section className="relative bg-[#82c3f8] px-4 pb-28 pt-5 sm:px-8">
          <Navbar floating />
          <div className="mx-auto max-w-3xl pt-24 text-center">
            <p className="font-pixel5 text-6xl text-[#0876c9] drop-shadow-[3px_3px_0_#000]">
              404
            </p>
            <h1 className="mt-4 text-3xl font-bold">{t("notFoundTitle")}</h1>
            <p className="mt-2 text-black/70">{t("notFoundDescription")}</p>
            <Link
              href="/forum"
              className="mt-6 inline-flex border-2 border-black bg-[#f4c542] px-5 py-3 font-bold shadow-[3px_3px_0_#000]"
            >
              {t("backToForum")}
            </Link>
          </div>
          <div className="absolute bottom-0 left-0 right-0">
            <PixelBorder direction="horizontal" color="#ffffff" />
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main
      className="min-h-screen bg-white font-['Outfit',sans-serif] text-black"
    >
      <div className="relative pb-32 lg:pb-48">
        <section className="relative bg-[#82c3f8] px-4 pb-20 pt-5 sm:px-8">
          <Navbar floating />
          <ForumPostHeader post={post} onBack={() => router.push("/forum")} />
          <div className="absolute bottom-0 left-0 right-0">
            <PixelBorder direction="horizontal" color="#ffffff" />
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-y-10 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-x-16 lg:gap-y-0">
          <aside
            aria-labelledby="forum-detail-trending-heading"
            className="min-w-0 rounded-md border border-black bg-white p-4"
          >
            <h2
              id="forum-detail-trending-heading"
              className="flex min-h-12 items-center justify-start text-left text-2xl font-bold lg:justify-center lg:text-center"
            >
              {t("trending")}
            </h2>
            {trendingPosts.length ? (
              <div className="-mx-2 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-2 pb-2 lg:mx-0 lg:flex-col lg:gap-6 lg:overflow-x-visible lg:px-0 lg:pb-0 lg:snap-none">
                {trendingPosts.map((trendingPost) => (
                  <div
                    key={trendingPost.id}
                    className="w-[78vw] max-w-[21rem] shrink-0 snap-start lg:w-full lg:max-w-none"
                  >
                    <TrendingPostCard
                      post={trendingPost}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-black/65">{t("emptyTrending")}</p>
            )}
          </aside>

          <article className="min-w-0">
            <ForumPostContent post={post} />
            {likeError || historyError ? (
              <p className="mt-4 text-sm text-[#b42318]" role="alert">
                {likeError || historyError}
              </p>
            ) : null}
            <ForumPostActions
              postId={post.id}
              title={post.title}
              likes={likes}
              comments={post.comments}
              isLiked={isLiked}
              canInteract={canInteract}
              loginHref={loginHref}
              disabled={isPending}
              onLike={handleLike}
            />
            <ForumPostComments
              comments={post.commentsData}
              canComment={canInteract}
              loginHref={loginHref}
              currentUserAvatar={currentUserAvatar}
              commentPage={post.commentPage}
              commentPageCount={post.commentPageCount}
              onSubmit={async (content) => {
                const result = await simpanKomentar("forum", post.id, content);
                if (result.ok) {
                  const params = new URLSearchParams(searchParams.toString());
                  params.delete("commentsPage");
                  const query = params.toString();
                  router.replace(query ? `${pathname}?${query}` : pathname, {
                    scroll: false,
                  });
                  router.refresh();
                }
                return result;
              }}
            />
          </article>
        </div>
      </div>
      <Footer />
    </main>
  );
}
