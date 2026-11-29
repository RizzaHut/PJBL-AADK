"use client";

interface PilihanProps<T extends string> {
  label: string;
  nilai: T | "";
  opsi: { nilai: T; label: string }[];
  onChange: (v: T) => void;
}

/** Pilihan satu dari beberapa (tombol `.choice`, `aria-pressed`). */
export function Pilihan<T extends string>({ label, nilai, opsi, onChange }: PilihanProps<T>) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {opsi.map((o) => (
        <button key={o.nilai} type="button" aria-pressed={o.nilai === nilai} onClick={() => onChange(o.nilai)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
