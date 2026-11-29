export interface PasanganKV {
  label: string;
  nilai: React.ReactNode;
}

/** Daftar label/nilai untuk isi drawer detail. */
export function KV({ item }: { item: PasanganKV[] }) {
  return (
    <dl className="kv">
      {item.map((p) => (
        <div key={p.label} style={{ display: "contents" }}>
          <dt>{p.label}</dt>
          <dd>{p.nilai}</dd>
        </div>
      ))}
    </dl>
  );
}
