// ملفات النسخ عبر Capacitor Filesystem (على المتصفح تُخزن في IndexedDB).
import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";

export const EXPORT_FOLDER = "InternetResellerManager/Backups";
const SAFETY_FOLDER = "InternetResellerManager/Safety";
const SAFETY_KEEP = 5;

export interface SafetyCopy {
  name: string;
  size: number;
}

export interface SavedFile {
  /** download: سُلِّم للمتصفح ولا يمكن التحقق من حفظه. */
  location: "documents" | "app-external" | "download";
  path: string;
  size: number;
}

export const byteSize = (content: string): number =>
  new TextEncoder().encode(content).length;

async function readText(directory: Directory, path: string): Promise<string> {
  const { data } = await Filesystem.readFile({ path, directory, encoding: Encoding.UTF8 });
  return typeof data === "string" ? data : data.text();
}

/** يكتب ثم يقرأ الملف نفسه ويقارن المحتوى كاملاً. */
async function writeVerified(directory: Directory, path: string, content: string): Promise<void> {
  await Filesystem.writeFile({
    path,
    directory,
    data: content,
    encoding: Encoding.UTF8,
    recursive: true,
  });

  if ((await readText(directory, path)) !== content) {
    throw new Error("الملف المحفوظ لا يطابق المحتوى المطلوب حفظه.");
  }
}

// Data: خاص بالتطبيق، لا يحتاج صلاحيات، ويُحذف فقط مع حذف التطبيق أو بياناته.
export async function writeSafetyCopy(name: string, content: string): Promise<string> {
  const path = `${SAFETY_FOLDER}/${name}`;
  await writeVerified(Directory.Data, path, content);
  return readText(Directory.Data, path);
}

export async function deleteSafetyCopy(name: string): Promise<void> {
  await Filesystem.deleteFile({ path: `${SAFETY_FOLDER}/${name}`, directory: Directory.Data });
}

export const readSafetyCopy = (name: string): Promise<string> =>
  readText(Directory.Data, `${SAFETY_FOLDER}/${name}`);

/** الأحدث أولاً. */
export async function listSafetyCopies(): Promise<SafetyCopy[]> {
  let files;

  try {
    ({ files } = await Filesystem.readdir({ path: SAFETY_FOLDER, directory: Directory.Data }));
  } catch {
    return []; // المجلد لم يُنشأ بعد.
  }

  return files
    .filter((file) => file.name.startsWith("safety-") && file.name.endsWith(".json"))
    .map((file) => ({ name: file.name, size: file.size }))
    .sort((a, b) => b.name.localeCompare(a.name));
}

export async function pruneSafetyCopies(): Promise<void> {
  for (const copy of (await listSafetyCopies()).slice(SAFETY_KEEP)) {
    await deleteSafetyCopy(copy.name);
  }
}

function download(name: string, content: string): void {
  const url = URL.createObjectURL(
    new Blob([content], { type: "application/json;charset=utf-8" }),
  );
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** يسلم الملف للمستخدم: Documents على Android، وتنزيل على المتصفح. */
export async function saveForUser(name: string, content: string): Promise<SavedFile> {
  const size = byteSize(content);

  if (!Capacitor.isNativePlatform()) {
    download(name, content);
    return { location: "download", path: name, size };
  }

  const path = `${EXPORT_FOLDER}/${name}`;
  let documentsError: unknown;

  try {
    await writeVerified(Directory.Documents, path, content);
    return { location: "documents", path: `Documents/${path}`, size };
  } catch (error) {
    documentsError = error;
  }

  // Documents غير متاح (رفض الصلاحية مثلاً): مجلد التطبيق الخارجي، مع تنبيه.
  try {
    await writeVerified(Directory.External, path, content);
    const { uri } = await Filesystem.getUri({ path, directory: Directory.External });
    return { location: "app-external", path: uri, size };
  } catch (error) {
    const reason = (value: unknown) => (value instanceof Error ? value.message : String(value));
    throw new Error(
      `تعذر حفظ النسخة على الهاتف.\nDocuments: ${reason(documentsError)}\nمجلد التطبيق: ${reason(error)}`,
      { cause: error },
    );
  }
}
