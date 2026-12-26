// حماية ثانية لأدوات الصيانة: حتى لو دخلت صفحة منها بناء الإنتاج لا تنفذ شيئاً.
export function isMaintenanceAllowed(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function assertMaintenanceAllowed(): void {
  if (!isMaintenanceAllowed()) {
    throw new Error("أدوات الصيانة معطلة في نسخة الإنتاج.");
  }
}
