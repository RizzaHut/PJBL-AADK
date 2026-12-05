import Image from "next/image";
import { useTranslations } from "next-intl";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const t = useTranslations("home.controls");
  if (totalPages <= 1) return null;
  const pages: Array<number | string> = [];
  const visiblePages = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages)
    .sort((left, right) => left - right);

  visiblePages.forEach((pageNumber, index) => {
    const previousPage = visiblePages[index - 1];
    if (previousPage !== undefined && pageNumber - previousPage > 1) {
      pages.push(`ellipsis-${previousPage}`);
    }
    pages.push(pageNumber);
  });

  return (
    <nav
      className="mt-10 flex w-full items-center justify-start gap-2"
      aria-label={t("pagination")}
    >
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
        className="grid h-10 min-h-10 w-10 place-items-center rounded-[2px] border border-black bg-[#ef542b] text-sm font-bold disabled:cursor-not-allowed disabled:opacity-35"
        aria-label={t("previous")}
      >
        <Image
          src="/assets/Icons/next.svg"
          alt=""
          width={22}
          height={22}
          aria-hidden="true"
          className="rotate-180"
        />
      </button>
      {pages.map((pageNumber) => (
        typeof pageNumber === "string" ? (
          <span key={pageNumber} aria-hidden="true" className="px-1">
            …
          </span>
        ) : (
          <button
            key={pageNumber}
            type="button"
            aria-current={pageNumber === page ? "page" : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={`grid h-10 w-10 place-items-center rounded-xs border border-black font-pixel5 text-lg ${pageNumber === page ? "bg-[#ed0011] text-white" : "bg-white hover:bg-[#cce5ff]"}`}
          >
            {pageNumber}
          </button>
        )
      ))}
      <button
        type="button"
        disabled={page === totalPages}
        onClick={() => onPageChange(page + 1)}
        className="grid h-10 min-h-10 w-10 place-items-center rounded-[2px] border border-black bg-[#ef542b] text-sm font-bold disabled:cursor-not-allowed disabled:opacity-35"
        aria-label={t("next")}
      >
        <Image
          src="/assets/Icons/next.svg"
          alt=""
          width={22}
          height={22}
          aria-hidden="true"
        />
      </button>
    </nav>
  );
}
