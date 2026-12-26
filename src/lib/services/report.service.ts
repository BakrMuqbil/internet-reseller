
import { reportRepository } from "@/lib/repositories/report.repository";
import { isValidDate } from "@/lib/utils/date";
import { isPositiveId } from "./validation";

import type {
  DeliveryReport,
  PaymentReport,
  PeriodSummaryReport,
  ReportDateFilters,
  ResellerBalanceReport,
} from "@/lib/repositories/report.types";

export class ReportService {
  private validateFilters(filters: ReportDateFilters): void {
    const { from_date, to_date, reseller_id } = filters;

    if (from_date && !isValidDate(from_date)) {
      throw new Error("تاريخ البداية غير صالح.");
    }

    if (to_date && !isValidDate(to_date)) {
      throw new Error("تاريخ النهاية غير صالح.");
    }

    if (from_date && to_date && from_date > to_date) {
      throw new Error("تاريخ البداية يجب ألا يتجاوز تاريخ النهاية.");
    }

    if (
      reseller_id !== undefined &&
      !isPositiveId(reseller_id)
    ) {
      throw new Error("رقم نقطة البيع غير صالح.");
    }
  }

  async getDeliveryReport(
    filters: ReportDateFilters = {}
  ): Promise<DeliveryReport> {
    this.validateFilters(filters);
    return reportRepository.getDeliveryReport(filters);
  }

  async getPaymentReport(
    filters: ReportDateFilters = {}
  ): Promise<PaymentReport> {
    this.validateFilters(filters);
    return reportRepository.getPaymentReport(filters);
  }

  async getResellerBalanceReport(
    filters: Pick<ReportDateFilters, "reseller_id"> = {}
  ): Promise<ResellerBalanceReport> {
    this.validateFilters(filters);
    return reportRepository.getResellerBalanceReport(filters);
  }

  async getPeriodSummary(
    filters: ReportDateFilters = {}
  ): Promise<PeriodSummaryReport> {
    this.validateFilters(filters);
    return reportRepository.getPeriodSummary(filters);
  }
}

export const reportService = new ReportService();
