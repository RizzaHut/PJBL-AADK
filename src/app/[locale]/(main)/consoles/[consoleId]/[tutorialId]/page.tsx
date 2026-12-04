import { getLocale } from "next-intl/server";
import TutorialDetailView from "@/components/tutorial/TutorialDetailView";
import { getSesi } from "@/lib/auth/session";
import { getTutorialDetailById, getUserAvatar } from "@/lib/queries/content";

export default async function TutorialDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ consoleId: string; tutorialId: string }>;
  searchParams: Promise<{ commentsPage?: string }>;
}) {
  const [{ consoleId, tutorialId }, query, locale, sesi] = await Promise.all([
    params,
    searchParams,
    getLocale(),
    getSesi(),
  ]);
  const commentsPage = Number.parseInt(query.commentsPage ?? "1", 10);
  const currentUserId =
    sesi?.peran === "anggota" || sesi?.peran === "teknisi" ? sesi.id : null;
  const [tutorial, currentUserAvatar] = await Promise.all([
    getTutorialDetailById(
      consoleId,
      tutorialId,
      locale,
      Number.isSafeInteger(commentsPage) && commentsPage > 0 ? commentsPage : 1,
    ),
    getUserAvatar(currentUserId),
  ]);
  const canTrackHistory = currentUserId !== null;
  const canReportTutorial =
    !sesi || sesi.peran === "anggota" || sesi.peran === "teknisi";
  return (
    <TutorialDetailView
      tutorial={tutorial}
      canTrackHistory={canTrackHistory}
      currentUserAvatar={currentUserAvatar}
      canReportTutorial={canReportTutorial}
      reportLoginHref={
        !sesi && tutorial
          ? `/login?next=${encodeURIComponent(`/consoles/${tutorial.consoleId}/${tutorial.id}`)}`
          : undefined
      }
    />
  );
}
