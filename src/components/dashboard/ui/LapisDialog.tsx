"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "./Icon";

export interface LapisDialogProps {
  jenis: "drawer" | "modal";
  judul: string;
  /** Dipanggil setelah animasi tutup selesai. Induk harus berhenti merender dialog. */
  onTutup: () => void;
  children: React.ReactNode;
  foot?: React.ReactNode;
  /** Lebar modal (CSS), mis. "min(720px,calc(100% - 32px))". */
  lebar?: string;
}

const DURASI_TUTUP_MS = 200;

/**
 * Dasar Drawer dan Modal. Memakai <dialog> bawaan browser: fokus terkunci,
 * latar belakang inert, Esc menutup, dan top layer (tanpa z-index).
 * Selalu terbuka saat dipasang; induk yang mengatur kapan dipasang/dilepas.
 */
export function LapisDialog({ jenis, judul, onTutup, children, foot, lebar }: LapisDialogProps) {
  const t = useTranslations("dashboard.ui");
  const ref = useRef<HTMLDialogElement>(null);
  const idJudul = useId();
  const [tampil, setTampil] = useState(false);
  const sedangTutup = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    // Satu frame kemudian baru tambah kelas .on agar transisi masuk berjalan.
    const frame = requestAnimationFrame(() => setTampil(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  function tutup() {
    if (sedangTutup.current) return;
    sedangTutup.current = true;
    setTampil(false);
    setTimeout(onTutup, DURASI_TUTUP_MS);
  }

  const kelas = `${jenis}${tampil ? " on" : ""}`;
  const kelasKepala = jenis === "drawer" ? "drawer-head" : "modal-head";
  const kelasJudul = jenis === "drawer" ? "drawer-title" : "modal-title";
  const kelasIsi = jenis === "drawer" ? "drawer-body" : "modal-body";
  const kelasFoot = jenis === "drawer" ? "drawer-foot" : "modal-foot";

  return (
    <dialog
      ref={ref}
      className={kelas}
      style={jenis === "modal" && lebar ? { width: lebar } : undefined}
      aria-labelledby={idJudul}
      onCancel={(e) => {
        // Esc: tutup lewat jalur beranimasi, bukan penutupan langsung browser.
        e.preventDefault();
        tutup();
      }}
      onClick={(e) => {
        // Klik pada ::backdrop menargetkan elemen <dialog> itu sendiri.
        if (e.target === e.currentTarget) tutup();
      }}
    >
      <div className={kelasKepala}>
        <div className={kelasJudul} id={idJudul}>
          {judul}
        </div>
        <button className="iconbtn" type="button" onClick={tutup} aria-label={t("tutup")}>
          <Icon nama="x" />
        </button>
      </div>
      <div className={kelasIsi}>{children}</div>
      {foot ? <div className={kelasFoot}>{foot}</div> : null}
    </dialog>
  );
}
