import type { Metadata } from "next";
import { RekapLaporanView } from "@/components/laporan-koin/laporan-koin-view";

export const metadata: Metadata = {
  title: "Rekap Laporan",
  description:
    "Susun rekap laporan keuangan pribadi per periode dan kategori, lalu cetak atau unduh sebagai CSV.",
};

export default function RekapLaporanPage() {
  return <RekapLaporanView />;
}
