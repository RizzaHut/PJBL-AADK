import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { buatHref, type ParamTabel } from "@/lib/table-params";

export interface OpsiPil {
  nilai: string; // "" = Semua
  label: string;
  jumlah: number;
}

/** Filter status sebagai tautan (status tersimpan di URL). */
export async function Pills({
  basePath,
  param,
  opsi,
}: {
  basePath: string;
  param: ParamTabel;
  opsi: OpsiPil[];
}) {
  const t = await getTranslations("dashboard.ui");
  return (
    <div className="dt-pills" role="group" aria-label={t("filterStatus")}>
      {opsi.map((o) => (
        <Link
          key={o.nilai || "semua"}
          className="pill"
          href={buatHref(basePath, param, { status: o.nilai })}
          aria-current={param.status === o.nilai ? "true" : undefined}
          scroll={false}
        >
          {o.label} <b>{o.jumlah}</b>
        </Link>
      ))}
    </div>
  );
}
