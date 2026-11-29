import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { Icon } from "./Icon";
import { buatHref, type ParamTabel } from "@/lib/table-params";

interface PaginationProps {
  basePath: string;
  param: ParamTabel;
  halaman: number;
  jumlahHalaman: number;
}

/** Daftar nomor halaman: 1, sekitar halaman aktif, dan terakhir; sisanya "…". */
function daftarHalaman(sekarang: number, total: number): (number | "gap")[] {
  const out: (number | "gap")[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - sekarang) <= 1) out.push(i);
    else if (out[out.length - 1] !== "gap") out.push("gap");
  }
  return out;
}

export async function Pagination({ basePath, param, halaman, jumlahHalaman }: PaginationProps) {
  const t = await getTranslations("dashboard.ui");
  const href = (hal: number) => buatHref(basePath, param, { hal });

  return (
    <nav className="pager" aria-label={t("halamanKe", { nomor: halaman })}>
      <Link
        href={href(Math.max(1, halaman - 1))}
        aria-label={t("halamanSebelumnya")}
        aria-disabled={halaman === 1}
        tabIndex={halaman === 1 ? -1 : undefined}
        scroll={false}
      >
        <Icon nama="chev-l" ukuran={14} />
      </Link>
      {daftarHalaman(halaman, jumlahHalaman).map((h, i) =>
        h === "gap" ? (
          <span className="gap" key={`gap-${i}`}>
            …
          </span>
        ) : (
          <Link
            key={h}
            href={href(h)}
            aria-current={h === halaman ? "page" : undefined}
            aria-label={t("halamanKe", { nomor: h })}
            scroll={false}
          >
            {h}
          </Link>
        ),
      )}
      <Link
        href={href(Math.min(jumlahHalaman, halaman + 1))}
        aria-label={t("halamanBerikutnya")}
        aria-disabled={halaman === jumlahHalaman}
        tabIndex={halaman === jumlahHalaman ? -1 : undefined}
        scroll={false}
      >
        <Icon nama="chev-r" ukuran={14} />
      </Link>
    </nav>
  );
}
