interface PageHeaderProps {
  judul: string;
  sub?: string;
  /** Tombol aksi di kanan (mis. "Tambah konsol"). */
  aksi?: React.ReactNode;
}

export function PageHeader({ judul, sub, aksi }: PageHeaderProps) {
  return (
    <div className="page-head">
      <div>
        <h1 className="title">{judul}</h1>
        {sub ? <p className="sub">{sub}</p> : null}
      </div>
      {aksi ? <div className="row-flex">{aksi}</div> : null}
    </div>
  );
}
