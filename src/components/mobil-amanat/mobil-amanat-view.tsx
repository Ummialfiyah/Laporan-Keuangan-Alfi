"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Ellipsis,
  Fuel,
  GraduationCap,
  HeartPulse,
  Landmark,
  QrCode,
  ReceiptText,
  RotateCcw,
  Save,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Ticket,
  Trash2,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { FLOW_TABS, ModuleTabs } from "@/components/module-tabs";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import {
  EXPENSE_CATEGORIES,
  MONTHLY_BUDGET,
  PAYMENT_METHODS,
  TODAY,
  TODAY_LABEL,
} from "@/lib/data";
import {
  formatCurrency,
  formatDateId,
  formatNumberInput,
  parseNumberInput,
} from "@/lib/format";
import { useData, useToast } from "@/lib/store";
import type { CashFlow, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/cn";

type FormState = {
  title: string;
  category: string;
  date: string;
  amount: string;
  method: PaymentMethod;
  note: string;
};

const INITIAL_FORM: FormState = {
  title: "",
  category: "Makan & Minum",
  date: TODAY,
  amount: "",
  method: "QRIS",
  note: "",
};

const QUICK_AMOUNTS = [20000, 50000, 100000, 250000, 500000, 1000000];

const CATEGORY_ICONS: Record<string, typeof UtensilsCrossed> = {
  "Makan & Minum": UtensilsCrossed,
  Transportasi: Fuel,
  "Belanja Harian": ShoppingBasket,
  "Tagihan & Utilitas": ReceiptText,
  Hiburan: Ticket,
  Kesehatan: HeartPulse,
  Pendidikan: GraduationCap,
  "Rumah Tangga": Sofa,
  Lainnya: Ellipsis,
};

const METHOD_ICONS: Record<PaymentMethod, typeof Banknote> = {
  Tunai: Banknote,
  Transfer: Landmark,
  QRIS: QrCode,
  "E-Wallet": Smartphone,
};

function validateForm(form: FormState) {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.title.trim().length < 3) {
    errors.title = "Nama pengeluaran minimal 3 karakter.";
  }
  if (!form.category) {
    errors.category = "Pilih kategori pengeluaran.";
  }
  if (!form.date) {
    errors.date = "Tanggal wajib diisi.";
  }
  const amount = parseNumberInput(form.amount);
  if (amount < 1000) {
    errors.amount = "Nominal minimal Rp 1.000.";
  }
  return errors;
}

