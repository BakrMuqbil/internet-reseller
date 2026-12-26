import type { DataSummary } from "./backup.integrity";

export interface BackupResult {
  fileName: string;
  content: string;
  createdAt: string;
  summary: DataSummary;
  warnings: string[];
  /** سبب يمنع استعادة هذا الملف، إن وجد. */
  problem: string | null;
}

export interface BackupPreview {
  exportedAt: string;
  schemaVersion: number;
  legacy: boolean;
  summary: DataSummary;
  warnings: string[];
}

export interface RestoreResult {
  success: true;
  message: string;
  safetyCopy: string;
  before: DataSummary;
  after: DataSummary;
  warnings: string[];
}
