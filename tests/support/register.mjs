// يشغل ملفات TypeScript في src مباشرة عبر Node (>= 22.18) دون أي اعتماديات.
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";

// المتصفح وWebView يوفران sessionStorage؛ Node لا يوفرها، وغيابها يحظر القاعدة.
const session = new Map();
globalThis.sessionStorage ??= {
  getItem: (key) => session.get(key) ?? null,
  setItem: (key, value) => session.set(key, String(value)),
  removeItem: (key) => session.delete(key),
};

const root = fileURLToPath(new URL("../../", import.meta.url));
const stubs = {
  "@capacitor/core": "core.mjs",
  "@capacitor-community/sqlite": "sqlite.mjs",
  "jeep-sqlite/loader": "jeep.mjs",
  "@capacitor/filesystem": "filesystem.mjs",
};
const isFile = (path) => existsSync(path) && statSync(path).isFile();

registerHooks({
  resolve(specifier, context, next) {
    if (stubs[specifier]) {
      return { url: new URL(stubs[specifier], import.meta.url).href, shortCircuit: true };
    }

    let base = null;
    if (specifier.startsWith("@/")) base = join(root, "src", specifier.slice(2));
    else if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts")) {
      base = fileURLToPath(new URL(specifier, context.parentURL));
    }

    if (base) {
      const file = [base, `${base}.ts`, join(base, "index.ts")].find(isFile);
      if (file) {
        return {
          url: pathToFileURL(file).href,
          format: file.endsWith(".ts") ? "module-typescript" : undefined,
          shortCircuit: true,
        };
      }
    }

    return next(specifier, context);
  },
});
