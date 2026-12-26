"use client";

import { printDocument } from "@/lib/printing/print-document";
import Modal from "@/components/ui/modal";
import DateDisplay from "@/components/data-display/date-display";
import StatusBadge from "@/components/data-display/status-badge";
import { formatMoney } from "@/components/accounts/helpers";
import type { Payment } from "@/lib/repositories/payment.types";

interface Props {
  payment: Payment;
  onClose: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}

export default function PaymentDetailsModal({ payment, onClose, onDelete, deleting = false }: Props) {
  return (
    <Modal
      title="تفاصيل سند التحصيل"
      description={`السند رقم ${payment.document_number}`}
      onClose={onClose}
      closeDisabled={deleting}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <StatusBadge status={payment.status} />
          <div className="flex gap-2">
          {onDelete && <button type="button" disabled={deleting} onClick={onDelete}
            className="no-print min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            {deleting ? "جارٍ الحذف..." : "حذف السند"}
          </button>}
          <button
            type="button"
            onClick={() => void printDocument("سند التحصيل")}
            className="no-print min-h-10 rounded-xl bg-[#2864D8] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
          >
            طباعة سند التحصيل
          </button>
          </div>
        </div>

        <div className="printable-document space-y-5 rounded-xl border border-slate-200 bg-white p-4 text-[#17243B]">
          <header className="border-b border-slate-200 pb-4 text-center">
            <h2 className="text-xl font-extrabold">سند تحصيل</h2>
            <p className="mt-1 text-sm text-slate-500">{payment.document_number}</p>
          </header>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">نقطة البيع</p>
              <p className="mt-1 font-bold">{payment.reseller_name ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">تاريخ التحصيل</p>
              <p className="mt-1 font-bold"><DateDisplay value={payment.payment_date} /></p>
            </div>
            <div>
              <p className="text-xs text-slate-500">طريقة التحصيل</p>
              <p className="mt-1 font-bold">{payment.payment_method || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">حالة السند</p>
              <p className="mt-1 font-bold">{payment.status === "posted" ? "معتمد" : "مسودة"}</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-5 text-center">
            <p className="text-sm text-slate-500">المبلغ المحصل</p>
            <p className="mt-2 text-2xl font-extrabold">{formatMoney(payment.amount)}</p>
          </div>

          {payment.notes && (
            <div className="text-sm">
              <p className="font-bold">ملاحظات</p>
              <p className="mt-1 whitespace-pre-wrap">{payment.notes}</p>
            </div>
          )}

          <footer className="grid grid-cols-2 gap-8 pt-8 text-center text-xs text-slate-500">
            <div className="border-t border-slate-300 pt-2">توقيع المستلم</div>
            <div className="border-t border-slate-300 pt-2">توقيع نقطة البيع</div>
          </footer>
        </div>
      </div>
    </Modal>
  );
}
