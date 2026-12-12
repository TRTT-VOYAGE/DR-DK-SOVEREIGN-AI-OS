package com.trttvoyage.drdk.nativecore;

import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;

/** Test-only activity; production Brain integration remains separately gated. */
public final class HarnessActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        TextView view = new TextView(this);
        view.setText("DR-DK Native Core JNI harness");
        setContentView(view);
    }
}
