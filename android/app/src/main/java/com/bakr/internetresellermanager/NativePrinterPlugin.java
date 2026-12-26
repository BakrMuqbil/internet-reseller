
package com.bakr.internetresellermanager;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativePrinter")
public class NativePrinterPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        String jobName = call.getString(
            "jobName",
            "Internet Reseller Manager"
        );

        getActivity().runOnUiThread(() -> {
            try {
                PrintManager printManager =
                    (PrintManager) getContext().getSystemService(
                        Context.PRINT_SERVICE
                    );

                WebView webView = getBridge().getWebView();

                if (printManager == null) {
                    call.reject("خدمة الطباعة غير متاحة على هذا الجهاز.");
                    return;
                }

                if (webView == null) {
                    call.reject("تعذر الوصول إلى نافذة التطبيق.");
                    return;
                }

                PrintAttributes attributes =
                    new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setResolution(
                            new PrintAttributes.Resolution(
                                "default",
                                "Default",
                                300,
                                300
                            )
                        )
                        .setMinMargins(
                            PrintAttributes.Margins.NO_MARGINS
                        )
                        .build();

                printManager.print(
                    jobName,
                    webView.createPrintDocumentAdapter(jobName),
                    attributes
                );

                call.resolve();

            } catch (Exception error) {
                call.reject(
                    "حدث خطأ أثناء تجهيز المستند للطباعة.",
                    error
                );
            }
        });
    }
}
