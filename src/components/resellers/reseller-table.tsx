import type { Reseller } from "@/lib/repositories/reseller.types";

interface ResellerTableProps {
  resellers: Reseller[];
  onEdit: (reseller: Reseller) => void;
  onToggle: (reseller: Reseller) => void;
  updatingStatusId?: number | null;
}

export default function ResellerTable({ resellers, onEdit, onToggle, updatingStatusId = null }: ResellerTableProps) {
  return (
    <div className="hidden overflow-x-auto sm:block">
      <table className="w-full text-right text-sm">
        <thead className="bg-[#F8FAFD] text-slate-500">
          <tr>
            <th className="px-5 py-4 font-semibold">نقطة البيع</th>
            <th className="px-5 py-4 font-semibold">المسؤول</th>
            <th className="px-5 py-4 font-semibold">الهاتف</th>
            <th className="px-5 py-4 font-semibold">الحالة</th>
            <th className="px-5 py-4 font-semibold">الإجراءات</th>
          </tr>
        </thead>
        <tbody>
          {resellers.map((reseller) => (
            <tr key={reseller.id} className="border-t border-slate-100 transition hover:bg-slate-50/70">
              <td className="px-5 py-4 font-bold text-slate-800">
                {reseller.name}
                {reseller.address && (
                  <p className="mt-1 text-xs font-normal text-slate-400">
                    {reseller.address}
                  </p>
                )}
              </td>
              <td className="px-5 py-4 text-slate-600">
                {reseller.contact_person || "—"}
              </td>
              <td className="px-5 py-4 text-slate-600" dir="ltr">
                {reseller.phone || "—"}
              </td>
              <td className="px-5 py-4">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                  reseller.status === "active"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}>
                  {reseller.status === "active" ? "نشطة" : "موقوفة"}
                </span>
              </td>
              <td className="px-5 py-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onEdit(reseller)}
                    className="font-bold text-blue-600 hover:text-blue-800"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggle(reseller)}
                    disabled={updatingStatusId !== null}
                    className={`font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                      reseller.status === "active"
                        ? "text-rose-600 hover:text-rose-800"
                        : "text-emerald-600 hover:text-emerald-800"
                    }`}
                  >
                    {updatingStatusId === reseller.id ? "جارٍ التحديث..." : reseller.status === "active" ? "إيقاف" : "تفعيل"}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
