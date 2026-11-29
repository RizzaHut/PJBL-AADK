"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useToast } from "@/components/dashboard/ui/Toast";
import type { ActionResult } from "@/lib/actions/hasil";
import { JEDA_URUNGKAN_MS } from "@/lib/konstanta";

interface OpsiTunda {
  /** Kunci baris (id pengajuan atau kunci laporan); barisnya disembunyikan selama menunggu. */
  kunci: string;
  pesan: string;
  jalankan: () => Promise<ActionResult>;
  /** Tujuan tombol "Buka berikutnya"; `null` bila antrean habis, hilangkan bila tidak ada antrean. */
  berikutnyaHref?: string | null;
}

interface KeputusanApi {
  tunda: (opsi: OpsiTunda) => void;
}

const Ctx = createContext<KeputusanApi | null>(null);

export function useKeputusan(): KeputusanApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useKeputusan harus dipakai di dalam <KeputusanProvider>.");
  return ctx;
}

const selektor = (k: string) => `tr[data-key="${k.replace(/["\\]/g, "\\$&")}"]`;

/**
 * Keputusan moderasi ditahan JEDA_URUNGKAN_MS di klien sebelum Server Action dipanggil.
 * Urungkan membatalkan timer, jadi tidak ada operasi balik di database. Konsekuensi: bila
 * tab ditutup dalam jeda itu, keputusan tidak terkirim (aman, laporan tetap pending).
 */
export function KeputusanProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const router = useRouter();
  const [tertunda, setTertunda] = useState<string[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  // Peringatkan bila tab ditutup saat masih ada keputusan yang belum terkirim.
  useEffect(() => {
    if (!tertunda.length) return;
    const saatTutup = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", saatTutup);
    return () => window.removeEventListener("beforeunload", saatTutup);
  }, [tertunda.length]);

  function lepas(kunci: string) {
    timers.current.delete(kunci);
    setTertunda((lama) => lama.filter((k) => k !== kunci));
  }

  function tunda(o: OpsiTunda) {
    setTertunda((lama) => [...lama, o.kunci]);
    const timer = setTimeout(async () => {
      const hasil = await o.jalankan();
      if (hasil.ok) {
        router.refresh();
        // Tahan baris tersembunyi sebentar sampai data baru tiba, supaya tidak berkedip.
        setTimeout(() => lepas(o.kunci), 800);
      } else {
        lepas(o.kunci);
        toast.tampil(hasil.pesan);
      }
    }, JEDA_URUNGKAN_MS);
    timers.current.set(o.kunci, timer);

    const aksi = [
      {
        label: "Urungkan",
        onKlik: () => {
          clearTimeout(timer);
          lepas(o.kunci);
          toast.tampil("Keputusan diurungkan.");
        },
      },
    ];
    const berikutnya = o.berikutnyaHref;
    if (berikutnya) aksi.push({ label: "Buka berikutnya", onKlik: () => router.push(berikutnya) });
    // `null` = antrean sudah habis; `undefined` = konteks tanpa antrean (mis. hapus riwayat).
    toast.tampil(o.pesan + (berikutnya === null ? " Antrean kosong." : ""), { aksi, durasiMs: JEDA_URUNGKAN_MS });
  }

  return (
    <Ctx.Provider value={{ tunda }}>
      {children}
      {tertunda.length ? (
        <style>{tertunda.map((k) => `${selektor(k)}{display:none}`).join("\n")}</style>
      ) : null}
    </Ctx.Provider>
  );
}
