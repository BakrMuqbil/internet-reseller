"use client";

import SearchInput from "@/components/forms/search-input";
import DateDisplay from "@/components/data-display/date-display";
import StatusBadge from "@/components/data-display/status-badge";
import { formatMoney } from "@/lib/utils/format";
import { UI_CLASSES } from "@/components/payments/styles";
import { getPaymentMethodLabel } from "@/components/payments/helpers";
import type { Payment } from "@/lib/repositories/payment.types";

interface PaymentHistoryProps {
  payments: Payment[];
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  onDelete: (payment: Payment) => void;
  deletingPaymentId?: number | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export default function PaymentHistory({ payments, loading, search, onSearchChange, onRefresh, onDelete, deletingPaymentId = null, hasMore = false, loadingMore = false, onLoadMore }: PaymentHistoryProps) {

  return (
    <section className={`${UI_CLASSES.card} overflow-hidden`}>
      <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-extrabold text-slate-800">
              سجل التحصيلات
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              متابعة سندات التحصيل السابقة وحالاتها
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "جارٍ التحديث..." : "تحديث السجل"}
          </button>
        </div>

        {/* Search */}
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="ابحث برقم السند أو اسم نقطة البيع..."
          icon={"⌕"}
          inputClassName={UI_CLASSES.input}
        />
      </div>

      {loading ? (
        <div className="space-y-3 p-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-xl border border-slate-100 p-4"
            >
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
            ر.ي
          </span>

          <p className="mt-4 font-bold text-slate-700">
            لا توجد سندات تحصيل لعرضها
          </p>

          <p className="mt-2 text-sm text-slate-400">
            {search
              ? "لم نعثر على نتائج مطابقة للبحث."
              : "ستظهر سندات التحصيل هنا بعد تسجيلها."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 p-3 sm:hidden">
            {payments.map((payment) => (
              <article
                key={payment.id}
                className="rounded-xl border border-[#E8EDF5] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">رقم السند</p>
                    <h3 className="mt-1 font-extrabold text-slate-800">
                      {payment.document_number}
                    </h3>
                  </div>

                  <StatusBadge status={payment.status} size="default" draftTone="warning" />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-[11px] text-slate-400">نقطة البيع</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {payment.reseller_name || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-400">
                      تاريخ التحصيل
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      <DateDisplay value={payment.payment_date} variant="ar-short" />
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-400">طريقة الدفع</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {getPaymentMethodLabel(payment.payment_method)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-400">المبلغ</p>
                    <p className="mt-1 text-sm font-extrabold text-[#2864D8]">
                      {formatMoney(payment.amount)}
                    </p>
                  </div>
                </div>
                <button type="button" disabled={deletingPaymentId !== null} onClick={() => onDelete(payment)}
                  className="mt-3 min-h-10 w-full rounded-xl border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50">
                  {deletingPaymentId === payment.id ? "جارٍ الحذف..." : "حذف السند"}
                </button>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F8FAFD] text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">رقم السند</th>
                  <th className="px-5 py-4 font-semibold">نقطة البيع</th>
                  <th className="px-5 py-4 font-semibold">التاريخ</th>
                  <th className="px-5 py-4 font-semibold">المبلغ</th>
                  <th className="px-5 py-4 font-semibold">طريقة الدفع</th>
                  <th className="px-5 py-4 font-semibold">الحالة</th>
                  <th className="px-5 py-4 font-semibold">إجراء</th>
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-t border-slate-100 transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4 font-bold text-slate-800">
                      {payment.document_number}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {payment.reseller_name || "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <DateDisplay value={payment.payment_date} variant="ar-short" />
                    </td>

                    <td className="px-5 py-4 font-bold text-[#2864D8]">
                      {formatMoney(payment.amount)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {getPaymentMethodLabel(payment.payment_method)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={payment.status} draftTone="warning" />
                    </td>
                    <td className="px-5 py-4">
                      <button type="button" disabled={deletingPaymentId !== null} onClick={() => onDelete(payment)}
                        className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50">
                        {deletingPaymentId === payment.id ? "جارٍ الحذف..." : "حذف"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hasMore && (
            <div className="border-t border-slate-100 p-3">
              <button type="button" onClick={onLoadMore} disabled={loadingMore} className="min-h-11 w-full rounded-xl border border-slate-200 text-sm font-bold text-[#2864D8] hover:bg-blue-50 disabled:opacity-50">
                {loadingMore ? "جارٍ تحميل المزيد..." : "تحميل 50 سندًا إضافيًا"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
