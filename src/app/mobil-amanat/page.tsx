import type { Metadata } from "next";
import { InputPenggunaanDanaView } from "@/components/mobil-amanat/mobil-amanat-view";

export const metadata: Metadata = {
  title: "Input Penggunaan Dana",
  description:
    "Catat pengeluaran harian berdasarkan kategori, metode pembayaran, dan anggaran bulanan pribadi.",
};

export default function InputPenggunaanDanaPage() {
  return <InputPenggunaanDanaView />;
}
