"use client";

import Icon from "@/components/deliveries/delivery-icon";
import SearchInput from "@/components/forms/search-input";
import DateDisplay from "@/components/data-display/date-display";
import StatusBadge from "@/components/data-display/status-badge";
import { formatMoney } from "@/components/deliveries/format";
import { UI_CLASSES } from "@/components/deliveries/styles";
import type { Delivery } from "@/lib/repositories/delivery.types";

interface DeliveryHistoryProps {
  deliveries: Delivery[];
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  onView: (deliveryId: number) => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export default function DeliveryHistory({ deliveries, loading, search, onSearchChange, onRefresh, onView, hasMore = false, loadingMore = false, onLoadMore }: DeliveryHistoryProps) {

  return (
    <section className={`${UI_CLASSES.card} overflow-hidden`}>
      <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-extrabold text-slate-800">
              سجل سندات التسليم
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              متابعة السندات السابقة وحالاتها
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

        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="ابحث برقم السند أو اسم نقطة البيع..."
          icon={<Icon name="search" />}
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
      ) : deliveries.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Icon name="delivery" />
          </span>
          <p className="mt-4 font-bold text-slate-700">
            لا توجد سندات لعرضها
          </p>
          <p className="mt-2 text-sm text-slate-400">
            {search
              ? "لم نعثر على نتائج مطابقة للبحث."
              : "ستظهر سندات التسليم هنا بعد اعتمادها."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 p-3 sm:hidden">
            {deliveries.map((delivery) => (
              <article
                key={delivery.id}
                className="rounded-xl border border-[#E8EDF5] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">رقم السند</p>
                    <h3 className="mt-1 font-extrabold text-slate-800">
                      {delivery.document_number}
                    </h3>
                  </div>
                  <StatusBadge status={delivery.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-[11px] text-slate-400">نقطة البيع</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {delivery.reseller_name ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">تاريخ التسليم</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      <DateDisplay value={delivery.document_date} />
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2.5">
                  <span className="text-xs font-semibold text-slate-600">
                    إجمالي السند
                  </span>
                  <span className="text-sm font-extrabold text-blue-700">
                    {formatMoney(delivery.total_amount)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onView(delivery.id)}
                  className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-50"
                >
                  <Icon name="search" />
                  عرض تفاصيل التسليم
                </button>
              </article>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F8FAFD] text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">رقم السند</th>
                  <th className="px-5 py-4 font-semibold">نقطة البيع</th>
                  <th className="px-5 py-4 font-semibold">التاريخ</th>
                  <th className="px-5 py-4 font-semibold">الإجمالي</th>
                  <th className="px-5 py-4 font-semibold">الحالة</th>
                  <th className="px-5 py-4 font-semibold">التفاصيل</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((delivery) => (
                  <tr
                    key={delivery.id}
                    className="border-t border-slate-100 transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4 font-bold text-slate-800">
                      {delivery.document_number}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {delivery.reseller_name ?? "—"}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <DateDisplay value={delivery.document_date} />
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-800">
                      {formatMoney(delivery.total_amount)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={delivery.status} />
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => onView(delivery.id)}
                        className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                      >
                        عرض التفاصيل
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
