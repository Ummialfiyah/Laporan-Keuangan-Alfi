"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Landmark,
  QrCode,
  RotateCcw,
  Save,
  Smartphone,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { FLOW_TABS, ModuleTabs } from "@/components/module-tabs";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import {
  INCOME_CATEGORIES,
  MONTHLY_INCOME_TARGET,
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
  category: "Gaji",
  date: TODAY,
  amount: "",
  method: "Transfer",
  note: "",
};

const QUICK_AMOUNTS = [100000, 250000, 500000, 1000000, 2000000, 5000000];

const METHOD_ICONS: Record<PaymentMethod, typeof Banknote> = {
  Tunai: Banknote,
  Transfer: Landmark,
  QRIS: QrCode,
  "E-Wallet": Smartphone,
};

const STEPS = [
  { title: "Catat sumber dana", text: "Tulis keterangan dan kategori dana yang masuk." },
  { title: "Tentukan nominal", text: "Isi tanggal, metode penerimaan, dan jumlahnya." },
  { title: "Simpan", text: "Data langsung memperbarui rekap laporan keuangan." },
];

function validateForm(form: FormState) {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.title.trim().length < 3) {
    errors.title = "Keterangan dana minimal 3 karakter.";
  }
  if (!form.category) {
    errors.category = "Pilih kategori dana masuk.";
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

export function InputAlurDanaView() {
  const { flows, addFlow, deleteFlow } = useData();
  const { pushToast } = useToast();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [lastSaved, setLastSaved] = useState<CashFlow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CashFlow | null>(null);

  const incomeFlows = useMemo(
    () =>
      flows
        .filter((flow) => flow.type === "Pemasukan")
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [flows],
  );

  const todayIncome = useMemo(
    () => incomeFlows.filter((flow) => flow.date === TODAY),
    [incomeFlows],
  );
  const todayTotal = todayIncome.reduce((sum, flow) => sum + flow.amount, 0);

  const monthIncome = useMemo(
    () =>
      incomeFlows.filter((flow) => flow.date.slice(0, 7) === TODAY.slice(0, 7)),
    [incomeFlows],
  );
  const monthTotal = monthIncome.reduce((sum, flow) => sum + flow.amount, 0);
  const monthAverage = monthIncome.length ? monthTotal / monthIncome.length : 0;
  const targetProgress = Math.min(
    100,
    Math.round((monthTotal / MONTHLY_INCOME_TARGET) * 100),
  );

  const recentIncome = incomeFlows.slice(0, 5);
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
      type: "Pemasukan",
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
      title: "Dana masuk berhasil disimpan",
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
          title="Input Alur Dana"
          description="Catat setiap dana yang masuk ke kas pribadi Anda. Data akan langsung memperbarui ringkasan dan rekap laporan."
          crumbs={[
            { label: "Beranda", href: "/" },
            { label: "Alur Dana" },
            { label: "Input Alur Dana" },
          ]}
          actions={
            <Link
              href="/laporan-perolehan-koin"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <TrendingUp className="size-4" aria-hidden="true" />
              Lihat Rekap Laporan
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
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                <Wallet className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-white">
                  Formulir Dana Masuk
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
                className="animate-fade-in mt-5 flex flex-col gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-100">
                      Dana masuk tersimpan · {formatCurrency(lastSaved.amount)}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-emerald-200/65">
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
                <span className="grid size-7 place-items-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 font-display text-[11px] font-bold text-emerald-300">
                  01
                </span>
                <span className="font-display text-[15px] font-bold tracking-[-0.01em] text-white">
                  Informasi Dana Masuk
                </span>
              </legend>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="field-title" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Keterangan / Sumber Dana <span className="text-rose-300">*</span>
                  </label>
                  <input
                    id="field-title"
                    type="text"
                    value={form.title}
                    onChange={(event) => updateField("title", event.target.value)}
                    placeholder="Contoh: Gaji Desember 2026"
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

                <div>
                  <label htmlFor="field-category" className="mb-1.5 block text-[13px] font-medium text-white/70">
                    Kategori <span className="text-rose-300">*</span>
                  </label>
                  <select
                    id="field-category"
                    value={form.category}
                    onChange={(event) => updateField("category", event.target.value)}
                    aria-invalid={Boolean(errors.category)}
                    className="field-control appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-9"
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.45)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                    }}
                  >
                    {INCOME_CATEGORIES.map((category) => (
                      <option key={category} value={category} className="bg-[#0d1711]">
                        {category}
                      </option>
                    ))}
                  </select>
                  {errors.category ? (
                    <p id="field-category-error" className="mt-1.5 text-xs text-rose-300">
                      {errors.category}
                    </p>
                  ) : null}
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
                            ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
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
                    Metode Penerimaan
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
                              ? "border-emerald-400/45 bg-emerald-400/10 text-emerald-100"
                              : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white",
                          )}
                        >
                          <Icon
                            className={cn("size-4 shrink-0", active ? "text-emerald-300" : "text-white/40")}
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
                Simpan Dana Masuk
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
                className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-emerald-400/12 blur-3xl"
              />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-emerald-300/90 uppercase">
                    Ringkasan Hari Ini
                  </p>
                  <p className="mt-1 text-xs text-white/45">{TODAY_LABEL}</p>
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                  <ArrowDownLeft className="size-5" aria-hidden="true" />
                </span>
              </div>
              <p className="relative mt-4 font-display text-[30px] leading-none font-bold tracking-[-0.03em] text-white tabular-nums">
                {formatCurrency(todayTotal)}
              </p>
              <p className="mt-2 text-[13px] text-white/50">
                {todayIncome.length} transaksi dana masuk hari ini
              </p>

              <div className="relative mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-white/55">
                    <Target className="size-3.5 text-emerald-300" aria-hidden="true" />
                    Target pemasukan bulan ini
                  </span>
                  <span className="font-semibold text-emerald-300 tabular-nums">
                    {Math.min(100, targetProgress)}%
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300"
                    style={{ width: `${Math.max(4, Math.min(100, targetProgress))}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11.5px] text-white/40">
                  <span>{formatCurrency(monthTotal)} terkumpul</span>
                  <span>{formatCurrency(MONTHLY_INCOME_TARGET)}</span>
                </div>
              </div>

              <dl className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-4">
                <div>
                  <dt className="text-[11px] text-white/40">Bulan ini</dt>
                  <dd className="mt-1 font-display text-[17px] font-bold text-white tabular-nums">
                    {monthIncome.length} transaksi
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-white/40">Rata-rata</dt>
                  <dd className="mt-1 font-display text-[17px] font-bold text-white tabular-nums">
                    {formatCurrency(Math.round(monthAverage))}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="surface-card animate-fade-up delay-3 rounded-3xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-white">
                  Riwayat Dana Masuk
                </h2>
                <span className="text-[11px] text-white/40">{recentIncome.length} terbaru</span>
              </div>
              {recentIncome.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="Belum ada dana masuk"
                  description="Transaksi dana masuk yang Anda simpan akan muncul di sini."
                />
              ) : (
                <ul className="mt-4 space-y-2">
                  {recentIncome.map((flow) => (
                    <li
                      key={flow.id}
                      className="surface-inset flex items-center gap-3 rounded-2xl px-3.5 py-3"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                        <ArrowDownLeft className="size-4" aria-hidden="true" />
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
                        <p className="font-display text-[13.5px] font-bold text-emerald-300 tabular-nums">
                          +{formatCurrency(flow.amount)}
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
                Cara Mencatat
              </h2>
              <ol className="mt-4 space-y-3.5">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-emerald-400/25 bg-emerald-400/10 font-display text-[11px] font-bold text-emerald-300">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-white/85">{step.title}</p>
                      <p className="mt-0.5 text-xs leading-5 text-white/45">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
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
        title="Hapus transaksi dana masuk?"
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
