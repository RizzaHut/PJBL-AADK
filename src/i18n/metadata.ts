import type { Metadata } from "next";

export function localizedMetadata(
  locale: string,
  indonesianTitle: string,
  englishTitle: string,
): Metadata {
  return { title: locale === "en" ? englishTitle : indonesianTitle };
}
