export type FlowType = "Pemasukan" | "Pengeluaran";

export type IncomeCategory =
  | "Gaji"
  | "Bonus"
  | "Usaha"
  | "Investasi"
  | "Hadiah"
  | "Lainnya";

export type ExpenseCategory =
  | "Makan & Minum"
  | "Transportasi"
  | "Belanja Harian"
  | "Tagihan & Utilitas"
  | "Hiburan"
  | "Kesehatan"
  | "Pendidikan"
  | "Rumah Tangga"
  | "Lainnya";

export type PaymentMethod = "Tunai" | "Transfer" | "QRIS" | "E-Wallet";

export type CashFlow = {
  id: string;
  date: string;
  type: FlowType;
  title: string;
  category: string;
  method: PaymentMethod;
  amount: number;
  note?: string;
  createdAt: string;
};

export type PlanPriority = "Tinggi" | "Sedang" | "Rendah";

export type PlanStatus = "Direncanakan" | "Dicicil" | "Terealisasi" | "Ditunda";

export type PurchasePlan = {
  id: string;
  name: string;
  category: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  priority: PlanPriority;
  status: PlanStatus;
  notes?: string;
  createdAt: string;
};

export type WishlistStatus = "Diinginkan" | "Dipesan" | "Sudah Dibeli";

export type WishlistItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  priority: PlanPriority;
  status: WishlistStatus;
  store?: string;
  notes?: string;
  createdAt: string;
};

export type SavingsCategory =
  | "Dana Darurat"
  | "Rencana"
  | "Investasi"
  | "Pendidikan"
  | "Lainnya";

export type SavingsGoal = {
  id: string;
  name: string;
  category: SavingsCategory;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  notes?: string;
  createdAt: string;
};

export type NavItem = {
  label: string;
  href: string;
  shortLabel: string;
};
