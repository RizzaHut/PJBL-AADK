import { getLocale } from "next-intl/server";
import TutorialDetailView from "@/components/tutorial/TutorialDetailView";
import { getSesi } from "@/lib/auth/session";
import { getTutorialDetailById } from "@/lib/queries/content";

export default async function TutorialDetailPage({
  params,
}: {
  params: Promise<{ consoleId: string; tutorialId: string }>;
}) {
  const [{ consoleId, tutorialId }, locale, sesi] = await Promise.all([
    params,
    getLocale(),
    getSesi(),
  ]);
  const tutorial = await getTutorialDetailById(consoleId, tutorialId, locale);
  const canTrackHistory = sesi?.peran === "anggota" || sesi?.peran === "teknisi";
  return (
    <TutorialDetailView
      tutorial={tutorial}
      canTrackHistory={canTrackHistory}
    />
  );
}
