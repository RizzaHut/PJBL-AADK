import type { Nada } from "@/lib/labels";

/** Lencana status. Warna lewat kelas `.badge.<nada>`; titik selalu ada agar tidak bergantung warna saja. */
export function Badge({ nada, children }: { nada: Nada; children: React.ReactNode }) {
  return (
    <span className={`badge ${nada}`}>
      <i className="dot" aria-hidden="true" />
      {children}
    </span>
  );
}
