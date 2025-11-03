import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { createCSSVariables, getThemeColors } from "@/theme";
import * as Crypto from "expo-crypto";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { vars } from "nativewind";
import { useEffect } from "react";
import { I18nManager, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { NotifyProvider } from "@/components/Notifys";
import WinterThemeProvider from "@/components/winterTheme";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";

export default function RootLayout() {
  const {
    setDeviceId,
    deviceId,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
  } = useStore();
  useStore((state) => state.theme);
  useStore((state) => state.fontSizePreset);

  const [fontsLoaded] = useFonts({
    FSAlbertArabic: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Regular.ttf"),
    FSAlbertArabicRegular: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Regular.ttf"),
    FSAlbertArabicBold: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Bold.ttf"),
    FSAlbertArabicLight: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Light.ttf"),
    FSAlbertArabicExtraBold: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-ExtraBold.ttf"),
    FSAlbertArabicThin: require("../assets/Font/alfont_com_AlFont_com_FSAlbertArabic-Thin.ttf"),
  });

  useEffect(() => {
    try {
      I18nManager.allowRTL(false);
      I18nManager.forceRTL(false);
      I18nManager.swapLeftAndRightInRTL(false);
    } catch (error) {
      console.warn("Failed to enforce LTR direction:", error);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync();
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const deviceRandomId = Crypto.randomUUID();
    if (!deviceId) {
      setDeviceId(deviceRandomId);
    }

    const checkSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profileData, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();

          if (!profileError && profileData) {
            setUser(session.user);
            setProfile(profileData);
            setIsTester(profileData.is_tester);
            setIsVerified(true);
            setIsCompleteProfile(profileData.username !== null);
          }
        }
      } catch (error) {
        console.error("Error checking session:", error);
      } finally {
        SplashScreen.hideAsync();
      }
    };

    checkSession();
  }, [
    deviceId,
    setDeviceId,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
  ]);

  const themeVars = vars(createCSSVariables());
  const colors = getThemeColors();
  const statusBarStyle: "light" | "dark" =
    colors.text.primary.toLowerCase() === "#ffffff" ? "light" : "dark";

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView>
      <SafeAreaProvider>
        <StatusBar
          style={statusBarStyle}
          backgroundColor={colors.background.primary}
        />
        <NotifyProvider>
          <WinterThemeProvider>
            <View style={themeVars} className="flex-1">
              <Stack
                screenOptions={{
                  headerShown: false,
                  gestureEnabled: false,
                  contentStyle: {
                    backgroundColor: getThemeColors().background.primary,
                  },
                }}
              >
                <Stack.Screen name="stacks/auth-stack/index" />
                <Stack.Screen name="stacks/main-stack/index" />
                <Stack.Screen name="stacks/guests-stack/index" />
              </Stack>
            </View>
          </WinterThemeProvider>
        </NotifyProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
