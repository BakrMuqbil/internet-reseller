
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { NativeLicense } from "@/lib/license/native-license";
import { verifyLicenseToken } from "@/lib/license/license-service";

interface LicenseGateProps {
  children: ReactNode;
}

type GateStatus =
  | "loading"
  | "activation"
  | "active"
  | "unsupported"
  | "error";

export default function LicenseGate({
  children,
}: LicenseGateProps) {
  const [status, setStatus] = useState<GateStatus>("loading");
  const [deviceId, setDeviceId] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      if (!Capacitor.isNativePlatform()) {
        if (!cancelled) {
          setStatus("unsupported");
        }
        return;
      }

      try {
        const device = await NativeLicense.getDeviceId();

        if (!device.deviceId) {
          throw new Error("تعذر الحصول على معرّف الجهاز.");
        }

        if (cancelled) return;

        setDeviceId(device.deviceId);

        const stored = await NativeLicense.getLicense();

        if (cancelled) return;

        if (!stored.license) {
          setStatus("activation");
          return;
        }

        const result = await verifyLicenseToken(
          stored.license,
          device.deviceId
        );

        if (cancelled) return;

        if (result.valid) {
          setStatus("active");
        } else {
          setMessage("الترخيص المحفوظ غير صالح لهذا الجهاز. أدخل ترخيصًا صحيحًا.");
          setStatus("activation");
        }
      } catch {
        if (!cancelled) {
          setMessage("تعذر فحص الترخيص. أغلق التطبيق وافتحه مجددًا.");
          setStatus("error");
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleActivate() {
    if (submitting) return;

    const token = licenseKey.trim();

    if (!token) {
      setMessage("يرجى إدخال مفتاح الترخيص.");
      return;
    }

    if (!deviceId) {
      setMessage("لم يتم التعرف على الجهاز. أعد تشغيل التطبيق.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const result = await verifyLicenseToken(token, deviceId);

      if (!result.valid) {
        const errors: Record<string, string> = {
          empty: "مفتاح الترخيص فارغ.",
          format: "صيغة مفتاح الترخيص غير صحيحة.",
          encoding: "بيانات الترخيص غير صالحة.",
          signature: "التوقيع غير صحيح. تحقق من مفتاح الترخيص.",
          payload: "بيانات الترخيص تالفة أو غير صالحة.",
          product: "هذا الترخيص مخصص لمنتج آخر.",
          type: "نوع الترخيص غير مدعوم.",
          device: "هذا الترخيص غير مخصص لهذا الجهاز.",
        };

        setMessage(errors[result.reason] ?? "مفتاح الترخيص غير صالح.");
        return;
      }

      await NativeLicense.saveLicense({ license: token });

      setLicenseKey("");
      setStatus("active");
    } catch {
      setMessage("تعذر حفظ الترخيص. حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyDeviceId() {
    try {
      await navigator.clipboard.writeText(deviceId);
      setMessage("تم نسخ معرّف الجهاز.");
    } catch {
      setMessage("تعذر النسخ تلقائيًا. يمكنك تحديد المعرّف ونسخه يدويًا.");
    }
  }

  if (status === "active") {
    return <>{children}</>;
  }

  if (status === "loading") {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-gray-50 p-6"
      >
        <p className="text-sm text-gray-600">
          جارٍ التحقق من الترخيص...
        </p>
      </main>
    );
  }

  if (status === "unsupported") {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-gray-50 p-6"
      >
        <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
          <h1 className="mb-3 text-xl font-bold text-gray-900">
            تفعيل التطبيق
          </h1>
          <p className="text-sm leading-7 text-gray-600">
            نظام التفعيل متاح من تطبيق Android فقط.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-gray-50 p-4"
    >
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            تفعيل مدير موزعي الإنترنت
          </h1>

          <p className="text-sm leading-7 text-gray-600">
            أدخل مفتاح الترخيص الخاص بهذا الجهاز للمتابعة.
          </p>
        </div>

        {deviceId && (
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              معرّف الجهاز (Device ID)
            </label>

            <div className="flex gap-2">
              <input
                readOnly
                value={deviceId}
                dir="ltr"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-3 text-xs text-gray-700"
              />

              <button
                type="button"
                onClick={copyDeviceId}
                className="shrink-0 rounded-lg bg-gray-800 px-4 text-sm font-medium text-white"
              >
                نسخ
              </button>
            </div>

            <p className="mt-2 text-xs text-gray-500">
              أرسل هذا المعرّف إلى مسؤول التطبيق للحصول على الترخيص.
            </p>
          </div>
        )}

        <div className="mb-4">
          <label
            htmlFor="license-key"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            مفتاح الترخيص
          </label>

          <textarea
            id="license-key"
            value={licenseKey}
            onChange={(event) => setLicenseKey(event.target.value)}
            placeholder="الصق مفتاح الترخيص هنا"
            rows={4}
            dir="ltr"
            spellCheck={false}
            className="w-full resize-none rounded-lg border border-gray-300 px-3 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {message && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-3 text-sm leading-6 text-red-700"
          >
            {message}
          </p>
        )}

        <button
          type="button"
          onClick={handleActivate}
          disabled={submitting || !deviceId}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "جارٍ التحقق والتفعيل..." : "تفعيل التطبيق"}
        </button>

        <p className="mt-5 text-center text-xs text-gray-500">
          الترخيص دائم ومخصص لجهاز واحد.
        </p>
      </section>
    </main>
  );
}
