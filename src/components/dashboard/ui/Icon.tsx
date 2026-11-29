import { IKON, type NamaIkon } from "./icons";

interface IconProps {
  nama: NamaIkon;
  ukuran?: number;
  className?: string;
}

/** Ikon garis 16x16. Dekoratif (aria-hidden); beri label pada tombol/tautan induknya. */
export function Icon({ nama, ukuran = 16, className }: IconProps) {
  return (
    <svg
      className={className ? `ic ${className}` : "ic"}
      width={ukuran}
      height={ukuran}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: IKON[nama] }}
    />
  );
}
