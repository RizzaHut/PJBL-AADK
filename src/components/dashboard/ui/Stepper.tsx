"use client";

import { Icon } from "./Icon";

interface StepperProps {
  /** Judul tiap langkah, berurutan. */
  langkah: string[];
  aktif: number;
  /** Indeks tertinggi yang boleh dibuka (langkah di atasnya dinonaktifkan). */
  maks: number;
  onPilih: (i: number) => void;
}

/** Penanda langkah form bertahap: aktif, selesai, atau terkunci. Satu tombol per langkah. */
export function Stepper({ langkah, aktif, maks, onPilih }: StepperProps) {
  return (
    <div className="card tf-steps" style={{ marginBottom: 14 }}>
      <div className="steps">
        {langkah.map((s, i) => (
          <span key={s} style={{ display: "contents" }}>
            <button
              type="button"
              className="step"
              data-state={i === aktif ? "active" : i < aktif || i <= maks ? "done" : ""}
              disabled={i > maks}
              aria-current={i === aktif ? "step" : undefined}
              onClick={() => onPilih(i)}
            >
              <span className="n">{i < aktif ? <Icon nama="check" ukuran={14} /> : i + 1}</span>
              <span>{s}</span>
            </button>
            {i < langkah.length - 1 ? <span className="step-line" /> : null}
          </span>
        ))}
      </div>
    </div>
  );
}
