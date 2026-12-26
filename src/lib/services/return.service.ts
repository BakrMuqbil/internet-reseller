import { returnRepository } from "@/lib/repositories/return.repository";
import { assertPositiveId, isPositiveId, optionalText } from "./validation";
import type { ReturnInput, SalesReturn } from "@/lib/repositories/return.types";
import { isValidDate } from "@/lib/utils/date";

function validateInput(input: ReturnInput): ReturnInput {
  if (!isPositiveId(input.reseller_id)) {
    throw new Error("يرجى اختيار نقطة بيع صحيح.");
  }

  if (!isValidDate(input.return_date ?? "")) {
    throw new Error("تاريخ المرتجع غير صحيح.");
  }

  if (!input.items || input.items.length === 0) {
    throw new Error("أضف بند مرتجع واحداً على الأقل.");
  }

  const seen = new Set<number>();

  const items = input.items.map((item) => {
    if (!isPositiveId(item.delivery_item_id)) {
      throw new Error("بند التسليم غير صحيح.");
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("الكمية يجب أن تكون عدداً صحيحاً أكبر من صفر.");
    }

    if (seen.has(item.delivery_item_id)) {
      throw new Error("لا تضف بند التسليم نفسه مرتين في المرتجع.");
    }

    seen.add(item.delivery_item_id);

    return { delivery_item_id: item.delivery_item_id, quantity: item.quantity };
  });

  return {
    reseller_id: input.reseller_id,
    return_date: input.return_date,
    notes: optionalText(input.notes),
    items,
  };
}

export class ReturnService {
  async getById(id: number): Promise<SalesReturn | null> {
    assertPositiveId(id, "رقم سند المرتجع غير صحيح.");
    return returnRepository.getById(id);
  }

  async createAndPost(input: ReturnInput): Promise<SalesReturn> {
    return returnRepository.createAndPost(validateInput(input));
  }

  async delete(id: number): Promise<void> {
    assertPositiveId(id, "رقم السند غير صحيح.");
    return returnRepository.delete(id);
  }

}

export const returnService = new ReturnService();
