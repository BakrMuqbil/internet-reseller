// محاكاة @capacitor/filesystem فوق ملفات حقيقية في مجلد مؤقت. ليست Android.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const Directory = { Documents: "DOCUMENTS", Data: "DATA", External: "EXTERNAL" };
export const Encoding = { UTF8: "utf8" };

// مجلد ثابت عبر العمليات عند تمرير FSROOT (لاختبار إعادة تشغيل التطبيق).
export const root = process.env.FSROOT ?? mkdtempSync(join(tmpdir(), "irm-fs-"));
const full = ({ path, directory }) => join(root, directory, path);

export const Filesystem = {
  async writeFile(options) {
    const file = full(options);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, options.data);
    return { uri: file };
  },
  async readFile(options) {
    return { data: readFileSync(full(options), "utf8") };
  },
  async readdir(options) {
    const dir = full(options);
    return { files: readdirSync(dir).map((name) => ({ name, size: statSync(join(dir, name)).size })) };
  },
  async deleteFile(options) {
    unlinkSync(full(options));
  },
  async getUri(options) {
    return { uri: full(options) };
  },
};
