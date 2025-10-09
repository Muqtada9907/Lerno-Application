import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { createCSSVariables, getThemeColors } from "@/theme";
import * as Crypto from 'expo-crypto';
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { vars } from "nativewind";
import { useEffect } from "react";
import { I18nManager, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../global.css";

export default function RootLayout() {
  const { setDeviceId, deviceId, setUser, setProfile, setIsVerified, setIsCompleteProfile, setIsTester } = useStore();
  // Subscribe to theme so layout re-renders and picks updated colors
  useStore(state => state.theme);
  // Subscribe to font size preset so layout re-renders and updates CSS variables
  useStore(state => state.fontSizePreset);

  // Force LTR layout regardless of device locale
  useEffect(() => {
    try {
      I18nManager.allowRTL(false);
      I18nManager.forceRTL(false);
      I18nManager.swapLeftAndRightInRTL(false);
    } catch (error) {
      console.warn('Failed to enforce LTR direction:', error);
    }
  }, []);

  useEffect(() => {
    const deviceRandomId = Crypto.randomUUID();
    if (!deviceId) {
      setDeviceId(deviceRandomId);
    }

    // Check for existing Supabase session on app start
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          // If there's an active session, fetch profile data
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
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
        console.error('Error checking session:', error);
      }
    };

    checkSession();
  }, [deviceId, setDeviceId, setUser, setProfile, setIsVerified, setIsCompleteProfile]);
  const themeVars = vars(createCSSVariables());
  const colors = getThemeColors();
  const statusBarStyle: 'light' | 'dark' =
    colors.text.primary.toLowerCase() === '#ffffff' ? 'light' : 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar style={statusBarStyle} backgroundColor={colors.background.primary} />
      <View style={themeVars} className="flex-1">
      <Stack screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        contentStyle: {
          backgroundColor: getThemeColors().background.primary
        },
      }}>
        <Stack.Screen name="stacks/auth-stack/index" />
        <Stack.Screen name="stacks/main-stack/index" />
        <Stack.Screen name="stacks/guests-stack/index" />
      </Stack>
      </View>
    </SafeAreaProvider>
  );
}