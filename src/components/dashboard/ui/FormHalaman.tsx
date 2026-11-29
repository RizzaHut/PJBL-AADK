"use client";

import { useEffect, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { ConfirmDialog } from "./ConfirmDialog";

/**
 * Pelindung keluar untuk form halaman penuh: breadcrumb dan tombol Batal memakai ini.
 * Bila ada perubahan belum disimpan, tampil konfirmasi "Buang perubahan?" dan tab
 * diberi peringatan bawaan browser.
 */
export function useKeluarForm(kotor: boolean, href: string) {
  const router = useRouter();
  const [tanya, setTanya] = useState(false);
  const [tujuan, setTujuan] = useState(href);

  useEffect(() => {
    if (!kotor) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [kotor]);

  function keluarKe(nextHref: string) {
    if (kotor) {
      setTujuan(nextHref);
      setTanya(true);
      return;
    }
    router.push(nextHref);
  }

  return {
    keluar: () => keluarKe(href),
    keluarKe,
    dialog: tanya ? (
      <ConfirmDialog
        judul="Buang perubahan?"
        isi="Perubahan yang belum disimpan akan hilang."
        bahaya
        labelOk="Buang"
        onOk={() => {
          setTanya(false);
          router.push(tujuan);
        }}
        onTutup={() => setTanya(false)}
      />
    ) : null,
  };
}

export interface ItemCrumb {
  label: string;
  onKlik?: () => void;
  href?: string;
}

export function CrumbsJalur({ item }: { item: ItemCrumb[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {item.map((crumb, index) => (
        <span key={`${crumb.label}-${index}`} style={{ display: "contents" }}>
          {crumb.href ? (
            <Link href={crumb.href}>{crumb.label}</Link>
          ) : crumb.onKlik ? (
            <button type="button" onClick={crumb.onKlik}>
              {crumb.label}
            </button>
          ) : (
            <span aria-current="page">{crumb.label}</span>
          )}
          {index < item.length - 1 ? <span className="crumbs-sep">/</span> : null}
        </span>
      ))}
    </nav>
  );
}

/** Breadcrumb dua tingkat: tombol ke daftar, lalu halaman sekarang. */
export function Crumbs({ awal, sekarang, onAwal }: { awal: string; sekarang: string; onAwal: () => void }) {
  return <CrumbsJalur item={[{ label: awal, onKlik: onAwal }, { label: sekarang }]} />;
}
