
import { Capacitor, registerPlugin } from "@capacitor/core";

interface NativePrinterPlugin {
  print(options: {
    jobName: string;
  }): Promise<void>;
}

const NativePrinter =
  registerPlugin<NativePrinterPlugin>("NativePrinter");

export async function printDocument(jobName: string): Promise<void> {
  try {
    // الطباعة الأصلية في Android.
    if (Capacitor.getPlatform() === "android") {
      if (!Capacitor.isPluginAvailable("NativePrinter")) {
        throw new Error("NativePrinter plugin is unavailable");
      }

      await NativePrinter.print({ jobName });
      return;
    }

    // الطباعة المعتادة في نسخة الويب.
    window.print();

  } catch (error) {
    console.error("Printing failed:", error);

    window.alert(
      "تعذر فتح نافذة الطباعة. يرجى المحاولة مرة أخرى."
    );
  }
}
