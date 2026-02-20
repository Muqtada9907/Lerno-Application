import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import NetInfo from "@react-native-community/netinfo";
import Constants from "expo-constants";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Platform, View } from "react-native";
import { LogLevel, OneSignal } from "react-native-onesignal";

const DEFAULT_STORE_URLS = {
  android:
    "https://play.google.com/store/apps/details?id=com.anonymous.lerno.academy",
  ios: "https://apps.apple.com/iq/app/%D9%85%D9%86%D8%B5%D8%A9-%D9%84%D9%8A%D8%B1%D9%86%D9%88-%D8%A7%D9%84%D8%AA%D8%B9%D9%84%D9%8A%D9%85%D9%8A%D8%A9/id6754507454?l=ar",
};

interface UpdateInfo {
  new_version: string;
  new_features?: string;
  forced?: boolean;
  iOS_url?: string;
  android_url?: string;
}

export default function Index() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const isVerified = useStore((state) => state.isVerified);
  const hasHydrated = useStore((state) => state._hasHydrated);
  const isSessionReady = useStore((state) => state.isSessionReady);
  const lastRouteRef = useRef<string | null>(null);

  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [dismissedThisSession, setDismissedThisSession] = useState(false);
  const [updateCheckComplete, setUpdateCheckComplete] = useState(false);

  const currentVersion = Constants.expoConfig?.version || "1.0.0";

  useEffect(() => {
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);
    OneSignal.initialize("749469f4-58bc-48ed-8c8f-0146993acab6");
    OneSignal.Notifications.requestPermission(false);
  }, []);

  const routeHref = useMemo(() => {
    if (user && isVerified) return "/stacks/main-stack";
    return "/stacks/auth-stack";
  }, [user, isVerified]);

  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        // Check network connectivity first
        const netInfoState = await NetInfo.fetch();
        const isConnected = netInfoState.isConnected;
        // Handle null values - if null, assume online (NetInfo still checking)
        const isInternetReachable = netInfoState.isInternetReachable ?? true;

        // If device has no internet or WiFi but internet is not reachable, skip update check
        if (!isConnected || (netInfoState.type === "wifi" && !isInternetReachable)) {
          console.log("Device is offline - skipping update check");
          setUpdateCheckComplete(true);
          return;
        }

        const { data, error } = await supabase
          .from("updates")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error("Error fetching updates:", error.message);
          setUpdateCheckComplete(true);
          return;
        }

        if (!data) {
          setUpdateCheckComplete(true);
          return;
        }

        if (data.new_version !== currentVersion) {
          setUpdateInfo(data);
          if (data.forced || !dismissedThisSession) {
            setShowUpdateModal(true);
          }
        }

        setUpdateCheckComplete(true);
      } catch (error) {
        console.error("Error checking for updates:", error);
        setUpdateCheckComplete(true);
      }
    };

    if (hasHydrated) {
      checkForUpdates();
    }
  }, [hasHydrated, currentVersion, dismissedThisSession]);

  useEffect(() => {
    if (!hasHydrated || !isSessionReady || !updateCheckComplete) return;
    if (showUpdateModal && updateInfo?.forced) return;
    if (lastRouteRef.current === routeHref) return;
    lastRouteRef.current = routeHref;

    const timeout = setTimeout(() => {
      router.replace(routeHref as any);
    }, 0);
    return () => clearTimeout(timeout);
  }, [
    hasHydrated,
    isSessionReady,
    routeHref,
    router,
    showUpdateModal,
    updateInfo,
    updateCheckComplete,
  ]);

  const handleUpdate = () => {
    const storeUrl =
      Platform.OS === "ios"
        ? updateInfo?.iOS_url || DEFAULT_STORE_URLS.ios
        : updateInfo?.android_url || DEFAULT_STORE_URLS.android;
    Linking.openURL(storeUrl);
  };

  const handleRemindLater = () => {
    setDismissedThisSession(true);
    setShowUpdateModal(false);
  };

  const colors = getThemeColors();

  if (!hasHydrated || !isSessionReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.primary[800],
          gap: 24,
        }}
      >
        <Image
          source={require("@/assets/images/mini-lerno-logo.png")}
          style={{ width: 80, height: 80 }}
          contentFit="contain"
        />

        <CText
          style={{
            color: "#ffffff",
            fontSize: 28,
            fontFamily: "FSAlbertArabicBold",
          }}
        >
          ليرنو
        </CText>
        <ActivityIndicator size="small" color="#ffffff" />

        <CText
          style={{
            color: "rgba(255,255,255,0.5)",
            fontSize: 12,
            position: "absolute",
            bottom: 40,
          }}
        >
          v{currentVersion}
        </CText>
      </View>
    );
  }

  return (
    <Modal
      visible={showUpdateModal}
      transparent
      animationType="fade"
      onRequestClose={() => !updateInfo?.forced && handleRemindLater()}
    >
      <View className="flex-1 justify-center bg-primary-800">
        <View className="items-center justify-center flex-1">
          <Image
            source={require("@/assets/custom-icons/Confetti.gif")}
            style={{ width: 150, height: 150, marginHorizontal: "auto" }}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
          <CText className="text-white text-3xl text-center font-fsalbert-light">
            تحديث جديد متاح!
          </CText>
          <CText className="text-white text-lg text-center font-fsalbert-light">
            {updateInfo?.new_features}
          </CText>
        </View>
        <Button
          title="حدث الآن"
          color="white"
          contentColor={getThemeColors().primary[800]}
          onPress={handleUpdate}
          className="m-2xl"
        />
      </View>
    </Modal>
  );
}
