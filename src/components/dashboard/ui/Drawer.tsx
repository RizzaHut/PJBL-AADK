"use client";

import { useRouter } from "@/i18n/navigation";
import { LapisDialog } from "./LapisDialog";

interface DrawerProps {
  judul: string;
  /** URL tujuan saat ditutup (biasanya halaman yang sama tanpa ?detail). */
  tutupHref: string;
  children: React.ReactNode;
  foot?: React.ReactNode;
}

/**
 * Drawer detail yang digerakkan URL: halaman merender <Drawer> bila ada ?detail=<id>,
 * jadi bisa di-bookmark dan tombol Back menutupnya.
 */
export function Drawer({ judul, tutupHref, children, foot }: DrawerProps) {
  const router = useRouter();
  return (
    <LapisDialog
      jenis="drawer"
      judul={judul}
      foot={foot}
      onTutup={() => router.replace(tutupHref, { scroll: false })}
    >
      {children}
    </LapisDialog>
  );
}
