
"use client";

import { errorText } from "@/lib/utils/errors";
import PageContainer from "@/components/layout/page-container";
import Button from "@/components/ui/button";
import ErrorMessage from "@/components/common/error-message";
import ResellerFilters from "@/components/resellers/reseller-filters";
import ResellerForm from "@/components/resellers/reseller-form";
import ResellerList from "@/components/resellers/reseller-list";
import StoreIcon from "@/components/resellers/store-icon";
import Modal from "@/components/ui/modal";
import StatCard from "@/components/common/stat-card";
import { useCallback, useEffect, useRef, useState } from "react";
import { PostCommitError } from "@/lib/database/transaction";
import { resellerService } from "@/lib/services/reseller.service";

import type {
  Reseller,
  ResellerInput,
  ResellerStatus,
  OpeningBalanceType,
} from "@/lib/repositories/reseller.types";

const emptyForm: ResellerInput = {
  name: "",
  contact_person: "",
  phone: "",
  address: "",
  notes: "",
  opening_balance_type: "none",
  opening_balance_amount: 0,
};

export default function ResellersPage() {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ResellerStatus | "all">("all");

  const [form, setForm] = useState<ResellerInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const listRequestRef = useRef(0);
  const loadedCountRef = useRef(0);

  const loadResellers = useCallback(async (append = false) => {
    const requestId = ++listRequestRef.current;
    const offset = append ? loadedCountRef.current : 0;
    if (append) setLoadingMore(true);
    else {
      loadedCountRef.current = 0;
      setLoadingMore(false);
      setLoading(true);
    }

    try {
      const data = await resellerService.list({
        search,
        status: statusFilter,
        limit: 51,
        offset,
      });
      if (requestId !== listRequestRef.current) return;
      const page = data.slice(0, 50);
      loadedCountRef.current = offset + page.length;
      setResellers((current) => append ? [...current, ...page] : page);
      setHasMore(data.length > 50);
      setError("");
    } catch (err) {
      if (requestId === listRequestRef.current) {
        setError(errorText(err, "تعذر تحميل نقاط البيع."));
      }
    } finally {
      if (requestId === listRequestRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadResellers();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadResellers]);

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(reseller: Reseller) {
    setEditingId(reseller.id);
    setForm({
      name: reseller.name,
      contact_person: reseller.contact_person ?? "",
      phone: reseller.phone ?? "",
      address: reseller.address ?? "",
      notes: reseller.notes ?? "",
      opening_balance_type: "none",
      opening_balance_amount: 0,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function updateField(
    field: "name" | "contact_person" | "phone" | "address" | "notes",
    value: string,
  ) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function updateOpeningBalanceType(value: OpeningBalanceType) {
    setForm((previous) => ({
      ...previous,
      opening_balance_type: value,
      opening_balance_amount: value === "none" ? 0 : previous.opening_balance_amount,
    }));
  }

  function updateOpeningBalanceAmount(value: string) {
    setForm((previous) => ({
      ...previous,
      opening_balance_amount: value === "" ? 0 : Number(value),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("يرجى إدخال اسم نقطة البيع.");
      return;
    }

    if (editingId === null && form.opening_balance_type !== "none") {
      const amount = form.opening_balance_amount ?? 0;
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        setError("يرجى إدخال مبلغ صحيح موجب للرصيد الافتتاحي.");
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId !== null) {
        await resellerService.update(editingId, form);
        setSuccess("تم تحديث بيانات نقطة البيع بنجاح.");
      } else {
        await resellerService.create(form);
        setSuccess("تمت إضافة نقطة البيع ورصيده الافتتاحي بنجاح.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      await loadResellers();
    } catch (err) {
      if (err instanceof PostCommitError) {
        setShowForm(false);
        setEditingId(null);
        setForm({ ...emptyForm });
        await loadResellers();
        setError(err.message);
        return;
      }

      setError(errorText(err, "حدث خطأ أثناء حفظ البيانات."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(reseller: Reseller) {
    if (updatingStatusId !== null) return;
    const nextStatus: ResellerStatus =
      reseller.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      nextStatus === "inactive"
        ? `هل تريد إيقاف نقطة البيع "${reseller.name}"؟`
        : `هل تريد تفعيل نقطة البيع "${reseller.name}"؟`,
    );

    if (!confirmed) return;

    try {
      setUpdatingStatusId(reseller.id);
      setError("");
      setSuccess("");
      await resellerService.setStatus(reseller.id, nextStatus);
      setSuccess("تم تحديث حالة نقطة البيع بنجاح.");
      await loadResellers();
    } catch (err) {
      setError(errorText(err, "تعذر تحديث حالة نقطة البيع."));
    } finally {
      setUpdatingStatusId(null);
    }
  }

  const activeCount = resellers.filter((item) => item.status === "active").length;
  const inactiveCount = resellers.filter((item) => item.status === "inactive").length;

  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">

        {/* Page Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F0FF] text-[#2864D8]">
                <StoreIcon name="store" />
              </span>
              <div>
                <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
                  نقاط البيع
                </h1>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  إدارة نقاط البيع ومتابعة نشاطها وأرصدتها
                </p>
              </div>
            </div>
          </div>

          <Button onClick={openAddForm}>
            <span className="text-xl leading-none">+</span>
            إضافة نقطة بيع
          </Button>
        </header>

        {/* Alerts */}
        {success && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
            <StoreIcon name="check" />
            {success}
          </div>
        )}

        {error && (
          <ErrorMessage message={error} />
        )}

        {/* Statistics */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatCard title="المعروض" value={resellers.length} tone="total" icon={<StoreIcon name="users" />} />
          <StatCard title="النشطة المعروضة" value={activeCount} tone="active" icon={<StoreIcon name="check" />} />
          <StatCard title="الموقوفة المعروضة" value={inactiveCount} tone="inactive" icon={<StoreIcon name="pause" />} />
        </section>

        {/* Search and Filter */}
        <ResellerFilters
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        {/* Resellers List */}
        <ResellerList
          resellers={resellers}
          loading={loading}
          canAddFirst={!search && statusFilter === "all"}
          onAdd={openAddForm}
          onEdit={openEditForm}
          onToggle={(reseller) => void toggleStatus(reseller)}
          updatingStatusId={updatingStatusId}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={() => void loadResellers(true)}
        />

        {/* Add / Edit Modal */}
        {showForm && (
          <Modal
            title={editingId !== null ? "تعديل بيانات نقطة البيع" : "إضافة نقطة بيع جديدة"}
            description="أدخل البيانات المطلوبة أدناه"
            onClose={closeForm}
            closeDisabled={saving}
          >
            <ResellerForm
              form={form}
              editingId={editingId}
              saving={saving}
              onFieldChange={updateField}
              onBalanceTypeChange={updateOpeningBalanceType}
              onBalanceAmountChange={updateOpeningBalanceAmount}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          </Modal>
        )}
      </div>
    </PageContainer>
  );
}
