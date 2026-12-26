import { resellerRepository } from "@/lib/repositories/reseller.repository";
import { resellerMaintenanceRepository } from "@/lib/repositories/reseller-maintenance.repository";
import { assertPositiveId, optionalText } from "./validation";

import type {
  Reseller,
  ResellerInput,
  ResellerListOptions,
  ResellerStatus,
  OpeningBalanceType,
} from "@/lib/repositories/reseller.types";

const validateId = (id: number): void =>
  assertPositiveId(id, "رقم نقطة البيع غير صحيح.");

function normalizeInput(input: ResellerInput): ResellerInput {
  const name = input.name?.trim();

  if (!name) {
    throw new Error("اسم نقطة البيع مطلوب.");
  }

  return {
    name,
    contact_person: optionalText(input.contact_person),
    phone: optionalText(input.phone),
    address: optionalText(input.address),
    notes: optionalText(input.notes),
    opening_balance_type: input.opening_balance_type ?? "none",
    opening_balance_amount: input.opening_balance_amount ?? 0,
  };
}

function validateOpeningBalance(input: ResellerInput): void {
  const type: OpeningBalanceType =
    input.opening_balance_type ?? "none";

  const amount = input.opening_balance_amount ?? 0;

  if (
    type !== "none" &&
    type !== "debit" &&
    type !== "credit"
  ) {
    throw new Error("نوع الرصيد الافتتاحي غير صحيح.");
  }

  if (type === "none") {
    return;
  }

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    throw new Error(
      "يجب إدخال مبلغ صحيح موجب للرصيد الافتتاحي.",
    );
  }
}

export class ResellerService {
  async create(input: ResellerInput): Promise<Reseller> {
    const normalized = normalizeInput(input);

    validateOpeningBalance(normalized);

    return resellerRepository.create(normalized);
  }

  async getById(id: number): Promise<Reseller | null> {
    validateId(id);

    return resellerRepository.getById(id);
  }

  async list(
    options: ResellerListOptions = {},
  ): Promise<Reseller[]> {
    return resellerRepository.list(options);
  }

  async update(
    id: number,
    input: ResellerInput,
  ): Promise<Reseller> {
    validateId(id);

    const existing = await resellerRepository.getById(id);

    if (!existing) {
      throw new Error("نقطة البيع غير موجود.");
    }

    const normalized = normalizeInput(input);

    return resellerRepository.update(id, normalized);
  }

  async setStatus(
    id: number,
    status: ResellerStatus,
  ): Promise<Reseller> {
    validateId(id);

    if (status !== "active" && status !== "inactive") {
      throw new Error("حالة نقطة البيع غير صحيحة.");
    }

    const existing = await resellerRepository.getById(id);

    if (!existing) {
      throw new Error("نقطة البيع غير موجود.");
    }

    return resellerRepository.setStatus(id, status);
  }

  async resetAccount(id: number) {
    validateId(id);
    const existing = await resellerRepository.getById(id);
    if (!existing) throw new Error("نقطة البيع غير موجودة.");
    return resellerMaintenanceRepository.resetAccount(id);
  }

  async deactivate(id: number): Promise<Reseller> {
    return this.setStatus(id, "inactive");
  }

  async activate(id: number): Promise<Reseller> {
    return this.setStatus(id, "active");
  }
}

export const resellerService = new ResellerService();