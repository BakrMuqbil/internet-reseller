/** مصدر واحد لأقسام القائمة الجانبية والصفحة الرئيسية. */
export const navigationItems = [
  { label: "لوحة التحكم", description: "ملخص شامل لحركة النظام", href: "/dashboard", icon: "dashboard", homeIcon: "dashboard" },
  { label: "نقاط البيع", description: "إدارة نقاط البيع وأرصدتها", href: "/resellers", icon: "store", homeIcon: "store" },
  { label: "الفئات", description: "إدارة فئات كروت الإنترنت", href: "/categories", icon: "categories", homeIcon: "categories" },
  { label: "التسليمات", description: "إدارة سندات تسليم الكروت", href: "/deliveries", icon: "upload", homeIcon: "delivery" },
  { label: "التحصيلات", description: "تسجيل المبالغ المستلمة", href: "/payments", icon: "download", homeIcon: "payment" },
  { label: "الحسابات", description: "الأرصدة وكشوف الحسابات", href: "/accounts", icon: "wallet", homeIcon: "accounts" },
  { label: "التقارير", description: "التقارير المالية والإحصائية", href: "/reports", icon: "reports", homeIcon: "reports" },
  { label: "النسخ الاحتياطي", description: "حفظ واستعادة بيانات النظام", href: "/backup", icon: "backup", homeIcon: "backup" },
  { label: "الإعدادات", description: "إعدادات التطبيق", href: "/settings", icon: "settings", homeIcon: "settings" },
];
