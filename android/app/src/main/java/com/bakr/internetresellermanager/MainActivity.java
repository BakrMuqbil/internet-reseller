
package com.bakr.internetresellermanager;

import android.os.Bundle;
import android.graphics.Color;
import android.view.View;

import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativePrinterPlugin.class);
        registerPlugin(NativeLicensePlugin.class);

        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(this);

        // لون شريط الحالة
        getWindow().setStatusBarColor(Color.rgb(36, 73, 216));

        // جعل أيقونات الساعة والبطارية باللون الأبيض
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(
                        getWindow(),
                        getWindow().getDecorView()
                );

        controller.setAppearanceLightStatusBars(false);
    }
}
