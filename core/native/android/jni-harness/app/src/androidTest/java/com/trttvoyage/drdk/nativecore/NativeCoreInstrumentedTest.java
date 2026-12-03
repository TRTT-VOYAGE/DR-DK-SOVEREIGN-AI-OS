package com.trttvoyage.drdk.nativecore;

import static org.junit.Assert.assertEquals;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public final class NativeCoreInstrumentedTest {
    @Test
    public void reportsVersionedAbi() {
        assertEquals(1, NativeCoreBridge.nativeAbiVersion());
    }

    @Test
    public void validatesAsciiAndBengaliThroughJni() {
        assertEquals(0, NativeCoreBridge.nativeValidate("DR-DK native core"));
        assertEquals(0, NativeCoreBridge.nativeValidate("ডায়মন্ড কিং"));
    }

    @Test
    public void rejectsEmptyInputThroughJni() {
        assertEquals(2, NativeCoreBridge.nativeValidate(""));
    }
}
