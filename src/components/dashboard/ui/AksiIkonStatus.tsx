"use client";

import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";
import { Icon } from "./Icon";
import type { NamaIkon } from "./icons";

export function AksiIkonStatus({ ikon }: { ikon: NamaIkon }) {
  const { pending } = useLinkStatus();
  const t = useTranslations("dashboard.ui");

  return (
    <>
      <span className="aksi-pending-icon" aria-hidden="true">
        {pending ? <LoaderCircle size={15} strokeWidth={1.5} /> : <Icon nama={ikon} ukuran={15} />}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {pending ? t("sedangMemuat") : ""}
      </span>
    </>
  );
}
