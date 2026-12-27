
package com.bakr.internetresellermanager;

import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;

@CapacitorPlugin(name = "NativeLicense")
public class NativeLicensePlugin extends Plugin {

    private static final String LICENSE_FILE = "device-license.dat";
    private static final int MAX_LICENSE_LENGTH = 8192;

    @PluginMethod
    public void getDeviceId(PluginCall call) {
        try {
            String deviceId = Settings.Secure.getString(
                getContext().getContentResolver(),
                Settings.Secure.ANDROID_ID
            );

            if (deviceId == null || deviceId.trim().isEmpty()) {
                call.reject("تعذر الحصول على معرّف هذا الجهاز.");
                return;
            }

            JSObject result = new JSObject();
            result.put("deviceId", deviceId);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("تعذر قراءة معرّف الجهاز.", error);
        }
    }

    @PluginMethod
    public void getLicense(PluginCall call) {
        File file = new File(
            getContext().getNoBackupFilesDir(),
            LICENSE_FILE
        );

        if (!file.isFile()) {
            JSObject result = new JSObject();
            result.put("license", "");
            call.resolve(result);
            return;
        }

        try (FileInputStream input = new FileInputStream(file)) {
            if (file.length() > MAX_LICENSE_LENGTH) {
                call.reject("ملف الترخيص المحلي غير صالح.");
                return;
            }

            byte[] bytes = new byte[(int) file.length()];
            int count = input.read(bytes);

            if (count < 0) {
                call.reject("تعذر قراءة ملف الترخيص.");
                return;
            }

            JSObject result = new JSObject();
            result.put(
                "license",
                new String(bytes, 0, count, StandardCharsets.UTF_8)
            );
            call.resolve(result);
        } catch (Exception error) {
            call.reject("تعذر قراءة ملف الترخيص المحلي.", error);
        }
    }

    @PluginMethod
    public void saveLicense(PluginCall call) {
        String license = call.getString("license");

        if (license == null || license.trim().isEmpty()
            || license.length() > MAX_LICENSE_LENGTH) {
            call.reject("مفتاح الترخيص فارغ أو غير صالح.");
            return;
        }

        File directory = getContext().getNoBackupFilesDir();
        File target = new File(directory, LICENSE_FILE);
        File temporary = new File(directory, LICENSE_FILE + ".tmp");

        try (FileOutputStream output = new FileOutputStream(temporary)) {
            output.write(license.trim().getBytes(StandardCharsets.UTF_8));
            output.flush();
            output.getFD().sync();
        } catch (Exception error) {
            call.reject("تعذر تجهيز ملف الترخيص.", error);
            return;
        }

        try {
            Files.move(
                temporary.toPath(),
                target.toPath(),
                StandardCopyOption.REPLACE_EXISTING,
                StandardCopyOption.ATOMIC_MOVE
            );
            call.resolve();
        } catch (Exception error) {
            //noinspection ResultOfMethodCallIgnored
            temporary.delete();
            call.reject("تعذر حفظ الترخيص على هذا الجهاز.", error);
        }
    }

    @PluginMethod
    public void clearLicense(PluginCall call) {
        File file = new File(
            getContext().getNoBackupFilesDir(),
            LICENSE_FILE
        );

        if (file.exists() && !file.delete()) {
            call.reject("تعذر حذف ملف الترخيص المحلي.");
            return;
        }

        call.resolve();
    }
}