export function InputPenggunaanDanaView() {
  const { flows, addFlow, deleteFlow } = useData();
  const { pushToast } = useToast();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [lastSaved, setLastSaved] = useState<CashFlow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CashFlow | null>(null);

  const expenseFlows = useMemo(
    () =>
      flows
        .filter((flow) => flow.type === "Pengeluaran")
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [flows],
  );

  const todayExpenses = useMemo(
    () => expenseFlows.filter((flow) => flow.date === TODAY),
    [expenseFlows],
  );
  const todayTotal = todayExpenses.reduce((sum, flow) => sum + flow.amount, 0);

  const monthExpenses = useMemo(
    () => expenseFlows.filter((flow) => flow.date.slice(0, 7) === TODAY.slice(0, 7)),
    [expenseFlows],
  );
  const monthTotal = monthExpenses.reduce((sum, flow) => sum + flow.amount, 0);
  const budgetRatio = monthTotal / MONTHLY_BUDGET;
  const budgetPercent = Math.min(100, Math.round(budgetRatio * 100));
  const budgetRemaining = MONTHLY_BUDGET - monthTotal;
  const overBudget = budgetRemaining < 0;

  const recentExpenses = expenseFlows.slice(0, 5);
  const amountValue = parseNumberInput(form.amount);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setErrors({});
    setLastSaved(null);
    pushToast({
      title: "Form dikosongkan",
      description: "Semua isian telah dikembalikan ke nilai awal.",
      variant: "info",
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`field-${firstKey}`)?.focus();
      pushToast({
        title: "Periksa kembali isian",
        description: "Masih ada kolom yang perlu diperbaiki.",
        variant: "error",
      });
      return;
    }

    const flow = addFlow({
      date: form.date,
      type: "Pengeluaran",
      title: form.title.trim(),
      category: form.category,
      method: form.method,
      amount: amountValue,
      note: form.note.trim() || undefined,
    });
    setLastSaved(flow);
    setForm(INITIAL_FORM);
    setErrors({});
    pushToast({
      title: "Pengeluaran berhasil dicatat",
      description: `${flow.id} · ${formatCurrency(flow.amount)} — ${flow.title}`,
    });
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <ModuleTabs
          items={FLOW_TABS}
          ariaLabel="Modul Alur Dana"
          className="animate-fade-up mb-6"
        />

        <PageHeader
          eyebrow="Alur Dana"
          title="Input Penggunaan Dana"
          description="Catat setiap pengeluaran harian agar arus kas pribadi tetap terkendali dan sesuai anggaran bulanan."
          crumbs={[
            { label: "Beranda", href: "/" },
            { label: "Alur Dana" },
            { label: "Input Penggunaan Dana" },
          ]}
          actions={
            <Link
              href="/input-koin"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <Wallet className="size-4" aria-hidden="true" />
              Catat Dana Masuk
            </Link>
          }
        />

        <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_384px]">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="surface-card animate-fade-up delay-1 rounded-3xl p-5 sm:p-6 lg:p-7"
          >
            <div className="flex items-start gap-3.5 border-b border-white/[0.07] pb-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                <ReceiptText className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-white">
                  Formulir Penggunaan Dana
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-white/45">
                  Kolom bertanda <span className="text-rose-300">*</span> wajib diisi.
                  Data tersimpan di perangkat ini tanpa basis data.
                </p>
              </div>
            </div>

            {lastSaved ? (
              <div
                role="status"
                className="animate-fade-in mt-5 flex flex-col gap-3 rounded-2xl border border-sky-400/25 bg-sky-400/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sky-300" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-sky-100">
                      Pengeluaran tersimpan · {formatCurrency(lastSaved.amount)}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-sky-200/65">
                      {lastSaved.id} · {lastSaved.title} · {formatDateId(lastSaved.date)}
                    </p>
                  </div>
                </div>
                <Link
                  href="/laporan-perolehan-koin"
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Lihat Rekap Laporan
                </Link>
              </div>
            ) : null}

            <fieldset className="mt-6 border-0 p-0">
              <legend className="mb-4 flex items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-lg border border-sky-400/25 bg-sky-400/10 font-display text-[11px] font-bold text-sky-300">
                  01
                </span>
                <span className="font-display text-[15px] font-bold tracking-[-0.01em] text-white">
                  Detail Pengeluaran
                </span>
              </legend>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="field-title" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Nama Pengeluaran <span className="text-rose-300">*</span>
                  </label>
                  <input
                    id="field-title"
                    type="text"
                    value={form.title}
                    onChange={(event) => updateField("title", event.target.value)}
                    placeholder="Contoh: Belanja bulanan"
                    autoComplete="off"
                    aria-invalid={Boolean(errors.title)}
                    aria-describedby={errors.title ? "field-title-error" : undefined}
                    className="field-control"
                  />
                  {errors.title ? (
                    <p id="field-title-error" className="mt-1.5 text-xs text-rose-300">
                      {errors.title}
                    </p>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <span id="field-category-label" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Kategori <span className="text-rose-300">*</span>
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="field-category-label"
                    className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                  >
                    {EXPENSE_CATEGORIES.map((category) => {
                      const Icon = CATEGORY_ICONS[category] ?? Ellipsis;
                      const active = form.category === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateField("category", category)}
                          className={cn(
                            "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold transition",
                            active
                              ? "border-sky-400/45 bg-sky-400/10 text-sky-100"
                              : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white",
                          )}
                        >
                          <Icon
                            className={cn("size-4 shrink-0", active ? "text-sky-300" : "text-white/40")}
                            aria-hidden="true"
                          />
                          <span className="truncate">{category}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="field-date" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Tanggal <span className="text-rose-300">*</span>
                  </label>
                  <div className="relative">
                    <CalendarDays
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35"
                      aria-hidden="true"
                    />
                    <input
                      id="field-date"
                      type="date"
                      value={form.date}
                      onChange={(event) => updateField("date", event.target.value)}
                      aria-invalid={Boolean(errors.date)}
                      className="field-control pl-10"
                    />
                  </div>
                  {errors.date ? (
                    <p id="field-date-error" className="mt-1.5 text-xs text-rose-300">
                      {errors.date}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="field-amount" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Nominal <span className="text-rose-300">*</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                      Rp
                    </span>
                    <input
                      id="field-amount"
                      type="text"
                      inputMode="numeric"
                      value={form.amount}
                      onChange={(event) =>
                        updateField("amount", formatNumberInput(event.target.value))
                      }
                      placeholder="0"
                      aria-invalid={Boolean(errors.amount)}
                      aria-describedby={errors.amount ? "field-amount-error" : undefined}
                      className="field-control pl-11 text-right font-display text-[17px] font-bold tabular-nums"
                    />
                  </div>
                  {errors.amount ? (
                    <p id="field-amount-error" className="mt-1.5 text-xs text-rose-300">
                      {errors.amount}
                    </p>
                  ) : null}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {QUICK_AMOUNTS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => updateField("amount", formatNumberInput(amount))}
                        className={cn(
                          "cursor-pointer rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition",
                          amountValue === amount
                            ? "border-sky-400/40 bg-sky-400/15 text-sky-200"
                            : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white",
                        )}
                      >
                        {formatCurrency(amount).replace("Rp ", "")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <span id="field-method-label" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Metode Pembayaran
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="field-method-label"
                    className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                  >
                    {PAYMENT_METHODS.map((method) => {
                      const Icon = METHOD_ICONS[method];
                      const active = form.method === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateField("method", method)}
                          className={cn(
                            "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold transition",
                            active
                              ? "border-sky-400/45 bg-sky-400/10 text-sky-100"
                              : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white",
                          )}
                        >
                          <Icon
                            className={cn("size-4 shrink-0", active ? "text-sky-300" : "text-white/40")}
                            aria-hidden="true"
                          />
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="field-note" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Catatan <span className="font-normal text-white/35">(opsional)</span>
                  </label>
                  <textarea
                    id="field-note"
                    value={form.note}
                    onChange={(event) => updateField("note", event.target.value)}
                    rows={2}
                    placeholder="Tambahkan detail singkat bila perlu..."
                    className="field-control resize-none"
                  />
                </div>
              </div>
            </fieldset>

            <div className="mt-7 flex flex-col-reverse gap-2.5 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button variant="ghost" onClick={handleReset}>
                <RotateCcw className="size-4" aria-hidden="true" />
                Kosongkan Form
              </Button>
              <Button type="submit" size="lg">
                <Save className="size-4.5" aria-hidden="true" />
                Simpan Pengeluaran
                {amountValue > 0 ? (
                  <span className="ml-1 rounded-md bg-emerald-950/15 px-1.5 py-0.5 text-[12px] font-bold tabular-nums">
                    {formatCurrency(amountValue)}
                  </span>
                ) : null}
              </Button>
            </div>
          </form>

          <aside className="flex flex-col gap-5">
            <div className="surface-card animate-fade-up delay-2 relative overflow-hidden rounded-3xl p-5 sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-sky-400/12 blur-3xl"
              />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-sky-300/90 uppercase">
                    Pengeluaran Hari Ini
                  </p>
                  <p className="mt-1 text-xs text-white/45">{TODAY_LABEL}</p>
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                  <ArrowUpRight className="size-5" aria-hidden="true" />
                </span>
              </div>
              <p className="relative mt-4 font-display text-[30px] leading-none font-bold tracking-[-0.03em] text-white tabular-nums">
                {formatCurrency(todayTotal)}
              </p>
              <p className="mt-2 text-[13px] text-white/50">
                {todayExpenses.length} transaksi pengeluaran hari ini
              </p>

              <div className="relative mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-white/55">
                    <CarFront className="size-3.5 text-sky-300" aria-hidden="true" />
                    Anggaran bulan ini
                  </span>
                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      overBudget ? "text-rose-300" : "text-sky-300",
                    )}
                  >
                    {Math.min(100, budgetPercent)}%
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      overBudget
                        ? "bg-gradient-to-r from-rose-500 to-amber-400"
                        : "bg-gradient-to-r from-sky-400 to-cyan-300",
                    )}
                    style={{ width: `${Math.max(4, Math.min(100, budgetPercent))}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11.5px] text-white/40">
                  <span>{formatCurrency(monthTotal)} terpakai</span>
                  <span>{formatCurrency(MONTHLY_BUDGET)}</span>
                </div>
                <p
                  className={cn(
                    "mt-3 rounded-lg px-2.5 py-1.5 text-[11.5px]",
                    overBudget
                      ? "bg-rose-500/10 text-rose-200"
                      : "bg-emerald-400/[0.07] text-emerald-200/80",
                  )}
                >
                  {overBudget
                    ? `Melebihi anggaran ${formatCurrency(Math.abs(budgetRemaining))}.`
                    : `Sisa anggaran ${formatCurrency(budgetRemaining)} untuk bulan ini.`}
                </p>
              </div>
            </div>

            <div className="surface-card animate-fade-up delay-3 rounded-3xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-white">
                  Riwayat Penggunaan
                </h2>
                <span className="text-[11px] text-white/40">{recentExpenses.length} terbaru</span>
              </div>
              {recentExpenses.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title="Belum ada pengeluaran"
                  description="Transaksi pengeluaran yang Anda simpan akan muncul di sini."
                />
              ) : (
                <ul className="mt-4 space-y-2">
                  {recentExpenses.map((flow) => (
                    <li
                      key={flow.id}
                      className="surface-inset flex items-center gap-3 rounded-2xl px-3.5 py-3"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {flow.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-white/45">
                          {formatDateId(flow.date)} · {flow.category} · {flow.method}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-[13.5px] font-bold text-rose-300 tabular-nums">
                          −{formatCurrency(flow.amount)}
                        </p>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(flow)}
                          aria-label={`Hapus transaksi ${flow.title}`}
                          className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md text-[11px] text-white/35 transition hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-card animate-fade-up delay-4 rounded-3xl p-5 sm:p-6">
              <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-white">
                Catatan Penting
              </h2>
              <ul className="mt-4 space-y-3 text-[13px] leading-5 text-white/55">
                <li className="flex gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-300" aria-hidden="true" />
                  Pengeluaran di atas Rp 500.000 sebaiknya dicek ulang sebelum disimpan.
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-300" aria-hidden="true" />
                  Bandingkan dengan anggaran bulanan agar tidak melebihi batas.
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-300" aria-hidden="true" />
                  Semua pengeluaran otomatis masuk ke Rekap Laporan.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteFlow(deleteTarget.id);
          pushToast({
            title: "Transaksi dihapus",
            description: `${deleteTarget.id} — ${deleteTarget.title} telah dihapus.`,
            variant: "info",
          });
        }}
        title="Hapus transaksi pengeluaran?"
        description={
          deleteTarget
            ? `Transaksi ${deleteTarget.id} (${deleteTarget.title} · ${formatCurrency(deleteTarget.amount)}) akan dihapus permanen dari catatan.`
            : ""
        }
        confirmLabel="Ya, hapus"
      />
    </PageShell>
  );
}
