
"use client";

import { errorText } from "@/lib/utils/errors";
import PageContainer from "@/components/layout/page-container";
import StatementDetails from "@/components/accounts/statement-details";
import StatementFilters from "@/components/accounts/statement-filters";
import LoadingState from "@/components/common/loading-state";
import DeliveryDetailsModal from "@/components/deliveries/delivery-details-modal";
import PaymentDetailsModal from "@/components/accounts/payment-details-modal";
import ReturnDetailsModal from "@/components/accounts/return-details-modal";
import { useEffect, useState } from "react";

import { accountService } from "@/lib/services/account.service";
import { deliveryService } from "@/lib/services/delivery.service";
import { paymentService } from "@/lib/services/payment.service";
import { returnService } from "@/lib/services/return.service";
import { resellerService } from "@/lib/services/reseller.service";

import type {
  AccountBalance,
  AccountStatement,
  AccountTransaction,
} from "@/lib/repositories/account.types";
import type { Delivery } from "@/lib/repositories/delivery.types";
import type { Payment } from "@/lib/repositories/payment.types";
import type { SalesReturn } from "@/lib/repositories/return.types";

export default function AccountsPage() {
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [statement, setStatement] = useState<AccountStatement | null>(null);
  const [selectedReseller, setSelectedReseller] = useState("");

  const [loading, setLoading] = useState(true);
  const [statementLoading, setStatementLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [deletingVoucher, setDeletingVoucher] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<SalesReturn | null>(null);

  const selectedBalance = balances.find(
    (item) => item.reseller_id === Number(selectedReseller),
  );

  useEffect(() => {
    let active = true;

    async function loadResellers() {
      try {
        setLoading(true);
        setError("");
        const result = await accountService.listBalances();
        if (active) setBalances(result);
      } catch (err) {
        if (active) {
          setError(errorText(err, "تعذر تحميل نقاط البيع."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadResellers();

    return () => {
      active = false;
    };
  }, []);

  async function loadStatement() {
    if (!selectedReseller) {
      setError("يرجى اختيار نقطة بيع أولاً.");
      return;
    }

    try {
      setStatementLoading(true);
      setError("");
      setSuccessMessage("");
      setStatement(null);

      const result = await accountService.getStatement({
        reseller_id: Number(selectedReseller),
      });

      setStatement(result);
    } catch (err) {
      setError(errorText(err, "تعذر تحميل كشف الحساب."));
    } finally {
      setStatementLoading(false);
    }
  }

  async function deleteSelectedVoucher(
    kind: "delivery" | "payment" | "return",
    id: number,
  ) {
    if (deletingVoucher) return;

    const confirmed = window.confirm(
      "هل أنت متأكد من حذف هذا السند وجميع الحركات المالية المرتبطة به؟ سيتم تحديث الرصيد والتقارير بعد الحذف.",
    );

    if (!confirmed) return;

    try {
      setDeletingVoucher(true);

      if (kind === "delivery") {
        await deliveryService.delete(id);
      } else if (kind === "payment") {
        await paymentService.delete(id);
      } else {
        await returnService.delete(id);
      }

      setSelectedDelivery(null);
      setSelectedPayment(null);
      setSelectedReturn(null);

      const freshBalances = await accountService.listBalances();
      setBalances(freshBalances);

      if (selectedReseller) {
        const freshStatement = await accountService.getStatement({
          reseller_id: Number(selectedReseller),
        });

        setStatement(freshStatement);
      }
    } catch (err) {
      setError(errorText(err, "تعذر حذف السند."));
    } finally {
      setDeletingVoucher(false);
    }
  }

  async function resetSelectedAccount() {
    if (!selectedReseller || resetting) return;

    const selected = balances.find(
      (item) => item.reseller_id === Number(selectedReseller),
    );

    if (!selected) return;

    if (selected.balance !== 0) {
      setError("لا يمكن تصفير الحساب إلا عندما يكون الرصيد صفرًا تمامًا.");
      return;
    }

    const confirmed = window.confirm(
      `تحذير: سيتم حذف جميع سندات التسليم والتحصيل والمرتجعات والحركات المالية المرتبطة بنقطة البيع "${selected.reseller_name}" نهائيًا. لا يمكن التراجع عن العملية من داخل التطبيق. هل تريد المتابعة؟`,
    );

    if (!confirmed) return;

    try {
      setResetting(true);
      setError("");
      setSuccessMessage("");

      const result = await resellerService.resetAccount(
        Number(selectedReseller),
      );

      const freshBalances = await accountService.listBalances();
      setBalances(freshBalances);
      setStatement(null);

      setSuccessMessage(
        `تم تصفير الحساب بنجاح. حُذف ${result.deleted_deliveries} تسليم و${result.deleted_payments} تحصيل و${result.deleted_returns} مرتجع.`,
      );
    } catch (err) {
      setError(errorText(err, "تعذر تصفير حساب نقطة البيع."));
    } finally {
      setResetting(false);
    }
  }

  async function openTransactionDetails(
    transaction: AccountTransaction,
  ) {
    if (!transaction.reference_id || !transaction.reference_type) {
      setError("لا توجد تفاصيل مستند مرتبطة بهذه الحركة.");
      return;
    }

    if (detailsLoading) return;

    setDetailsLoading(true);
    setError("");
    setSelectedDelivery(null);
    setSelectedPayment(null);
    setSelectedReturn(null);

    try {
      if (transaction.reference_type === "delivery") {
        const delivery = await deliveryService.getById(
          transaction.reference_id,
        );

        if (!delivery) {
          throw new Error("سند التسليم المرتبط بالحركة غير موجود.");
        }

        setSelectedDelivery(delivery);
      } else if (transaction.reference_type === "payment") {
        const payment = await paymentService.getById(
          transaction.reference_id,
        );

        if (!payment) {
          throw new Error("سند التحصيل المرتبط بالحركة غير موجود.");
        }

        setSelectedPayment(payment);
      } else if (transaction.reference_type === "return") {
        const salesReturn = await returnService.getById(
          transaction.reference_id,
        );

        if (!salesReturn) {
          throw new Error("سند المرتجع المرتبط بالحركة غير موجود.");
        }

        setSelectedReturn(salesReturn);
      } else {
        throw new Error(
          "تفاصيل هذا النوع من الحركات غير متاحة للعرض حاليًا.",
        );
      }
    } catch (err) {
      setError(errorText(err, "تعذر تحميل تفاصيل الحركة."));
    } finally {
      setDetailsLoading(false);
    }
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0FF] text-xl font-bold text-[#2864D8]">
            ر.ي
          </span>

          <div>
            <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
              الحسابات
            </h1>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              عرض كشف الحساب الكامل وتفاصيل سندات التسليم والتحصيل
            </p>
          </div>
        </header>

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"
          >
            {successMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="font-bold"
              aria-label="إغلاق رسالة الخطأ"
            >
              ×
            </button>
          </div>
        )}

        <section className="space-y-5 rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
          <StatementFilters
            balances={balances}
            selectedReseller={selectedReseller}
            loading={loading}
            onResellerChange={(value) => {
              setSelectedReseller(value);
              setStatement(null);
              setError("");
              setSuccessMessage("");
            }}
            onSubmit={() => void loadStatement()}
          />

          {statementLoading && (
            <LoadingState message="جارٍ تحميل كشف الحساب..." />
          )}

          {detailsLoading && (
            <div
              role="status"
              className="rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-700"
            >
              جارٍ تحميل تفاصيل السند...
            </div>
          )}

          {statement && !statementLoading && (
            <>
              <StatementDetails
                statement={statement}
                onOpenTransaction={(transaction) =>
                  void openTransactionDetails(transaction)
                }
              />

              {selectedBalance?.balance === 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <h3 className="font-bold text-amber-900">
                    تصفير حساب نقطة البيع
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    الرصيد الحالي صفر. يمكنك تصفير الحساب وحذف جميع السندات
                    والحركات المالية المرتبطة به، مع الاحتفاظ ببيانات نقطة البيع.
                  </p>

                  <button
                    type="button"
                    onClick={() => void resetSelectedAccount()}
                    disabled={resetting}
                    className="mt-4 min-h-11 w-full rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {resetting
                      ? "جارٍ تصفير الحساب..."
                      : "تصفير الحساب"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {selectedDelivery && (
          <DeliveryDetailsModal
            delivery={selectedDelivery}
            onClose={() => setSelectedDelivery(null)}
            deleting={deletingVoucher}
            onDelete={() =>
              void deleteSelectedVoucher("delivery", selectedDelivery.id)
            }
          />
        )}

        {selectedReturn && (
          <ReturnDetailsModal
            salesReturn={selectedReturn}
            onClose={() => setSelectedReturn(null)}
            deleting={deletingVoucher}
            onDelete={() =>
              void deleteSelectedVoucher("return", selectedReturn.id)
            }
          />
        )}

        {selectedPayment && (
          <PaymentDetailsModal
            payment={selectedPayment}
            onClose={() => setSelectedPayment(null)}
            deleting={deletingVoucher}
            onDelete={() =>
              void deleteSelectedVoucher("payment", selectedPayment.id)
            }
          />
        )}
      </div>
    </PageContainer>
  );
}
