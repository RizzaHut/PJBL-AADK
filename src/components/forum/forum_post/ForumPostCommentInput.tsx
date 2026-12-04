"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { CircleUserRound } from "lucide-react";
import type { ActionResult } from "@/lib/actions/hasil";

interface ForumPostCommentInputProps {
  onSubmit: (content: string) => Promise<ActionResult<{ id: string }>>;
  currentUserAvatar?: string | null;
  disabled?: boolean;
}

export default function ForumPostCommentInput({
  onSubmit,
  currentUserAvatar = null,
  disabled = false,
}: ForumPostCommentInputProps) {
  const t = useTranslations("forumDetail");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent || disabled || isSubmitting) return;

    setIsSubmitting(true);
    setMessage(null);
    try {
      const result = await onSubmit(trimmedContent);
      if (!result.ok) {
        setMessage({ type: "error", text: result.pesan });
        return;
      }
      setContent("");
      setMessage({
        type: "success",
        text: result.pesan ?? t("commentSuccess"),
      });
    } catch {
      setMessage({ type: "error", text: t("commentError") });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex items-center gap-3">
        {currentUserAvatar ? (
          <Image
            src={currentUserAvatar}
            alt=""
            width={44}
            height={44}
            sizes="44px"
            className="h-11 w-11 shrink-0 rounded-lg border border-black object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-black bg-[#f4f4f4] text-black/65"
          >
            <CircleUserRound size={25} strokeWidth={1.75} />
          </span>
        )}
        <label className="sr-only" htmlFor="forum-post-comment-content">
          {t("commentLabel")}
        </label>
        <input
          id="forum-post-comment-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={t("commentPlaceholder")}
          maxLength={1000}
          disabled={disabled || isSubmitting}
          className="h-12 min-w-0 flex-1 rounded-xl border-2 border-black bg-white px-5 text-sm outline-none placeholder:text-black/50 disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={disabled || isSubmitting || !content.trim()}
          aria-label={t("submitAriaLabel")}
          className="grid h-10 w-10 shrink-0 place-items-center transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <img src="/assets/Icons/send.svg" alt="" className="h-6 w-6" />
        </button>
      </div>
      {message ? (
        <p
          role={message.type === "error" ? "alert" : "status"}
          aria-atomic="true"
          className={`text-xs ${message.type === "error" ? "text-[#b42318]" : "text-[#0b7a35]"}`}
        >
          {message.text}
        </p>
      ) : null}
    </form>
  );
}
