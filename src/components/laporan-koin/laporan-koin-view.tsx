"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  Download,
  Printer,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { SAVINGS_TABS, ModuleTabs } from "@/components/module-tabs";
import { Button } from "@/components/ui/button";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TODAY,
  TODAY_LABEL,
} from "@/lib/data";
import {
  formatCurrency,
  formatDateId,
  monthLabelFromKey,
  monthKey,
  romanMonth,
} from "@/lib/format";
import { useData, useToast } from "@/lib/store";
import type { CashFlow } from "@/lib/types";
import { cn } from "@/lib/cn";

type TypeFilter = "Semua" | "Pemasukan" | "Pengeluaran";

function categoryRows(flows: CashFlow[], total: number) {
  const map = new Map<string, { count: number; total: number }>();
  for (const flow of flows) {
    const current = map.get(flow.category) ?? { count: 0, total: 0 };
    current.count += 1;
    current.total += flow.amount;
    map.set(flow.category, current);
  }
  return [...map.entries()]
    .map(([category, value]) => ({
      category,
      count: value.count,
      total: value.total,
      share: total > 0 ? Math.round((value.total / total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

function csvCell(value: string | number) {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function RekapLaporanView() {
  const { flows, savings } = useData();
  const { pushToast } = useToast();

  const [period, setPeriod] = useState("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [includeDetail, setIncludeDetail] = useState(true);

  const months = useMemo(() => {
    const keys = new Set(flows.map((flow) => monthKey(flow.date)));
    return [...keys].sort((a, b) => b.localeCompare(a));
  }, [flows]);

  const activePeriod = period === "all" || months.includes(period) ? period : "all";

  const categoryOptions = useMemo<string[]>(() => {
    if (typeFilter === "Pemasukan") return [...INCOME_CATEGORIES];
    if (typeFilter === "Pengeluaran") return [...EXPENSE_CATEGORIES];
    return [...new Set<string>([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])];
  }, [typeFilter]);

  const activeCategory =
    categoryFilter === "Semua" || categoryOptions.includes(categoryFilter)
      ? categoryFilter
      : "Semua";

  const filteredFlows = useMemo(() => {
    return flows
      .filter((flow) => activePeriod === "all" || monthKey(flow.date) === activePeriod)
      .filter((flow) => typeFilter === "Semua" || flow.type === typeFilter)
      .filter((flow) => activeCategory === "Semua" || flow.category === activeCategory)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [flows, activePeriod, typeFilter, activeCategory]);

  const summary = useMemo(() => {
    const incomeFlows = filteredFlows.filter((flow) => flow.type === "Pemasukan");
    const expenseFlows = filteredFlows.filter((flow) => flow.type === "Pengeluaran");
    const totalIncome = incomeFlows.reduce((sum, flow) => sum + flow.amount, 0);
    const totalExpense = expenseFlows.reduce((sum, flow) => sum + flow.amount, 0);
    const net = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.round((net / totalIncome) * 100) : 0;
    return {
      totalIncome,
      totalExpense,
      net,
      savingsRate,
      count: filteredFlows.length,
      incomeRows: categoryRows(incomeFlows, totalIncome),
      expenseRows: categoryRows(expenseFlows, totalExpense),
    };
  }, [filteredFlows]);

  const savingsSummary = useMemo(() => {
    const totalCurrent = savings.reduce((sum, goal) => sum + goal.currentAmount, 0);
    const totalTarget = savings.reduce((sum, goal) => sum + goal.targetAmount, 0);
    return {
      totalCurrent,
      totalTarget,
      percent: totalTarget ? Math.round((totalCurrent / totalTarget) * 100) : 0,
    };
  }, [savings]);

  const periodLabel = activePeriod === "all" ? "Semua Periode" : monthLabelFromKey(activePeriod);
  const reportDate = activePeriod === "all" ? TODAY : `${activePeriod}-01`;
  const reportMonth = Number(reportDate.slice(5, 7));
  const reportYear = reportDate.slice(0, 4);
  const reportNumber = `042/LAP-KEU/ALFI/${romanMonth(reportMonth || 12)}/${reportYear}`;

  function handleResetSettings() {
    setPeriod("all");
    setTypeFilter("Semua");
    setCategoryFilter("Semua");
    setIncludeDetail(true);
    pushToast({
      title: "Pengaturan laporan direset",
      description: "Laporan kembali menampilkan semua periode dan transaksi.",
      variant: "info",
    });
  }

  function handlePrint() {
    pushToast({
      title: "Menyiapkan cetak laporan",
      description: "Pilih printer atau Simpan sebagai PDF pada dialog cetak.",
      variant: "info",
    });
    window.setTimeout(() => window.print(), 150);
  }

  function handleExport() {
    const header = ["ID", "Tanggal", "Jenis", "Keterangan", "Kategori", "Metode", "Nominal", "Catatan"];
    const rows = filteredFlows.map((flow) => [
      flow.id,
      flow.date,
      flow.type,
      flow.title,
      flow.category,
      flow.method,
      flow.amount,
      flow.note ?? "",
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap-laporan-${activePeriod === "all" ? "semua" : activePeriod}-${TODAY}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushToast({
      title: "CSV laporan diunduh",
      description: `${filteredFlows.length} transaksi diekspor ke file CSV.`,
    });
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <ModuleTabs
          items={SAVINGS_TABS}
          ariaLabel="Modul Tabungan"
          className="animate-fade-up mb-6"
        />

        <div className="no-print">
          <PageHeader
            eyebrow="Pelaporan"
            title="Rekap Laporan"
            description="Susun ringkasan keuangan pribadi berdasarkan periode, jenis transaksi, dan kategori, lalu cetak atau unduh sebagai CSV."
            crumbs={[
              { label: "Beranda", href: "/" },
              { label: "Tabungan" },
              { label: "Rekap Laporan" },
            ]}
            actions={
              <>
                <Button variant="secondary" onClick={handleExport}>
                  <Download className="size-4" aria-hidden="true" />
                  Unduh CSV
                </Button>
                <Button onClick={handlePrint}>
                  <Printer className="size-4" aria-hidden="true" />
                  Cetak Laporan
                </Button>
              </>
            }
          />
        </div>

        <section
          aria-label="Pengaturan laporan"
          className="no-print surface-card animate-fade-up delay-1 mt-7 rounded-3xl p-5 sm:p-6"
        >
          <div className="grid gap-4 lg:grid-cols-3">
            <div>
              <label htmlFor="report-period" className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-white/70">
                <CalendarDays className="size-3.5 text-emerald-300" aria-hidden="true" />
                Periode Laporan
              </label>
              <select
                id="report-period"
                value={activePeriod}
                onChange={(event) => setPeriod(event.target.value)}
                className="field-control"
              >
                <option value="all" className="bg-[#0d1711]">
                  Semua Periode
                </option>
                {months.map((key) => (
                  <option key={key} value={key} className="bg-[#0d1711]">
                    {monthLabelFromKey(key)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-type" className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-white/70">
                <ChartColumn className="size-3.5 text-emerald-300" aria-hidden="true" />
                Jenis Transaksi
              </label>
              <select
                id="report-type"
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value as TypeFilter);
                  setCategoryFilter("Semua");
                }}
                className="field-control"
              >
                <option value="Semua" className="bg-[#0d1711]">
                  Semua Transaksi
                </option>
                <option value="Pemasukan" className="bg-[#0d1711]">
                  Pemasukan
                </option>
                <option value="Pengeluaran" className="bg-[#0d1711]">
                  Pengeluaran
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="report-category" className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-white/70">
                <Wallet className="size-3.5 text-emerald-300" aria-hidden="true" />
                Kategori
              </label>
              <select
                id="report-category"
                value={activeCategory}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="field-control"
              >
                <option value="Semua" className="bg-[#0d1711]">
                  Semua Kategori
                </option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category} className="bg-[#0d1711]">
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <label
              htmlFor="report-detail-toggle"
              className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-white/70"
            >
              <input
                id="report-detail-toggle"
                type="checkbox"
                checked={includeDetail}
                onChange={(event) => setIncludeDetail(event.target.checked)}
                className="size-4 cursor-pointer accent-emerald-400"
              />
              Sertakan rincian transaksi
            </label>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/45">
              <span>
                Laporan aktif:{" "}
                <span className="font-semibold text-white/80">
                  {periodLabel}
                  {typeFilter !== "Semua" ? ` · ${typeFilter}` : ""}
                  {activeCategory !== "Semua" ? ` · ${activeCategory}` : ""}
                </span>
              </span>
              <span className="tabular-nums">
                {summary.count} transaksi · Pemasukan {formatCurrency(summary.totalIncome)} ·
                Pengeluaran {formatCurrency(summary.totalExpense)}
              </span>
              <button
                type="button"
                onClick={handleResetSettings}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-emerald-300 transition hover:bg-emerald-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset pengaturan
              </button>
            </div>
          </div>
        </section>

        <div className="print-area mt-6">
          <article
            aria-label="Dokumen rekap laporan keuangan"
            className="report-paper relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl px-5 py-8 sm:px-10 sm:py-10"
          >
            <header className="flex flex-col gap-5 border-b border-[#dbe6de] pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-3.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#14532d] text-white shadow-[0_10px_24px_-14px_rgba(20,83,45,0.8)]">
                  <Wallet className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-[17px] font-extrabold tracking-[0.04em] text-[#14532d]">
                    KEUANGAN ALFI
                  </p>
                  <p className="mt-1 text-[11px] font-semibold tracking-[0.16em] text-[#5c6b61] uppercase">
                    Laporan Keuangan Pribadi
                  </p>
                </div>
              </div>
              <div className="text-[12px] leading-5 text-[#5c6b61] sm:text-right">
                <p>
                  Nomor: <span className="font-semibold text-[#16241b]">{reportNumber}</span>
                </p>
                <p>Tanggal cetak: {TODAY_LABEL}</p>
                <p>Aplikasi: Keuangan Alfi</p>
              </div>
            </header>

            <div className="mt-6 text-center">
              <p className="text-[11px] font-bold tracking-[0.24em] text-[#15803d] uppercase">
                Rekap Laporan Keuangan
              </p>
              <h1 className="mt-2 font-display text-[26px] leading-tight font-bold tracking-[-0.025em] text-[#16241b] sm:text-[32px]">
                Laporan Keuangan Pribadi
              </h1>
              <p className="mt-2.5 text-[13px] text-[#5c6b61]">
                Periode <span className="font-semibold text-[#16241b]">{periodLabel}</span>
                {" · "}
                {typeFilter === "Semua" ? "Semua Transaksi" : typeFilter}
                {activeCategory !== "Semua" ? ` · Kategori ${activeCategory}` : ""}
              </p>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#dbe6de] bg-[#f3f8f4] px-4 py-3.5">
                <p className="text-[11px] font-medium tracking-wide text-[#5c6b61]">
                  Total Pemasukan
                </p>
                <p className="mt-2 font-display text-[21px] leading-none font-bold tracking-[-0.02em] text-[#15803d] tabular-nums">
                  {formatCurrency(summary.totalIncome)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#dbe6de] bg-[#f3f8f4] px-4 py-3.5">
                <p className="text-[11px] font-medium tracking-wide text-[#5c6b61]">
                  Total Pengeluaran
                </p>
                <p className="mt-2 font-display text-[21px] leading-none font-bold tracking-[-0.02em] text-[#b91c1c] tabular-nums">
                  {formatCurrency(summary.totalExpense)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#dbe6de] bg-[#f3f8f4] px-4 py-3.5">
                <p className="text-[11px] font-medium tracking-wide text-[#5c6b61]">
                  Arus Kas Bersih
                </p>
                <p
                  className={cn(
                    "mt-2 font-display text-[21px] leading-none font-bold tracking-[-0.02em] tabular-nums",
                    summary.net >= 0 ? "text-[#14532d]" : "text-[#b91c1c]",
                  )}
                >
                  {formatCurrency(summary.net)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#dbe6de] bg-[#f3f8f4] px-4 py-3.5">
                <p className="text-[11px] font-medium tracking-wide text-[#5c6b61]">
                  Rasio Tabungan
                </p>
                <p className="mt-2 font-display text-[21px] leading-none font-bold tracking-[-0.02em] text-[#16241b] tabular-nums">
                  {summary.savingsRate}%
                </p>
              </div>
            </div>

            <p className="mt-4 text-[12px] leading-5 text-[#5c6b61]">
              Ringkasan mencakup {summary.count} transaksi. Pemasukan berasal dari{" "}
              {summary.incomeRows.length} kategori dan pengeluaran dari{" "}
              {summary.expenseRows.length} kategori.
            </p>

            <section className="mt-8">
              <h2 className="font-display text-[16px] font-bold tracking-[-0.01em] text-[#16241b]">
                A. Ringkasan Kategori Pengeluaran
              </h2>
              {summary.expenseRows.length === 0 ? (
                <p className="mt-3 text-[13px] text-[#5c6b61]">
                  Belum ada pengeluaran pada filter ini.
                </p>
              ) : (
                <div className="mt-3 overflow-hidden rounded-2xl border border-[#dbe6de]">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-[#eef5f0] text-[11px] tracking-wide text-[#5c6b61] uppercase">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Kategori</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Transaksi</th>
                        <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">Porsi</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.expenseRows.map((row) => (
                        <tr key={row.category} className="border-t border-[#e7efe9]">
                          <td className="px-4 py-3 font-semibold text-[#16241b]">{row.category}</td>
                          <td className="px-4 py-3 text-right text-[#5c6b61] tabular-nums">
                            {row.count}
                          </td>
                          <td className="hidden px-4 py-3 sm:table-cell">
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#e3ece5]">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#b91c1c] to-[#f87171]"
                                  style={{ width: `${Math.max(4, row.share)}%` }}
                                />
                              </div>
                              <span className="w-9 text-[11.5px] text-[#5c6b61] tabular-nums">
                                {row.share}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#16241b] tabular-nums">
                            {formatCurrency(row.total)}
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#dbe6de] bg-[#f3f8f4] font-bold">
                        <td className="px-4 py-3 text-[#16241b]" colSpan={3}>
                          Total Pengeluaran
                        </td>
                        <td className="px-4 py-3 text-right text-[#b91c1c] tabular-nums">
                          {formatCurrency(summary.totalExpense)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="mt-8">
              <h2 className="font-display text-[16px] font-bold tracking-[-0.01em] text-[#16241b]">
                B. Ringkasan Kategori Pemasukan
              </h2>
              {summary.incomeRows.length === 0 ? (
                <p className="mt-3 text-[13px] text-[#5c6b61]">
                  Belum ada pemasukan pada filter ini.
                </p>
              ) : (
                <div className="mt-3 overflow-hidden rounded-2xl border border-[#dbe6de]">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-[#eef5f0] text-[11px] tracking-wide text-[#5c6b61] uppercase">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Kategori</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Transaksi</th>
                        <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">Porsi</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.incomeRows.map((row) => (
                        <tr key={row.category} className="border-t border-[#e7efe9]">
                          <td className="px-4 py-3 font-semibold text-[#16241b]">{row.category}</td>
                          <td className="px-4 py-3 text-right text-[#5c6b61] tabular-nums">
                            {row.count}
                          </td>
                          <td className="hidden px-4 py-3 sm:table-cell">
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#e3ece5]">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#15803d] to-[#4ade80]"
                                  style={{ width: `${Math.max(4, row.share)}%` }}
                                />
                              </div>
                              <span className="w-9 text-[11.5px] text-[#5c6b61] tabular-nums">
                                {row.share}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#16241b] tabular-nums">
                            {formatCurrency(row.total)}
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#dbe6de] bg-[#f3f8f4] font-bold">
                        <td className="px-4 py-3 text-[#16241b]" colSpan={3}>
                          Total Pemasukan
                        </td>
                        <td className="px-4 py-3 text-right text-[#15803d] tabular-nums">
                          {formatCurrency(summary.totalIncome)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {includeDetail ? (
              <section className="mt-8">
                <h2 className="font-display text-[16px] font-bold tracking-[-0.01em] text-[#16241b]">
                  C. Rincian Transaksi
                </h2>
                {filteredFlows.length === 0 ? (
                  <p className="mt-3 text-[13px] text-[#5c6b61]">
                    Tidak ada transaksi pada filter ini.
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto rounded-2xl border border-[#dbe6de]">
                    <table className="w-full min-w-[680px] text-left text-[12.5px]">
                      <thead className="bg-[#eef5f0] text-[11px] tracking-wide text-[#5c6b61] uppercase">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Tanggal</th>
                          <th className="px-4 py-2.5 font-semibold">Keterangan</th>
                          <th className="px-4 py-2.5 font-semibold">Kategori</th>
                          <th className="px-4 py-2.5 font-semibold">Metode</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Nominal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFlows.map((flow) => {
                          const income = flow.type === "Pemasukan";
                          return (
                            <tr key={flow.id} className="border-t border-[#e7efe9]">
                              <td className="px-4 py-2.5 whitespace-nowrap text-[#5c6b61]">
                                {formatDateId(flow.date)}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className="inline-flex items-center gap-2 font-semibold text-[#16241b]">
                                  {income ? (
                                    <ArrowDownLeft className="size-3.5 text-[#15803d]" aria-hidden="true" />
                                  ) : (
                                    <ArrowUpRight className="size-3.5 text-[#b91c1c]" aria-hidden="true" />
                                  )}
                                  {flow.title}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-[#83938a]">
                                  {flow.id} · {flow.type}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-[#5c6b61]">{flow.category}</td>
                              <td className="px-4 py-2.5 text-[#5c6b61]">{flow.method}</td>
                              <td
                                className={cn(
                                  "px-4 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums",
                                  income ? "text-[#15803d]" : "text-[#b91c1c]",
                                )}
                              >
                                {income ? "+" : "−"}
                                {formatCurrency(flow.amount)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ) : null}

            <section className="mt-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[16px] font-bold tracking-[-0.01em] text-[#16241b]">
                  D. Posisi Dana Tabungan
                </h2>
                <p className="text-[12px] text-[#5c6b61] tabular-nums">
                  Total {formatCurrency(savingsSummary.totalCurrent)} dari target{" "}
                  {formatCurrency(savingsSummary.totalTarget)} ({savingsSummary.percent}%)
                </p>
              </div>
              {savings.length === 0 ? (
                <p className="mt-3 text-[13px] text-[#5c6b61]">Belum ada tujuan tabungan.</p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-2xl border border-[#dbe6de]">
                  <table className="w-full min-w-[560px] text-left text-[12.5px]">
                    <thead className="bg-[#eef5f0] text-[11px] tracking-wide text-[#5c6b61] uppercase">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Tujuan</th>
                        <th className="px-4 py-2.5 font-semibold">Kategori</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Terkumpul</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Target</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Progres</th>
                      </tr>
                    </thead>
                    <tbody>
                      {savings.map((goal) => {
                        const percent =
                          goal.targetAmount > 0
                            ? Math.min(
                                100,
                                Math.round((goal.currentAmount / goal.targetAmount) * 100),
                              )
                            : 100;
                        return (
                          <tr key={goal.id} className="border-t border-[#e7efe9]">
                            <td className="px-4 py-2.5 font-semibold text-[#16241b]">
                              {goal.name}
                            </td>
                            <td className="px-4 py-2.5 text-[#5c6b61]">{goal.category}</td>
                            <td className="px-4 py-2.5 text-right text-[#16241b] tabular-nums">
                              {formatCurrency(goal.currentAmount)}
                            </td>
                            <td className="px-4 py-2.5 text-right text-[#5c6b61] tabular-nums">
                              {formatCurrency(goal.targetAmount)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-[#15803d] tabular-nums">
                              {percent}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="mt-9 flex flex-col gap-6 border-t border-[#dbe6de] pt-6 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-md text-[11.5px] leading-5 text-[#5c6b61]">
                Catatan: laporan ini dibuat otomatis dari catatan transaksi pada perangkat
                Anda. Angka arus kas bersih adalah selisih pemasukan dan pengeluaran pada
                periode terpilih.
              </p>
              <div className="sm:w-60 sm:text-center">
                <p className="text-[12px] text-[#5c6b61]">Dibuat oleh,</p>
                <p className="mt-8 font-display text-[17px] font-bold text-[#16241b]">Alfi</p>
                <p className="mt-1 border-t border-[#b9c9be] pt-1.5 text-[11.5px] text-[#5c6b61]">
                  Pemilik Catatan Keuangan
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </PageShell>
  );
}
