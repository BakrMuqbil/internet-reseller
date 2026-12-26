import assert from "node:assert/strict";
import { test } from "node:test";
import { v1Db } from "./support/db.mjs";

process.env.DBFILE = v1Db();
const { AccountRepository } = await import("@/lib/repositories/account.repository");
const { reportRepository } = await import("@/lib/repositories/report.repository");
const { dashboardRepository } = await import("@/lib/repositories/dashboard/dashboard.repository");

test("Repositories تقرأ قاعدة الإصدار السابق: 500 + 900 - 300", async () => {
  const accounts = new AccountRepository();
  assert.equal((await accounts.listBalances())[0].balance, 1100);
  assert.equal((await accounts.getStatement({ reseller_id: 1 })).closing_balance, 1100);
  assert.equal((await reportRepository.getPeriodSummary()).net_movement, 600);
  const overview = await dashboardRepository.getOverview("2026-12-01", "2026-12-31");
  assert.equal(overview.summary.total_receivables, 1100);
});
