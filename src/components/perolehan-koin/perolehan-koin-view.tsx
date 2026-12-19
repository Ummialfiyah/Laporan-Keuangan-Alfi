"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  CarFront,
  ClipboardList,
  Ellipsis,
  GraduationCap,
  HeartPulse,
  House,
  Laptop,
  Palette,
  PiggyBank,
  Plus,
  Search,
  Target,
  Trash2,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { PLAN_TABS, ModuleTabs } from "@/components/module-tabs";
import { StatCard } from "@/components/stat-card";
import { Badge, planStatusTone, priorityTone } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import {
  PLAN_CATEGORIES,
  PLAN_PRIORITIES,
  PLAN_STATUSES,
  TODAY,
} from "@/lib/data";
import {
  formatCurrency,
  formatDateId,
  formatNumberInput,
  parseNumberInput,
} from "@/lib/format";
import { useData, useToast } from "@/lib/store";
import type { PlanPriority, PlanStatus, PurchasePlan } from "@/lib/types";
import { cn } from "@/lib/cn";

const CATEGORY_ICONS: Record<string, typeof Laptop> = {
  Elektronik: Laptop,
  Kendaraan: CarFront,
  "Rumah Tangga": House,
  Pendidikan: GraduationCap,
  Kesehatan: HeartPulse,
  Hobi: Palette,
  Lainnya: Ellipsis,
};

const STATUS_FILTERS: Array<"Semua" | PlanStatus> = ["Semua", ...PLAN_STATUSES];

type PlanForm = {
  name: string;
  category: string;
  targetAmount: string;
  savedAmount: string;
  targetDate: string;
  priority: PlanPriority;
  notes: string;
};

const INITIAL_PLAN_FORM: PlanForm = {
  name: "",
  category: "Elektronik",
  targetAmount: "",
  savedAmount: "",
  targetDate: "",
  priority: "Sedang",
  notes: "",
};

function progressOf(plan: PurchasePlan) {
  if (plan.targetAmount <= 0) return 0;
  return Math.min(100, Math.round((plan.savedAmount / plan.targetAmount) * 100));
}

function validatePlan(form: PlanForm) {
  const errors: Partial<Record<keyof PlanForm, string>> = {};
  if (form.name.trim().length < 3) {
    errors.name = "Nama rencana minimal 3 karakter.";
  }
  const target = parseNumberInput(form.targetAmount);
  if (target < 10000) {
    errors.targetAmount = "Target dana minimal Rp 10.000.";
  }
  const saved = parseNumberInput(form.savedAmount);
  if (saved > target && target >= 10000) {
    errors.savedAmount = "Dana terkumpul tidak boleh melebihi target.";
  }
  if (!form.targetDate) {
    errors.targetDate = "Tanggal target wajib diisi.";
  }
  return errors;
}

