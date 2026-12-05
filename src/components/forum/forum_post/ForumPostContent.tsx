import Image from "next/image";
import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { ForumPostDetail } from "@/lib/forum-data";

interface ForumPostContentProps {
  post: ForumPostDetail;
}

export default function ForumPostContent({ post }: ForumPostContentProps) {
  const t = useTranslations("forumDetail");
  const imageViewerId = useId();
  const imageViewerRef = useRef<HTMLDialogElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<{
    src: string;
    index: number;
  } | null>(null);

  return (
    <section>
      {post.contentImages.map((image, index) => (
        <button
          key={`${image.src}-${index}`}
          type="button"
          onClick={() => {
            const dialog = imageViewerRef.current;
            if (!dialog || dialog.open) return;

            setSelectedImage({ src: image.src, index });
            dialog.showModal();
          }}
          className="group relative mb-7 block max-h-[45dvh] w-full cursor-zoom-in overflow-hidden border-2 border-black bg-black text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <Image
            src={image.src}
            alt={image.alt}
            width={1200}
            height={675}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 75vw, 896px"
            className="h-auto max-h-[45dvh] w-full object-contain"
          />
          <span className="absolute bottom-3 right-3 border border-white bg-black/85 px-3 py-2 text-xs font-semibold text-white">
            {t("viewFullImage")}
          </span>
        </button>
      ))}
      <div className="space-y-5 text-base leading-relaxed sm:text-lg">
        {post.content.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <dialog
        ref={imageViewerRef}
        aria-labelledby={`${imageViewerId}-title`}
        onCancel={(event) => {
          event.preventDefault();
          imageViewerRef.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            imageViewerRef.current?.close();
          }
        }}
        onClose={() => setSelectedImage(null)}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-hidden border-2 border-black bg-black p-3 text-white shadow-[4px_4px_0_#fff] backdrop:bg-black/85"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id={`${imageViewerId}-title`} className="text-sm font-bold">
            {t("imageViewerTitle")}
          </h2>
          <button
            type="button"
            onClick={() => imageViewerRef.current?.close()}
            aria-label={t("closeImageViewer")}
            className="grid h-9 w-9 shrink-0 place-items-center border border-white text-xl font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            ×
          </button>
        </div>
        {selectedImage ? (
          <Image
            src={selectedImage.src}
            alt={post.contentImages[selectedImage.index]?.alt ?? ""}
            width={1200}
            height={675}
            sizes="(max-width: 640px) 90vw, 80vw"
            className="mx-auto h-auto max-h-[calc(100dvh-8rem)] w-auto max-w-[calc(100vw-3rem)] object-contain"
          />
        ) : null}
      </dialog>
    </section>
  );
}
