import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { keluar } from "@/lib/actions/auth";
import { inisial } from "@/lib/format";
import type { Sesi } from "@/types/domain";
import { Icon } from "./Icon";
import { ShellFrame } from "./ShellFrame";
import type { GrupNav } from "./SidebarNav";
import { ToastProvider } from "./Toast";

export type VarianShell = "admin" | "moderator" | "profil";

interface ShellProps {
  varian: VarianShell;
  grup: GrupNav[];
  sesi: Sesi;
  /** Halaman "Akun saya" untuk tombol di sidebar. */
  akunHref: string;
  /** Server Action keluar sesi. */
  aksiKeluar?: () => Promise<void>;
  children: React.ReactNode;
}

/**
 * Pembungkus akar dashboard: `.aadk-dash` + varian, skip link, ToastProvider, dan ShellFrame.
 * Server Component; hanya ShellFrame/SidebarNav/Toast yang Client Component.
 */
export async function Shell({
  varian,
  grup,
  sesi,
  akunHref,
  aksiKeluar = keluar,
  children,
}: ShellProps) {
  const t = await getTranslations("dashboard");

  const foot = (
    <>
      <Link className="side-acct" href={akunHref} aria-label={t("ui.akunSaya")}>
        <span className="tb-av" aria-hidden="true">
          {inisial(sesi.username).slice(0, 1)}
        </span>
        <span className="acct-t">
          <b>{sesi.username}</b>
          <small>{t(`peran.${sesi.peran}`)}</small>
        </span>
      </Link>
      <form action={aksiKeluar}>
        <button className="nav-item danger" type="submit">
          <Icon nama="logout" />
          <span>{t("ui.keluar")}</span>
        </button>
      </form>
    </>
  );

  return (
    <div className={`aadk-dash dash-${varian}`}>
      <a className="skip-link" href="#konten">
        {t("ui.lewatiKonten")}
      </a>
      <ToastProvider>
        <ShellFrame grup={grup} foot={foot}>
          {children}
        </ShellFrame>
      </ToastProvider>
    </div>
  );
}
