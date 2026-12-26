
import { deliveryRepository } from "@/lib/repositories/delivery.repository";
import { assertPositiveId, isPositiveId, optionalText } from "./validation";
import { isValidDate } from "@/lib/utils/date";

import type {
  Delivery,
  DeliveryInput,
  DeliveryListOptions,
} from "@/lib/repositories/delivery.types";

function validateInput(input: DeliveryInput): DeliveryInput {
  if (!isPositiveId(input.reseller_id)) {
    throw new Error("يرجى اختيار نقطة بيع صحيح.");
  }

  if (!input.document_date) {
    throw new Error("تاريخ التسليم مطلوب.");
  }

  if (!isValidDate(input.document_date)) {
    throw new Error("تاريخ التسليم غير صحيح.");
  }

  if (!input.items || input.items.length === 0) {
    throw new Error("أضف فئة كروت واحدة على الأقل.");
  }

  const categoryIds = new Set<number>();

  const items = input.items.map((item) => {
    if (!isPositiveId(item.category_id)) {
      throw new Error("فئة الكرت غير صحيحة.");
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("الكمية يجب أن تكون عدداً صحيحاً أكبر من صفر.");
    }

    if (categoryIds.has(item.category_id)) {
      throw new Error("لا تضف الفئة نفسها مرتين في السند.");
    }

    categoryIds.add(item.category_id);

    return {
      category_id: item.category_id,
      quantity: item.quantity,
    };
  });

  return {
    reseller_id: input.reseller_id,
    document_date: input.document_date,
    notes: optionalText(input.notes),
    items,
  };
}

export class DeliveryService {
  async list(options: DeliveryListOptions = {}): Promise<Delivery[]> {
    return deliveryRepository.list(options);
  }

  async getCount(): Promise<number> {
    return deliveryRepository.getCount();
  }

  async getById(id: number): Promise<Delivery | null> {
    assertPositiveId(id, "رقم سند التسليم غير صحيح.");

    return deliveryRepository.getById(id);
  }

  async createAndPost(input: DeliveryInput): Promise<Delivery> {
    return deliveryRepository.createAndPost(
      validateInput(input),
    );
  }

  async getPostedSummary() {
    return deliveryRepository.getPostedSummary();
  }

  async delete(id: number): Promise<void> {
    assertPositiveId(id, "رقم السند غير صحيح.");
    return deliveryRepository.delete(id);
  }

}

export const deliveryService = new DeliveryService();
