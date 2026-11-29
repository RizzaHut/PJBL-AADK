"use client";

import { useState } from "react";
import { Icon } from "./Icon";

interface ChipInputProps {
  id: string;
  label: string;
  placeholder?: string;
  hint?: string;
  nilai: string[];
  onChange: (n: string[]) => void;
  galat?: string;
  maksPanjang?: number;
}

/** Input daftar teks: ketik lalu Enter atau Tambah, tiap isi tampil sebagai chip yang bisa dihapus. */
export function ChipInput({ id, label, placeholder, hint, nilai, onChange, galat, maksPanjang = 80 }: ChipInputProps) {
  const [teks, setTeks] = useState("");

  function tambah() {
    const v = teks.trim();
    if (!v) return;
    if (!nilai.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...nilai, v]);
    setTeks("");
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="inline-add">
        <input
          className={galat ? "inp invalid" : "inp"}
          id={id}
          value={teks}
          maxLength={maksPanjang}
          placeholder={placeholder}
          aria-describedby={`${id}-hint${galat ? ` ${id}-err` : ""}`}
          aria-invalid={galat ? true : undefined}
          onChange={(e) => setTeks(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              tambah();
            }
          }}
        />
        <button type="button" className="btn btn-ghost" onClick={tambah}>
          Tambah
        </button>
      </div>
      <div className="hint" id={`${id}-hint`}>
        {hint}
      </div>
      {galat ? (
        <div className="fld-err" id={`${id}-err`} role="alert">
          {galat}
        </div>
      ) : null}
      {nilai.length ? (
        <div className="chiprow">
          {nilai.map((v, i) => (
            <span className="chip" key={v}>
              {v}
              <button type="button" aria-label={`Hapus ${v}`} onClick={() => onChange(nilai.filter((_, j) => j !== i))}>
                <Icon nama="x" ukuran={13} />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
