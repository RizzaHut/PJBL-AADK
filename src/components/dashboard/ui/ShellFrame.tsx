"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Icon } from "./Icon";
import { SidebarNav, type GrupNav } from "./SidebarNav";

const QUERY_MOBIL = "(max-width: 900px)";

function langgananMobil(ubah: () => void) {
  const mq = window.matchMedia(QUERY_MOBIL);
  mq.addEventListener("change", ubah);
  return () => mq.removeEventListener("change", ubah);
}
const sekarangMobil = () => window.matchMedia(QUERY_MOBIL).matches;
const serverMobil = () => false;

interface ShellFrameProps {
  grup: GrupNav[];
  /** Bagian bawah sidebar: tombol akun + keluar (dirender server). */
  foot: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Kerangka halaman: sidebar (desktop) atau menu geser (mobile), top bar mobile,
 * dan area konten. Client Component karena menyimpan keadaan buka/tutup menu.
 */
export function ShellFrame({ grup, foot, children }: ShellFrameProps) {
  const t = useTranslations("dashboard.ui");
  const mobil = useSyncExternalStore(langgananMobil, sekarangMobil, serverMobil);
  const [buka, setBuka] = useState(false);
  const terbuka = buka && mobil;

  // Kunci scroll halaman dan tutup dengan Esc selagi menu mobile terbuka.
  useEffect(() => {
    if (!terbuka) return;
    document.body.classList.add("no-scroll");
    const saatKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuka(false);
    };
    document.addEventListener("keydown", saatKey);
    return () => {
      document.body.classList.remove("no-scroll");
      document.removeEventListener("keydown", saatKey);
    };
  }, [terbuka]);

  return (
    <>
      <header className="m-top">
        <span className="brand-logo">AADK</span>
        <div className="m-top-actions">
          <LanguageSwitcher className="locale-select" />
          <button
            className="m-menu"
            type="button"
            aria-label={terbuka ? t("tutupMenu") : t("bukaMenu")}
            aria-controls="side"
            aria-expanded={terbuka}
            onClick={() => setBuka((v) => !v)}
          >
            <Icon nama={terbuka ? "x" : "menu"} ukuran={20} />
          </button>
        </div>
      </header>
      <div className="side-scrim" hidden={!terbuka} onClick={() => setBuka(false)} />
      <div className="app">
        <aside
          className={terbuka ? "side is-open" : "side"}
          id="side"
          inert={mobil && !terbuka}
        >
          <div className="brand">
            <span className="brand-logo">AADK</span>
            <LanguageSwitcher className="locale-select" />
          </div>
          <SidebarNav grup={grup} label={t("navigasiUtama")} onPilih={() => setBuka(false)} />
          <div className="side-foot">{foot}</div>
        </aside>
        <main className="main" id="konten" tabIndex={-1}>
          {children}
        </main>
      </div>
    </>
  );
}
