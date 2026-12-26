import { dashboardRepository } from "@/lib/repositories/dashboard/dashboard.repository";
import type { DashboardOverview } from "@/lib/repositories/dashboard/dashboard.types";
import { isValidDate } from "@/lib/utils/date";

export class DashboardService {
  async getOverview(
    fromDate: string,
    toDate: string,
  ): Promise<DashboardOverview> {
    if (!fromDate || !toDate) {
      throw new Error("يجب تحديد فترة لوحة التحكم.");
    }

    if (!isValidDate(fromDate) || !isValidDate(toDate)) {
      throw new Error("تاريخ فترة لوحة التحكم غير صحيح.");
    }

    if (fromDate > toDate) {
      throw new Error("تاريخ البداية يجب أن يسبق تاريخ النهاية.");
    }

    return dashboardRepository.getOverview(fromDate, toDate);
  }
}

export const dashboardService = new DashboardService();
