"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PixelBorder from "@/components/shared/borders/PixelBorder";
import Pagination from "@/components/shared/controls/Pagination";
import ForumPostCard, { type ForumPostCardProps } from "@/components/forum/ForumPostCard";
import TrendingPostCard from "@/components/forum/TrendingPostCard";
import ForumFilterSidebar, { type ForumFilters } from "@/components/forum/ForumFilterSidebar";

interface ForumBrowserProps {
  posts: ForumPostCardProps[];
  trendingPosts: ForumPostCardProps[];
  total: number;
  query: string;
  filters: ForumFilters;
  page: number;
  totalPages: number;
  canCreatePost: boolean;
  isGuest: boolean;
}

export default function ForumBrowser({
  posts,
  trendingPosts,
  total,
  query,
  filters,
  page,
  totalPages,
  canCreatePost,
  isGuest,
}: ForumBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("forum");
  const [queryText, setQueryText] = useState(query);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const paramsRef = useRef(new URLSearchParams(searchParams.toString()));

  useEffect(() => {
    paramsRef.current = new URLSearchParams(searchParams.toString());
  }, [searchParams]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function updateParams(values: Record<string, string | null>) {
    const next = new URLSearchParams(paramsRef.current);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!("page" in values)) next.delete("page");
    paramsRef.current = next;
    const queryString = next.toString();
    startTransition(() => {
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    });
  }

  function updateSearch(value: string) {
    setQueryText(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      updateParams({ q: value.trim() || null });
    }, 250);
  }

  function updateFilter(key: keyof ForumFilters, value: string) {
    updateParams({ [key]: value === "all" || value === "latest" ? null : value });
  }

  function resetFilters() {
    if (timer.current) clearTimeout(timer.current);
    setQueryText("");
    paramsRef.current = new URLSearchParams();
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  return (
    <main
      className="min-h-screen bg-white font-['Outfit',sans-serif] text-black"
    >
      <section className="relative min-h-115 overflow-hidden bg-[#82c3f8] px-4 pb-12 pt-4 sm:min-h-130 sm:px-6 sm:pb-16 sm:pt-6">
        <Navbar floating />
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-center pt-28 text-center sm:pt-32">
          <h1 className="font-pixel5 text-7xl leading-none tracking-[0.08em] text-[#0876c9] drop-shadow-[5px_5px_0_#000] sm:text-9xl">
            {t("title")}
          </h1>
          <label className="mt-12 flex w-full max-w-140 items-center gap-3 rounded-md border-2 border-black bg-white px-4 py-3 text-left shadow-[2px_2px_0_#000]">
            <span aria-hidden="true" className="text-lg">
              ⌕
            </span>
            <span className="sr-only">{t("srSearch")}</span>
            <input
              type="search"
              value={queryText}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder={t("placeholder")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-black/55"
            />
          </label>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <PixelBorder direction="horizontal" color="#ffffff" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl  px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-md border border-black bg-white p-4 sm:p-6">
          <h2 className="text-3xl font-semibold">{t("trending")}</h2>
          {trendingPosts.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {trendingPosts.map((post) => (
                <TrendingPostCard
                  key={post.id}
                  post={post}
                />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-black/65">{t("emptyTrending")}</p>
          )}
        </div>
      </section>

      <section className="mx-auto flex max-w-7xl flex-col gap-7 px-4 pb-16 sm:px-6 lg:flex-row">
        <ForumFilterSidebar
          filters={filters}
          onChange={updateFilter}
          onReset={resetFilters}
        />
        <div className="min-w-0 flex-1">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold">{t("postHeading")}</h2>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="text-xs font-semibold text-black/55" aria-live="polite">
                {t("count", { count: total })}
              </span>
              {canCreatePost || isGuest ? (
                <Link
                  href={
                    canCreatePost
                      ? "/profil/post/baru"
                      : `/login?next=${encodeURIComponent("/profil/post/baru")}`
                  }
                  className="border-2 border-black bg-[#f4c542] px-3 py-2 text-xs font-bold shadow-[2px_2px_0_#000] sm:px-4 sm:text-sm"
                >
                  {canCreatePost ? t("createPost") : t("loginToCreatePost")}
                </Link>
              ) : null}
            </div>
          </div>
          {posts.length > 0 ? (
            <div
              className="grid grid-cols-1 gap-x-5 gap-y-8 md:grid-cols-2 xl:grid-cols-3"
              aria-busy={isPending}
            >
              {posts.map((post) => (
                <ForumPostCard
                  key={post.id}
                  {...post}
                  reportLoginHref={
                    isGuest
                      ? `/login?next=${encodeURIComponent(`/forum/${post.id}`)}`
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-black/50 bg-white px-6 py-16 text-center">
              <h3 className="text-xl font-bold">{t("notFoundTitle")}</h3>
              <p className="mt-2 text-sm text-black/65">
                {t("notFoundDescription")}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 border-2 border-black bg-[#f4c542] px-4 py-2 text-sm font-bold shadow-[2px_2px_0_#000]"
              >
                {t("resetFilters")}
              </button>
            </div>
          )}
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
          />
        </div>
      </section>
      <Footer />
    </main>
  );
}
