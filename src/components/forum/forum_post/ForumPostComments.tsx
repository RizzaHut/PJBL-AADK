"use client";

import CommentBubble from "@/components/shared/feedback/CommentBubble";
import ForumPostCommentInput from "@/components/forum/forum_post/ForumPostCommentInput";
import type { ForumComment } from "@/lib/forum-data";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

interface ForumPostCommentsProps {
  comments: ForumComment[];
  canComment: boolean;
  loginHref?: string;
  currentUserAvatar: string | null;
  commentPage: number;
  commentPageCount: number;
  onSubmit: (content: string) => Promise<import("@/lib/actions/hasil").ActionResult<{ id: string }>>;
}

export default function ForumPostComments({
  comments,
  canComment,
  loginHref,
  currentUserAvatar,
  commentPage,
  commentPageCount,
  onSubmit,
}: ForumPostCommentsProps) {
  const t = useTranslations("forumDetail");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  function pageHref(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (page <= 1) params.delete("commentsPage");
    else params.set("commentsPage", String(page));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  return (
    <section className="mt-8">
      {canComment ? (
        <ForumPostCommentInput
          currentUserAvatar={currentUserAvatar}
          onSubmit={onSubmit}
        />
      ) : loginHref ? (
        <Link
          href={loginHref}
          className="inline-flex items-center border-2 border-black bg-[#f4c542] px-4 py-3 text-sm font-bold shadow-[2px_2px_0_#000]"
        >
          {t("loginToComment")}
        </Link>
      ) : null}
      <div className="mt-4 border-b border-black/60 pb-4" />
      <div className="mt-8 space-y-7">
        {comments.length ? (
          comments.map((comment) => (
            <CommentBubble
              key={comment.id}
              {...comment}
              reportTargetType="komentar_forum"
              reportLoginHref={loginHref}
            />
          ))
        ) : (
          <p className="text-sm text-black/65">{t("noComments")}</p>
        )}
      </div>
      {commentPageCount > 1 ? (
        <nav
          className="mt-8 flex flex-wrap items-center gap-3"
          aria-label={t("commentsPagination")}
        >
          {commentPage > 1 ? (
            <Link
              href={pageHref(commentPage - 1)}
              className="inline-flex items-center border border-black bg-white px-3 py-2 text-sm font-semibold"
            >
              {t("newerComments")}
            </Link>
          ) : null}
          <span aria-live="polite" className="text-sm text-black/70">
            {t("commentPageStatus", {
              page: commentPage,
              total: commentPageCount,
            })}
          </span>
          {commentPage < commentPageCount ? (
            <Link
              href={pageHref(commentPage + 1)}
              className="inline-flex items-center border border-black bg-white px-3 py-2 text-sm font-semibold"
            >
              {t("olderComments")}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
