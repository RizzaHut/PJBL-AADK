import { Link } from "@/i18n/navigation";
import { AksiIkonStatus } from "./AksiIkonStatus";
import type { NamaIkon } from "./icons";

interface AksiIkonProps {
  href: string;
  label: string;
  ikon: NamaIkon;
  bahaya?: boolean;
}

/** Tombol ikon berupa tautan, untuk kolom Aksi (detail lewat ?detail=<id>). */
export function AksiIkon({ href, label, ikon, bahaya }: AksiIkonProps) {
  return (
    <Link
      className={bahaya ? "iconbtn danger" : "iconbtn"}
      href={href}
      title={label}
      aria-label={label}
      scroll={false}
    >
      <AksiIkonStatus ikon={ikon} />
    </Link>
  );
}

/** Tombol teks kecil bergaya `.rowbtn`, mis. "Periksa bukti". */
export function AksiTeks({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="rowbtn" href={href} scroll={false}>
      {children}
    </Link>
  );
}
