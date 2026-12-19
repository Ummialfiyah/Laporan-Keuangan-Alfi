import type { Metadata } from "next";
import { AdminView } from "@/components/admin/admin-view";

export const metadata: Metadata = {
  title: "Panel Admin",
  description:
    "Masuk ke panel admin demo Keuangan Alfi untuk memantau transaksi, rencana pembelian, wishlist, dan dana tabungan.",
};

export default function AdminPage() {
  return <AdminView />;
}
