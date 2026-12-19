import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell>
      <div className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16 sm:px-6 lg:py-24">
        <div className="surface-card animate-fade-up relative w-full overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-emerald-400/14 blur-3xl"
          />
          <div className="relative">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
              <Compass className="size-6.5" aria-hidden="true" />
            </span>
            <p className="mt-5 font-display text-6xl leading-none font-extrabold tracking-[-0.04em] text-white sm:text-7xl">
              404
            </p>
            <h1 className="mt-4 font-display text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
              Halaman tidak ditemukan
            </h1>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-white/50">
              Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan. Kembali ke
              beranda untuk memilih menu Keuangan Alfi.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/"
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                <Home className="size-4.5" aria-hidden="true" />
                Kembali ke Beranda
              </Link>
              <Link
                href="/laporan-perolehan-koin"
                className={buttonClasses({ variant: "secondary", size: "lg" })}
              >
                <ArrowLeft className="size-4.5" aria-hidden="true" />
                Lihat Rekap Laporan
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
