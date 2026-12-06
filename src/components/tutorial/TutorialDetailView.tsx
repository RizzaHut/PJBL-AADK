"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ForumPostCommentInput from "@/components/forum/forum_post/ForumPostCommentInput";
import SidebarTabNav from "@/components/shared/nav/SidebarTabNav";
import CommentBubble from "@/components/shared/feedback/CommentBubble";
import TutorialHeader from "@/components/tutorial/TutorialHeader";
import TutorialStepAccordion from "@/components/tutorial/TutorialStepAccordion";
import WarningPanel from "@/components/tutorial/WarningPanel";
import { catatRiwayatBaca, simpanKomentar } from "@/lib/actions/profil";
import type { TutorialDetail } from "@/lib/tutorial-data";

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="border-b-2 border-black pb-2 font-pixel5 text-2xl tracking-[0.08em] sm:text-3xl">
      {children}
    </h2>
  );
}

export default function TutorialDetailView({
  tutorial,
  canTrackHistory,
  currentUserAvatar,
  canReportTutorial,
  reportLoginHref,
}: {
  tutorial: TutorialDetail | null;
  canTrackHistory: boolean;
  currentUserAvatar: string | null;
  canReportTutorial: boolean;
  reportLoginHref?: string;
}) {
  const t = useTranslations("tutorial");
  const router = useRouter();
  const [historyError, setHistoryError] = useState("");
  const tutorialId = tutorial?.id;
  const navTabs = [
    { id: "tools", label: t("tabs.tools") },
    { id: "warning", label: t("tabs.warning") },
    { id: "steps", label: t("tabs.steps") },
    { id: "comments", label: t("tabs.comments") },
  ];

  useEffect(() => {
    if (!tutorialId || !canTrackHistory) return;
    let active = true;
    void catatRiwayatBaca("tutorial", tutorialId)
      .then((result) => {
        if (active && !result.ok) setHistoryError(result.pesan);
      })
      .catch(() => {
        if (active) setHistoryError(t("historyError"));
      });
    return () => {
      active = false;
    };
  }, [canTrackHistory, t, tutorialId]);

  if (!tutorial) {
    return (
      <main
        className="min-h-screen bg-[#eef1ff] px-4 py-8 font-['Outfit',sans-serif] text-black"
      >
        <Navbar floating={false} />
        <section className="mx-auto max-w-3xl py-24 text-center">
          <p className="font-pixel5 text-7xl text-[#0876c9] drop-shadow-[4px_4px_0_#000]">
            404
          </p>
          <h1 className="mt-5 text-3xl font-bold">{t("notFoundTitle")}</h1>
          <p className="mt-2 text-black/70">{t("notFoundDescription")}</p>
          <Link
            href="/consoles"
            className="mt-6 inline-flex border-2 border-black bg-[#f4c542] px-5 py-3 font-bold shadow-[3px_3px_0_#000] hover:bg-[#ffd85d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            {t("backToConsole")}
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen bg-[#eef1ff] font-['Outfit',sans-serif] text-black"
    >
      <section className="px-2 pb-10 pt-2 sm:px-4 sm:pb-12 sm:pt-3">
        <Navbar floating />
        <div className="mx-auto mt-20 max-w-2xl sm:mt-24">
          <TutorialHeader
            {...tutorial}
            showReport={canReportTutorial}
            reportLoginHref={reportLoginHref}
          />
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-2 py-8 sm:px-4 sm:py-10 lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <SidebarTabNav tabs={navTabs} />
        </aside>

        <div className="min-w-0 space-y-16 sm:space-y-20">
          {historyError ? (
            <p className="text-sm text-[#b42318]" role="alert">
              {historyError}
            </p>
          ) : null}

          <section id="tools" className="scroll-mt-8">
            <SectionHeading>{t("sectionTools")}</SectionHeading>
            <div className="mt-6 text-sm leading-relaxed">
              <h3 className="font-bold">{t("itemsLabel")}</h3>
              {tutorial.items.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {tutorial.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-black/65">{t("noItems")}</p>
              )}
            </div>
          </section>

          <section id="warning" className="scroll-mt-8">
            <SectionHeading>{t("sectionWarning")}</SectionHeading>
            <div className="mt-7">
              <WarningPanel warnings={tutorial.warnings} tips={[]} />
            </div>
          </section>

          <section id="steps" className="scroll-mt-8">
            <SectionHeading>{t("sectionSteps")}</SectionHeading>
            <div className="mt-4">
              {tutorial.steps.length ? (
                tutorial.steps.map((step, index) => (
                  <TutorialStepAccordion
                    key={step.number}
                    step={step}
                    defaultOpen={index === 0}
                  />
                ))
              ) : (
                <p className="border-2 border-dashed border-black/50 bg-white px-5 py-8 text-sm text-black/70">
                  {t("noSteps")}
                </p>
              )}
            </div>
          </section>

          <section id="comments" className="scroll-mt-8">
            <SectionHeading>{t("sectionComments")}</SectionHeading>
            <div className="mt-6 space-y-5">
              <ForumPostCommentInput
                currentUserAvatar={currentUserAvatar}
                onSubmit={async (content) => {
                  const result = await simpanKomentar("tutorial", tutorial.id, content);
                  if (result.ok) router.refresh();
                  return result;
                }}
              />
              <div className="space-y-5 border-t border-black/10 pt-5">
                {tutorial.comments.length ? (
                  tutorial.comments.map((comment) => (
                    <CommentBubble key={comment.id} {...comment} />
                  ))
                ) : (
                  <p className="text-sm text-black/65">{t("noComments")}</p>
                )}
              </div>
              {tutorial.commentPageCount > 1 ? (
                <nav
                  aria-label={t("commentPagesLabel")}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  {tutorial.commentPage > 1 ? (
                    <Link
                      href={`?commentsPage=${tutorial.commentPage - 1}#comments`}
                      className="min-h-10 border-2 border-black bg-white px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                    >
                      {t("newerComments")}
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span aria-live="polite">
                    {t("commentPageStatus", {
                      page: tutorial.commentPage,
                      total: tutorial.commentPageCount,
                    })}
                  </span>
                  {tutorial.commentPage < tutorial.commentPageCount ? (
                    <Link
                      href={`?commentsPage=${tutorial.commentPage + 1}#comments`}
                      className="min-h-10 border-2 border-black bg-white px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                    >
                      {t("olderComments")}
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              ) : null}
            </div>
          </section>
        </div>
      </div>
      <Footer />
    </main>
  );
}
