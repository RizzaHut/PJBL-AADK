import { getLocale } from "next-intl/server";
import { getSesi } from "@/lib/auth/session";
import ForumBrowser from "@/components/forum/ForumBrowser";
import type { ForumFilters } from "@/components/forum/ForumFilterSidebar";
import { getForumPosts, getTrendingForumPosts } from "@/lib/queries/content";
import type { Database } from "@/types/database";

type SearchParams = Record<string, string | string[] | undefined>;
type Topic = Database["public"]["Enums"]["tag_topik"];

const TOPICS: Topic[] = [
  "Hardware & Technical",
  "Software & System",
  "Server & Network",
  "Accessories & Controller",
  "Storage & Memory",
  "Maintenance & Care",
  "Service & Spare Part",
  "General",
];

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, locale, sesi] = await Promise.all([
    searchParams,
    getLocale(),
    getSesi(),
  ]);
  const query = first(params.q).trim().slice(0, 100);
  const topicValue = first(params.topic);
  const topic = TOPICS.find((item) => item === topicValue) ?? null;
  const sortValue = first(params.sort);
  const sort = ["popular", "comments", "readers"].includes(sortValue)
    ? sortValue
    : "latest";
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  const [result, trendingPosts] = await Promise.all([
    getForumPosts({ query, topic, sort, page }, locale),
    getTrendingForumPosts(locale),
  ]);
  const totalPages = Math.max(1, Math.ceil(result.total / 6));
  const safePage = Math.min(page, totalPages);

  return (
    <ForumBrowser
      key={JSON.stringify(params)}
      posts={result.posts}
      trendingPosts={trendingPosts}
      total={result.total}
      query={query}
      filters={{ topic: topic ?? "all", sort } satisfies ForumFilters}
      page={safePage}
      totalPages={totalPages}
      canCreatePost={sesi?.peran === "anggota" || sesi?.peran === "teknisi"}
      isGuest={!sesi}
    />
  );
}
