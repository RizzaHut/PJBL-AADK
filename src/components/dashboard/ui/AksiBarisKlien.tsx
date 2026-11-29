"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import type { ActionResult } from "@/lib/actions/hasil";
import { ConfirmDialog } from "./ConfirmDialog";
import { Icon } from "./Icon";
import type { NamaIkon } from "./icons";
import { useKeputusan } from "./KeputusanProvider";
import { useToast } from "./Toast";

interface TombolHapusProps {
  /** aria-label dan judul tombol, mis. "Hapus post Joy-Con drift". */
  label: string;
  judul: string;
  /** Teks dampak yang ditampilkan di dialog. */
  isi: React.ReactNode;
  diblokir?: string;
  labelOk?: string;
  jalankan: () => Promise<ActionResult>;
  pesanSukses: string;
}

/** Tombol ikon hapus + dialog konfirmasi dampak. Server Action dipanggil setelah OK. */
export function TombolHapus({ label, judul, isi, diblokir, labelOk = "Hapus", jalankan, pesanSukses }: TombolHapusProps) {
  const [buka, setBuka] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function ok() {
    const h = await jalankan();
    setBuka(false);
    if (h.ok) {
      toast.tampil(h.pesan ?? pesanSukses);
      router.refresh();
    } else {
      toast.tampil(h.pesan);
    }
  }

  return (
    <>
      <button
        className="iconbtn danger"
        type="button"
        title={diblokir ?? label}
        aria-label={label}
        disabled={!!diblokir}
        onClick={() => setBuka(true)}
      >
        <Icon nama="trash" ukuran={15} />
      </button>
      {buka ? (
        <ConfirmDialog judul={judul} isi={isi} bahaya labelOk={labelOk} onOk={ok} onTutup={() => setBuka(false)} />
      ) : null}
    </>
  );
}

interface TombolTundaProps {
  kunci: string;
  label: string;
  ikon: NamaIkon;
  /** Dialog konfirmasi sebelum menunda; tanpa ini langsung menunda. */
  konfirmasi?: { judul: string; isi: React.ReactNode; labelOk: string };
  pesan: string;
  jalankan: () => Promise<ActionResult>;
}

/** Tombol ikon yang menyembunyikan baris dan menunda aksi 8 detik (ada Urungkan). */
export function TombolTunda({ kunci, label, ikon, konfirmasi, pesan, jalankan }: TombolTundaProps) {
  const { tunda } = useKeputusan();
  const [tanya, setTanya] = useState(false);

  const mulai = () => tunda({ kunci, pesan, jalankan });

  return (
    <>
      <button
        className="iconbtn"
        type="button"
        title={label}
        aria-label={label}
        onClick={() => (konfirmasi ? setTanya(true) : mulai())}
      >
        <Icon nama={ikon} ukuran={15} />
      </button>
      {tanya && konfirmasi ? (
        <ConfirmDialog
          judul={konfirmasi.judul}
          isi={konfirmasi.isi}
          bahaya
          labelOk={konfirmasi.labelOk}
          onOk={() => {
            setTanya(false);
            mulai();
          }}
          onTutup={() => setTanya(false)}
        />
      ) : null}
    </>
  );
}
