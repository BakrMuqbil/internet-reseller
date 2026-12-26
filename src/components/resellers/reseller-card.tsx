import StoreIcon from "@/components/resellers/store-icon";
import type { Reseller } from "@/lib/repositories/reseller.types";

interface ResellerCardProps {
  reseller: Reseller;
  onEdit: (reseller: Reseller) => void;
  onToggle: (reseller: Reseller) => void;
  busy?: boolean;
}

export default function ResellerCard({ reseller, onEdit, onToggle, busy = false }: ResellerCardProps) {
  return (
    <article
      
      className="rounded-xl border border-[#E8EDF5] bg-white p-4 transition hover:border-blue-200"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
            <StoreIcon name="store" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-bold text-slate-800">
              {reseller.name}
            </h3>
            {reseller.contact_person && (
              <p className="mt-1 truncate text-xs text-slate-500">
                المسؤول: {reseller.contact_person}
              </p>
            )}
          </div>
        </div>

        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
          reseller.status === "active"
            ? "bg-emerald-50 text-emerald-700"
            : "bg-rose-50 text-rose-700"
        }`}>
          {reseller.status === "active" ? "نشطة" : "موقوفة"}
        </span>
      </div>

      {(reseller.phone || reseller.address) && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          {reseller.phone && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="text-slate-400"><StoreIcon name="phone" /></span>
              <span dir="ltr">{reseller.phone}</span>
            </div>
          )}
          {reseller.address && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="text-slate-400"><StoreIcon name="map" /></span>
              <span>{reseller.address}</span>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onEdit(reseller)}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
        >
          <StoreIcon name="edit" />
          تعديل البيانات
        </button>
        <button
          type="button"
          onClick={() => onToggle(reseller)}
          disabled={busy}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold transition ${
            reseller.status === "active"
              ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {busy ? "جارٍ التحديث..." : reseller.status === "active" ? "إيقاف النقطة" : "تفعيل النقطة"}
        </button>
      </div>
    </article>
  );
}
