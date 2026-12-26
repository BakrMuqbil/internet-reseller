"use client";

import Modal from "@/components/ui/modal";
import DateDisplay from "@/components/data-display/date-display";
import { formatMoney } from "@/components/accounts/helpers";
import type { SalesReturn } from "@/lib/repositories/return.types";
import { printDocument } from "@/lib/printing/print-document";

interface Props {
  salesReturn: SalesReturn;
  onClose: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}

export default function ReturnDetailsModal({ salesReturn, onClose, onDelete, deleting = false }: Props) {
  return (
    <Modal title="تفاصيل سند المرتجع" description={`السند رقم ${salesReturn.document_number}`} onClose={onClose} closeDisabled={deleting}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-700">{salesReturn.status === "posted" ? "معتمد" : "مسودة"}</p>
          <div className="flex gap-2">
            {onDelete && <button type="button" disabled={deleting} onClick={onDelete} className="min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{deleting ? "جارٍ الحذف..." : "حذف السند"}</button>}
            <button type="button" 
              onClick={() => void printDocument("سند المرتجع")} className="min-h-10 rounded-xl bg-[#2864D8] px-4 py-2 text-sm font-bold text-white">طباعة سند المرتجع</button>
          </div>
        </div>
        <div className="printable-document space-y-4 rounded-xl border border-slate-200 p-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-xs text-slate-500">التاريخ</p><p className="font-bold"><DateDisplay value={salesReturn.return_date} /></p></div>
            <div><p className="text-xs text-slate-500">الإجمالي</p><p className="font-extrabold">{formatMoney(salesReturn.total_amount)}</p></div>
          </div>
          <p className="text-sm text-slate-600">{salesReturn.notes || "لا توجد ملاحظات."}</p>
        </div>
      </div>
    </Modal>
  );
}
