"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import {
  DEMO_ADMIN,
  seedFlows,
  seedPurchasePlans,
  seedSavings,
  seedWishlist,
} from "./data";
import type {
  CashFlow,
  PlanStatus,
  PurchasePlan,
  SavingsGoal,
  WishlistItem,
  WishlistStatus,
} from "./types";
import { cn } from "./cn";

const DATA_KEY = "keuangan-alfi-data-v1";
const AUTH_KEY = "keuangan-alfi-admin-v1";

type ToastVariant = "success" | "info" | "error";

type ToastItem = {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
};

type NewFlow = Omit<CashFlow, "id" | "createdAt">;
type NewPlan = Omit<PurchasePlan, "id" | "createdAt">;
type NewWishlistItem = Omit<WishlistItem, "id" | "createdAt">;
type NewSavingsGoal = Omit<SavingsGoal, "id" | "createdAt">;

type DataContextValue = {
  flows: CashFlow[];
  plans: PurchasePlan[];
  wishlists: WishlistItem[];
  savings: SavingsGoal[];
  hydrated: boolean;
  addFlow: (input: NewFlow) => CashFlow;
  deleteFlow: (id: string) => void;
  addPlan: (input: NewPlan) => PurchasePlan;
  updatePlanStatus: (id: string, status: PlanStatus) => void;
  addPlanFunds: (id: string, amount: number) => void;
  deletePlan: (id: string) => void;
  addWishlist: (input: NewWishlistItem) => WishlistItem;
  updateWishlistStatus: (id: string, status: WishlistStatus) => void;
  deleteWishlist: (id: string) => void;
  addSavingsGoal: (input: NewSavingsGoal) => SavingsGoal;
  addSavingsDeposit: (id: string, amount: number) => void;
  deleteSavingsGoal: (id: string) => void;
  resetData: () => void;
};

type ToastContextValue = {
  pushToast: (toast: Omit<ToastItem, "id" | "variant"> & { variant?: ToastVariant }) => void;
};

type AuthContextValue = {
  isAdmin: boolean;
  authReady: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
};

const DataContext = createContext<DataContextValue | null>(null);
const ToastContext = createContext<ToastContextValue | null>(null);
const AuthContext = createContext<AuthContextValue | null>(null);

