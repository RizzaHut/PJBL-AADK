import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, locales } from "./config";

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const locale = hasLocale(locales, requestedLocale)
    ? requestedLocale
    : defaultLocale;

  // Locale dictionaries translate UI; content stored in the database stays as authored.
  const [situs, dashboard] = await Promise.all([
    import(`./dictionaries/${locale}.json`),
    import(`./dictionaries/dashboard.${locale}.json`),
  ]);

  return {
    locale,
    messages: { ...situs.default, dashboard: dashboard.default },
  };
});
