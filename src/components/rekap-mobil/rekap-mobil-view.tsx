"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  GraduationCap,
  PiggyBank,
  Plus,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { SAVINGS_TABS, ModuleTabs } from "@/components/module-tabs";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { SAVINGS_CATEGORIES, TODAY } from "@/lib/data";
import {
  formatCurrency,
  formatDateId,
  formatNumberInput,
  parseNumberInput,
} from "@/lib/format";
import { useData, useToast } from "@/lib/store";
import type { SavingsCategory, SavingsGoal } from "@/lib/types";
import { cn } from "@/lib/cn";

const CATEGORY_META: Record<
  SavingsCategory,
  { icon: typeof PiggyBank; tile: string }
> = {
  "Dana Darurat": {
    icon: ShieldCheck,
    tile: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
  Rencana: {
    icon: Target,
    tile: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  },
  Investasi: {
    icon: TrendingUp,
    tile: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  },
  Pendidikan: {
    icon: GraduationCap,
    tile: "border-violet-400/25 bg-violet-400/10 text-violet-300",
  },
  Lainnya: {
    icon: PiggyBank,
    tile: "border-white/15 bg-white/[0.05] text-white/65",
  },
};

type GoalForm = {
  name: string;
  category: SavingsCategory;
  targetAmount: string;
  currentAmount: string;
  targetDate: string;
  notes: string;
};

const INITIAL_GOAL_FORM: GoalForm = {
  name: "",
  category: "Rencana",
  targetAmount: "",
  currentAmount: "",
  targetDate: "",
  notes: "",
};

type ProgressFilter = "Semua" | "Berjalan" | "Tercapai";

function progressOf(goal: SavingsGoal) {
  if (goal.targetAmount <= 0) return 100;
  return Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
}

export function DanaTabunganView() {
  const { savings, addSavingsGoal, addSavingsDeposit, deleteSavingsGoal } = useData();
  const { pushToast } = useToast();

  const [progressFilter, setProgressFilter] = useState<ProgressFilter>("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");

  const [addOpen, setAddOpen] = useState(false);
  const [goalForm, setGoalForm] = useState<GoalForm>(INITIAL_GOAL_FORM);
  const [goalErrors, setGoalErrors] = useState<Partial<Record<keyof GoalForm, string>>>({});

  const [depositTarget, setDepositTarget] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositError, setDepositError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  const stats = useMemo(() => {
    const totalCurrent = savings.reduce((sum, goal) => sum + goal.currentAmount, 0);
    const totalTarget = savings.reduce((sum, goal) => sum + goal.targetAmount, 0);
    const achieved = savings.filter((goal) => goal.currentAmount >= goal.targetAmount).length;
    return {
      totalCurrent,
      totalTarget,
      achieved,
      percent: totalTarget ? Math.round((totalCurrent / totalTarget) * 100) : 0,
    };
  }, [savings]);

  const filterCounts = useMemo(
    () => ({
      Semua: savings.length,
      Berjalan: savings.filter((goal) => goal.currentAmount < goal.targetAmount).length,
      Tercapai: savings.filter((goal) => goal.currentAmount >= goal.targetAmount).length,
    }),
    [savings],
  );

  const filteredGoals = useMemo(() => {
    return [...savings]
      .filter((goal) => {
        if (progressFilter === "Berjalan") return goal.currentAmount < goal.targetAmount;
        if (progressFilter === "Tercapai") return goal.currentAmount >= goal.targetAmount;
        return true;
      })
      .filter((goal) => categoryFilter === "Semua" || goal.category === categoryFilter)
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [savings, progressFilter, categoryFilter]);

  function openAddModal() {
    setGoalForm(INITIAL_GOAL_FORM);
    setGoalErrors({});
    setAddOpen(true);
  }

  function updateGoalField<K extends keyof GoalForm>(key: K, value: GoalForm[K]) {
    setGoalForm((prev) => ({ ...prev, [key]: value }));
    setGoalErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleAddGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof GoalForm, string>> = {};
    if (goalForm.name.trim().length < 3) {
      nextErrors.name = "Nama tujuan minimal 3 karakter.";
    }
    const target = parseNumberInput(goalForm.targetAmount);
    if (target < 10000) {
      nextErrors.targetAmount = "Target tabungan minimal Rp 10.000.";
    }
    const current = parseNumberInput(goalForm.currentAmount);
    if (current > target && target >= 10000) {
      nextErrors.currentAmount = "Saldo awal tidak boleh melebihi target.";
    }
    if (!goalForm.targetDate) {
      nextErrors.targetDate = "Tanggal target wajib diisi.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setGoalErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`savings-${firstKey}`)?.focus();
      return;
    }
    const goal = addSavingsGoal({
      name: goalForm.name.trim(),
      category: goalForm.category,
      targetAmount: target,
      currentAmount: current,
      targetDate: goalForm.targetDate,
      notes: goalForm.notes.trim() || undefined,
    });
    setAddOpen(false);
    pushToast({
      title: "Tujuan tabungan ditambahkan",
      description: `${goal.id} · ${goal.name} · target ${formatCurrency(goal.targetAmount)}`,
    });
  }

  function openDepositModal(goal: SavingsGoal) {
    setDepositTarget(goal);
    setDepositAmount("");
    setDepositError("");
  }

  function handleDeposit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!depositTarget) return;
    const amount = parseNumberInput(depositAmount);
    if (amount < 1000) {
      setDepositError("Nominal setoran minimal Rp 1.000.");
      return;
    }
    const remaining = Math.max(0, depositTarget.targetAmount - depositTarget.currentAmount);
    addSavingsDeposit(depositTarget.id, amount);
    const reached = amount >= remaining;
    pushToast({
      title: reached ? "Target tabungan tercapai!" : "Setoran tabungan ditambahkan",
      description: reached
        ? `Saldo ${depositTarget.name} sudah mencapai target ${formatCurrency(depositTarget.targetAmount)}.`
        : `${formatCurrency(amount)} disetorkan ke ${depositTarget.name}.`,
    });
    setDepositTarget(null);
  }

  const depositRemaining = depositTarget
    ? Math.max(0, depositTarget.targetAmount - depositTarget.currentAmount)
    : 0;

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <ModuleTabs
          items={SAVINGS_TABS}
          ariaLabel="Modul Tabungan"
          className="animate-fade-up mb-6"
        />

        <PageHeader
          eyebrow="Tabungan"
          title="Dana Tabungan"
          description="Pantau saldo dan progres setiap tujuan tabungan Anda, lalu catat setoran baru kapan saja."
          crumbs={[
            { label: "Beranda", href: "/" },
            { label: "Tabungan" },
            { label: "Dana Tabungan" },
          ]}
          actions={
            <>
              <Link
                href="/laporan-perolehan-koin"
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Lihat Rekap Laporan
              </Link>
              <Button onClick={openAddModal}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah Tujuan
              </Button>
            </>
          }
        />

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Saldo Tabungan"
            value={formatCurrency(stats.totalCurrent)}
            hint="Seluruh tujuan aktif"
            icon={Wallet}
            tone="emerald"
            delayClass="delay-1"
          />
          <StatCard
            label="Total Target"
            value={formatCurrency(stats.totalTarget)}
            hint="Akumulasi semua target"
            icon={Target}
            tone="sky"
            delayClass="delay-2"
          />
          <StatCard
            label="Progres Keseluruhan"
            value={`${stats.percent}%`}
            hint="Saldo dibanding target"
            icon={PiggyBank}
            tone="gold"
            delayClass="delay-3"
          />
          <StatCard
            label="Tujuan Tercapai"
            value={`${stats.achieved} tujuan`}
            hint={`dari ${savings.length} tujuan tabungan`}
            icon={BadgeCheck}
            tone="violet"
            delayClass="delay-4"
          />
        </div>

        <div className="surface-card animate-fade-up delay-2 mt-5 flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div
            role="tablist"
            aria-label="Filter progres tabungan"
            className="no-scrollbar inline-flex items-center gap-1 self-start overflow-x-auto rounded-2xl border border-white/[0.07] bg-white/[0.03] p-1"
          >
            {(["Semua", "Berjalan", "Tercapai"] as ProgressFilter[]).map((filter) => {
              const active = progressFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setProgressFilter(filter)}
                  className={cn(
                    "inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-semibold whitespace-nowrap transition",
                    active
                      ? "bg-emerald-400/14 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(74,222,128,0.2)]"
                      : "text-white/50 hover:bg-white/[0.05] hover:text-white/85",
                  )}
                >
                  {filter}
                  <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10.5px] tabular-nums text-white/55">
                    {filterCounts[filter]}
                  </span>
                </button>
              );
            })}
          </div>
          <select
            id="savings-category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter kategori tabungan"
            className="field-control py-2.5 text-[13px] sm:w-52"
          >
            <option value="Semua" className="bg-[#0d1711]">
              Semua Kategori
            </option>
            {SAVINGS_CATEGORIES.map((category) => (
              <option key={category} value={category} className="bg-[#0d1711]">
                {category}
              </option>
            ))}
          </select>
        </div>

        <p className="mt-3 text-xs text-white/40">
          Menampilkan {filteredGoals.length} dari {savings.length} tujuan tabungan
        </p>

        {filteredGoals.length === 0 ? (
          <div className="surface-card mt-5 rounded-3xl">
            <EmptyState
              icon={PiggyBank}
              title="Belum ada tujuan tabungan"
              description="Ubah filter atau tambahkan tujuan tabungan baru untuk mulai menabung."
              action={
                <Button onClick={openAddModal}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah Tujuan
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {filteredGoals.map((goal) => {
              const meta = CATEGORY_META[goal.category] ?? CATEGORY_META.Lainnya;
              const Icon = meta.icon;
              const percent = progressOf(goal);
              const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
              const done = remaining === 0;
              return (
                <article
                  key={goal.id}
                  className="surface-card animate-fade-up flex flex-col rounded-3xl p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        className={cn(
                          "grid size-11 shrink-0 place-items-center rounded-2xl border",
                          meta.tile,
                        )}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-[17px] font-bold tracking-[-0.02em] text-white">
                          {goal.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-white/45">
                          {goal.id} · {goal.category}
                        </p>
                      </div>
                    </div>
                    <Badge tone={done ? "emerald" : "sky"} dot>
                      {done ? "Tercapai" : "Berjalan"}
                    </Badge>
                  </div>

                  {goal.notes ? (
                    <p className="mt-3.5 text-[13px] leading-5 text-white/50">{goal.notes}</p>
                  ) : null}

                  <div className="mt-4">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-white/40">Saldo terkumpul</p>
                        <p className="mt-1 font-display text-[24px] leading-none font-bold tracking-[-0.02em] text-white tabular-nums">
                          {formatCurrency(goal.currentAmount)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "font-display text-lg font-bold tabular-nums",
                          done ? "text-emerald-300" : "text-amber-200",
                        )}
                      >
                        {percent}%
                      </span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          done
                            ? "bg-gradient-to-r from-emerald-400 to-lime-300"
                            : "bg-gradient-to-r from-amber-400 to-yellow-300",
                        )}
                        style={{ width: `${Math.max(3, percent)}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="text-white/40">
                        Target {formatCurrency(goal.targetAmount)}
                      </span>
                      <span className={done ? "text-emerald-300" : "text-white/55"}>
                        {done ? "Target tercapai" : `Kurang ${formatCurrency(remaining)}`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-white/45">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Target tanggal {formatDateId(goal.targetDate, "long")}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2.5 border-t border-white/[0.07] pt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDepositModal(goal)}
                      disabled={done}
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Setor Dana
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(goal)}
                      aria-label={`Hapus tujuan ${goal.name}`}
                      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-white/45 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Tujuan Tabungan"
        subtitle="Tentukan nama tujuan, target dana, dan tanggal targetnya."
        size="md"
      >
        <form onSubmit={handleAddGoal} noValidate className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="savings-name" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Nama Tujuan <span className="text-rose-300">*</span>
            </label>
            <input
              id="savings-name"
              type="text"
              value={goalForm.name}
              onChange={(event) => updateGoalField("name", event.target.value)}
              placeholder="Contoh: Liburan ke Bali"
              autoComplete="off"
              aria-invalid={Boolean(goalErrors.name)}
              className="field-control"
            />
            {goalErrors.name ? (
              <p className="mt-1.5 text-xs text-rose-300">{goalErrors.name}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="savings-form-category" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Kategori
            </label>
            <select
              id="savings-form-category"
              value={goalForm.category}
              onChange={(event) =>
                updateGoalField("category", event.target.value as SavingsCategory)
              }
              className="field-control"
            >
              {SAVINGS_CATEGORIES.map((category) => (
                <option key={category} value={category} className="bg-[#0d1711]">
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="savings-targetDate" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Target Tanggal <span className="text-rose-300">*</span>
            </label>
            <input
              id="savings-targetDate"
              type="date"
              min={TODAY}
              value={goalForm.targetDate}
              onChange={(event) => updateGoalField("targetDate", event.target.value)}
              aria-invalid={Boolean(goalErrors.targetDate)}
              className="field-control"
            />
            {goalErrors.targetDate ? (
              <p className="mt-1.5 text-xs text-rose-300">{goalErrors.targetDate}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="savings-targetAmount" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Target Dana <span className="text-rose-300">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                Rp
              </span>
              <input
                id="savings-targetAmount"
                type="text"
                inputMode="numeric"
                value={goalForm.targetAmount}
                onChange={(event) =>
                  updateGoalField("targetAmount", formatNumberInput(event.target.value))
                }
                placeholder="0"
                aria-invalid={Boolean(goalErrors.targetAmount)}
                className="field-control pl-10 text-right font-semibold tabular-nums"
              />
            </div>
            {goalErrors.targetAmount ? (
              <p className="mt-1.5 text-xs text-rose-300">{goalErrors.targetAmount}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="savings-currentAmount" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Saldo Awal <span className="font-normal text-white/35">(opsional)</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                Rp
              </span>
              <input
                id="savings-currentAmount"
                type="text"
                inputMode="numeric"
                value={goalForm.currentAmount}
                onChange={(event) =>
                  updateGoalField("currentAmount", formatNumberInput(event.target.value))
                }
                placeholder="0"
                aria-invalid={Boolean(goalErrors.currentAmount)}
                className="field-control pl-10 text-right font-semibold tabular-nums"
              />
            </div>
            {goalErrors.currentAmount ? (
              <p className="mt-1.5 text-xs text-rose-300">{goalErrors.currentAmount}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="savings-notes" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Catatan <span className="font-normal text-white/35">(opsional)</span>
            </label>
            <textarea
              id="savings-notes"
              value={goalForm.notes}
              onChange={(event) => updateGoalField("notes", event.target.value)}
              rows={2}
              placeholder="Contoh: Setoran rutin setiap bulan."
              className="field-control resize-none"
            />
          </div>

          <div className="mt-1 flex flex-col-reverse gap-2.5 sm:col-span-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Batal
            </Button>
            <Button type="submit">
              <Plus className="size-4" aria-hidden="true" />
              Simpan Tujuan
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(depositTarget)}
        onClose={() => setDepositTarget(null)}
        title="Setor Dana Tabungan"
        subtitle={
          depositTarget
            ? `${depositTarget.name} · kurang ${formatCurrency(depositRemaining)}`
            : ""
        }
        size="sm"
      >
        {depositTarget ? (
          <form onSubmit={handleDeposit} noValidate className="space-y-4">
            <div className="surface-inset flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-sm">
              <span className="text-white/50">Saldo saat ini</span>
              <span className="font-display font-bold text-white tabular-nums">
                {formatCurrency(depositTarget.currentAmount)}
              </span>
            </div>
            <div>
              <label htmlFor="deposit-amount" className="mb-1.5 block text-[13px] font-medium text-white/70">
                Nominal Setoran <span className="text-rose-300">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                  Rp
                </span>
                <input
                  id="deposit-amount"
                  type="text"
                  inputMode="numeric"
                  value={depositAmount}
                  onChange={(event) => {
                    setDepositAmount(formatNumberInput(event.target.value));
                    setDepositError("");
                  }}
                  placeholder="0"
                  autoFocus
                  aria-invalid={Boolean(depositError)}
                  className="field-control pl-10 text-right font-display text-[17px] font-bold tabular-nums"
                />
              </div>
              {depositError ? (
                <p className="mt-1.5 text-xs text-rose-300">{depositError}</p>
              ) : null}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[250000, 500000, 1000000].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => {
                      setDepositAmount(formatNumberInput(amount));
                      setDepositError("");
                    }}
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11.5px] font-semibold text-white/55 transition hover:border-white/20 hover:text-white"
                  >
                    {formatCurrency(amount)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDepositAmount(formatNumberInput(depositRemaining));
                    setDepositError("");
                  }}
                  className="cursor-pointer rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-200 transition hover:bg-emerald-400/15"
                >
                  Sisa target
                </button>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setDepositTarget(null)}>
                Batal
              </Button>
              <Button type="submit">
                <PiggyBank className="size-4" aria-hidden="true" />
                Setor Dana
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteSavingsGoal(deleteTarget.id);
          pushToast({
            title: "Tujuan tabungan dihapus",
            description: `${deleteTarget.name} telah dihapus dari daftar tabungan.`,
            variant: "info",
          });
        }}
        title="Hapus tujuan tabungan?"
        description={
          deleteTarget
            ? `Tujuan ${deleteTarget.id} (${deleteTarget.name} · saldo ${formatCurrency(deleteTarget.currentAmount)}) akan dihapus permanen.`
            : ""
        }
        confirmLabel="Ya, hapus"
      />
    </PageShell>
  );
}
