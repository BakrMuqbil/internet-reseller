import { formatMoney as formatAmount } from "@/lib/utils/format";

export function formatMoney(amount: number) {
  return formatAmount(amount, { absolute: true });
}

// للأرصدة: القيمة المطلقة وحدها لا تميز المدين من الدائن.
export function formatBalance(balance: number) {
  if (balance === 0) return formatMoney(balance);
  return `${formatMoney(balance)} ${getBalanceLabel(balance)}`;
}

export function getBalanceLabel(balance: number) {
  if (balance > 0) return "مدين";
  if (balance < 0) return "دائن";
  return "متوازن";
}

export function getBalanceClasses(balance: number) {
  if (balance > 0) {
    return {
      text: "text-rose-600",
      background: "bg-rose-50",
      badge: "bg-rose-50 text-rose-700",
    };
  }

  if (balance < 0) {
    return {
      text: "text-emerald-600",
      background: "bg-emerald-50",
      badge: "bg-emerald-50 text-emerald-700",
    };
  }

  return {
    text: "text-slate-600",
    background: "bg-slate-50",
    badge: "bg-slate-100 text-slate-600",
  };
}
