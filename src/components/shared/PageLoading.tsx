import { getTranslations } from "next-intl/server";

type PageLoadingProps = {
  variant: "site" | "dashboard";
};

function PixelMark() {
  return (
    <svg
      aria-hidden="true"
      className="page-loading__mark"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1z" />
      <path d="M9 9h6v6H9z" fill="#ef542b" />
    </svg>
  );
}

function Status({ label }: { label: string }) {
  return (
    <div className="page-loading__status">
      <PixelMark />
      <span role="status" aria-live="polite">
        {label}
      </span>
    </div>
  );
}

function SiteLoading({ label }: { label: string }) {
  return (
    <main className="page-loading page-loading--site" aria-busy="true">
      <header className="page-loading__nav" aria-hidden="true">
        <span className="page-loading__block page-loading__brand" />
        <div className="page-loading__nav-items">
          <span className="page-loading__block" />
          <span className="page-loading__block" />
          <span className="page-loading__block" />
          <span className="page-loading__block" />
        </div>
      </header>

      <section className="page-loading__hero">
        <Status label={label} />
        <div className="page-loading__hero-copy" aria-hidden="true">
          <span className="page-loading__block page-loading__hero-title" />
          <span className="page-loading__block page-loading__hero-line" />
          <span className="page-loading__block page-loading__hero-line page-loading__hero-line--short" />
        </div>
      </section>

      <section className="page-loading__content" aria-hidden="true">
        <span className="page-loading__block page-loading__section-title" />
        <div className="page-loading__cards">
          <span className="page-loading__block page-loading__card" />
          <span className="page-loading__block page-loading__card" />
          <span className="page-loading__block page-loading__card" />
        </div>
      </section>
    </main>
  );
}

function DashboardLoading({ label }: { label: string }) {
  return (
    <div className="dash-loading" aria-busy="true">
      <Status label={label} />
      <div className="dash-loading__heading" aria-hidden="true">
        <span className="page-loading__block dash-loading__title" />
        <span className="page-loading__block dash-loading__subtitle" />
      </div>
      <div className="dash-loading__stats" aria-hidden="true">
        <span className="page-loading__block dash-loading__stat" />
        <span className="page-loading__block dash-loading__stat" />
        <span className="page-loading__block dash-loading__stat" />
        <span className="page-loading__block dash-loading__stat" />
      </div>
      <div className="page-loading__block dash-loading__table" aria-hidden="true">
        <span className="page-loading__block dash-loading__toolbar" />
        <span className="page-loading__block dash-loading__row" />
        <span className="page-loading__block dash-loading__row" />
        <span className="page-loading__block dash-loading__row" />
        <span className="page-loading__block dash-loading__row" />
      </div>
    </div>
  );
}

export async function PageLoading({ variant }: PageLoadingProps) {
  const t = await getTranslations("loading");
  const label = t("page");

  return variant === "dashboard" ? (
    <DashboardLoading label={label} />
  ) : (
    <SiteLoading label={label} />
  );
}
