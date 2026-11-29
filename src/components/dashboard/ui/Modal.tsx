"use client";

import { LapisDialog } from "./LapisDialog";

interface ModalProps {
  judul: string;
  onTutup: () => void;
  children: React.ReactNode;
  foot?: React.ReactNode;
  lebar?: string;
}

/** Modal yang dikendalikan state induk: render hanya saat terbuka. */
export function Modal({ judul, onTutup, children, foot, lebar }: ModalProps) {
  return (
    <LapisDialog jenis="modal" judul={judul} onTutup={onTutup} foot={foot} lebar={lebar}>
      {children}
    </LapisDialog>
  );
}
