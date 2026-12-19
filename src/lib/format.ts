const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

export function parseIsoDate(iso: string) {
  const [year, month, day] = iso.split("-").map((part) => Number(part));
  return { year, month, day };
}

export function formatDateId(iso: string, style: "long" | "medium" | "short" = "medium") {
  if (!iso) return "-";
  const { year, month, day } = parseIsoDate(iso);
  if (!year || !month || !day) return iso;
  if (style === "long") return `${day} ${MONTHS_ID[month - 1]} ${year}`;
  if (style === "short") return `${day} ${MONTHS_SHORT_ID[month - 1]}`;
  return `${day} ${MONTHS_SHORT_ID[month - 1]} ${year}`;
}

export function formatDateRange(startIso: string, endIso: string) {
  if (!startIso || !endIso || startIso === endIso) return formatDateId(startIso);
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (start.year === end.year && start.month === end.month) {
    return `${start.day}–${end.day} ${MONTHS_SHORT_ID[end.month - 1]} ${end.year}`;
  }
  return `${formatDateId(startIso, "short")} – ${formatDateId(endIso)}`;
}

export function formatCurrency(amount: number) {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `Rp ${new Intl.NumberFormat("id-ID").format(safe)}`;
}

export function formatCompactCurrency(amount: number) {
  if (amount >= 1_000_000) {
    const value = amount / 1_000_000;
    return `Rp ${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  }
  if (amount >= 1_000) {
    const value = amount / 1_000;
    return `Rp ${value.toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb`;
  }
  return `Rp ${amount}`;
}

export function formatNumberInput(amount: number | string) {
  const digits = String(amount).replace(/\D/g, "");
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

export function parseNumberInput(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function monthLabelFromKey(key: string) {
  const [year, month] = key.split("-").map(Number);
  if (!year || !month) return key;
  return `${MONTHS_ID[month - 1]} ${year}`;
}

export function shortMonthFromKey(key: string) {
  const [, month] = key.split("-").map(Number);
  return month ? MONTHS_SHORT_ID[month - 1] : key;
}

export function romanMonth(month: number) {
  return ROMAN_MONTHS[month - 1] ?? "I";
}

export function getInitials(name: string) {
  const cleaned = name
    .replace(/^(H\.|Hj\.|Ibu|Bapak|Bpk\.|Sdr\.|Sdri\.)\s+/i, "")
    .replace(/[^\p{L}\s]/gu, " ")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function isValidPhone(phone: string) {
  const digits = normalizePhone(phone);
  return digits.length >= 10 && digits.length <= 15;
}

export function digitsToWhatsApp(phone: string) {
  const digits = normalizePhone(phone);
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}
