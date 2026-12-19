"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Gift,
  Heart,
  HeartPulse,
  Laptop,
  Palette,
  Plus,
  Search,
  Shirt,
  Sofa,
  Star,
  Trash2,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { PLAN_TABS, ModuleTabs } from "@/components/module-tabs";
import { StatCard } from "@/components/stat-card";
import { Badge, priorityTone, wishlistStatusTone } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import {
  PLAN_PRIORITIES,
  WISHLIST_CATEGORIES,
  WISHLIST_STATUSES,
} from "@/lib/data";
import {
  formatCurrency,
  formatNumberInput,
  parseNumberInput,
} from "@/lib/format";
import { useData, useToast } from "@/lib/store";
import type { PlanPriority, WishlistItem, WishlistStatus } from "@/lib/types";
import { cn } from "@/lib/cn";

const CATEGORY_STYLES: Record<
  string,
  { icon: typeof Laptop; cover: string; iconWrap: string }
> = {
  Elektronik: {
    icon: Laptop,
    cover: "from-sky-500/25 via-blue-600/15 to-transparent",
    iconWrap: "text-sky-200",
  },
  Fashion: {
    icon: Shirt,
    cover: "from-rose-500/25 via-pink-600/15 to-transparent",
    iconWrap: "text-rose-200",
  },
  "Rumah Tangga": {
    icon: Sofa,
    cover: "from-amber-500/25 via-orange-600/15 to-transparent",
    iconWrap: "text-amber-200",
  },
  Hobi: {
    icon: Palette,
    cover: "from-violet-500/25 via-purple-600/15 to-transparent",
    iconWrap: "text-violet-200",
  },
  Kesehatan: {
    icon: HeartPulse,
    cover: "from-emerald-500/25 via-teal-600/15 to-transparent",
    iconWrap: "text-emerald-200",
  },
  Buku: {
    icon: BookOpen,
    cover: "from-lime-500/25 via-green-600/15 to-transparent",
    iconWrap: "text-lime-200",
  },
  Lainnya: {
    icon: Gift,
    cover: "from-slate-400/20 via-slate-600/15 to-transparent",
    iconWrap: "text-slate-200",
  },
};

const PRIORITY_RANK: Record<PlanPriority, number> = { Tinggi: 0, Sedang: 1, Rendah: 2 };
const PAGE_SIZE = 6;
const STATUS_FILTERS: Array<"Semua" | WishlistStatus> = ["Semua", ...WISHLIST_STATUSES];

type SortKey = "terbaru" | "tertinggi" | "terendah" | "prioritas";

type WishlistForm = {
  name: string;
  category: string;
  price: string;
  priority: PlanPriority;
  store: string;
  notes: string;
};

const INITIAL_FORM: WishlistForm = {
  name: "",
  category: "Elektronik",
  price: "",
  priority: "Sedang",
  store: "",
  notes: "",
};

