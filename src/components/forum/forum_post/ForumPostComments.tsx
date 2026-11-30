import CommentBubble from "@/components/shared/feedback/CommentBubble";
import ForumPostCommentInput from "@/components/forum/forum_post/ForumPostCommentInput";
import type { ForumComment } from "@/lib/forum-data";
import { useTranslations } from "next-intl";

interface ForumPostCommentsProps {
  comments: ForumComment[];
  onSubmit: (content: string) => Promise<import("@/lib/actions/hasil").ActionResult<{ id: string }>>;
}

export default function ForumPostComments({
  comments,
  onSubmit,
}: ForumPostCommentsProps) {
  const t = useTranslations("forumDetail");
  return (
    <section className="mt-8">
      <ForumPostCommentInput onSubmit={onSubmit} />
      <div className="mt-4 border-b border-black/60 pb-4" />
      <div className="mt-8 space-y-7">
        {comments.length ? (
          comments.map((comment) => (
            <CommentBubble key={comment.id} {...comment} />
          ))
        ) : (
          <p className="text-sm text-black/65">{t("noComments")}</p>
        )}
      </div>
    </section>
  );
}
