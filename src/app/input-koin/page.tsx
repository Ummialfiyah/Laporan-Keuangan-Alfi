import type { Metadata } from "next";
import { InputAlurDanaView } from "@/components/input-koin/input-koin-view";

export const metadata: Metadata = {
  title: "Input Alur Dana",
  description:
    "Catat dana masuk dari gaji, bonus, usaha, investasi, dan sumber pemasukan pribadi lainnya.",
};

export default function InputAlurDanaPage() {
  return <InputAlurDanaView />;
}
