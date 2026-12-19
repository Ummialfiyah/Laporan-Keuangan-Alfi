import type { Metadata } from "next";
import { DanaTabunganView } from "@/components/rekap-mobil/rekap-mobil-view";

export const metadata: Metadata = {
  title: "Dana Tabungan",
  description:
    "Pantau saldo dan progres tiap tujuan tabungan pribadi, lalu catat setoran dana baru.",
};

export default function DanaTabunganPage() {
  return <DanaTabunganView />;
}
