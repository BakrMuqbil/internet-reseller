// اختبارات حذف السندات وتصفير الحساب بعد إلغاء نظام العكس.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dump, emptyDb } from "./support/db.mjs";

process.env.DBFILE = emptyDb();

const { resellerService } = await import("@/lib/services/reseller.service");
const { categoryService } = await import("@/lib/services/category.service");
const { deliveryService } = await import("@/lib/services/delivery.service");
const { paymentService } = await import("@/lib/services/payment.service");
const { accountService } = await import("@/lib/services/account.service");

const reseller = await resellerService.create({ name: "نقطة اختبار" });
const category = await categoryService.create({ name: "فئة اختبار", wholesale_price: 100 });
const delivery = await deliveryService.createAndPost({
  reseller_id: reseller.id,
  document_date: "2032-01-01",
  items: [{ category_id: category.id, quantity: 10 }],
});
const payment = await paymentService.createAndPost({
  reseller_id: reseller.id,
  payment_date: "2032-01-02",
  amount: 1000,
});

test("الحذف المباشر لسند التحصيل يزيل حركته ويعيد حساب الرصيد", async () => {
  await paymentService.delete(payment.id);
  const data = dump(process.env.DBFILE).data;
  assert.equal(data.payments.some((row) => row.id === payment.id), false);
  assert.equal(data.account_transactions.some((row) => row.reference_type === "payment" && row.reference_id === payment.id), false);
  const balances = await accountService.listBalances();
  assert.equal(balances.find((row) => row.reseller_id === reseller.id)?.balance, 1000);
});

test("حذف التسليم المرتبط بمرتجع ممنوع حتى حذف المرتجع أولاً", async () => {
  const returnService = await import("@/lib/services/return.service");
  const salesReturn = await returnService.returnService.createAndPost({
    reseller_id: reseller.id,
    return_date: "2032-01-03",
    items: [{ delivery_item_id: delivery.items[0].id, quantity: 1 }],
  });
  await assert.rejects(deliveryService.delete(delivery.id), /مرتجعات مرتبطة/);
  await returnService.returnService.delete(salesReturn.id);
  await deliveryService.delete(delivery.id);
  const data = dump(process.env.DBFILE).data;
  assert.equal(data.deliveries.some((row) => row.id === delivery.id), false);
});

test("تصفير الحساب يرفض الرصيد غير الصفري ويحذف كل حركات الحساب بعد التسوية", async () => {
  // نقطة الاختبار الحالية أصبحت بلا مستندات بعد الاختبار السابق.
  const fresh = await resellerService.create({ name: "نقطة تصفير" });
  const d = await deliveryService.createAndPost({
    reseller_id: fresh.id,
    document_date: "2032-02-01",
    items: [{ category_id: category.id, quantity: 5 }],
  });
  await assert.rejects(resellerService.resetAccount(fresh.id), /الرصيد الحالي/);
  await paymentService.createAndPost({
    reseller_id: fresh.id,
    payment_date: "2032-02-02",
    amount: 500,
  });
  const result = await resellerService.resetAccount(fresh.id);
  assert.equal(result.deleted_deliveries, 1);
  assert.equal(result.deleted_payments, 1);
  const data = dump(process.env.DBFILE).data;
  assert.equal(data.resellers.some((row) => row.id === fresh.id), true);
  assert.equal(data.deliveries.some((row) => row.id === d.id), false);
  assert.equal(data.account_transactions.some((row) => row.reseller_id === fresh.id), false);
  const balances = await accountService.listBalances();
  assert.equal(balances.find((row) => row.reseller_id === fresh.id)?.balance, 0);
});
