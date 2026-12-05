"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import ForumPostReport from "@/components/forum/ForumPostReport";

export interface ForumPostCardProps {
  id: string;
  title: string;
  excerpt: string;
  tags: string[];
  brand?: string;
  console?: string;
  topic: string;
  authorName: string;
  authorAvatar?: string;
  likes: number;
  comments: number;
  readers: number;
  createdAt: string;
  thumbnail: string | null;
  accentColor?: "red" | "blue" | "green";
  crtColor?: "orange" | "green" | "blue";
  onClick?: () => void;
  reportLoginHref?: string;
}

const CARD_SHADOWS = {
  red: "shadow-[3px_3px_0_#ef542b] hover:shadow-[5px_5px_0_#ef542b]",
  blue: "shadow-[3px_3px_0_#2f66c5] hover:shadow-[5px_5px_0_#2f66c5]",
  green: "shadow-[3px_3px_0_#8fbd79] hover:shadow-[5px_5px_0_#8fbd79]",
} as const;

const TOPIC_COLORS: Record<string, string> = {
  "Hardware & Technical": "bg-[#bd2028] text-white",
  "Software & System": "bg-[#1551a3] text-white",
  "Server & Network": "bg-[#0796d2] text-white",
  "Accessories & Controller": "bg-[#f27c00] text-white",
  "Storage & Memory": "bg-[#008b7d] text-white",
  "Maintenance & Care": "bg-[#2c8637] text-white",
  "Service & Spare Part": "bg-[#64483e] text-white",
  General: "bg-[#8120a8] text-white",
};

export default function ForumPostCard({
  id,
  title,
  excerpt,
  topic,
  authorName,
  authorAvatar,
  likes,
  comments,
  createdAt,
  thumbnail,
  accentColor = "red",
  onClick,
  reportLoginHref,
}: ForumPostCardProps) {
  const t = useTranslations("forum");

  return (
    <>
      <div
        className={`group relative flex h-fit self-start flex-col rounded-md border border-black bg-white p-3 transition-transform duration-200 hover:-translate-y-1 ${CARD_SHADOWS[accentColor]}`}
      >
        <Link href={`/forum/${id}`} onClick={onClick} className="block">
          <div className="flex items-center gap-2">
            {authorAvatar ? (
              <Image
                src={authorAvatar}
                alt=""
                width={24}
                height={24}
                className="h-7 w-7 border border-black object-cover"
              />
            ) : (
              <span className="grid h-7 w-7 place-items-center border border-black bg-[#107c10] text-[10px] font-bold text-white">
                {authorName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 text-[11px] leading-tight">
              <p className="truncate font-bold">{authorName}</p>
              <p className="text-[9px] text-black/55">{createdAt}</p>
            </div>
          </div>
          <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-tight">
            {title}
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[9px] font-bold ${TOPIC_COLORS[topic] ?? "bg-[#e8e8e8] text-[#334155]"}`}
            >
              {topic}
            </span>
          </div>
          {thumbnail ? (
            <div className="relative mt-3 aspect-video overflow-hidden border border-black bg-[#e8e8e8]">
              <Image
                src={thumbnail}
                alt=""
                fill
                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 42vw, 260px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          ) : null}
          <p className="mt-3 line-clamp-2 text-[11px] leading-snug text-black/75">
            {excerpt} <span className="font-semibold">{t("postCard.readMore")}</span>
          </p>
        </Link>

        <div className="mt-4 flex items-center justify-between border-t border-black/60 pt-3">
          <ForumPostReport
            id={id}
            title={title}
            variant="menu"
            loginHref={reportLoginHref}
          />

          <div className="flex items-center gap-4 text-[10px] font-semibold text-black/75">
            <span className="inline-flex items-center gap-1">
              <img src="/assets/Icons/like.svg" alt="" className="h-4 w-4" />
              {likes}
            </span>
            <span className="inline-flex items-center gap-1">
              <img src="/assets/Icons/comment.svg" alt="" className="h-4 w-4" />
              {comments}
            </span>
          </div>
        </div>
      </div>

    </>
  );
}
