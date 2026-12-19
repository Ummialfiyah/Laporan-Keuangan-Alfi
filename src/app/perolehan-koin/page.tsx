import type { Metadata } from "next";
import { RencanaPembelianView } from "@/components/perolehan-koin/perolehan-koin-view";

export const metadata: Metadata = {
  title: "Rencana Pembelian",
  description:
    "Susun rencana pembelian, pantau dana terkumpul, dan kelola status tiap target belanja pribadi.",
};

export default function RencanaPembelianPage() {
  return <RencanaPembelianView />;
}
