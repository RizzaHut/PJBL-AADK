"use client";

import { createContext, useContext, useRef, useState } from "react";

interface OpsiToast {
  /** Tombol aksi di toast, mis. "Urungkan". Tombol terakhir tampil menonjol. */
  aksi?: { label: string; onKlik: () => void }[];
  durasiMs?: number;
}

interface ToastApi {
  tampil: (pesan: string, opsi?: OpsiToast) => void;
}

interface Keadaan {
  pesan: string;
  aksi?: OpsiToast["aksi"];
  terlihat: boolean;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>.");
  return ctx;
}

/**
 * Satu toast pada satu waktu (sama seperti prototipe). Elemen role="status" selalu
 * ada di DOM supaya pembaca layar menangkap perubahan teksnya.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [k, setK] = useState<Keadaan>({ pesan: "", terlihat: false });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function sembunyi() {
    setK((lama) => ({ ...lama, terlihat: false }));
  }

  function tampil(pesan: string, opsi?: OpsiToast) {
    clearTimeout(timer.current);
    setK({ pesan, aksi: opsi?.aksi, terlihat: true });
    timer.current = setTimeout(sembunyi, opsi?.durasiMs ?? (opsi?.aksi ? 9000 : 2600));
  }

  return (
    <ToastContext.Provider value={{ tampil }}>
      {children}
      <div className={`${k.aksi?.length ? "toast2" : "toast"}${k.terlihat ? " on" : ""}`} role="status" aria-live="polite">
        <span>{k.pesan}</span>
        {k.aksi?.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => {
              clearTimeout(timer.current);
              sembunyi();
              a.onKlik();
            }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
