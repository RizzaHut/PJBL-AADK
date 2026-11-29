export function EmptyState({
  judul,
  teks,
  children,
}: {
  judul: string;
  teks?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="dt-empty">
      <strong>{judul}</strong>
      {teks}
      {children ? <div style={{ marginTop: 14 }}>{children}</div> : null}
    </div>
  );
}
