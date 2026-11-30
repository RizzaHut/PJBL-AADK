"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Outfit, Tiny5 } from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PixelBorder from "@/components/shared/borders/PixelBorder";
import type { ConsoleBrand, ConsoleType } from "@/lib/console-data";
import type { ConsoleCatalogItem } from "@/lib/queries/content";
import SharedConsoleCard from "@/components/shared/cards/ConsoleCard";
import ConsoleFilterSidebar from "@/components/consoles/ConsoleFilterSidebar";
import Pagination from "@/components/shared/controls/Pagination";

const tiny5 = Tiny5({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-tiny5",
});
const outfit = Outfit({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-outfit",
});

interface ConsoleCatalogViewProps {
  consoles: ConsoleCatalogItem[];
  total: number;
  query: string;
  brands: ConsoleBrand[];
  types: ConsoleType[];
  yearRange: [number, number];
  page: number;
  totalPages: number;
}

export default function ConsoleCatalogView({
  consoles,
  total,
  query,
  brands,
  types,
  yearRange,
  page,
  totalPages,
}: ConsoleCatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("consoles");
  const [queryText, setQueryText] = useState(query);
  const [selectedYears, setSelectedYears] = useState(yearRange);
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

  function toggleValue<T extends string>(current: T[], value: T): T[] {
    return current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
  }

  function updateSearch(value: string) {
    setQueryText(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      updateParams({ q: value.trim() || null });
    }, 250);
  }

  function resetFilters() {
    if (timer.current) clearTimeout(timer.current);
    setQueryText("");
    setSelectedYears([1970, 2026]);
    paramsRef.current = new URLSearchParams();
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  return (
    <main
      className={`${tiny5.variable} ${outfit.variable} min-h-screen bg-white font-['Outfit',sans-serif] text-black`}
    >
      <section className="relative min-h-115 overflow-hidden bg-[#82c3f8] px-4 pb-12 pt-4 sm:min-h-130 sm:px-6 sm:pb-16 sm:pt-6">
        <Navbar floating />
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-center pt-28 text-center sm:pt-32">
          <h1 className="font-['Tiny5',monospace] text-7xl leading-none tracking-[0.08em] text-[#0876c9] drop-shadow-[5px_5px_0_#000] sm:text-9xl">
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

      <section className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:flex-row lg:gap-10">
        <ConsoleFilterSidebar
          brands={brands}
          types={types}
          yearRange={selectedYears}
          onBrandToggle={(brand) =>
            updateParams({ brands: toggleValue(brands, brand).join(",") || null })
          }
          onTypeToggle={(type) =>
            updateParams({ types: toggleValue(types, type).join(",") || null })
          }
          onYearRangeChange={(range) => {
            setSelectedYears(range);
            updateParams({ minYear: String(range[0]), maxYear: String(range[1]) });
          }}
          onReset={resetFilters}
        />
        <div className="min-w-0 flex-1">
          <p className="mb-4 text-xs font-semibold text-black/60" aria-live="polite">
            {t("count", { count: total })}
          </p>
          {consoles.length > 0 ? (
            <div
              className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4"
              aria-busy={isPending}
            >
              {consoles.map((consoleItem) => (
                <SharedConsoleCard
                  key={consoleItem.id}
                  name={consoleItem.name}
                  brand={consoleItem.brand}
                  type={consoleItem.type}
                  year={consoleItem.year}
                  imageUrl={consoleItem.imageUrl}
                  active={false}
                  className="mx-auto w-[min(220px,42vw)]!"
                  onClick={() => router.push(`/consoles/${consoleItem.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-black/50 bg-white px-6 py-16 text-center">
              <h2 className="text-xl font-bold">{t("notFoundTitle")}</h2>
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
