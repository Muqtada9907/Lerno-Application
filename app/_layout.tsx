import { supabase } from "@/hooks/supabase";
import { withRetry } from "@/hooks/supabaseWithRetry";
import { useStore } from "@/hooks/useStore";
import { createCSSVariables, getThemeColors } from "@/theme";
import NetInfo from "@react-native-community/netinfo";
import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import { useFonts } from "expo-font";
import * as Linking from "expo-linking";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { vars } from "nativewind";
import { useCallback, useEffect } from "react";
import { Alert, I18nManager, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ErrorBoundary from "@/components/ErrorBoundary";
import { NotifyProvider } from "@/components/Notifys";
import WinterThemeProvider from "@/components/winterTheme";
import { useKeepAwakeForDownloads } from "@/hooks/functions/useKeepAwakeForDownloads";
import { offlineSessionManager } from "@/hooks/services/offlineSessionManager";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { OneSignal } from "react-native-onesignal";
import "../global.css";

let isInitialCheckComplete = false;
let isFetchingProfile = false;

// Inner component that uses connectivity hooks
function RootLayoutContent() {
  const router = useRouter();
  const {
    setDeviceId,
    deviceId,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
    setSessionReady,
    holdAuthListener,
  } = useStore();
  const _hasHydrated = useStore((state) => state._hasHydrated);
  useStore((state) => state.theme);
  useStore((state) => state.fontSizePreset);
  const oneSignal_id = OneSignal.User.getOnesignalId();

  // Keep device awake while videos are downloading
  useKeepAwakeForDownloads();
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

  // Manage Supabase auto-refresh based on connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      // Handle null values - if null, assume online (NetInfo still checking)
      const isOnline = !!(state.isConnected && (state.isInternetReachable ?? true));
      
      if (!isOnline) {
        // Stop auto-refresh when offline to prevent session invalidation
        supabase.auth.stopAutoRefresh();
        console.log("🛑 Stopped Supabase auto-refresh (offline)");
      } else {
        // Resume auto-refresh when back online
        supabase.auth.startAutoRefresh();
        console.log("▶️ Resumed Supabase auto-refresh (online)");
      }
    });

    return () => unsubscribe();
  }, []);

  // Handle deep links for OAuth callbacks
  const handleDeepLink = useCallback(async (url: string) => {
    try {
      // Check if this is an OAuth callback (tokens or code)
      const hasTokens =
        url.includes("access_token") || url.includes("refresh_token");
      const hasCode = url.includes("code=");

      if (hasTokens || hasCode) {
        console.log("🔑 Processing OAuth callback from deep link");
        console.log("📋 URL:", url.substring(0, 200));

        // If URL contains tokens, extract and set them directly
        if (hasTokens) {
          // Extract tokens from URL
          let accessToken: string | null = null;
          let refreshToken: string | null = null;

          try {
            const urlObj = new URL(url);
            if (urlObj.hash) {
              const hashParams = new URLSearchParams(urlObj.hash.substring(1));
              accessToken = hashParams.get("access_token");
              refreshToken = hashParams.get("refresh_token");
            }
            if (!accessToken && urlObj.searchParams) {
              accessToken = urlObj.searchParams.get("access_token");
              refreshToken = urlObj.searchParams.get("refresh_token");
            }
          } catch (e) {
            // Manual parsing for custom scheme URLs
            const hashMatch = url.match(/#access_token=([^&]+)/);
            const refreshMatch = url.match(/refresh_token=([^&]+)/);
            if (hashMatch) accessToken = decodeURIComponent(hashMatch[1]);
            if (refreshMatch)
              refreshToken = decodeURIComponent(refreshMatch[1]);
          }

          if (accessToken && refreshToken) {
            console.log("🔑 Setting session from deep link tokens");
            const { error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

            if (sessionError) {
              console.error(
                "❌ Error setting session from deep link:",
                sessionError
              );
            } else {
              console.log("✅ Session set from deep link");
              // Ensure auto-refresh is started after setting session manually
              try {
                await supabase.auth.startAutoRefresh();
                console.log("✅ Auto-refresh started for deep link session");
              } catch (refreshError) {
                console.warn("⚠️ Could not start auto-refresh:", refreshError);
              }
            }
          }
        } else if (hasCode) {
          // If URL contains a code, Supabase should process it automatically
          // with detectSessionInUrl: true, but let's wait and check
          console.log("🔑 Found authorization code in deep link");
          console.log(
            "📋 Supabase should process this automatically with detectSessionInUrl"
          );

          // Wait a bit for Supabase to process the code
          for (let i = 0; i < 5; i++) {
            await new Promise((resolve) => setTimeout(resolve, 500));
            const {
              data: { session },
            } = await supabase.auth.getSession();
            if (session) {
              console.log("✅ Session established from code!");
              break;
            }
          }
        }
      }
    } catch (error) {
      console.error("❌ Error handling deep link:", error);
    }
  }, []);

  useEffect(() => {
    if (!_hasHydrated) return;

    // Handle initial URL if app was opened via deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log("🔗 App opened with URL:", url);
        handleDeepLink(url);
      }
    });

    // Listen for deep links while app is running
    const subscription = Linking.addEventListener("url", (event) => {
      console.log("🔗 Deep link received:", event.url);
      handleDeepLink(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, [_hasHydrated, handleDeepLink]);

  useEffect(() => {
    if (!_hasHydrated) return;

    const deviceRandomId = Crypto.randomUUID();
    if (!deviceId) {
      setDeviceId(deviceRandomId);
    }
  }, [_hasHydrated, deviceId, setDeviceId]);

  useEffect(() => {
    console.log("=== _layout.tsx Session Check Effect ===");
    console.log("_hasHydrated:", _hasHydrated);

    if (!_hasHydrated) {
      console.log("Waiting for hydration to complete...");
      return;
    }

    if (isInitialCheckComplete) {
      setSessionReady(true);
      console.log("Initial check already complete, skipping...");
      SplashScreen.hideAsync();
      return;
    }

    console.log("Hydration complete, checking session...");

    const checkSession = async () => {
      try {
        console.log("=== Offline-Resilient Session Check ===");

        // Use offline session manager instead of direct Supabase call
        const { session, fromCache, error } = await offlineSessionManager.getSession();

        if (fromCache) {
          console.log("📦 Using cached session (offline or Supabase unavailable)");
        } else {
          console.log("🌐 Using fresh session from Supabase");
        }

        if (session?.user) {
          console.log("=== Setting User State ===");
          console.log("User ID:", session.user.id);
          console.log("From cache:", fromCache);

          setUser(session.user);

          // Try to get profile from cache or Zustand store
          const store = useStore.getState();
          const cachedProfile = store.profile;

          if (cachedProfile && cachedProfile.id === session.user.id) {
            console.log("✅ Using cached profile from Zustand");
            setProfile(cachedProfile);
            setIsTester(cachedProfile.is_tester || false);
            setIsVerified(true);
            setIsCompleteProfile(cachedProfile.username !== null);
          } else if (fromCache && (offlineSessionManager as any).sessionCache?.profile) {
            // Use profile from session cache if available
            const profile = (offlineSessionManager as any).sessionCache.profile;
            console.log("✅ Using profile from session cache");
            setProfile(profile);
            setIsTester(profile.is_tester || false);
            setIsVerified(true);
            setIsCompleteProfile(profile.username !== null);
          } else {
            // Try to fetch profile if online
            const isOnline = await offlineSessionManager.isDeviceOnline();
            if (isOnline) {
              console.log("🌐 Fetching profile from Supabase (online)");
              try {
                const { data: profile, error: profileError } = await supabase
                  .from("profiles")
                  .select("*")
                  .eq("id", session.user.id)
                  .single();

              if (!profileError && profile) {
                console.log("✅ Profile fetched successfully");
                setProfile(profile);
                setIsTester(profile.is_tester || false);
                setIsVerified(true);
                setIsCompleteProfile(profile.username !== null);
                
                // Cache the profile
                await offlineSessionManager.updateCachedProfile(profile);
              }
            } catch {
              console.warn("⚠️ Could not fetch profile, user will need to complete profile when online");
            }
            }
          }
        } else {
          console.log("❌ No session found from offlineSessionManager");
          console.log("Error:", error || "None");
          
          // Before clearing user state, check Zustand cache as fallback
          const store = useStore.getState();
          const cachedUser = store.user;
          const cachedProfile = store.profile;

          if (cachedUser && cachedProfile) {
            console.log("⚠️ No session but found cached user in Zustand - using cached data");
            setUser(cachedUser);
            setProfile(cachedProfile);
            setIsTester(cachedProfile.is_tester || false);
            setIsVerified(true);
            setIsCompleteProfile(cachedProfile.username !== null);
            
            // Try to cache this session for future offline use
            offlineSessionManager.cacheSession(cachedUser, cachedProfile).catch(() => {
              // Silent fail - caching is best effort
            });
          } else {
            console.log("❌ No session and no cached user - user not logged in");
            setUser(null);
            setProfile(null);
          }
        }

        isInitialCheckComplete = true;
      } catch (error) {
        console.error("=== Error checking session ===", error);
        
        // Don't clear user state on error - use Zustand cache as final fallback
        const store = useStore.getState();
        const cachedUser = store.user;
        const cachedProfile = store.profile;

        if (cachedUser && cachedProfile) {
          console.log("⚠️ Session check failed, using Zustand cache");
          setUser(cachedUser);
          setProfile(cachedProfile);
          setIsTester(cachedProfile.is_tester || false);
          setIsVerified(true);
          setIsCompleteProfile(cachedProfile.username !== null);
        }

        isInitialCheckComplete = true;
      } finally {
        setSessionReady(true);
        console.log("=== Hiding Splash Screen ===");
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
    deviceId,
  ]);

  // Auth state change listener - handles user-initiated auth events
  useEffect(() => {
    if (!_hasHydrated) return;
    if (holdAuthListener) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      console.log("=== Auth State Change Event ===");
      console.log("Event:", event);

      if (event === "INITIAL_SESSION") {
        console.log("Skipping INITIAL_SESSION (handled by main check)");
        return;
      }

      // CRITICAL: Ignore SIGNED_OUT during offline mode or if we have cached user
      if (event === "SIGNED_OUT") {
        const isOnline = await offlineSessionManager.isDeviceOnline();
        const store = useStore.getState();
        const cachedUser = store.user;

        if (!isOnline && cachedUser) {
          console.log("🛑 SIGNED_OUT ignored (offline mode with cached user)");
          return;
        }

        if (cachedUser) {
          console.log("🛑 SIGNED_OUT ignored (cached user exists - possible crash recovery)");
          return;
        }

        console.log("👋 User signed out, clearing state");
        setUser(null);
        setProfile(null);
        setIsVerified(false);
        setIsCompleteProfile(false);
        isInitialCheckComplete = false;
        isFetchingProfile = false;
        
        // Clear session cache
        await offlineSessionManager.clearCache();
        return;
      }

      // Handle SIGNED_IN event
      if (event === "SIGNED_IN" && session?.user && isInitialCheckComplete) {
        // Skip if already fetching
        if (isFetchingProfile) {
          console.log("Profile fetch already in progress, skipping...");
          return;
        }

        isFetchingProfile = true;

        try {
          console.log("=== User Signed In ===");
          
          // Cache the session immediately
          await offlineSessionManager.cacheSession(session.user, null);

          // Check if online before fetching profile
          const isOnline = await offlineSessionManager.isDeviceOnline();

          if (!isOnline) {
            console.log("📴 Offline sign-in detected");
            
            // Use cached profile if available
            const store = useStore.getState();
            const cachedProfile = store.profile;

            if (cachedProfile && cachedProfile.id === session.user.id) {
              console.log("✅ Using cached profile for offline sign-in");
              setUser(session.user);
              setProfile(cachedProfile);
              setIsTester(cachedProfile.is_tester || false);
              setIsVerified(true);
              setIsCompleteProfile(cachedProfile.username !== null);
              
              requestAnimationFrame(() => {
                router.replace("/stacks/main-stack");
              });
            } else {
              console.log("⚠️ No cached profile - user will complete profile when online");
              setUser(session.user);
              setIsVerified(true);
              setIsCompleteProfile(false);
              
              requestAnimationFrame(() => {
                router.replace("/stacks/main-stack");
              });
            }
            
            isFetchingProfile = false;
            return;
          }

          // Online: Fetch profile from database
          console.log("=== Fetching Profile on SIGNED_IN ===");
          console.log("User ID:", session.user.id);
          console.log("Device ID:", deviceId);

          // Check device authentication first with timeout
          console.log("🔐 Starting device auth check...");

          // For OAuth users, allow login even if profile fetch fails (network issues)
          const isOAuthUser =
            session.user.app_metadata?.provider === "google" ||
            session.user.identities?.some(
              (id: any) => id.provider === "google"
            );

          if (isOAuthUser) {
            console.log(
              "🔍 OAuth user detected - attempting profile fetch with short timeout..."
            );

            // Try to fetch profile with a very short timeout
            try {
              const quickProfileResult = await Promise.race([
                supabase
                  .from("profiles")
                  .select("*")
                  .eq("id", session.user.id)
                  .single(),
                new Promise<{ data: null; error: { message: string } }>(
                  (resolve) => {
                    setTimeout(() => {
                      resolve({ data: null, error: { message: "Timeout" } });
                    }, 2000); // 2 second timeout - fail fast
                  }
                ),
              ]);

              const { data: quickProfile, error: quickError } =
                quickProfileResult as any;

              if (!quickError && quickProfile) {
                console.log("✅ Profile fetched successfully for OAuth user");

                // Double-check device auth directly in listener as fallback
                if (deviceId) {
                  const currentTime = new Date();
                  const cooldownValue = quickProfile.cooldown;
                  const isSameDevice = quickProfile.device_id === deviceId;

                  // Check if cooldown is active
                  let cooldownActive = false;
                  if (cooldownValue !== null && cooldownValue !== undefined) {
                    const cooldownDate = new Date(cooldownValue);
                    if (
                      !Number.isNaN(cooldownDate.getTime()) &&
                      cooldownDate > currentTime
                    ) {
                      cooldownActive = true;
                    }
                  }

                  // Check cooldown: if active AND different device, reject
                  if (cooldownActive && !isSameDevice) {
                    console.log(
                      "❌ Cooldown active and different device in listener, signing out"
                    );
                    isFetchingProfile = false;
                    await supabase.auth.signOut();
                    return;
                  }

                  // Check device_id: if no cooldown was set AND different device, reject
                  // If cooldown expired, allow login (will update device_id)
                  if (
                    !cooldownActive &&
                    cooldownValue === null &&
                    quickProfile.device_id !== null &&
                    quickProfile.device_id !== undefined &&
                    quickProfile.device_id !== deviceId
                  ) {
                    console.log(
                      "❌ Different device detected (no cooldown) in listener, signing out"
                    );
                    isFetchingProfile = false;
                    await supabase.auth.signOut();
                    return;
                  }

                  // If cooldown expired, allow login
                  if (
                    cooldownActive === false &&
                    cooldownValue !== null &&
                    !isSameDevice
                  ) {
                    console.log(
                      "✅ Cooldown expired in listener, allowing login from different device"
                    );
                  }
                }

                // Check if profile is complete (has username, phone, and avatar_url)
                const isProfileComplete =
                  quickProfile.username !== null &&
                  quickProfile.username !== "" &&
                  (session.user.user_metadata?.phone || quickProfile.phone) &&
                  quickProfile.avatar_url !== null &&
                  quickProfile.avatar_url !== "";

                // Profile found - set user state and allow login
                // Set all state first, then trigger navigation
                setUser(session.user);
                setProfile(quickProfile);
                setIsTester(quickProfile.is_tester || false);
                setIsVerified(true);
                setIsCompleteProfile(isProfileComplete);
                
                // Cache the profile for offline use
                await offlineSessionManager.updateCachedProfile(quickProfile);
                
                isFetchingProfile = false;

                console.log(
                  "✅ OAuth user logged in - state set, triggering navigation"
                );

                // Use requestAnimationFrame to ensure state is propagated before navigation
                requestAnimationFrame(() => {
                  router.replace("/stacks/main-stack");
                });

                // If profile is incomplete, user will be shown Welcome page automatically
                if (!isProfileComplete) {
                  console.log(
                    "⚠️ Profile is incomplete - user will be shown Welcome page"
                  );
                } else {
                  console.log(
                    "✅ Profile is complete - user will go to main tabs"
                  );
                }
                return;
              } else {
                // Profile fetch failed - allow login anyway with minimal profile
                console.log(
                  "⚠️ Profile fetch failed for OAuth user, allowing login with minimal profile"
                );
                console.log(
                  "⚠️ User will need to complete profile setup in Welcome page"
                );

                // Create minimal profile object from user metadata
                // Set required fields to null/empty so Welcome page is shown
                const minimalProfile = {
                  id: session.user.id,
                  email: session.user.email,
                  username: null, // Required for Welcome page
                  phone: null, // Required for Welcome page
                  avatar_url: null, // Required for Welcome page
                  device_id: deviceId,
                  cooldown: null,
                  is_tester: false,
                  app_version: Constants.expoConfig?.version || "unknown",
                  oneSignal_id: oneSignal_id,
                };

                setUser(session.user); // This will set phone from user metadata (or empty string)
                setProfile(minimalProfile);
                setIsTester(false);
                setIsVerified(true);
                setIsCompleteProfile(false); // Will need to complete profile
                isFetchingProfile = false;

                console.log(
                  "✅ OAuth user logged in - state set, triggering navigation to Welcome page"
                );
                // Use requestAnimationFrame to ensure state is propagated before navigation
                requestAnimationFrame(() => {
                  router.replace("/stacks/main-stack");
                });
                return;
              }
            } catch (quickError) {
              console.error(
                "❌ Profile fetch exception for OAuth user:",
                quickError
              );
              // Even on exception, allow login with minimal profile
              console.log("⚠️ Allowing login despite profile fetch exception");
              console.log(
                "⚠️ User will be shown Welcome page to complete profile setup"
              );

              // Create minimal profile with all required fields set to null/empty
              const minimalProfile = {
                id: session.user.id,
                email: session.user.email,
                username: null, // Required for Welcome page
                phone: null, // Required for Welcome page
                avatar_url: null, // Required for Welcome page
                device_id: deviceId,
                cooldown: null,
                is_tester: false,
                app_version: Constants.expoConfig?.version || "unknown",
                oneSignal_id: oneSignal_id,
              };

              setUser(session.user); // This will set phone from user metadata (or empty string)
              setProfile(minimalProfile);
              setIsTester(false);
              setIsVerified(true);
              setIsCompleteProfile(false);
              isFetchingProfile = false;

              console.log(
                "✅ OAuth user logged in - state set, triggering navigation to Welcome page"
              );
              // Use requestAnimationFrame to ensure state is propagated before navigation
              requestAnimationFrame(() => {
                router.replace("/stacks/main-stack");
              });
              return;
            }
          }

          // For non-OAuth users, proceed with full device auth check
          // Wrap device auth check in a timeout
          const timeoutPromise = new Promise<{
            success: false;
            shouldSignOut: true;
            error: string;
          }>((resolve) => {
            setTimeout(() => {
              console.error("⏱️ Device auth check timed out after 8 seconds");
              resolve({
                success: false,
                shouldSignOut: true,
                error: "انتهت مهلة التحقق من الجهاز. يرجى المحاولة مرة أخرى.",
              });
            }, 8000); // 8 second timeout
          });

          const deviceAuthResult = await Promise.race([timeoutPromise]);

          console.log(
            "🔐 Device auth result:",
            deviceAuthResult.success ? "SUCCESS" : "FAILED"
          );
          console.log(
            "🔐 Device auth error:",
            deviceAuthResult.error || "None"
          );

          if (!deviceAuthResult.success) {
            console.log("❌ Device auth check failed:", deviceAuthResult.error);

            // Sign out the user if device auth failed and we should sign out
            if (deviceAuthResult.shouldSignOut) {
              console.log("🚪 Signing out user due to device auth failure");
              await supabase.auth.signOut();
            }

            Alert.alert(
              "تسجيل الدخول غير مسموح",
              deviceAuthResult.error || "لا يمكنك تسجيل الدخول من هذا الجهاز",
              [{ text: "حسناً" }]
            );

            isFetchingProfile = false;
            return;
          }

          // Device auth passed - use the updated profile
          // Fallback: fetch profile if not provided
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

          const { data: fetchedProfile, error: profileError } = profileResult;

          if (!profileError && fetchedProfile) {
            console.log(
              "✓ Profile loaded on SIGNED_IN (fallback) - triggering navigation"
            );
            setUser(session.user);
            setProfile(fetchedProfile);
            setIsTester(fetchedProfile.is_tester);
            setIsVerified(true);
            setIsCompleteProfile(fetchedProfile.username !== null);
            
            // Cache the profile for offline use
            await offlineSessionManager.updateCachedProfile(fetchedProfile);
            
            // Use requestAnimationFrame to ensure state is propagated before navigation
            requestAnimationFrame(() => {
              router.replace("/stacks/main-stack");
            });
          } else {
            console.error("Profile error on SIGNED_IN:", profileError);
          }
        } catch (error) {
          console.error("✗ Failed to fetch profile on SIGNED_IN:", error);
          Alert.alert(
            "خطأ في تسجيل الدخول",
            "تم تسجيل الدخول بنجاح ولكن حدثت مشكلة في تحميل بياناتك.",
            [{ text: "حسناً" }]
          );
        } finally {
          isFetchingProfile = false;
        }
      } else if (event === "TOKEN_REFRESHED") {
        console.log("✅ Token refreshed successfully");
        
        // Cache the refreshed session
        const { data: { session: refreshedSession } } = await supabase.auth.getSession();
        if (refreshedSession?.user) {
          await offlineSessionManager.cacheSession(refreshedSession.user, null);
        }
      } else if (event === "USER_UPDATED") {
        console.log("User updated");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [
    oneSignal_id,
    _hasHydrated,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
    deviceId,
    holdAuthListener,
    router,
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
      <BottomSheetModalProvider>
        <SafeAreaProvider>
          <StatusBar
            style={statusBarStyle}
            backgroundColor={colors.background.primary}
          />
          <NotifyProvider>
            <WinterThemeProvider>
              <View style={themeVars} className="flex-1">
                <ErrorBoundary onGoBack={() => router.back()}>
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
                  />
                </ErrorBoundary>
              </View>
            </WinterThemeProvider>
          </NotifyProvider>
        </SafeAreaProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return <RootLayoutContent />;
}
