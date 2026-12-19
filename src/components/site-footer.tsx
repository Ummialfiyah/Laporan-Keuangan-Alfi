export function SiteFooter() {
  return (
    <footer className="no-print relative mt-auto border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-white/40 sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <p>© 2026 Keuangan Alfi · Laporan Keuangan Pribadi</p>
        <p className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-emerald-400/70" aria-hidden="true" />
          Data tersimpan lokal di perangkat Anda
        </p>
      </div>
    </footer>
  );
}