export function WishlistView() {
  const { wishlists, addWishlist, updateWishlistStatus, deleteWishlist } = useData();
  const { pushToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<"Semua" | WishlistStatus>("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [sortKey, setSortKey] = useState<SortKey>("terbaru");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<WishlistForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof WishlistForm, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<WishlistItem | null>(null);

  const stats = useMemo(() => {
    const totalPrice = wishlists.reduce((sum, item) => sum + item.price, 0);
    const highPriority = wishlists.filter((item) => item.priority === "Tinggi").length;
    const bought = wishlists.filter((item) => item.status === "Sudah Dibeli").length;
    return { totalPrice, highPriority, bought };
  }, [wishlists]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { Semua: wishlists.length };
    for (const status of WISHLIST_STATUSES) {
      counts[status] = wishlists.filter((item) => item.status === status).length;
    }
    return counts;
  }, [wishlists]);

  const filteredItems = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const items = wishlists
      .filter((item) => statusFilter === "Semua" || item.status === statusFilter)
      .filter((item) => categoryFilter === "Semua" || item.category === categoryFilter)
      .filter(
        (item) =>
          !keyword ||
          item.name.toLowerCase().includes(keyword) ||
          item.category.toLowerCase().includes(keyword) ||
          (item.store ?? "").toLowerCase().includes(keyword),
      );
    return items.sort((a, b) => {
      if (sortKey === "tertinggi") return b.price - a.price;
      if (sortKey === "terendah") return a.price - b.price;
      if (sortKey === "prioritas") {
        return (
          PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
          b.createdAt.localeCompare(a.createdAt)
        );
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [wishlists, statusFilter, categoryFilter, query, sortKey]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const remainingCount = filteredItems.length - visibleItems.length;

  function resetVisible() {
    setVisibleCount(PAGE_SIZE);
  }

  function openAddModal() {
    setForm(INITIAL_FORM);
    setErrors({});
    setAddOpen(true);
  }

  function updateField<K extends keyof WishlistForm>(key: K, value: WishlistForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof WishlistForm, string>> = {};
    if (form.name.trim().length < 3) {
      nextErrors.name = "Nama item minimal 3 karakter.";
    }
    if (parseNumberInput(form.price) < 1000) {
      nextErrors.price = "Harga minimal Rp 1.000.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`wishlist-${firstKey}`)?.focus();
      return;
    }
    const item = addWishlist({
      name: form.name.trim(),
      category: form.category,
      price: parseNumberInput(form.price),
      priority: form.priority,
      status: "Diinginkan",
      store: form.store.trim() || undefined,
      notes: form.notes.trim() || undefined,
    });
    setAddOpen(false);
    resetVisible();
    pushToast({
      title: "Item wishlist ditambahkan",
      description: `${item.id} · ${item.name} · ${formatCurrency(item.price)}`,
    });
  }

  function handleStatusChange(item: WishlistItem, status: WishlistStatus) {
    updateWishlistStatus(item.id, status);
    pushToast({
      title: "Status wishlist diperbarui",
      description: `${item.name} → ${status}.`,
      variant: status === "Sudah Dibeli" ? "success" : "info",
    });
  }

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
          title="Wishlist-ku"
          description="Kumpulkan daftar barang impian, atur prioritas, dan tandai item yang sudah terbeli."
          crumbs={[
            { label: "Beranda", href: "/" },
            { label: "Rencana" },
            { label: "Wishlist-ku" },
          ]}
          actions={
            <>
              <Link
                href="/perolehan-koin"
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Lihat Rencana Pembelian
              </Link>
              <Button onClick={openAddModal}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah Item
              </Button>
            </>
          }
        />

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Item"
            value={`${wishlists.length} item`}
            hint={`${statusCounts["Diinginkan"] ?? 0} masih diinginkan`}
            icon={Heart}
            tone="rose"
            delayClass="delay-1"
          />
          <StatCard
            label="Total Estimasi Harga"
            value={formatCurrency(stats.totalPrice)}
            hint="Seluruh item wishlist"
            icon={Gift}
            tone="sky"
            delayClass="delay-2"
          />
          <StatCard
            label="Prioritas Tinggi"
            value={`${stats.highPriority} item`}
            hint="Ingin segera dibeli"
            icon={Star}
            tone="gold"
            delayClass="delay-3"
          />
          <StatCard
            label="Sudah Dibeli"
            value={`${stats.bought} item`}
            hint="Keinginan tercapai"
            icon={CheckCircle2}
            tone="emerald"
            delayClass="delay-4"
          />
        </div>

        <div className="surface-card animate-fade-up delay-2 mt-5 rounded-3xl p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div
              role="tablist"
              aria-label="Filter status wishlist"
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
                    onClick={() => {
                      setStatusFilter(status);
                      resetVisible();
                    }}
                    className={cn(
                      "inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-semibold whitespace-nowrap transition",
                      active
                        ? "bg-rose-400/14 text-rose-200 shadow-[inset_0_0_0_1px_rgba(251,113,133,0.22)]"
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

            <div className="grid gap-2.5 sm:grid-cols-2 xl:flex">
              <div className="relative sm:col-span-2 xl:w-52">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35"
                  aria-hidden="true"
                />
                <input
                  id="wishlist-search"
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    resetVisible();
                  }}
                  placeholder="Cari item wishlist..."
                  aria-label="Cari item wishlist"
                  className="field-control py-2.5 pl-10 text-[13px]"
                />
              </div>
              <select
                id="wishlist-category"
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  resetVisible();
                }}
                aria-label="Filter kategori wishlist"
                className="field-control py-2.5 text-[13px] xl:w-40"
              >
                <option value="Semua" className="bg-[#0d1711]">
                  Semua Kategori
                </option>
                {WISHLIST_CATEGORIES.map((category) => (
                  <option key={category} value={category} className="bg-[#0d1711]">
                    {category}
                  </option>
                ))}
              </select>
              <select
                id="wishlist-sort"
                value={sortKey}
                onChange={(event) => {
                  setSortKey(event.target.value as SortKey);
                  resetVisible();
                }}
                aria-label="Urutkan wishlist"
                className="field-control py-2.5 text-[13px] xl:w-44"
              >
                <option value="terbaru" className="bg-[#0d1711]">
                  Terbaru
                </option>
                <option value="prioritas" className="bg-[#0d1711]">
                  Prioritas
                </option>
                <option value="tertinggi" className="bg-[#0d1711]">
                  Harga tertinggi
                </option>
                <option value="terendah" className="bg-[#0d1711]">
                  Harga terendah
                </option>
              </select>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/40">
            Menampilkan {visibleItems.length} dari {filteredItems.length} item wishlist
          </p>
        </div>

        {filteredItems.length === 0 ? (
          <div className="surface-card mt-5 rounded-3xl">
            <EmptyState
              icon={Heart}
              title="Wishlist tidak ditemukan"
              description="Coba ubah filter atau kata kunci pencarian, atau tambahkan item impian baru."
              action={
                <Button onClick={openAddModal}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah Item
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item) => {
                const style = CATEGORY_STYLES[item.category] ?? CATEGORY_STYLES.Lainnya;
                const Icon = style.icon;
                const bought = item.status === "Sudah Dibeli";
                return (
                  <article
                    key={item.id}
                    className="surface-card animate-fade-up flex flex-col overflow-hidden rounded-3xl"
                  >
                    <div
                      className={cn(
                        "relative flex h-28 items-center justify-between overflow-hidden bg-gradient-to-br px-5",
                        style.cover,
                      )}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:28px_28px]"
                      />
                      <span className={cn("relative", style.iconWrap)}>
                        <Icon className="size-12" strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <div className="relative flex flex-col items-end gap-1.5">
                        <Badge tone={wishlistStatusTone(item.status)} dot>
                          {item.status}
                        </Badge>
                        <Badge tone={priorityTone(item.priority)}>
                          Prioritas {item.priority}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[11px] font-bold tracking-[0.14em] text-white/35 uppercase">
                        {item.category}
                        {item.store ? ` · ${item.store}` : ""}
                      </p>
                      <h2 className="mt-1.5 font-display text-[17px] leading-snug font-bold tracking-[-0.02em] text-white">
                        {item.name}
                      </h2>
                      <p
                        className={cn(
                          "mt-2 font-display text-[22px] font-bold tracking-[-0.02em] tabular-nums",
                          bought ? "text-emerald-300" : "text-white",
                        )}
                      >
                        {formatCurrency(item.price)}
                      </p>
                      {item.notes ? (
                        <p className="mt-2.5 text-[13px] leading-5 text-white/50">{item.notes}</p>
                      ) : null}

                      <div className="mt-auto flex items-center gap-2 pt-5">
                        <select
                          value={item.status}
                          onChange={(event) =>
                            handleStatusChange(item, event.target.value as WishlistStatus)
                          }
                          aria-label={`Status wishlist ${item.name}`}
                          className="field-control h-9 min-w-0 flex-1 py-0 text-[12.5px] font-semibold"
                        >
                          {WISHLIST_STATUSES.map((status) => (
                            <option key={status} value={status} className="bg-[#0d1711]">
                              {status}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus item ${item.name}`}
                          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-white/45 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {remainingCount > 0 ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                >
                  Muat Lebih Banyak
                  <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[11px] tabular-nums text-white/60">
                    {remainingCount} lagi
                  </span>
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Item Wishlist"
        subtitle="Catat barang impian beserta perkiraan harganya."
        size="md"
      >
        <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="wishlist-name" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Nama Item <span className="text-rose-300">*</span>
            </label>
            <input
              id="wishlist-name"
              type="text"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Contoh: Headphone noise cancelling"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              className="field-control"
            />
            {errors.name ? (
              <p className="mt-1.5 text-xs text-rose-300">{errors.name}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="wishlist-form-category" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Kategori
            </label>
            <select
              id="wishlist-form-category"
              value={form.category}
              onChange={(event) => updateField("category", event.target.value)}
              className="field-control"
            >
              {WISHLIST_CATEGORIES.map((category) => (
                <option key={category} value={category} className="bg-[#0d1711]">
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wishlist-price" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Perkiraan Harga <span className="text-rose-300">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-semibold text-white/40">
                Rp
              </span>
              <input
                id="wishlist-price"
                type="text"
                inputMode="numeric"
                value={form.price}
                onChange={(event) =>
                  updateField("price", formatNumberInput(event.target.value))
                }
                placeholder="0"
                aria-invalid={Boolean(errors.price)}
                className="field-control pl-10 text-right font-semibold tabular-nums"
              />
            </div>
            {errors.price ? (
              <p className="mt-1.5 text-xs text-rose-300">{errors.price}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="wishlist-priority" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Prioritas
            </label>
            <select
              id="wishlist-priority"
              value={form.priority}
              onChange={(event) =>
                updateField("priority", event.target.value as PlanPriority)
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
            <label htmlFor="wishlist-store" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Toko / Sumber <span className="font-normal text-white/35">(opsional)</span>
            </label>
            <input
              id="wishlist-store"
              type="text"
              value={form.store}
              onChange={(event) => updateField("store", event.target.value)}
              placeholder="Contoh: Marketplace"
              autoComplete="off"
              className="field-control"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="wishlist-notes" className="mb-1.5 block text-[13px] font-medium text-white/70">
              Catatan <span className="font-normal text-white/35">(opsional)</span>
            </label>
            <textarea
              id="wishlist-notes"
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              rows={2}
              placeholder="Contoh: Untuk fokus kerja dan perjalanan."
              className="field-control resize-none"
            />
          </div>

          <div className="mt-1 flex flex-col-reverse gap-2.5 sm:col-span-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Batal
            </Button>
            <Button type="submit">
              <Plus className="size-4" aria-hidden="true" />
              Simpan Item
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteWishlist(deleteTarget.id);
          pushToast({
            title: "Item wishlist dihapus",
            description: `${deleteTarget.name} telah dihapus dari wishlist.`,
            variant: "info",
          });
        }}
        title="Hapus item wishlist?"
        description={
          deleteTarget
            ? `${deleteTarget.id} (${deleteTarget.name} · ${formatCurrency(deleteTarget.price)}) akan dihapus permanen.`
            : ""
        }
        confirmLabel="Ya, hapus"
      />
    </PageShell>
  );
}
