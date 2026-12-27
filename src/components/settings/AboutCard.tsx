
"use client";

import { useEffect, useState } from "react";
import {
  BadgeCheck,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShieldAlert,
  LoaderCircle,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { APP_INFO } from "@/lib/appInfo";
import { NativeLicense } from "@/lib/license/native-license";
import { verifyLicenseToken } from "@/lib/license/license-service";

type LicenseStatus =
  | "checking"
  | "active"
  | "invalid"
  | "unsupported"
  | "error";

export function AboutCard() {
  const { owner } = APP_INFO;
  const [licenseStatus, setLicenseStatus] =
    useState<LicenseStatus>("checking");

  useEffect(() => {
    let cancelled = false;

    async function checkLicense() {
      if (!Capacitor.isNativePlatform()) {
        setLicenseStatus("unsupported");
        return;
      }

      try {
        const [device, stored] = await Promise.all([
          NativeLicense.getDeviceId(),
          NativeLicense.getLicense(),
        ]);

        if (cancelled) return;

        if (!device.deviceId || !stored.license) {
          setLicenseStatus("invalid");
          return;
        }

        const result = await verifyLicenseToken(
          stored.license,
          device.deviceId
        );

        if (!cancelled) {
          setLicenseStatus(
            result.valid ? "active" : "invalid"
          );
        }
      } catch {
        if (!cancelled) {
          setLicenseStatus("error");
        }
      }
    }

    void checkLicense();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      className="mt-6 rounded-2xl border p-6 shadow-sm"
      style={{
        background: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <div className="mb-5 flex items-center gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: "var(--success-soft)",
            color: "var(--success)",
          }}
        >
          <BadgeCheck size={19} />
        </span>

        <div>
          <h2
            className="text-lg font-black"
            style={{ color: "var(--text-primary)" }}
          >
            حول النظام
          </h2>

          <p
            className="mt-0.5 text-sm leading-6"
            style={{ color: "var(--text-secondary)" }}
          >
            {APP_INFO.name} — تطوير وملكية {owner.nameAr} (
            {owner.nameEn})
          </p>
        </div>
      </div>

      {/* License information */}
      <div
        className="mb-5 rounded-xl border p-4"
        style={{
          background:
            licenseStatus === "active"
              ? "var(--success-soft)"
              : "var(--surface)",
          borderColor:
            licenseStatus === "active"
              ? "var(--success)"
              : "var(--border)",
        }}
      >
        <div className="flex items-center gap-2">
          {licenseStatus === "checking" && (
            <LoaderCircle
              size={20}
              className="animate-spin"
              style={{ color: "var(--text-secondary)" }}
            />
          )}

          {licenseStatus === "active" && (
            <ShieldCheck
              size={21}
              style={{ color: "var(--success)" }}
            />
          )}

          {(licenseStatus === "invalid" ||
            licenseStatus === "error") && (
            <ShieldAlert
              size={21}
              style={{ color: "var(--danger)" }}
            />
          )}

          {licenseStatus === "unsupported" && (
            <ShieldAlert
              size={21}
              style={{ color: "var(--text-secondary)" }}
            />
          )}

          <h3
            className="font-bold"
            style={{
              color:
                licenseStatus === "active"
                  ? "var(--success)"
                  : "var(--text-primary)",
            }}
          >
            {licenseStatus === "checking" &&
              "جارٍ التحقق من الترخيص..."}

            {licenseStatus === "active" &&
              "مفتاح الترخيص مفعل"}

            {licenseStatus === "invalid" &&
              "الترخيص غير صالح"}

            {licenseStatus === "error" &&
              "تعذر التحقق من الترخيص"}

            {licenseStatus === "unsupported" &&
              "حالة الترخيص غير متاحة"}
          </h3>
        </div>

        <p
          className="mt-2 text-sm leading-7"
          style={{ color: "var(--text-secondary)" }}
        >
          {licenseStatus === "active" &&
            "تم تفعيل التطبيق والتحقق من صحة مفتاح الترخيص بنجاح. الترخيص دائم ومخصص لهذا الجهاز فقط."}

          {licenseStatus === "checking" &&
            "يرجى الانتظار حتى اكتمال فحص بيانات الترخيص المحفوظة."}

          {licenseStatus === "invalid" &&
            "لم يتم العثور على ترخيص صالح لهذا الجهاز."}

          {licenseStatus === "error" &&
            "حدث خطأ أثناء قراءة بيانات الترخيص المحلي."}

          {licenseStatus === "unsupported" &&
            "يمكن عرض حالة الترخيص من نسخة التطبيق المثبتة على Android."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={owner.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary"
        >
          <MessageCircle size={17} />
          واتساب
        </a>

        <a
          href={`tel:${owner.phone}`}
          className="btn-secondary"
        >
          <Phone size={17} />
          <span dir="ltr">{owner.phone}</span>
        </a>
      </div>

      <p
        className="mt-5 text-xs leading-6"
        style={{ color: "var(--text-muted)" }}
      >
        {APP_INFO.copyright} الاستخدام مرخّص لمحل واحد فقط، ويُمنع
        النسخ أو البيع أو إعادة التوزيع دون إذن خطي من المالك.
      </p>
    </div>
  );
}