function nextId(items: Array<{ id: string }>, prefix: string) {
  const max = items.reduce((acc, item) => {
    const match = item.id.match(/(\d+)$/);
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [flows, setFlows] = useState<CashFlow[]>(seedFlows);
  const [plans, setPlans] = useState<PurchasePlan[]>(seedPurchasePlans);
  const [wishlists, setWishlists] = useState<WishlistItem[]>(seedWishlist);
  const [savings, setSavings] = useState<SavingsGoal[]>(seedSavings);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounter = useRef(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          flows?: CashFlow[];
          plans?: PurchasePlan[];
          wishlists?: WishlistItem[];
          savings?: SavingsGoal[];
        };
        if (
          Array.isArray(parsed.flows) &&
          Array.isArray(parsed.plans) &&
          Array.isArray(parsed.wishlists) &&
          Array.isArray(parsed.savings)
        ) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setFlows(parsed.flows);
          setPlans(parsed.plans);
          setWishlists(parsed.wishlists);
          setSavings(parsed.savings);
        }
      }
    } catch {
      // Data demo tetap memakai data bawaan bila penyimpanan lokal tidak tersedia.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        DATA_KEY,
        JSON.stringify({ flows, plans, wishlists, savings }),
      );
    } catch {
      // Abaikan bila kuota penyimpanan lokal penuh.
    }
  }, [flows, plans, wishlists, savings, hydrated]);

  useEffect(() => {
    try {
      const storedAuth = window.localStorage.getItem(AUTH_KEY) === "1";
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsAdmin(storedAuth);
    } catch {
      // Abaikan.
    }
    setAuthReady(true);
  }, []);

  const pushToast = useCallback<ToastContextValue["pushToast"]>((toast) => {
    toastCounter.current += 1;
    const id = toastCounter.current;
    setToasts((prev) => [
      ...prev.slice(-2),
      {
        id,
        title: toast.title,
        description: toast.description,
        variant: toast.variant ?? "success",
      },
    ]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addFlow = useCallback(
    (input: NewFlow) => {
      const flow: CashFlow = {
        ...input,
        id: nextId(flows, "TRX"),
        createdAt: new Date().toISOString(),
      };
      setFlows((prev) => [flow, ...prev]);
      return flow;
    },
    [flows],
  );

  const deleteFlow = useCallback((id: string) => {
    setFlows((prev) => prev.filter((flow) => flow.id !== id));
  }, []);

  const addPlan = useCallback(
    (input: NewPlan) => {
      const plan: PurchasePlan = {
        ...input,
        id: nextId(plans, "RENC"),
        createdAt: new Date().toISOString(),
      };
      setPlans((prev) => [plan, ...prev]);
      return plan;
    },
    [plans],
  );

  const updatePlanStatus = useCallback((id: string, status: PlanStatus) => {
    setPlans((prev) => prev.map((plan) => (plan.id === id ? { ...plan, status } : plan)));
  }, []);

  const addPlanFunds = useCallback((id: string, amount: number) => {
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== id) return plan;
        const savedAmount = plan.savedAmount + amount;
        let status = plan.status;
        if (savedAmount >= plan.targetAmount) {
          status = "Terealisasi";
        } else if (status === "Direncanakan" && savedAmount > 0) {
          status = "Dicicil";
        }
        return { ...plan, savedAmount, status };
      }),
    );
  }, []);

  const deletePlan = useCallback((id: string) => {
    setPlans((prev) => prev.filter((plan) => plan.id !== id));
  }, []);

  const addWishlist = useCallback(
    (input: NewWishlistItem) => {
      const item: WishlistItem = {
        ...input,
        id: nextId(wishlists, "WISH"),
        createdAt: new Date().toISOString(),
      };
      setWishlists((prev) => [item, ...prev]);
      return item;
    },
    [wishlists],
  );

  const updateWishlistStatus = useCallback((id: string, status: WishlistStatus) => {
    setWishlists((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  }, []);

  const deleteWishlist = useCallback((id: string) => {
    setWishlists((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addSavingsGoal = useCallback(
    (input: NewSavingsGoal) => {
      const goal: SavingsGoal = {
        ...input,
        id: nextId(savings, "TAB"),
        createdAt: new Date().toISOString(),
      };
      setSavings((prev) => [goal, ...prev]);
      return goal;
    },
    [savings],
  );

  const addSavingsDeposit = useCallback((id: string, amount: number) => {
    setSavings((prev) =>
      prev.map((goal) =>
        goal.id === id ? { ...goal, currentAmount: goal.currentAmount + amount } : goal,
      ),
    );
  }, []);

  const deleteSavingsGoal = useCallback((id: string) => {
    setSavings((prev) => prev.filter((goal) => goal.id !== id));
  }, []);

  const resetData = useCallback(() => {
    setFlows(seedFlows);
    setPlans(seedPurchasePlans);
    setWishlists(seedWishlist);
    setSavings(seedSavings);
  }, []);

  const login = useCallback((username: string, password: string) => {
    const valid =
      username.trim().toLowerCase() === DEMO_ADMIN.username.toLowerCase() &&
      password === DEMO_ADMIN.password;
    if (valid) {
      setIsAdmin(true);
      try {
        window.localStorage.setItem(AUTH_KEY, "1");
      } catch {
        // Abaikan.
      }
    }
    return valid;
  }, []);

  const logout = useCallback(() => {
    setIsAdmin(false);
    try {
      window.localStorage.removeItem(AUTH_KEY);
    } catch {
      // Abaikan.
    }
  }, []);

  const dataValue = useMemo<DataContextValue>(
    () => ({
      flows,
      plans,
      wishlists,
      savings,
      hydrated,
      addFlow,
      deleteFlow,
      addPlan,
      updatePlanStatus,
      addPlanFunds,
      deletePlan,
      addWishlist,
      updateWishlistStatus,
      deleteWishlist,
      addSavingsGoal,
      addSavingsDeposit,
      deleteSavingsGoal,
      resetData,
    }),
    [
      flows,
      plans,
      wishlists,
      savings,
      hydrated,
      addFlow,
      deleteFlow,
      addPlan,
      updatePlanStatus,
      addPlanFunds,
      deletePlan,
      addWishlist,
      updateWishlistStatus,
      deleteWishlist,
      addSavingsGoal,
      addSavingsDeposit,
      deleteSavingsGoal,
      resetData,
    ],
  );

  const toastValue = useMemo<ToastContextValue>(() => ({ pushToast }), [pushToast]);
  const authValue = useMemo<AuthContextValue>(
    () => ({ isAdmin, authReady, login, logout }),
    [isAdmin, authReady, login, logout],
  );

  return (
    <AuthContext.Provider value={authValue}>
      <DataContext.Provider value={dataValue}>
        <ToastContext.Provider value={toastValue}>
          {children}
          <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-4 bottom-5 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end"
          >
            {toasts.map((toast) => (
              <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
            ))}
          </div>
        </ToastContext.Provider>
      </DataContext.Provider>
    </AuthContext.Provider>
  );
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const Icon =
    toast.variant === "success"
      ? CheckCircle2
      : toast.variant === "error"
        ? AlertTriangle
        : Info;
  const tone =
    toast.variant === "success"
      ? "text-emerald-300"
      : toast.variant === "error"
        ? "text-rose-300"
        : "text-sky-300";

  return (
    <div className="animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-white/12 bg-[#0f1b14]/95 px-4 py-3.5 text-sm text-white shadow-2xl shadow-black/50 backdrop-blur-xl">
      <Icon className={cn("mt-0.5 size-5 shrink-0", tone)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-5">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 text-[13px] leading-5 text-white/60">{toast.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="-mr-1 -mt-1 rounded-lg p-1 text-white/45 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        aria-label="Tutup notifikasi"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData harus dipakai di dalam AppProviders");
  return context;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast harus dipakai di dalam AppProviders");
  return context;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth harus dipakai di dalam AppProviders");
  return context;
}
