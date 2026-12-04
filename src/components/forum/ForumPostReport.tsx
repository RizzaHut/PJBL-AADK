"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { MoreHorizontal } from "lucide-react";
import { Link } from "@/i18n/navigation";

interface ForumPostReportProps {
  id: string;
  title: string;
  variant: "menu" | "button";
  targetType?: "postingan_forum" | "komentar_forum" | "tutorial";
  menuAlign?: "left" | "right";
  loginHref?: string;
}

export default function ForumPostReport({
  id,
  title,
  variant,
  targetType = "postingan_forum",
  menuAlign = "left",
  loginHref,
}: ForumPostReportProps) {
  const t = useTranslations("forum");
  const isCommentTarget = targetType === "komentar_forum";
  const reportLabel = t(
    isCommentTarget
      ? "postCard.reportComment"
      : targetType === "tutorial"
        ? "postCard.reportTutorial"
        : "postCard.report",
  );
  const dialogId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [isMenuOpen]);

  useEffect(() => {
    if (!isDialogOpen) return;
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;

    dialog.showModal();
    reasonRef.current?.focus();
  }, [isDialogOpen]);

  function resetDialog() {
    setIsDialogOpen(false);
    setReason("");
    setMessage(null);
  }

  function closeDialog() {
    if (dialogRef.current?.open) dialogRef.current.close();
    resetDialog();
  }

  function openDialog() {
    triggerRef.current?.focus();
    setIsMenuOpen(false);
    setMessage(null);
    setReason("");
    setIsDialogOpen(true);
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setMessage({ type: "error", text: t("postCard.reportReasonRequired") });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_id: id,
          target_type: targetType,
          alasan: trimmedReason,
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(
          payload.error ?? payload.message ?? t("postCard.error"),
        );
      }

      setMessage({
        type: "success",
        text: payload.message ?? t("postCard.success"),
      });
      setReason("");
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : t("postCard.error"),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {variant === "menu" ? (
        <div
          ref={menuRef}
          className="relative"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsMenuOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <button
            ref={triggerRef}
            type="button"
            aria-label={reportLabel}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((current) => !current)}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-black bg-white text-black transition-colors hover:bg-[#f5f5f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <MoreHorizontal size={16} />
          </button>
          {isMenuOpen ? (
            <div
              className={`absolute ${menuAlign === "right" ? "right-0" : "left-0"} top-9 z-20 min-w-[170px] rounded-md border border-black bg-white shadow-[3px_3px_0_#000]`}
            >
              {loginHref ? (
                <Link
                  href={loginHref}
                  onClick={() => setIsMenuOpen(false)}
                  className="block w-full px-3 py-2 text-left text-[11px] font-semibold text-black transition-colors hover:bg-[#f5f5f5]"
                >
                  {reportLabel}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openDialog}
                  className="w-full px-3 py-2 text-left text-[11px] font-semibold text-black transition-colors hover:bg-[#f5f5f5]"
                >
                  {reportLabel}
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : loginHref ? (
        <Link
          href={loginHref}
          className="inline-flex items-center border border-black bg-white px-3 py-2 text-xs font-bold"
        >
          {reportLabel}
        </Link>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={openDialog}
          className="inline-flex items-center border border-black bg-white px-3 py-2 text-xs font-bold"
        >
          {reportLabel}
        </button>
      )}

      <dialog
        ref={dialogRef}
        className="forum-report-dialog fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-md border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]"
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
        closedby="any"
        onClose={resetDialog}
        onClick={(event) => {
          if ("closedBy" in HTMLDialogElement.prototype) return;
          if (event.target !== event.currentTarget) return;

          const bounds = event.currentTarget.getBoundingClientRect();
          const clickedOutside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (clickedOutside) closeDialog();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/60">
              {t("postCard.moderation")}
            </p>
            <h2 id={`${dialogId}-title`} className="mt-1 text-xl font-bold">
              {t(
                isCommentTarget
                  ? "postCard.reportCommentTitle"
                  : targetType === "tutorial"
                    ? "postCard.reportTutorialTitle"
                    : "postCard.reportTitle",
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            className="grid h-8 w-8 place-items-center rounded-md border border-black bg-[#f0f0f0] text-sm font-bold"
            aria-label={t("postCard.closeReport")}
          >
            ×
          </button>
        </div>

        <p
          id={`${dialogId}-description`}
          className="mt-3 text-[12px] text-black/65"
        >
          {t(
            isCommentTarget
              ? "postCard.commentContent"
              : targetType === "tutorial"
                ? "postCard.tutorialTitle"
                : "postCard.titleLabel",
          )}{" "}
          <span className="font-semibold">{title}</span>
        </p>

        <form onSubmit={submitReport} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor={`${dialogId}-reason`}
              className="block text-[11px] font-bold uppercase tracking-[0.08em] text-black/70"
            >
              {t("postCard.reportReason")}
            </label>
            <textarea
              ref={reasonRef}
              id={`${dialogId}-reason`}
              name="alasan"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={5}
              maxLength={500}
              placeholder={t("postCard.reportReasonPlaceholder")}
              className="w-full resize-none rounded-md border border-black bg-white px-3 py-2 text-sm text-black outline-none placeholder:text-black/40"
              required
            />
          </div>

          {message ? (
            <p
              role={message.type === "error" ? "alert" : "status"}
              aria-atomic="true"
              className={`text-[12px] font-medium ${
                message.type === "success"
                  ? "text-[#0b7a35]"
                  : "text-[#b42318]"
              }`}
            >
              {message.text}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeDialog}
              className="border border-black bg-white px-4 py-2 text-sm font-bold text-black"
            >
              {t("postCard.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="border border-black bg-[#f4c542] px-4 py-2 text-sm font-bold text-black shadow-[2px_2px_0_#000] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? t("postCard.submitting") : t("postCard.submit")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