export function RencanaPembelianView() {
  const { plans, addPlan, updatePlanStatus, addPlanFunds, deletePlan } = useData();
  const { pushToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<"Semua" | PlanStatus>("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [query, setQuery] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [planForm, setPlanForm] = useState<PlanForm>(INITIAL_PLAN_FORM);
  const [planErrors, setPlanErrors] = useState<Partial<Record<keyof PlanForm, string>>>({});

  const [fundTarget, setFundTarget] = useState<PurchasePlan | null>(null);
  const [fundAmount, setFundAmount] = useState("");
  const [fundError, setFundError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<PurchasePlan | null>(null);

  const stats = useMemo(() => {
    const totalTarget = plans.reduce((sum, plan) => sum + plan.targetAmount, 0);
    const totalSaved = plans.reduce((sum, plan) => sum + plan.savedAmount, 0);
    const realized = plans.filter((plan) => plan.status === "Terealisasi").length;
    return {
      totalTarget,
      totalSaved,
      realized,
      savedPercent: totalTarget ? Math.round((totalSaved / totalTarget) * 100) : 0,
    };
  }, [plans]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { Semua: plans.length };
    for (const status of PLAN_STATUSES) {
      counts[status] = plans.filter((plan) => plan.status === status).length;
    }
    return counts;
  }, [plans]);

  const filteredPlans = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return [...plans]
      .filter((plan) => statusFilter === "Semua" || plan.status === statusFilter)
      .filter((plan) => categoryFilter === "Semua" || plan.category === categoryFilter)
      .filter(
        (plan) =>
          !keyword ||
          plan.name.toLowerCase().includes(keyword) ||
          plan.category.toLowerCase().includes(keyword),
      )
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [plans, statusFilter, categoryFilter, query]);

  function openAddModal() {
    setPlanForm(INITIAL_PLAN_FORM);
    setPlanErrors({});
    setAddOpen(true);
  }

  function updatePlanField<K extends keyof PlanForm>(key: K, value: PlanForm[K]) {
    setPlanForm((prev) => ({ ...prev, [key]: value }));
    setPlanErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleAddPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validatePlan(planForm);
    if (Object.keys(nextErrors).length > 0) {
      setPlanErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`plan-${firstKey}`)?.focus();
      return;
    }
    const savedAmount = parseNumberInput(planForm.savedAmount);
    const targetAmount = parseNumberInput(planForm.targetAmount);
    const status: PlanStatus =
      savedAmount >= targetAmount && savedAmount > 0
        ? "Terealisasi"
        : savedAmount > 0
          ? "Dicicil"
          : "Direncanakan";
    const plan = addPlan({
      name: planForm.name.trim(),
      category: planForm.category,
      targetAmount,
      savedAmount,
      targetDate: planForm.targetDate,
      priority: planForm.priority,
      status,
      notes: planForm.notes.trim() || undefined,
    });
    setAddOpen(false);
    pushToast({
      title: "Rencana pembelian ditambahkan",
      description: `${plan.id} · ${plan.name} · ${formatCurrency(plan.targetAmount)}`,
    });
  }

  function openFundModal(plan: PurchasePlan) {
    setFundTarget(plan);
    setFundAmount("");
    setFundError("");
  }

  function handleAddFunds(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!fundTarget) return;
    const amount = parseNumberInput(fundAmount);
    if (amount < 1000) {
      setFundError("Nominal setoran minimal Rp 1.000.");
      return;
    }
    const remaining = Math.max(0, fundTarget.targetAmount - fundTarget.savedAmount);
    addPlanFunds(fundTarget.id, amount);
    const reached = amount >= remaining;
    pushToast({
      title: reached ? "Target rencana tercapai!" : "Dana rencana ditambahkan",
      description: reached
        ? `${fundTarget.name} siap diwujudkan. Status diubah menjadi Terealisasi.`
        : `${formatCurrency(amount)} ditambahkan ke ${fundTarget.name}.`,
    });
    setFundTarget(null);
  }

  function handleStatusChange(plan: PurchasePlan, status: PlanStatus) {
    updatePlanStatus(plan.id, status);
    pushToast({
      title: "Status rencana diperbarui",
      description: `${plan.name} → ${status}.`,
      variant: "info",
    });
  }

  const fundRemaining = fundTarget
    ? Math.max(0, fundTarget.targetAmount - fundTarget.savedAmount)
    : 0;

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <ModuleTabs
          items={PLAN_TABS}
          ariaLabel="Modul Rencana"
          className="animate-fade-up mb-6"
        />

        <PageHeader
          eyebrow="Perencanaan"
          title="Rencana Pembelian"
          description="Susun rencana pembelian barang penting, pantau dana yang sudah terkumpul, dan wujudkan target tepat waktu."
          crumbs={[
            { label: "Beranda", href: "/" },
            { label: "Rencana" },
            { label: "Rencana Pembelian" },
          ]}
          actions={
            <>
              <Link
                href="/naja-media"
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Lihat Wishlist-ku
              </Link>
              <Button onClick={openAddModal}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah Rencana
              </Button>
            </>
          }
        />

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Rencana"
            value={`${plans.length} rencana`}
            hint="Aktif dan terealisasi"
            icon={ClipboardList}
            tone="emerald"
            delayClass="delay-1"
          />
          <StatCard
            label="Total Estimasi"
            value={formatCurrency(stats.totalTarget)}
            hint="Seluruh target dana"
            icon={Target}
            tone="sky"
            delayClass="delay-2"
          />
          <StatCard
            label="Dana Terkumpul"
            value={formatCurrency(stats.totalSaved)}
            hint={`${stats.savedPercent}% dari total estimasi`}
            icon={PiggyBank}
            tone="gold"
            delayClass="delay-3"
          />
          <StatCard
            label="Terealisasi"
            value={`${stats.realized} rencana`}
            hint="Sudah terwujud"
            icon={BadgeCheck}
            tone="violet"
            delayClass="delay-4"
          />
        </div>

        <div className="surface-card animate-fade-up delay-2 mt-5 rounded-3xl p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div
              role="tablist"
              aria-label="Filter status rencana"
              className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl border border-white/[0.07] bg-white/[0.03] p-1"
            >
              {STATUS_FILTERS.map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      "inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-semibold whitespace-nowrap transition",
                      active
                        ? "bg-emerald-400/14 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(74,222,128,0.2)]"
                        : "text-white/50 hover:bg-white/[0.05] hover:text-white/85",
                    )}
                  >
                    {status}
                    <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10.5px] tabular-nums text-white/55">
                      {statusCounts[status] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative sm:w-56">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35"
                  aria-hidden="true"
                />
                <input
                  id="plan-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari rencana..."
                  aria-label="Cari rencana pembelian"
                  className="field-control py-2.5 pl-10 text-[13px]"
                />
              </div>
              <select
                id="plan-category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter kategori rencana"
                className="field-control py-2.5 text-[13px] sm:w-44"
              >
                <option value="Semua" className="bg-[#0d1711]">
                  Semua Kategori
                </option>
                {PLAN_CATEGORIES.map((category) => (
                  <option key={category} value={category} className="bg-[#0d1711]">
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/40">
            Menampilkan {filteredPlans.length} dari {plans.length} rencana pembelian
          </p>
        </div>

        {filteredPlans.length === 0 ? (
          <div className="surface-card mt-5 rounded-3xl">
            <EmptyState
              icon={ClipboardList}
              title="Tidak ada rencana yang cocok"
              description="Coba ubah filter status atau kategori, atau tambahkan rencana pembelian baru."
              action={
                <Button onClick={openAddModal}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah Rencana
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {filteredPlans.map((plan) => {
              const Icon = CATEGORY_ICONS[plan.category] ?? Ellipsis;
              const percent = progressOf(plan);
              const remaining = Math.max(0, plan.targetAmount - plan.savedAmount);
              const done = remaining === 0;
              return (
                <article
                  key={plan.id}
                  className="surface-card animate-fade-up flex flex-col rounded-3xl p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-violet-400/25 bg-violet-400/10 text-violet-300">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-[17px] font-bold tracking-[-0.02em] text-white">
                          {plan.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-white/45">
                          {plan.id} · {plan.category}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Badge tone={planStatusTone(plan.status)} dot>
                        {plan.status}
                      </Badge>
                      <Badge tone={priorityTone(plan.priority)}>
                        Prioritas {plan.priority}
                      </Badge>
                    </div>
                  </div>

                  {plan.notes ? (
                    <p className="mt-3.5 text-[13px] leading-5 text-white/50">{plan.notes}</p>
                  ) : null}

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/50">Dana terkumpul</span>
                      <span
                        className={cn(
                          "font-bold tabular-nums",
                          done ? "text-emerald-300" : "text-violet-200",
                        )}
                      >
                        {percent}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          done
                            ? "bg-gradient-to-r from-emerald-400 to-lime-300"
                            : "bg-gradient-to-r from-violet-400 to-fuchsia-300",
                        )}
                        style={{ width: `${Math.max(3, percent)}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="font-semibold text-white tabular-nums">
                        {formatCurrency(plan.savedAmount)}
                        <span className="font-normal text-white/40"> / {formatCurrency(plan.targetAmount)}</span>
                      </span>
                      <span className={done ? "text-emerald-300" : "text-amber-200/85"}>
                        {done ? "Target tercapai" : `Kurang ${formatCurrency(remaining)}`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-white/45">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Target tanggal {formatDateId(plan.targetDate, "long")}
                  </div>

                  <div className="mt-5 flex flex-col gap-2.5 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openFundModal(plan)}
                        disabled={done}
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                        Tambah Dana
                      </Button>
                      <select
                        value={plan.status}
                        onChange={(event) =>
                          handleStatusChange(plan, event.target.value as PlanStatus)
                        }
                        aria-label={`Status rencana ${plan.name}`}
                        className="field-control h-9 w-auto py-0 text-[12.5px] font-semibold"
                      >
                        {PLAN_STATUSES.map((status) => (
                          <option key={status} value={status} className="bg-[#0d1711]">
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(plan)}
                      aria-label={`Hapus rencana ${plan.name}`}
                      className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center self-end rounded-xl border border-white/10 bg-white/[0.03] text-white/45 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 sm:self-auto"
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
        title="Tambah Rencana Pembelian"
        subtitle="Tentukan barang yang ingin dibeli beserta target dananya."
        size="md"
      >
        <form onSubmit={handleAddPlan} noValidate className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="plan-name" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Nama Rencana <span className="text-rose-300">*</span>
            </label>
            <input
              id="plan-name"
              type="text"
              value={planForm.name}
              onChange={(event) => updatePlanField("name", event.target.value)}
              placeholder="Contoh: Laptop kerja baru"
              autoComplete="off"
              aria-invalid={Boolean(planErrors.name)}
              className="field-control"
            />
            {planErrors.name ? (
              <p className="mt-1.5 text-xs text-rose-300">{planErrors.name}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="plan-form-category" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Kategori
            </label>
            <select
              id="plan-form-category"
              value={planForm.category}
              onChange={(event) => updatePlanField("category", event.target.value)}
              className="field-control"
            >
              {PLAN_CATEGORIES.map((category) => (
                <option key={category} value={category} className="bg-[#0d1711]">
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-priority" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Prioritas
            </label>
            <select
              id="plan-priority"
              value={planForm.priority}
              onChange={(event) =>
                updatePlanField("priority", event.target.value as PlanPriority)
              }
              className="field-control"
            >
              {PLAN_PRIORITIES.map((priority) => (
                <option key={priority} value={priority} className="bg-[#0d1711]">
                  {priority}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-targetAmount" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Target Dana <span className="text-rose-300">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                Rp
              </span>
              <input
                id="plan-targetAmount"
                type="text"
                inputMode="numeric"
                value={planForm.targetAmount}
                onChange={(event) =>
                  updatePlanField("targetAmount", formatNumberInput(event.target.value))
                }
                placeholder="0"
                aria-invalid={Boolean(planErrors.targetAmount)}
                className="field-control pl-10 text-right font-semibold tabular-nums"
              />
            </div>
            {planErrors.targetAmount ? (
              <p className="mt-1.5 text-xs text-rose-300">{planErrors.targetAmount}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="plan-savedAmount" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Dana Awal <span className="font-normal text-white/35">(opsional)</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                Rp
              </span>
              <input
                id="plan-savedAmount"
                type="text"
                inputMode="numeric"
                value={planForm.savedAmount}
                onChange={(event) =>
                  updatePlanField("savedAmount", formatNumberInput(event.target.value))
                }
                placeholder="0"
                aria-invalid={Boolean(planErrors.savedAmount)}
                className="field-control pl-10 text-right font-semibold tabular-nums"
              />
            </div>
            {planErrors.savedAmount ? (
              <p className="mt-1.5 text-xs text-rose-300">{planErrors.savedAmount}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="plan-targetDate" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Target Tanggal <span className="text-rose-300">*</span>
            </label>
            <input
              id="plan-targetDate"
              type="date"
              min={TODAY}
              value={planForm.targetDate}
              onChange={(event) => updatePlanField("targetDate", event.target.value)}
              aria-invalid={Boolean(planErrors.targetDate)}
              className="field-control"
            />
            {planErrors.targetDate ? (
              <p className="mt-1.5 text-xs text-rose-300">{planErrors.targetDate}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="plan-notes" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Catatan <span className="font-normal text-white/35">(opsional)</span>
            </label>
            <textarea
              id="plan-notes"
              value={planForm.notes}
              onChange={(event) => updatePlanField("notes", event.target.value)}
              rows={2}
              placeholder="Contoh: Untuk pekerjaan desain dan proyek freelance."
              className="field-control resize-none"
            />
          </div>

          <div className="mt-1 flex flex-col-reverse gap-2.5 sm:col-span-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Batal
            </Button>
            <Button type="submit">
              <Plus className="size-4" aria-hidden="true" />
              Simpan Rencana
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(fundTarget)}
        onClose={() => setFundTarget(null)}
        title="Tambah Dana Rencana"
        subtitle={fundTarget ? `${fundTarget.name} · kurang ${formatCurrency(fundRemaining)}` : ""}
        size="sm"
      >
        {fundTarget ? (
          <form onSubmit={handleAddFunds} noValidate className="space-y-4">
            <div className="surface-inset flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-sm">
              <span className="text-white/50">Dana terkumpul saat ini</span>
              <span className="font-display font-bold text-white tabular-nums">
                {formatCurrency(fundTarget.savedAmount)}
              </span>
            </div>
            <div>
              <label htmlFor="plan-fund-amount" className="mb-1.5 block text-[13px] font-medium text-white/70">
                Nominal Setoran <span className="text-rose-300">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                  Rp
                </span>
                <input
                  id="plan-fund-amount"
                  type="text"
                  inputMode="numeric"
                  value={fundAmount}
                  onChange={(event) => {
                    setFundAmount(formatNumberInput(event.target.value));
                    setFundError("");
                  }}
                  placeholder="0"
                  autoFocus
                  aria-invalid={Boolean(fundError)}
                  className="field-control pl-10 text-right font-display text-[17px] font-bold tabular-nums"
                />
              </div>
              {fundError ? (
                <p className="mt-1.5 text-xs text-rose-300">{fundError}</p>
              ) : null}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[500000, 1000000, 2500000].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => {
                      setFundAmount(formatNumberInput(amount));
                      setFundError("");
                    }}
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11.5px] font-semibold text-white/55 transition hover:border-white/20 hover:text-white"
                  >
                    {formatCurrency(amount)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setFundAmount(formatNumberInput(fundRemaining));
                    setFundError("");
                  }}
                  className="cursor-pointer rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-200 transition hover:bg-emerald-400/15"
                >
                  Sisa kekurangan
                </button>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setFundTarget(null)}>
                Batal
              </Button>
              <Button type="submit">
                <PiggyBank className="size-4" aria-hidden="true" />
                Tambah Dana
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
          deletePlan(deleteTarget.id);
          pushToast({
            title: "Rencana dihapus",
            description: `${deleteTarget.name} telah dihapus dari daftar rencana.`,
            variant: "info",
          });
        }}
        title="Hapus rencana pembelian?"
        description={
          deleteTarget
            ? `Rencana ${deleteTarget.id} (${deleteTarget.name} · ${formatCurrency(deleteTarget.targetAmount)}) akan dihapus permanen.`
            : ""
        }
        confirmLabel="Ya, hapus"
      />
    </PageShell>
  );
}
