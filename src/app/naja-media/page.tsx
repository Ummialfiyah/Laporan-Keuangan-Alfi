import type { Metadata } from "next";
import { WishlistView } from "@/components/naja-media/naja-media-view";

export const metadata: Metadata = {
  title: "Wishlist-ku",
  description:
    "Kelola daftar barang impian beserta perkiraan harga, prioritas, toko, dan status pembelian.",
};

export default function WishlistPage() {
  return <WishlistView />;
}
