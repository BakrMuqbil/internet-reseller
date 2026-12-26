
import { accountRepository } from "@/lib/repositories/account.repository";
import { isValidDate } from "@/lib/utils/date";
import { assertPositiveId } from "./validation";

import type {
  AccountBalance,
  AccountStatement,
  AccountStatementFilters,
} from "@/lib/repositories/account.types";

export class AccountService {
  /**
   * عرض أرصدة جميع نقاط البيع.
   */
  async listBalances(): Promise<AccountBalance[]> {
    return accountRepository.listBalances();
  }

  /**
   * عرض كشف حساب نقطة بيع مع إمكانية تحديد فترة زمنية.
   */
  async getStatement(
    filters: AccountStatementFilters
  ): Promise<AccountStatement> {
    assertPositiveId(filters.reseller_id, "يجب اختيار نقطة بيع صحيح.");

    if (filters.from_date && !isValidDate(filters.from_date)) {
      throw new Error("تاريخ البداية غير صحيح.");
    }

    if (filters.to_date && !isValidDate(filters.to_date)) {
      throw new Error("تاريخ النهاية غير صحيح.");
    }

    if (
      filters.from_date &&
      filters.to_date &&
      filters.from_date > filters.to_date
    ) {
      throw new Error("تاريخ البداية يجب أن يسبق تاريخ النهاية.");
    }

    const statement = await accountRepository.getStatement(filters);

    if (!statement) {
      throw new Error("نقطة البيع المطلوب غير موجود.");
    }

    return statement;
  }
}

export const accountService = new AccountService();
