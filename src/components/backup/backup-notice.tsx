export default function BackupNotice() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <h3 className="font-bold text-amber-800">
        تنبيه مهم
      </h3>

      <p className="mt-2 text-sm leading-7 text-amber-800">
        احتفظ بنسخة احتياطية دورية في مكان آمن.
        استعادة نسخة سابقة تستبدل البيانات الحالية،
        لذلك تأكد من اختيار الملف الصحيح.
      </p>
    </div>
  );
}
