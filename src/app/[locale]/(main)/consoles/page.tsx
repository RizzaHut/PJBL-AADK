import ConsoleCatalogView from "@/components/consoles/ConsoleCatalogView";
import { getConsoleCatalog } from "@/lib/queries/content";
import type { ConsoleBrand, ConsoleType } from "@/lib/console-data";

type SearchParams = Record<string, string | string[] | undefined>;

const BRANDS: ConsoleBrand[] = ["Nintendo", "Playstation", "Xbox"];
const TYPES: ConsoleType[] = [
  "home_console",
  "hybrid_console",
  "handheld_console",
];

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function boundedYear(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.max(1970, Math.min(2026, parsed)) : fallback;
}

function selectedValues<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
): T[] {
  return [...new Set((value ?? "").split(",").filter((item): item is T =>
    allowed.includes(item as T),
  ))];
}

export default async function ConsolesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 100);
  const brands = selectedValues(first(params.brands), BRANDS);
  const types = selectedValues(first(params.types), TYPES);
  let minYear = boundedYear(first(params.minYear), 1970);
  let maxYear = boundedYear(first(params.maxYear), 2026);
  if (minYear > maxYear) {
    minYear = 1970;
    maxYear = 2026;
  }
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  const result = await getConsoleCatalog({
    query,
    brands,
    types,
    minYear,
    maxYear,
    page,
  });

  return (
    <ConsoleCatalogView
      key={JSON.stringify(params)}
      consoles={result.consoles}
      total={result.total}
      query={query}
      brands={brands}
      types={types}
      yearRange={[minYear, maxYear]}
      page={result.page}
      totalPages={result.totalPages}
    />
  );
}
