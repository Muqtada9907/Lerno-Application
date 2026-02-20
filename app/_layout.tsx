// app/_layout.tsx
import ErrorBoundary from "@/components/ErrorBoundary";
import { NotifyProvider } from "@/components/Notifys";
import { useAuthListener } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { createCSSVariables, getThemeColors } from "@/theme";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import * as Crypto from "expo-crypto";
import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { vars } from "nativewind";
import { useCallback, useEffect, useState } from "react";
import { I18nManager, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../global.css";

// Keep splash visible until we explicitly hide it (required in SDK 52+ for standalone/preview).
SplashScreen.preventAutoHideAsync();

function RootLayoutContent() {
  useAuthListener();
  const router = useRouter();
  const { setDeviceId, deviceId } = useStore();
  useStore((state) => state.theme);
  useStore((state) => state.fontSizePreset);

  const [fontsLoaded, fontError] = useFonts({
    FSAlbertArabic: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Regular.ttf"),
    FSAlbertArabicRegular: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Regular.ttf"),
    FSAlbertArabicBold: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Bold.ttf"),
    FSAlbertArabicLight: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Light.ttf"),
    FSAlbertArabicExtraBold: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-ExtraBold.ttf"),
    FSAlbertArabicThin: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Thin.ttf"),
  });

  const [appReady, setAppReady] = useState(false);
  const [splashHidden, setSplashHidden] = useState(false);

  useEffect(() => {
    try {
      I18nManager.allowRTL(false);
      I18nManager.forceRTL(false);
      I18nManager.swapLeftAndRightInRTL(false);
    } catch (e) {
      console.warn("Failed to enforce LTR:", e);
    }
  }, []);

  useEffect(() => {
    const id = Crypto.randomUUID();
    if (!deviceId) setDeviceId(id);
  }, [deviceId, setDeviceId]);

  const hideSplash = useCallback(() => {
    if (splashHidden) return;
    setSplashHidden(true);
    SplashScreen.hideAsync().catch((e) => console.warn("SplashScreen.hideAsync failed", e));
  }, [splashHidden]);

  // Ready when fonts loaded (or font error) so we never block forever.
  useEffect(() => {
    if (fontsLoaded || fontError) setAppReady(true);
  }, [fontsLoaded, fontError]);

  // Safety: force ready after timeout so splash never sticks.
  useEffect(() => {
    const t = setTimeout(() => setAppReady(true), 5000);
    return () => clearTimeout(t);
  }, []);

  // Hide splash when app is ready and we have something to show.
  useEffect(() => {
    if (appReady) hideSplash();
  }, [appReady, hideSplash]);

  const themeVars = vars(createCSSVariables());
  const colors = getThemeColors();
  const statusBarStyle: "light" | "dark" =
    colors.text.primary.toLowerCase() === "#ffffff" ? "light" : "dark";

  if (!appReady) {
    return null;
  }

  return (
    <GestureHandlerRootView>
      <BottomSheetModalProvider>
        <SafeAreaProvider>
          <StatusBar
            style={statusBarStyle}
            backgroundColor={colors.background.primary}
          />
          <NotifyProvider>
            <View style={themeVars} className="flex-1">
              <ErrorBoundary onGoBack={() => router.back()}>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    gestureEnabled: false,
                    contentStyle: { backgroundColor: getThemeColors().background.primary },
                    animationMatchesGesture: true,
                    animation: "slide_from_left",
                  }}
                />
              </ErrorBoundary>
            </View>
          </NotifyProvider>
        </SafeAreaProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return <RootLayoutContent />;
}