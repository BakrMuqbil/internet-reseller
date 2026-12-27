
"use client";

import { errorText } from "@/lib/utils/errors";
import SettingsForm from "@/components/settings/settings-form";
import { AboutCard } from "@/components/settings/AboutCard";
import { useEffect, useState, type FormEvent } from "react";
import { settingsService } from "@/lib/services/settings.service";
import type { AppSettings } from "@/lib/repositories/settings.types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>({
    shop_name: "",
    currency: "",
    invoice_footer: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    settingsService
      .getSettings()
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch(() => {
        if (active) setError("تعذر تحميل الإعدادات.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateField(
    field: keyof AppSettings,
    value: string
  ) {
    setSettings((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await settingsService.updateSettings(settings);
      setSettings(updated);
      setSuccess("تم حفظ الإعدادات بنجاح.");
    } catch (err) {
      setError(
        errorText(err, "تعذر حفظ الإعدادات.")
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main dir="rtl" className="mx-auto max-w-3xl p-5">
        <p className="text-gray-500">جارٍ تحميل الإعدادات...</p>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6"
    >
      <header>
        <h1 className="text-2xl font-bold">الإعدادات</h1>
        <p className="mt-2 text-sm text-gray-500">
          إدارة بيانات النشاط والإعدادات العامة.
        </p>
      </header>

      <SettingsForm
        settings={settings}
        saving={saving}
        error={error}
        success={success}
        onFieldChange={updateField}
        onSubmit={handleSubmit}
      />
      <AboutCard />
    </main>
  );
}
