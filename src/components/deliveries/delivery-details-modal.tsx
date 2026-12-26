"use client";

import { printDocument } from "@/lib/printing/print-document";
import Modal from "@/components/ui/modal";
import DateDisplay from "@/components/data-display/date-display";
import StatusBadge from "@/components/data-display/status-badge";
import { formatMoney } from "@/components/deliveries/format";
import type { Delivery } from "@/lib/repositories/delivery.types";

interface Props {
  delivery: Delivery;
  onClose: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}

export default function DeliveryDetailsModal({ delivery, onClose, onDelete, deleting = false }: Props) {
  const totalQuantity = (delivery.items ?? []).reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );

  return (
    <Modal
      title="تفاصيل سند التسليم"
      description={`السند رقم ${delivery.document_number}`}
      onClose={onClose}
      closeDisabled={deleting}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBadge status={delivery.status} />
          <div className="no-print flex flex-wrap gap-2">
          {onDelete && (
            <button type="button" disabled={deleting} onClick={onDelete}
              className="min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
              {deleting ? "جارٍ الحذف..." : "حذف السند"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void printDocument("سند التسليم")}
            className="no-print inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
          >
            <span aria-hidden="true">⎙</span>
            طباعة سند التسليم
          </button>
          </div>
        </div>

        <div className="printable-document space-y-5 rounded-xl border border-slate-200 bg-white p-4 text-[#17243B]">
          <header className="border-b border-slate-200 pb-4 text-center">
            <h2 className="text-xl font-extrabold">سند تسليم كروت إنترنت</h2>
            <p className="mt-1 text-sm text-slate-500">{delivery.document_number}</p>
          </header>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">نقطة البيع</p>
              <p className="mt-1 font-bold">{delivery.reseller_name ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">تاريخ التسليم</p>
              <p className="mt-1 font-bold"><DateDisplay value={delivery.document_date} /></p>
            </div>
            <div>
              <p className="text-xs text-slate-500">حالة السند</p>
              <p className="mt-1 font-bold">{delivery.status === "posted" ? "معتمد" : "مسودة"}</p>
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-extrabold">تفاصيل الكروت المسلّمة</h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[460px] text-right text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">فئة الكرت</th>
                    <th className="p-3">العدد</th>
                    <th className="p-3">سعر الوحدة</th>
                    <th className="p-3">الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {(delivery.items ?? []).map((item, index) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="p-3">{index + 1}</td>
                      <td className="p-3 font-semibold">{item.category_name ?? `فئة #${item.category_id}`}</td>
                      <td className="p-3">{item.quantity}</td>
                      <td className="p-3">{formatMoney(item.unit_price)}</td>
                      <td className="p-3 font-bold">{formatMoney(item.subtotal)}</td>
                    </tr>
                  ))}
                  {(delivery.items ?? []).length === 0 && (
                    <tr><td colSpan={5} className="p-4 text-center text-slate-500">لا توجد تفاصيل أصناف لهذا السند.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2 rounded-lg bg-slate-50 p-4">
            <div className="flex justify-between text-sm">
              <span>إجمالي عدد الكروت</span>
              <strong>{totalQuantity} كرت</strong>
            </div>
            <div className="flex justify-between text-base">
              <span className="font-bold">إجمالي السند</span>
              <strong className="text-lg">{formatMoney(delivery.total_amount)}</strong>
            </div>
          </div>

          {delivery.notes && (
            <div className="text-sm">
              <p className="font-bold">ملاحظات</p>
              <p className="mt-1 whitespace-pre-wrap">{delivery.notes}</p>
            </div>
          )}

          <footer className="grid grid-cols-2 gap-8 pt-8 text-center text-xs text-slate-500">
            <div className="border-t border-slate-300 pt-2">توقيع نقطة البيع</div>
            <div className="border-t border-slate-300 pt-2">توقيع المسؤول</div>
          </footer>
        </div>
      </div>
    </Modal>
  );
}
