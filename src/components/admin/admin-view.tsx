"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChartColumn,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  LockKeyhole,
  LogIn,
  LogOut,
  PiggyBank,
  PlusCircle,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge, planStatusTone } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  APP_NAME,
  DEMO_ADMIN,
  MONTHLY_BUDGET,
  TODAY,
  TODAY_LABEL,
} from "@/lib/data";
import { formatCurrency, formatDateId, monthKey } from "@/lib/format";
import { useAuth, useData, useToast } from "@/lib/store";
import { cn } from "@/lib/cn";

const QUICK_ACTIONS = [
  {
    href: "/input-koin",
    title: "Input Alur Dana",
    description: "Catat dana masuk dari gaji, bonus, atau sumber lainnya.",
    icon: Wallet,
    tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  {
    href: "/mobil-amanat",
    title: "Input Penggunaan Dana",
    description: "Catat pengeluaran harian beserta kategori dan metodenya.",
    icon: ReceiptText,
    tone: "border-sky-400/20 bg-sky-400/10 text-sky-300",
  },
  {
    href: "/perolehan-koin",
    title: "Rencana Pembelian",
    description: "Pantau target belanja dan tambah dana yang sudah terkumpul.",
    icon: ClipboardList,
    tone: "border-violet-400/20 bg-violet-400/10 text-violet-300",
  },
  {
    href: "/naja-media",
    title: "Wishlist-ku",
    description: "Kelola daftar barang impian dan status pembeliannya.",
    icon: Heart,
    tone: "border-rose-400/20 bg-rose-400/10 text-rose-300",
  },
  {
    href: "/rekap-penggunaan-mobil",
    title: "Dana Tabungan",
    description: "Lihat saldo tiap tujuan tabungan dan catat setoran baru.",
    icon: PiggyBank,
    tone: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  },
  {
    href: "/laporan-perolehan-koin",
    title: "Rekap Laporan",
    description: "Susun laporan per periode lalu cetak atau unduh CSV.",
    icon: ChartColumn,
    tone: "border-teal-400/20 bg-teal-400/10 text-teal-300",
  },
] as const;

export function AdminView() {
  const { isAdmin, authReady, login, logout } = useAuth();
  const { flows, plans, wishlists, savings, resetData } = useData();
  const { pushToast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);

  const stats = useMemo(() => {
    const currentMonth = monthKey(TODAY);
    const monthFlows = flows.filter((flow) => flow.date.startsWith(currentMonth));
    const monthIncomeFlows = monthFlows.filter((flow) => flow.type === "Pemasukan");
    const monthExpenseFlows = monthFlows.filter((flow) => flow.type === "Pengeluaran");
    const monthIncome = monthIncomeFlows.reduce((sum, flow) => sum + flow.amount, 0);
    const monthExpense = monthExpenseFlows.reduce((sum, flow) => sum + flow.amount, 0);
    const totalSavings = savings.reduce((sum, goal) => sum + goal.currentAmount, 0);
    const totalSavingsTarget = savings.reduce((sum, goal) => sum + goal.targetAmount, 0);
    return {
      monthIncome,
      monthExpense,
      monthIncomeCount: monthIncomeFlows.length,
      monthExpenseCount: monthExpenseFlows.length,
      net: monthIncome - monthExpense,
      totalSavings,
      savingsPercent: totalSavingsTarget
        ? Math.round((totalSavings / totalSavingsTarget) * 100)
        : 0,
    };
  }, [flows, savings]);

  const recentFlows = useMemo(
    () =>
      [...flows]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [flows],
  );

  const recentPlans = useMemo(
    () =>
      [...plans]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
        .slice(0, 4),
    [plans],
  );

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!username.trim() || !password) {
      setLoginError("Username dan password wajib diisi.");
      return;
    }
    setLoginError("");
    setSubmitting(true);
    window.setTimeout(() => {
      const valid = login(username, password);
      setSubmitting(false);
      if (valid) {
        setPassword("");
        pushToast({
          title: "Berhasil masuk",
          description: "Selamat datang di Panel Admin Keuangan Alfi.",
        });
      } else {
        setLoginError(
          "Username atau password salah. Gunakan kredensial demo di bawah.",
        );
        pushToast({
          title: "Login gagal",
          description: "Periksa kembali username dan password Anda.",
          variant: "error",
        });
      }
    }, 550);
  }

  function fillDemoCredentials() {
    setUsername(DEMO_ADMIN.username);
    setPassword(DEMO_ADMIN.password);
    setLoginError("");
    pushToast({
      title: "Kredensial demo diisi",
      description: "Tekan “Masuk ke Panel” untuk melanjutkan.",
      variant: "info",
    });
  }

  function handleLogout() {
    logout();
    setUsername("");
    setPassword("");
    setLoginError("");
    pushToast({
      title: "Anda telah keluar",
      description: "Sesi admin demo pada perangkat ini telah diakhiri.",
      variant: "info",
    });
  }

  function handleReset() {
    resetData();
    pushToast({
      title: "Data demo direset",
      description:
        "Transaksi, rencana pembelian, wishlist, dan dana tabungan kembali ke data contoh awal.",
    });
  }

  if (!authReady) {
    return (
      <PageShell>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-20">
          <div className="surface-card flex w-full flex-col items-center gap-3 rounded-3xl px-6 py-10 text-center">
            <Loader2 className="size-7 animate-spin text-emerald-300" aria-hidden="true" />
            <p className="text-sm font-medium text-white/70" role="status">
              Memeriksa sesi admin…
            </p>
            <p className="text-xs text-white/35">
              Menyiapkan panel pengelolaan data demo.
            </p>
          </div>
        </div>
      </PageShell>
    );
  }

  if (!isAdmin) {
    return (
      <PageShell>
        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_420px] lg:gap-12 lg:px-8 lg:py-16">
          <div className="animate-fade-up hidden lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-[11px] font-bold tracking-[0.16em] text-emerald-300 uppercase">
              <span className="relative flex size-1.5">
                <span
                  aria-hidden="true"
                  className="animate-ping-soft absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75"
                />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
              </span>
              Area Terbatas
            </div>
            <h1 className="mt-5 font-display text-4xl leading-[1.1] font-extrabold tracking-[-0.035em] text-white">
              Panel Admin
              <br />
              <span className="bg-gradient-to-r from-emerald-300 via-lime-200 to-emerald-300 bg-clip-text text-transparent">
                Keuangan Alfi
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-white/50">
              Pantau alur dana, pengeluaran harian, rencana pembelian, wishlist, dan
              dana tabungan pribadi Anda dalam satu tempat.
            </p>

            <ul className="mt-8 space-y-3.5">
              {[
                {
                  icon: Wallet,
                  title: "Ringkasan keuangan pribadi",
                  description:
                    "Pemasukan, pengeluaran, arus kas bersih, dan total tabungan bulan ini.",
                },
                {
                  icon: ClipboardList,
                  title: "Pantau rencana & target",
                  description:
                    "Lihat progres rencana pembelian dan dana tabungan yang sedang berjalan.",
                },
                {
                  icon: ShieldCheck,
                  title: "Data tersimpan di perangkat",
                  description: "Tanpa database — semua perubahan tersimpan di localStorage.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex items-start gap-3.5">
                    <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-emerald-300">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white/85">{item.title}</p>
                      <p className="mt-0.5 text-[13px] leading-5 text-white/40">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <section className="surface-card animate-fade-up delay-1 relative mx-auto w-full max-w-md overflow-hidden rounded-3xl p-6 sm:p-7 lg:mx-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 size-48 rounded-full bg-emerald-400/14 blur-3xl"
            />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-emerald-400/25 bg-[linear-gradient(145deg,rgba(16,185,129,0.34)_0%,rgba(6,78,59,0.6)_55%,rgba(4,47,36,0.75)_100%)] text-emerald-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_18px_-6px_rgba(0,0,0,0.55)]">
                  <Wallet className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10.5px] font-bold tracking-[0.18em] text-emerald-300/85 uppercase">
                    {APP_NAME}
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold tracking-[-0.01em] text-white">
                    Laporan Keuangan Pribadi
                  </p>
                </div>
              </div>

              <h2 className="mt-6 font-display text-2xl font-extrabold tracking-[-0.03em] text-white">
                Masuk Admin
              </h2>
              <p className="mt-1.5 text-[13px] leading-5 text-white/45">
                Masukkan kredensial akun demo untuk mengakses panel pengelolaan.
              </p>

              <form onSubmit={handleLogin} className="mt-5 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-username"
                    className="mb-1.5 block text-[13px] font-medium text-white/75"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <UserRound
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/30"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(event) => {
                        setUsername(event.target.value);
                        if (loginError) setLoginError("");
                      }}
                      placeholder="Masukkan username"
                      className="field-control pl-10"
                      aria-invalid={Boolean(loginError)}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="admin-password"
                      className="block text-[13px] font-medium text-white/75"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={fillDemoCredentials}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <Sparkles className="size-3" aria-hidden="true" />
                      Isi kredensial demo
                    </button>
                  </div>
                  <div className="relative">
                    <LockKeyhole
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/30"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (loginError) setLoginError("");
                      }}
                      placeholder="Masukkan password"
                      className="field-control pr-11 pl-10"
                      aria-invalid={Boolean(loginError)}
                      aria-describedby={loginError ? "login-error" : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                      aria-pressed={showPassword}
                      className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-white/40 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {loginError ? (
                  <div
                    id="login-error"
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/[0.08] px-3.5 py-3 text-xs leading-5 text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {loginError}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  {submitting ? (
                    "Memverifikasi…"
                  ) : (
                    <>
                      <LogIn className="size-4.5" aria-hidden="true" />
                      Masuk ke Panel
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <p className="text-[11px] font-semibold tracking-wide text-white/40 uppercase">
                  Kredensial demo
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[13px]">
                  <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2">
                    <p className="text-[10.5px] text-white/35">Username</p>
                    <p className="mt-0.5 font-mono font-semibold text-emerald-200">
                      {DEMO_ADMIN.username}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2">
                    <p className="text-[10.5px] text-white/35">Password</p>
                    <p className="mt-0.5 font-mono font-semibold text-emerald-200">
                      {DEMO_ADMIN.password}
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] leading-4.5 text-white/35">
                  Mode demo tanpa backend. Autentikasi hanya disimpan di perangkat ini.
                </p>
              </div>

              <div className="mt-5 text-center">
                <Link
                  href="/"
                  className="text-xs font-medium text-white/40 transition hover:text-white/75"
                >
                  ← Kembali ke Beranda
                </Link>
              </div>
            </div>
          </section>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <PageHeader
          eyebrow="Panel Admin"
          title="Dasbor Admin"
          description={`Ringkasan data ${APP_NAME} per ${TODAY_LABEL}. Semua perubahan tersimpan lokal di perangkat ini.`}
          crumbs={[{ label: "Beranda", href: "/" }, { label: "Panel Admin" }]}
          actions={
            <>
              <Button variant="secondary" size="md" onClick={handleLogout}>
                <LogOut className="size-4" aria-hidden="true" />
                Keluar
              </Button>
              <Link
                href="/input-koin"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                <PlusCircle className="size-4" aria-hidden="true" />
                Catat Transaksi
              </Link>
            </>
          }
        />

        <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Pemasukan Bulan Ini"
            value={formatCurrency(stats.monthIncome)}
            hint={
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                  {stats.monthIncomeCount} transaksi
                </span>
                dana masuk
              </>
            }
            icon={ArrowDownLeft}
            tone="emerald"
            delayClass="delay-1"
          />
          <StatCard
            label="Pengeluaran Bulan Ini"
            value={formatCurrency(stats.monthExpense)}
            hint={
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-rose-300">
                  {stats.monthExpenseCount} transaksi
                </span>
                dari anggaran {formatCurrency(MONTHLY_BUDGET)}
              </>
            }
            icon={ArrowUpRight}
            tone="rose"
            delayClass="delay-2"
          />
          <StatCard
            label="Arus Kas Bersih"
            value={formatCurrency(stats.net)}
            hint="Pemasukan dikurangi pengeluaran bulan ini"
            icon={Wallet}
            tone="sky"
            delayClass="delay-3"
          />
          <StatCard
            label="Total Dana Tabungan"
            value={formatCurrency(stats.totalSavings)}
            hint={
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-violet-300">
                  {stats.savingsPercent}% dari target
                </span>
                {savings.length} tujuan aktif
              </>
            }
            icon={PiggyBank}
            tone="violet"
            delayClass="delay-4"
          />
        </div>

        <section className="animate-fade-up delay-2 mt-5" aria-labelledby="quick-actions-title">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="quick-actions-title"
              className="font-display text-base font-bold tracking-[-0.01em] text-white"
            >
              Aksi Cepat
            </h2>
            <span className="text-xs text-white/35">Akses langsung ke seluruh modul</span>
          </div>
          <div className="mt-3 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="surface-card group flex flex-col rounded-2xl p-4 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "grid size-10 place-items-center rounded-xl border",
                        action.tone,
                      )}
                    >
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className="size-4 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-emerald-300"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3.5 text-sm font-semibold text-white">{action.title}</p>
                  <p className="mt-1 text-xs leading-5 text-white/40">
                    {action.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
          <section
            aria-labelledby="recent-flow-title"
            className="surface-card animate-fade-up delay-3 rounded-3xl p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                  <Wallet className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="recent-flow-title"
                    className="font-display text-[15px] font-bold tracking-[-0.01em] text-white"
                  >
                    Transaksi Terbaru
                  </h2>
                  <p className="text-[11px] text-white/35">
                    {flows.length} transaksi tercatat
                  </p>
                </div>
              </div>
              <Link
                href="/laporan-perolehan-koin"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Lihat laporan
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {recentFlows.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-white/40">
                Belum ada transaksi.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-white/[0.06]">
                {recentFlows.map((flow) => {
                  const income = flow.type === "Pemasukan";
                  return (
                    <li key={flow.id} className="flex items-center gap-3 py-3 first:pt-1">
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-xl border",
                          income
                            ? "border-emerald-400/15 bg-emerald-400/[0.08] text-emerald-300"
                            : "border-rose-400/15 bg-rose-400/[0.08] text-rose-300",
                        )}
                      >
                        {income ? (
                          <ArrowDownLeft className="size-4" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-white/90">
                          {flow.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-white/40">
                          {flow.category} · {formatDateId(flow.date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={cn(
                            "text-[13px] font-bold whitespace-nowrap tabular-nums",
                            income ? "text-emerald-300" : "text-rose-300",
                          )}
                        >
                          {income ? "+" : "−"}
                          {formatCurrency(flow.amount)}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-white/35">{flow.method}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="recent-plan-title"
            className="surface-card animate-fade-up delay-4 rounded-3xl p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                  <ClipboardList className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="recent-plan-title"
                    className="font-display text-[15px] font-bold tracking-[-0.01em] text-white"
                  >
                    Rencana Pembelian Terbaru
                  </h2>
                  <p className="text-[11px] text-white/35">
                    {plans.length} rencana · {wishlists.length} item wishlist
                  </p>
                </div>
              </div>
              <Link
                href="/perolehan-koin"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Lihat semua
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {recentPlans.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-white/40">
                Belum ada rencana pembelian.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-white/[0.06]">
                {recentPlans.map((plan) => {
                  const percent =
                    plan.targetAmount > 0
                      ? Math.min(
                          100,
                          Math.round((plan.savedAmount / plan.targetAmount) * 100),
                        )
                      : 100;
                  return (
                    <li key={plan.id} className="py-3 first:pt-1">
                      <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-white/90">
                            {plan.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-white/40">
                            {plan.category} · {formatCurrency(plan.savedAmount)} dari{" "}
                            {formatCurrency(plan.targetAmount)}
                          </p>
                        </div>
                        <Badge tone={planStatusTone(plan.status)} dot>
                          {plan.status}
                        </Badge>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-300"
                            style={{ width: `${Math.max(4, percent)}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-[11px] font-semibold text-white/55 tabular-nums">
                          {percent}%
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section
          aria-labelledby="data-demo-title"
          className="surface-card animate-fade-up delay-5 mt-5 rounded-3xl p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-rose-400/20 bg-rose-500/[0.08] text-rose-300">
                <RotateCcw className="size-4.5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="data-demo-title"
                  className="font-display text-[15px] font-bold tracking-[-0.01em] text-white"
                >
                  Reset Data Demo
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-5 text-white/45">
                  Kembalikan seluruh transaksi, rencana pembelian, wishlist, dan dana
                  tabungan ke data contoh awal. Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
            </div>
            <Button
              variant="danger"
              size="md"
              onClick={() => setResetOpen(true)}
              className="shrink-0"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset Data Demo
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.07] pt-4 text-[11px] text-white/35">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-400/70" aria-hidden="true" />
              Penyimpanan lokal aktif (localStorage)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-400/70" aria-hidden="true" />
              Mode demo tanpa database
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-3.5 text-emerald-400/70" aria-hidden="true" />
              Masuk sebagai {DEMO_ADMIN.username}
            </span>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Reset seluruh data demo?"
        description="Semua transaksi, rencana pembelian, item wishlist, dan tujuan tabungan yang Anda tambahkan atau ubah akan dikembalikan ke data contoh awal."
        confirmLabel="Ya, reset data"
        cancelLabel="Batal"
        tone="danger"
      />
    </PageShell>
  );
}
