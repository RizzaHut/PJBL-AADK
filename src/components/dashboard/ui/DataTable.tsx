import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { buatHref, type HasilTabel, type ParamTabel } from "@/lib/table-params";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { Pills, type OpsiPil } from "./Pills";
import { TableToolbar, type FilterSelect } from "./TableToolbar";

export interface Kolom<T> {
  kunci: string;
  label: string;
  /** Lebar kolom CSS, mis. "120px". */
  lebar?: string;
  /** Rata kanan + urut numerik. */
  angka?: boolean;
  /** Default true. */
  bisaUrut?: boolean;
  /** Isi sel; default menampilkan nilai mentah. */
  sel?: (baris: T) => React.ReactNode;
}

interface DataTableProps<T> {
  kolom: Kolom<T>[];
  hasil: HasilTabel<T>;
  param: ParamTabel;
  /** Path TANPA locale, mis. "/moderator/laporan". */
  basePath: string;
  kunciBaris: (baris: T) => string;
  /** Sel kolom "Aksi" per baris (tautan ikon). Tanpa ini kolom Aksi tidak muncul. */
  aksi?: (baris: T) => React.ReactNode;
  placeholderCari?: string;
  filter?: FilterSelect[];
  pil?: OpsiPil[];
  /** Isi tambahan di toolbar (mis. tombol "Tambah"). */
  toolbar?: React.ReactNode;
  kosong?: { judul: string; teks?: string };
  /** Status bawaan pil; tidak dihitung sebagai "filter aktif" untuk teks kosong. */
  statusBawaan?: string;
  /** Sembunyikan toolbar dan pager untuk tabel kecil (<= 5 baris, tanpa filter). */
  ringkas?: boolean;
}

/**
 * Tabel server-driven: pencarian, filter, urutan, dan halaman hidup di URL.
 * Server Component; hanya TableToolbar yang Client Component.
 */
export async function DataTable<T extends object>({
  kolom,
  hasil,
  param,
  basePath,
  kunciBaris,
  aksi,
  placeholderCari,
  filter,
  pil,
  toolbar,
  kosong,
  ringkas,
  statusBawaan,
}: DataTableProps<T>) {
  const t = await getTranslations("dashboard.ui");
  const adaFilter = Boolean(
    param.q || (param.status && param.status !== statusBawaan) || Object.keys(param.filter).length,
  );
  const jumlahKolom = kolom.length + (aksi ? 1 : 0);
  const nilai = (b: T, k: string): unknown => (b as Record<string, unknown>)[k];

  const kelas = ["dtx"];
  if (ringkas) kelas.push("dt-small");
  if (hasil.jumlahHalaman <= 1) kelas.push("dt-onepage");

  return (
    <div className={kelas.join(" ")}>
      {pil ? <Pills basePath={basePath} param={param} opsi={pil} /> : null}
      {placeholderCari !== undefined || filter?.length || toolbar ? (
        <TableToolbar
          basePath={basePath}
          param={param}
          placeholderCari={placeholderCari}
          filter={filter}
        >
          {toolbar}
        </TableToolbar>
      ) : null}

      <div className="dt-card">
        <div className="dt-scroll">
          <table className="dt">
            <thead>
              <tr>
                {kolom.map((k) => {
                  const bisaUrut = k.bisaUrut !== false;
                  const aktif = param.urut === k.kunci;
                  const kelasTh = [k.angka ? "num" : "", bisaUrut ? "sortable" : ""]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <th
                      key={k.kunci}
                      className={kelasTh || undefined}
                      style={k.lebar ? { width: k.lebar } : undefined}
                      aria-sort={
                        aktif ? (param.arah === "asc" ? "ascending" : "descending") : undefined
                      }
                    >
                      {bisaUrut ? (
                        <Link
                          className="sortlink"
                          scroll={false}
                          href={buatHref(basePath, param, {
                            urut: k.kunci,
                            arah: aktif && param.arah === "asc" ? "desc" : "asc",
                          })}
                        >
                          {k.label}
                          <span className="sortmark" aria-hidden="true">
                            {aktif && param.arah === "desc" ? "▼" : "▲"}
                          </span>
                        </Link>
                      ) : (
                        k.label
                      )}
                    </th>
                  );
                })}
                {aksi ? <th className="actions">{t("aksi")}</th> : null}
              </tr>
            </thead>
            <tbody>
              {hasil.total === 0 ? (
                <tr>
                  <td colSpan={jumlahKolom}>
                    {adaFilter ? (
                      <EmptyState judul={t("tidakAda")} teks={t("ubahFilter")}>
                        <Link className="btn btn-ghost btn-sm" href={basePath} scroll={false}>
                          {t("aturUlang")}
                        </Link>
                      </EmptyState>
                    ) : (
                      <EmptyState
                        judul={kosong?.judul ?? t("belumAda")}
                        teks={kosong?.teks ?? t("dataMuncul")}
                      />
                    )}
                  </td>
                </tr>
              ) : (
                hasil.baris.map((b) => (
                  <tr key={kunciBaris(b)} data-key={kunciBaris(b)}>
                    {kolom.map((k) => (
                      <td key={k.kunci} className={k.angka ? "num" : undefined} data-l={k.label}>
                        {k.sel ? k.sel(b) : String(nilai(b, k.kunci) ?? "")}
                      </td>
                    ))}
                    {aksi ? <td className="actions">{aksi(b)}</td> : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="dt-foot">
          <div className="dt-count">
            {hasil.total
              ? t("menampilkan", { mulai: hasil.mulai, akhir: hasil.akhir, total: hasil.total })
              : t("nolData")}
          </div>
          <Pagination
            basePath={basePath}
            param={param}
            halaman={hasil.halaman}
            jumlahHalaman={hasil.jumlahHalaman}
          />
        </div>
      </div>
    </div>
  );
}
