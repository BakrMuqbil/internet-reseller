package com.bakr.internetresellermanager;

import android.os.Bundle;
import android.graphics.Color;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {

        registerPlugin(NativePrinterPlugin.class);
        registerPlugin(NativeLicensePlugin.class);

        super.onCreate(savedInstanceState);

        // تفعيل الرسم خلف أشرطة النظام
        WindowCompat.setDecorFitsSystemWindows(
                getWindow(),
                false
        );

        // جعل شريط الحالة شفافاً
        getWindow().setStatusBarColor(Color.TRANSPARENT);

        // جعل أيقونات الساعة والبطارية باللون الأبيض
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(
                        getWindow(),
                        getWindow().getDecorView()
                );

        controller.setAppearanceLightStatusBars(false);
    }
}