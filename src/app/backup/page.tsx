"use client";

import { errorText } from "@/lib/utils/errors";
import BackupNotice from "@/components/backup/backup-notice";
import BackupSummary from "@/components/backup/backup-summary";
import CreateBackupCard from "@/components/backup/create-backup-card";
import RestoreBackupCard, { type SelectedBackup } from "@/components/backup/restore-backup-card";
import SafetyCopiesCard from "@/components/backup/safety-copies-card";
import { useEffect, useRef, useState } from "react";

import { backupService } from "@/lib/backup/backup.service";
import {
  EXPORT_FOLDER,
  byteSize,
  listSafetyCopies,
  readSafetyCopy,
  saveForUser,
  type SafetyCopy,
  type SavedFile,
} from "@/lib/backup/backup.storage";
import type { RestoreResult } from "@/lib/backup/backup.types";

type Task = "creating" | "reading" | "restoring" | "exporting";
type Notice = { tone: "success" | "warning" | "error"; text: string };

const NOTICE_STYLES: Record<Notice["tone"], string> = {
  success: "bg-green-50 text-green-700",
  warning: "bg-amber-50 text-amber-800",
  error: "bg-red-50 text-red-700",
};

function describeSaved(saved: SavedFile): Notice {
  const details = `\n\nالمسار: ${saved.path}\nالحجم: ${saved.size} بايت`;

  if (saved.location === "documents") {
    return { tone: "success", text: `تم حفظ النسخة الاحتياطية والتحقق منها.${details}` };
  }

  if (saved.location === "app-external") {
    return {
      tone: "warning",
      text: `تعذر الحفظ في Documents، فحُفظت في مجلد التطبيق. قد لا يعرضه مدير الملفات، ويُحذف مع حذف التطبيق، فانقل نسخة منه إلى مكان آمن.${details}`,
    };
  }

  return {
    tone: "success",
    text: `تم تجهيز ملف النسخة الاحتياطية للتنزيل. تأكد من وجوده في التنزيلات.${details}`,
  };
}

export default function BackupPage() {
  const fileInput = useRef<HTMLInputElement>(null);
  // المرجع يمنع النقر المتكرر قبل أن يعيد React رسم الأزرار.
  const busy = useRef(false);

  const [task, setTask] = useState<Task | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [selected, setSelected] = useState<SelectedBackup | null>(null);
  const [result, setResult] = useState<RestoreResult | null>(null);
  const [safetyCopies, setSafetyCopies] = useState<SafetyCopy[]>([]);

  const refreshSafetyCopies = () => listSafetyCopies().then(setSafetyCopies);

  useEffect(() => {
    void listSafetyCopies().then(setSafetyCopies);
  }, []);

  async function run(next: Task, work: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setTask(next);
    setNotice(null);
    setResult(null);

    try {
      await work();
    } catch (err) {
      setNotice({
        tone: "error",
        text: errorText(err, "تعذر تنفيذ العملية."),
      });
    } finally {
      busy.current = false;
      setTask(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  const createBackup = () =>
    run("creating", async () => {
      const backup = await backupService.createBackup();
      const file = await saveForUser(backup.fileName, backup.content);
      const saved = describeSaved(file);
      const notes = backup.warnings.join("\n");

      if (backup.problem) {
        // لا عبارة نجاح لملف لن يُقبل للاستعادة.
        setNotice({
          tone: "error",
          text: `حُفظ الملف، لكنه لن يُقبل للاستعادة: ${backup.problem}\n\nالمسار: ${file.path}\n${notes}`,
        });
        return;
      }

      setNotice(notes ? { tone: "warning", text: `${saved.text}\n\n${notes}` } : saved);
    });

  const select = (name: string, load: () => Promise<string>) =>
    run("reading", async () => {
      setSelected(null);
      const content = await load();
      const preview = backupService.inspectBackup(content);
      setSelected({ name, size: byteSize(content), content, preview });
    });

  function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    void select(file.name, async () => {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("يرجى اختيار ملف نسخة احتياطية بصيغة JSON.");
      }

      return file.text();
    });
  }

  const restore = () =>
    run("restoring", async () => {
      if (!selected) return;

      const confirmed = window.confirm(
        `تحذير: ستُستبدل بيانات التطبيق الحالية ببيانات الملف:\n${selected.name}\n\nهل تريد المتابعة؟`,
      );
      if (!confirmed) return;

      try {
        const outcome = await backupService.restoreBackup(selected.content);
        setSelected(null);
        setResult(outcome);
        setNotice({
          tone: "success",
          text: `${outcome.message}\n\nنسخة الأمان: ${outcome.safetyCopy}`,
        });
      } finally {
        await refreshSafetyCopies();
      }
    });

  const exportSafetyCopy = (name: string) =>
    run("exporting", async () => {
      setNotice(describeSaved(await saveForUser(name, await readSafetyCopy(name))));
    });

  const disabled = task !== null;

  return (
    <main dir="rtl" className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">النسخ الاحتياطي والاستعادة</h1>
        <p className="mt-2 text-sm text-gray-500">احفظ بيانات نشاطك واستعدها عند الحاجة.</p>
      </header>

      <CreateBackupCard
        folder={EXPORT_FOLDER}
        creating={task === "creating"}
        disabled={disabled}
        onCreate={() => void createBackup()}
      />

      <RestoreBackupCard
        inputRef={fileInput}
        selected={selected}
        disabled={disabled}
        onSelect={selectFile}
        onConfirm={() => void restore()}
        onCancel={() => setSelected(null)}
      />

      {task === "reading" && <p className="text-sm text-blue-600">جارٍ فحص الملف...</p>}

      {notice && (
        <div role="status" className={`whitespace-pre-line break-words rounded-lg p-4 text-sm leading-7 ${NOTICE_STYLES[notice.tone]}`}>
          {notice.text}
        </div>
      )}

      {result && (
        <section className="space-y-3 rounded-xl border border-green-200 bg-white p-5">
          <h2 className="font-bold">المقارنة قبل الاستعادة وبعدها</h2>
          <BackupSummary summary={result.after} previous={result.before} />
          {result.warnings.map((warning) => (
            <p key={warning} className="text-sm text-amber-800">{warning}</p>
          ))}
        </section>
      )}

      <SafetyCopiesCard
        copies={safetyCopies}
        disabled={disabled}
        onRestore={(name) => void select(name, () => readSafetyCopy(name))}
        onExport={(name) => void exportSafetyCopy(name)}
      />

      <BackupNotice />

      {task === "restoring" && (
        <div role="alertdialog" aria-busy="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-6">
          <p className="rounded-2xl bg-white p-6 text-center text-sm font-bold leading-7">
            جارٍ إنشاء نسخة الأمان والاستعادة والتحقق...
            <br />
            لا تغلق التطبيق.
          </p>
        </div>
      )}
    </main>
  );
}
