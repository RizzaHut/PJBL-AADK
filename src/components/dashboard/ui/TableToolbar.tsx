"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { buatHref, type ParamTabel } from "@/lib/table-params";
import { Icon } from "./Icon";

export interface FilterSelect {
  kunci: string;
  label: string;
  opsi: { nilai: string; label: string }[];
}

interface TableToolbarProps {
  basePath: string;
  param: ParamTabel;
  placeholderCari?: string;
  filter?: FilterSelect[];
  children?: React.ReactNode;
}

const JEDA_CARI_MS = 300;

/**
 * Kotak cari + filter select. Semua perubahan ditulis ke URL (router.replace),
 * lalu Server Component membaca ulang datanya.
 */
export function TableToolbar({
  basePath,
  param,
  placeholderCari,
  filter = [],
  children,
}: TableToolbarProps) {
  const t = useTranslations("dashboard.ui");
  const router = useRouter();
  const [, mulai] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Teks yang sedang diketik, dan nilai q terakhir yang kita kirim ke URL.
  const [teks, setTeks] = useState(param.q);
  const [terkirim, setTerkirim] = useState(param.q);
  const [paramQSebelumnya, setParamQSebelumnya] = useState(param.q);

  // Sinkron dari URL hanya bila berubah dari luar (mis. "Atur ulang filter"),
  // bukan akibat ketikan kita sendiri (kalau tidak, huruf yang diketik saat
  // permintaan berjalan akan terhapus).
  if (param.q !== paramQSebelumnya) {
    setParamQSebelumnya(param.q);
    if (param.q !== terkirim) {
      setTeks(param.q);
      setTerkirim(param.q);
    }
  }

  const [filterOpt, setFilterOpt] = useOptimistic(
    param.filter,
    (saat: Record<string, string>, ubah: { kunci: string; nilai: string }) => ({
      ...saat,
      [ubah.kunci]: ubah.nilai,
    }),
  );

  function ubahCari(nilai: string) {
    setTeks(nilai);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const q = nilai.trim();
      setTerkirim(q);
      mulai(() => {
        router.replace(buatHref(basePath, param, { q }), { scroll: false });
      });
    }, JEDA_CARI_MS);
  }

  function ubahFilter(kunci: string, nilai: string) {
    mulai(() => {
      setFilterOpt({ kunci, nilai });
      router.replace(buatHref(basePath, param, { filter: { [kunci]: nilai } }), {
        scroll: false,
      });
    });
  }

  return (
    <div className="dt-toolbar">
      {placeholderCari === undefined ? null : (
        <div className="dt-search">
          <Icon nama="search" />
          <input
            type="search"
            value={teks}
            placeholder={placeholderCari || t("cari")}
            aria-label={t("cariDiTabel")}
            onChange={(e) => ubahCari(e.target.value)}
          />
        </div>
      )}
      <div className="dt-tools">
        {filter.map((f) => (
          <select
            key={f.kunci}
            className="sel"
            aria-label={f.label}
            value={filterOpt[f.kunci] ?? ""}
            onChange={(e) => ubahFilter(f.kunci, e.target.value)}
          >
            <option value="">{f.label}</option>
            {f.opsi.map((o) => (
              <option key={o.nilai} value={o.nilai}>
                {o.label}
              </option>
            ))}
          </select>
        ))}
        {children}
      </div>
    </div>
  );
}
