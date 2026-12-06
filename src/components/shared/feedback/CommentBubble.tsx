import Image from "next/image";
import { CircleUserRound } from "lucide-react";
import ForumPostReport from "@/components/forum/ForumPostReport";

interface CommentBubbleProps {
  id: string;
  authorName: string;
  authorAvatar?: string;
  createdAt: string;
  content: string;
  reportTargetType?: "komentar_forum";
  reportLoginHref?: string;
}

export default function CommentBubble({
  id,
  authorName,
  authorAvatar,
  createdAt,
  content,
  reportTargetType,
  reportLoginHref,
}: CommentBubbleProps) {
  return (
    <article className="flex items-start gap-3">
      {authorAvatar ? (
        <Image
          src={authorAvatar}
          alt=""
          width={40}
          height={40}
          sizes="40px"
          className="h-10 w-10 shrink-0 rounded-lg border border-black object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-black bg-[#f4f4f4] text-black/65"
        >
          <CircleUserRound size={25} strokeWidth={1.75} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-xs font-bold">{authorName}</p>
            <p className="text-[10px] text-black/55">{createdAt}</p>
          </div>
          {reportTargetType ? (
            <ForumPostReport
              id={id}
              title={content}
              targetType={reportTargetType}
              variant="menu"
              menuAlign="right"
              loginHref={reportLoginHref}
            />
          ) : null}
        </div>
        <div className="relative w-fit max-w-full break-words rounded-xl border-2 border-black bg-white px-4 py-3 text-sm leading-relaxed shadow-[2px_3px_0_#ef542b]">
          {content}
        </div>
      </div>
    </article>
  );
}
