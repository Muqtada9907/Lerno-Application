import { supabase } from "@/hooks/supabase";
import { withRetry } from "@/hooks/supabaseWithRetry";
import { useStore } from "@/hooks/useStore";
import { createCSSVariables, getThemeColors } from "@/theme";
import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { vars } from "nativewind";
import { useEffect } from "react";
import { Alert, AppState, I18nManager, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { NotifyProvider } from "@/components/Notifys";
import WinterThemeProvider from "@/components/winterTheme";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";

let isInitialCheckComplete = false;
let isFetchingProfile = false;

export default function RootLayout() {
  const {
    setDeviceId,
    deviceId,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
    setSessionReady,
  } = useStore();
  const _hasHydrated = useStore((state) => state._hasHydrated);
  useStore((state) => state.theme);
  useStore((state) => state.fontSizePreset);

  // Log app version
  useEffect(() => {
    const appVersion = Constants.expoConfig?.version || "unknown";
    console.log("📱 App Version:", appVersion);
  }, []);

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
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    if (!_hasHydrated) return;

    const deviceRandomId = Crypto.randomUUID();
    if (!deviceId) {
      setDeviceId(deviceRandomId);
    }
  }, [_hasHydrated, deviceId, setDeviceId]);

  useEffect(() => {
    console.log('=== _layout.tsx Session Check Effect ===');
    console.log('_hasHydrated:', _hasHydrated);

    if (!_hasHydrated) {
      console.log('Waiting for hydration to complete...');
      return;
    }

    // Skip if already checked
    if (isInitialCheckComplete) {
      setSessionReady(true);
      console.log('Initial check already complete, skipping...');
      SplashScreen.hideAsync();
      return;
    }

    console.log('Hydration complete, checking session...');

    const checkSession = async () => {
      try {
        console.log('=== Fetching Session from _layout.tsx ===');

        const sessionResult = await withRetry(
          () => supabase.auth.getSession(),
          {
            maxRetries: 2,
            timeoutMs: 10000,
            retryDelayMs: 2000,
            onRetry: (attempt) => {
              console.log(`Session fetch retry ${attempt}/2`);
            },
          }
        ).catch((error) => {
          console.error('=== Session fetch failed after all retries ===');
          Alert.alert(
            'اتصال غير مستقر',
            'حدثت مشكلة في الاتصال بالخادم. قد تكون بعض الميزات محدودة.',
            [
              {
                text: 'إعادة المحاولة',
                onPress: () => checkSession(),
              },
              {
                text: 'المتابعة',
                style: 'cancel',
              },
            ]
          );
          throw error;
        });

        const { data: { session }, error } = sessionResult;

        console.log('Session fetched successfully:', !!session);
        console.log('Session user:', session?.user?.id || 'No user');

        if (error) {
          console.error('Session error:', error.message);
        }

        if (session?.user) {
          console.log('=== Fetching Profile Data (Initial) ===');

          // Set flag to prevent concurrent fetches
          isFetchingProfile = true;

          try {
            const profileResult = await withRetry(
              async () => {
                const result = await supabase
                  .from("profiles")
                  .update({
                    app_version: Constants.expoConfig?.version,
                  })
                  .select("*")
                  .eq("id", session.user.id)
                  .single();
                return result;
              },
              {
                maxRetries: 2,
                timeoutMs: 10000,
                retryDelayMs: 2000,
                onRetry: (attempt) => {
                  console.log(`Profile fetch retry ${attempt}/2`);
                },
              }
            );

            const { data: profileData, error: profileError } = profileResult;

            console.log('Profile fetch complete');
            console.log('Profile error:', profileError?.message || 'None');
            console.log('Profile data exists:', !!profileData);

            if (!profileError && profileData) {
              console.log('=== Setting User State ===');
              setUser(session.user);
              setProfile(profileData);
              setIsTester(profileData.is_tester);
              setIsVerified(true);
              setIsCompleteProfile(profileData.username !== null);
              console.log('User state set successfully');
            }
          } finally {
            isFetchingProfile = false;
          }
        } else {
          console.log('No session found - user not logged in');
          setUser(null);
        }

        // Mark initial check as complete
        isInitialCheckComplete = true;
      } catch (error) {
        console.error("=== Error checking session ===", error);
        setUser(null);
        isInitialCheckComplete = true;
      } finally {
        setSessionReady(true);
        console.log('=== Hiding Splash Screen ===');
        SplashScreen.hideAsync();
      }
    };

    checkSession();
  }, [
    _hasHydrated,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
    setSessionReady,
  ]);

  // Auth state change listener - handles user-initiated auth events
  useEffect(() => {
    if (!_hasHydrated) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('=== Auth State Change Event ===');
        console.log('Event:', event);

        if (event === 'INITIAL_SESSION') {
          console.log('Skipping INITIAL_SESSION (handled by main check)');
          return;
        }

        // Handle user-initiated sign in (not during startup)
        if (event === 'SIGNED_IN' && session?.user && isInitialCheckComplete) {
          // Skip if already fetching
          if (isFetchingProfile) {
            console.log('Profile fetch already in progress, skipping...');
            return;
          }

          isFetchingProfile = true;

          try {
            console.log('=== Fetching Profile on SIGNED_IN ===');

            const profileResult = await withRetry(
              async () => {
                const result = await supabase
                  .from("profiles")
                  .select("*")
                  .eq("id", session.user.id)
                  .single();
                return result;
              },
              {
                maxRetries: 2,
                timeoutMs: 10000,
                retryDelayMs: 1500,
              }
            );

            const { data: profileData, error: profileError } = profileResult;

            if (!profileError && profileData) {
              console.log('✓ Profile loaded on SIGNED_IN');
              setUser(session.user);
              setProfile(profileData);
              setIsTester(profileData.is_tester);
              setIsVerified(true);
              setIsCompleteProfile(profileData.username !== null);
            } else {
              console.error('Profile error on SIGNED_IN:', profileError);
            }
          } catch (error) {
            console.error('✗ Failed to fetch profile on SIGNED_IN:', error);
            Alert.alert(
              'خطأ في تسجيل الدخول',
              'تم تسجيل الدخول بنجاح ولكن حدثت مشكلة في تحميل بياناتك.',
              [{ text: 'حسناً' }]
            );
          } finally {
            isFetchingProfile = false;
          }
        } else if (event === 'SIGNED_OUT') {
          console.log('User signed out, clearing state');
          setUser(null);
          setProfile(null);
          setIsVerified(false);
          setIsCompleteProfile(false);
          isInitialCheckComplete = false;
          isFetchingProfile = false;
        } else if (event === 'TOKEN_REFRESHED') {
          console.log('✓ Token refreshed successfully');
        } else if (event === 'USER_UPDATED') {
          console.log('User updated');
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [_hasHydrated, setUser, setProfile, setIsVerified, setIsCompleteProfile, setIsTester]);

  const themeVars = vars(createCSSVariables());
  const colors = getThemeColors();
  const statusBarStyle: "light" | "dark" =
    colors.text.primary.toLowerCase() === "#ffffff" ? "light" : "dark";

  if (!fontsLoaded) {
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
            <WinterThemeProvider>
              <View style={themeVars} className="flex-1">
                <Stack
                  screenOptions={{
                    headerShown: false,
                    gestureEnabled: false,
                    contentStyle: {
                      backgroundColor: getThemeColors().background.primary,
                    },
                    animationMatchesGesture: true,
                    animation: "slide_from_left",
                  }}
                >
                  <Stack.Screen name="stacks/auth-stack/index" />
                  <Stack.Screen name="stacks/main-stack/index" />
                </Stack>
              </View>
            </WinterThemeProvider>
          </NotifyProvider>
        </SafeAreaProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
