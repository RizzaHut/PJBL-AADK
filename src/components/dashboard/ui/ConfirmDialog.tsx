"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  judul: string;
  /** Teks dampak, mis. "3 model dan 5 tutorial ikut terhapus". */
  isi: React.ReactNode;
  labelOk?: string;
  bahaya?: boolean;
  onOk: () => void | Promise<void>;
  onTutup: () => void;
}

/** Konfirmasi tindakan. Tombol OK dikunci selama onOk berjalan agar tidak terkirim dua kali. */
export function ConfirmDialog({
  judul,
  isi,
  labelOk,
  bahaya,
  onOk,
  onTutup,
}: ConfirmDialogProps) {
  const t = useTranslations("dashboard.ui");
  const [berjalan, setBerjalan] = useState(false);

  async function ok() {
    setBerjalan(true);
    try {
      await onOk();
    } finally {
      setBerjalan(false);
    }
  }

  return (
    <Modal
      judul={judul}
      onTutup={onTutup}
      foot={
        <>
          <button className="btn btn-ghost" type="button" onClick={onTutup} disabled={berjalan}>
            {t("batal")}
          </button>
          <button
            className={bahaya ? "btn btn-danger" : "btn btn-blue"}
            type="button"
            onClick={ok}
            disabled={berjalan}
          >
            {berjalan ? t("simpan") : (labelOk ?? t("lanjutkan"))}
          </button>
        </>
      }
    >
      <p>{isi}</p>
    </Modal>
  );
}
