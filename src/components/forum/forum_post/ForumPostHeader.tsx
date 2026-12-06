import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ForumPostDetail } from "@/lib/forum-data";

const TAG_COLORS = [
  "bg-[#ed0011] text-white",
  "bg-[#107c10] text-white",
  "bg-[#0876c9] text-white",
  "bg-[#f4c542] text-black",
];

interface ForumPostHeaderProps {
  post: ForumPostDetail;
  onBack: () => void;
}

export default function ForumPostHeader({
  post,
  onBack,
}: ForumPostHeaderProps) {
  const t = useTranslations("forumDetail");

  return (
    <div className="mx-auto max-w-7xl pt-20 sm:pt-24 xl:pl-8">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold underline underline-offset-4 hover:no-underline"
      >
        ← {t("backToForum")}
      </button>
      <div className="mt-5 w-full max-w-4xl">
        <div className="flex items-center gap-3">
          {post.authorAvatar ? (
            <Image
              src={post.authorAvatar}
              alt=""
              width={44}
              height={44}
              sizes="44px"
              className="h-11 w-11 shrink-0 border-2 border-black object-cover"
            />
          ) : (
            <span className="grid h-11 w-11 shrink-0 place-items-center border-2 border-black bg-[#8fbd79] text-lg font-bold">
              {post.authorName.charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <p className="font-bold">{post.authorName}</p>
            <p className="text-xs text-black/60">
              {post.createdAt}
              {post.brand ? ` · ${post.brand}` : ""}
            </p>
          </div>
        </div>
        <h1 className="mt-4 max-w-4xl font-['Outfit',sans-serif] text-2xl font-bold leading-tight normal-case sm:text-4xl">
          {post.title}
        </h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.map((tag, index) => (
            <span
              key={tag}
              className={`rounded-full px-3 py-1 text-xs font-bold ${TAG_COLORS[index % TAG_COLORS.length]}`}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
