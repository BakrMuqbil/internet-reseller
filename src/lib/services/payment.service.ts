
import { paymentRepository } from "@/lib/repositories/payment.repository";
import { assertPositiveId, isPositiveId, optionalText } from "./validation";
import { isValidDate } from "@/lib/utils/date";

import type {
  Payment,
  PaymentInput,
  PaymentListOptions,
} from "@/lib/repositories/payment.types";

function validateInput(input: PaymentInput): PaymentInput {
  if (!isPositiveId(input.reseller_id)) {
    throw new Error("يرجى اختيار نقطة بيع صحيح.");
  }

  if (!input.payment_date) {
    throw new Error("تاريخ التحصيل مطلوب.");
  }

  if (!isValidDate(input.payment_date)) {
    throw new Error("تاريخ التحصيل غير صحيح.");
  }

  if (
    !Number.isSafeInteger(input.amount) ||
    input.amount <= 0
  ) {
    throw new Error("مبلغ التحصيل يجب أن يكون عدداً صحيحاً أكبر من صفر.");
  }

  return {
    reseller_id: input.reseller_id,
    payment_date: input.payment_date,
    amount: input.amount,
    payment_method: optionalText(input.payment_method),
    notes: optionalText(input.notes),
  };
}

export class PaymentService {
  async list(options: PaymentListOptions = {}): Promise<Payment[]> {
    return paymentRepository.list(options);
  }

  async getCount(): Promise<number> {
    return paymentRepository.getCount();
  }

  async getById(id: number): Promise<Payment | null> {
    assertPositiveId(id, "رقم سند التحصيل غير صحيح.");

    return paymentRepository.getById(id);
  }

  async createAndPost(input: PaymentInput): Promise<Payment> {
    return paymentRepository.createAndPost(
      validateInput(input),
    );
  }

  async getPostedSummary() {
    return paymentRepository.getPostedSummary();
  }

  async delete(id: number): Promise<void> {
    assertPositiveId(id, "رقم السند غير صحيح.");
    return paymentRepository.delete(id);
  }

}

export const paymentService = new PaymentService();
