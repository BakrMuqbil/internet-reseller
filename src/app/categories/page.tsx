
"use client";

import { errorText } from "@/lib/utils/errors";
import CategoryFilters from "@/components/categories/category-filters";
import CategoryForm from "@/components/categories/category-form";
import CategoryIcon from "@/components/categories/category-icon";
import CategoryList from "@/components/categories/category-list";
import PageContainer from "@/components/layout/page-container";
import Button from "@/components/ui/button";
import PageHeader from "@/components/common/page-header";
import ErrorMessage from "@/components/common/error-message";
import Modal from "@/components/ui/modal";
import StatCard from "@/components/common/stat-card";
import { useCallback, useEffect, useRef, useState } from "react";
import { PostCommitError } from "@/lib/database/transaction";
import { categoryService } from "@/lib/services/category.service";

import type {
  CardCategory,
  CategoryInput,
  CategoryStatus,
} from "@/lib/repositories/category.types";

const emptyForm: CategoryInput = {
  name: "",
  face_value: null,
  wholesale_price: 0,
  retail_price: null,
  description: "",
};


export default function CategoriesPage() {
  const [categories, setCategories] = useState<CardCategory[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    CategoryStatus | "all"
  >("all");

  const [form, setForm] = useState<CategoryInput>(emptyForm);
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

  const loadCategories = useCallback(async (append = false) => {
    const requestId = ++listRequestRef.current;
    const offset = append ? loadedCountRef.current : 0;
    if (append) setLoadingMore(true);
    else {
      loadedCountRef.current = 0;
      setLoadingMore(false);
      setLoading(true);
    }

    try {
      const data = await categoryService.list({
        search,
        status: statusFilter,
        limit: 51,
        offset,
      });
      if (requestId !== listRequestRef.current) return;
      const page = data.slice(0, 50);
      loadedCountRef.current = offset + page.length;
      setCategories((current) => append ? [...current, ...page] : page);
      setHasMore(data.length > 50);
      setError("");
    } catch (err) {
      if (requestId === listRequestRef.current) {
        setError(errorText(err, "تعذر تحميل فئات الكروت."));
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
      if (active) void loadCategories();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadCategories]);

  function updateField(
    field: keyof CategoryInput,
    value: string | number | null,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(category: CardCategory) {
    setEditingId(category.id);

    setForm({
      name: category.name,
      face_value: category.face_value,
      wholesale_price: category.wholesale_price,
      retail_price: category.retail_price,
      description: category.description ?? "",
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

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId !== null) {
        await categoryService.update(editingId, form);
        setSuccess("تم تحديث الفئة بنجاح.");
      } else {
        await categoryService.create(form);
        setSuccess("تمت إضافة الفئة بنجاح.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadCategories();
    } catch (err) {
      if (err instanceof PostCommitError) {
        setShowForm(false);
        setEditingId(null);
        setForm({ ...emptyForm });
        await loadCategories();
        setError(err.message);
        return;
      }

      setError(
        errorText(err, "حدث خطأ أثناء حفظ الفئة.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category: CardCategory) {
    if (updatingStatusId !== null) return;
    const nextStatus: CategoryStatus =
      category.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      nextStatus === "inactive"
        ? `هل تريد إيقاف فئة "${category.name}"؟`
        : `هل تريد تفعيل فئة "${category.name}"؟`
    );

    if (!confirmed) return;

    try {
      setUpdatingStatusId(category.id);
      setError("");
      setSuccess("");

      await categoryService.setStatus(
        category.id,
        nextStatus,
      );

      setSuccess("تم تحديث حالة الفئة بنجاح.");
      await loadCategories();
    } catch (err) {
      setError(errorText(err, "تعذر تحديث حالة الفئة."));
    } finally {
      setUpdatingStatusId(null);
    }
  }

  const activeCount = categories.filter(
    (item) => item.status === "active",
  ).length;

  const inactiveCount = categories.filter(
    (item) => item.status === "inactive",
  ).length;


  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">

        {/* Header */}
        <PageHeader
          title="الفئات"
          description="إدارة أنواع الكروت وأسعار الجملة والتجزئة"
          icon={<CategoryIcon name="category" />}
          action={
            <Button onClick={openAddForm}>
            <span className="text-xl leading-none">+</span>
            إضافة فئة جديدة
          </Button>
          }
        />

        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
          >
            <CategoryIcon name="check" />
            {success}
          </div>
        )}

        {error && (
          <ErrorMessage message={error} />
        )}

        {/* Statistics */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatCard title="إجمالي المعروض" value={categories.length} tone="total" icon={<CategoryIcon name="category" />} />
          <StatCard title="النشطة المعروضة" value={activeCount} tone="active" icon={<CategoryIcon name="check" />} />
          <StatCard title="المتوقفة المعروضة" value={inactiveCount} tone="inactive" icon={<CategoryIcon name="pause" />} />
        </section>

        <CategoryFilters
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        <CategoryList
          categories={categories}
          loading={loading}
          canAddFirst={!search && statusFilter === "all"}
          onAdd={openAddForm}
          onEdit={openEditForm}
          onToggle={(category) => void toggleStatus(category)}
          updatingStatusId={updatingStatusId}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={() => void loadCategories(true)}
        />

        {/* Add / Edit Modal */}
        {showForm && (
          <Modal
            title={editingId !== null
                      ? "تعديل الفئة"
                      : "إضافة فئة جديدة"}
            description="أدخل بيانات الفئة وأسعارها"
            onClose={closeForm}
            closeDisabled={saving}
          >
            <CategoryForm
              form={form}
              editingId={editingId}
              saving={saving}
              onFieldChange={updateField}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          </Modal>
        )}
      </div>
    </PageContainer>
  );
}
