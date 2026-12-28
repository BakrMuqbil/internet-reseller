'use client';

import { errorText } from '@/lib/utils/errors';
import PageContainer from '@/components/layout/page-container';
import Button from '@/components/ui/button';
import PageHeader from '@/components/common/page-header';
import ErrorMessage from '@/components/common/error-message';
import DeliveryForm from '@/components/deliveries/delivery-form';
import DeliveryHistory from '@/components/deliveries/delivery-history';
import DeliveryDetailsModal from '@/components/deliveries/delivery-details-modal';
import Icon from '@/components/deliveries/delivery-icon';
import DeliveryStatCard from '@/components/deliveries/delivery-stat-card';
import { formatMoney } from '@/components/deliveries/format';
import { validateDeliveryForm } from '@/components/deliveries/validation';
import { createEmptyItem, type CategoryOption, type DeliveryFormItem, type ResellerOption } from '@/components/deliveries/types';
import { localDate } from '@/lib/utils/date';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';

import { PostCommitError } from '@/lib/database/transaction';
import { deliveryService } from '@/lib/services/delivery.service';
import { resellerService } from '@/lib/services/reseller.service';
import { categoryService } from '@/lib/services/category.service';

import type { Delivery } from '@/lib/repositories/delivery.types';

function filterActiveByStatus<T extends { status: string }>(list: T[]): T[] {
  return list.filter((item) => item.status === 'active');
};

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [totalDeliveryCount, setTotalDeliveryCount] = useState(0);
  const [postedSummary, setPostedSummary] = useState({
    count: 0,
    total_amount: 0,
  });
  const [resellers, setResellers] = useState<ResellerOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [resellerId, setResellerId] = useState('');
  const [documentDate, setDocumentDate] = useState(localDate);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DeliveryFormItem[]>(() => [
    createEmptyItem(),
  ]);

  const [loading, setLoading] = useState(true);
  const [loadingMoreDeliveries, setLoadingMoreDeliveries] = useState(false);
  const [hasMoreDeliveries, setHasMoreDeliveries] = useState(false);
  const historyRequestRef = useRef(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submittingRef = useRef(false);
  const [success, setSuccess] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [deletingDelivery, setDeletingDelivery] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const loadData = useCallback(async () => {
    const requestId = ++historyRequestRef.current;
    setLoading(true);
    setLoadingMoreDeliveries(false);
    setError('');

    try {
      const [deliveryData, resellerData, categoryData, summaryData, countData] =
        await Promise.all([
          deliveryService.list({ search: historySearch, limit: 51, offset: 0 }),
          resellerService.list(),
          categoryService.list(),
          deliveryService.getPostedSummary(),
          deliveryService.getCount(),
        ]);

      if (requestId !== historyRequestRef.current) return;
      setDeliveries(deliveryData.slice(0, 50));
      setHasMoreDeliveries(deliveryData.length > 50);
      setTotalDeliveryCount(countData);
      setPostedSummary(summaryData);
      setResellers(filterActiveByStatus(resellerData));
      setCategories(filterActiveByStatus(categoryData));
    } catch (err) {
      if (requestId === historyRequestRef.current) {
        setError(errorText(err, 'تعذر تحميل بيانات الصفحة.'));
      }
    } finally {
      if (requestId === historyRequestRef.current) setLoading(false);
    }
  }, [historySearch]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadData();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadData]);

  const loadMoreDeliveries = async () => {
    if (loadingMoreDeliveries || !hasMoreDeliveries) return;
    const requestId = ++historyRequestRef.current;
    setLoadingMoreDeliveries(true);
    try {
      const nextPage = await deliveryService.list({
        search: historySearch,
        limit: 51,
        offset: deliveries.length,
      });
      if (requestId !== historyRequestRef.current) return;
      setDeliveries((current) => [...current, ...nextPage.slice(0, 50)]);
      setHasMoreDeliveries(nextPage.length > 50);
    } catch (err) {
      if (requestId === historyRequestRef.current) {
        setError(errorText(err, 'تعذر تحميل بقية سندات التسليم.'));
      }
    } finally {
      if (requestId === historyRequestRef.current) setLoadingMoreDeliveries(false);
    }
  };

  const openNewDeliveryForm = () => {
    setError('');
    setIsFormOpen(true);
    requestAnimationFrame(() => {
      document.getElementById('new-delivery-form')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const resetForm = () => {
    setResellerId('');
    setDocumentDate(localDate());
    setNotes('');
    setItems([createEmptyItem()]);
  };

  const addItem = () => {
    setItems((current) => [...current, createEmptyItem()]);
  };

  const removeItem = (rowId: string) => {
    setItems((current) =>
      current.length === 1
        ? current
        : current.filter((item) => item.rowId !== rowId),
    );
  };

  const updateItem = (
    rowId: string,
    field: 'category_id' | 'quantity',
    value: number,
  ) => {
    setItems((current) =>
      current.map((item) =>
        item.rowId === rowId ? { ...item, [field]: value } : item,
      ),
    );
  };

  const { totalAmount, selectedQuantity } = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const category = categoryMap.get(item.category_id);
        if (!category || item.quantity <= 0) return acc;

        return {
          totalAmount: acc.totalAmount + category.wholesale_price * item.quantity,
          selectedQuantity: acc.selectedQuantity + item.quantity,
        };
      },
      { totalAmount: 0, selectedQuantity: 0 },
    );
  }, [items, categoryMap]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError('');
    setSuccess('');

    const validationError = validateDeliveryForm({
      resellerId,
      documentDate,
      items,
      totalAmount,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    const confirmed = window.confirm(
      `هل تريد اعتماد سند التسليم بإجمالي ${formatMoney(totalAmount)}؟`,
    );
    if (!confirmed) return;
    submittingRef.current = true;

    setSaving(true);
    try {
      const newDelivery = await deliveryService.createAndPost({
        reseller_id: Number(resellerId),
        document_date: documentDate,
        notes: notes.trim() || null,
        items: items.map(({ category_id, quantity }) => ({
          category_id,
          quantity,
        })),
      });

      await loadData();
      resetForm();
      setIsFormOpen(false);
      setSuccess(
        `تم اعتماد سند التسليم بنجاح. رقم السند: ${newDelivery.document_number}`,
      );
    } catch (err) {
      if (err instanceof PostCommitError) {
        resetForm();
        setIsFormOpen(false);
        await loadData();
        setError(err.message);
        return;
      }

      setError(
        errorText(err, 'تعذر إنشاء سند التسليم.'),
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const openDeliveryDetails = async (deliveryId: number) => {
    if (detailsLoading) return;
    setDetailsLoading(true);
    setError('');
    try {
      const result = await deliveryService.getById(deliveryId);
      if (!result) {
        throw new Error('سند التسليم المطلوب غير موجود.');
      }
      setSelectedDelivery(result);
    } catch (err) {
      setError(errorText(err, 'تعذر تحميل تفاصيل سند التسليم.'));
    } finally {
      setDetailsLoading(false);
    }
  };

  const deleteSelectedDelivery = async () => {
    if (!selectedDelivery || deletingDelivery) return;
    if (!window.confirm(`هل أنت متأكد من حذف سند التسليم ${selectedDelivery.document_number}؟ سيتم حذف الحركة المالية والتفاصيل التابعة له.`)) return;
    try {
      setDeletingDelivery(true);
      await deliveryService.delete(selectedDelivery.id);
      setSelectedDelivery(null);
      setSuccess('تم حذف سند التسليم وتحديث الحسابات.');
      await loadData();
    } catch (err) {
      setError(errorText(err, 'تعذر حذف سند التسليم.'));
    } finally {
      setDeletingDelivery(false);
    }
  };

  const filteredDeliveries = deliveries;

  const canSubmit =
    !saving && !loading && resellers.length > 0 && categories.length > 0;
  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <PageHeader
          title="التسليمات"
          description="إنشاء سندات تسليم الكروت ومتابعة المديونية"
          icon={<Icon name='delivery' />}
          action={
            <Button onClick={openNewDeliveryForm}>
            <Icon name="plus" />
            سند تسليم جديد
          </Button>
          }
        />

        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
          >
            <div className="flex items-center gap-2">
              <Icon name="check" />
              {success}
            </div>
          </div>
        )}

        {error && (
          <ErrorMessage message={error} />
        )}

        {/* Statistics */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <DeliveryStatCard
            title="إجمالي السندات"
            value={totalDeliveryCount}
            type="total"
          />
          <DeliveryStatCard
            title="السندات المعتمدة"
            value={postedSummary.count}
            type="posted"
          />
          <DeliveryStatCard
            title="إجمالي التسليمات"
            value={formatMoney(postedSummary.total_amount)}
            type="amount"
          />
        </section>

        {/* New Delivery Form (Hidden until triggered) */}
        {isFormOpen && (
          <DeliveryForm
            resellers={resellers}
            categories={categories}
            categoryMap={categoryMap}
            resellerId={resellerId}
            documentDate={documentDate}
            notes={notes}
            items={items}
            totalAmount={totalAmount}
            selectedQuantity={selectedQuantity}
            saving={saving}
            loading={loading}
            canSubmit={canSubmit}
            onResellerChange={setResellerId}
            onDateChange={setDocumentDate}
            onNotesChange={setNotes}
            onAddItem={addItem}
            onRemoveItem={removeItem}
            onUpdateItem={updateItem}
            onSubmit={handleSubmit}
            onClose={() => setIsFormOpen(false)}
          />
        )}

        {/* Delivery History */}
        <DeliveryHistory
          deliveries={filteredDeliveries}
          loading={loading}
          search={historySearch}
          onSearchChange={setHistorySearch}
          onRefresh={() => void loadData()}
          onView={(deliveryId) => void openDeliveryDetails(deliveryId)}
          hasMore={hasMoreDeliveries}
          loadingMore={loadingMoreDeliveries}
          onLoadMore={() => void loadMoreDeliveries()}
        />
        {detailsLoading && (
          <div role="status" className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm font-semibold text-blue-700">
            جارٍ تحميل تفاصيل سند التسليم...
          </div>
        )}
        {selectedDelivery && (
          <DeliveryDetailsModal
            delivery={selectedDelivery}
            onClose={() => setSelectedDelivery(null)}
            onDelete={() => void deleteSelectedDelivery()}
            deleting={deletingDelivery}
          />
        )}
      </div>
    </PageContainer>
  );
};
