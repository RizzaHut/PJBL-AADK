import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import ForumPostReport from "@/components/forum/ForumPostReport";

interface ForumPostActionsProps {
  postId: string;
  title: string;
  likes: number;
  comments: number;
  isLiked: boolean;
  canInteract: boolean;
  loginHref?: string;
  disabled?: boolean;
  onLike: () => void;
}

export default function ForumPostActions({
  postId,
  title,
  likes,
  comments,
  isLiked,
  canInteract,
  loginHref,
  disabled = false,
  onLike,
}: ForumPostActionsProps) {
  const t = useTranslations("forum");

  return (
    <div className="mt-8 flex flex-wrap items-center gap-5 border-y border-black/60 py-4 text-sm font-semibold">
      {canInteract ? (
        <button
          type="button"
          onClick={onLike}
          disabled={disabled}
          aria-pressed={isLiked}
          className={`inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50 ${isLiked ? "text-[#ed0011]" : ""}`}
        >
          <img src="/assets/Icons/like.svg" alt="" className="h-5 w-5" />
          {likes} {t("postActions.like")}
        </button>
      ) : loginHref ? (
        <Link href={loginHref} className="inline-flex items-center">
          {t("postActions.loginToLike")}
        </Link>
      ) : null}
      <span className="inline-flex items-center gap-2">
        <img src="/assets/Icons/comment.svg" alt="" className="h-5 w-5" />
        {comments} {t("postActions.comments")}
      </span>
      <ForumPostReport
        id={postId}
        title={title}
        variant="menu"
        menuAlign="right"
        loginHref={loginHref}
      />
    </div>
  );
}
