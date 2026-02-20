import { FaceBookIcon, GoogleIcon, InstagramIcon, Lerno, TelegramIcon } from "@/assets/custom-icons";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNetInfo } from "@react-native-community/netinfo";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, TouchableOpacity, View } from "react-native";
import { OneSignal } from "react-native-onesignal";
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type NavigationProp = {
  navigate: (screen: string, params?: any) => void;
};

export default function Auth({ navigation }: { navigation: NavigationProp }) {
  const router = useRouter();
  const {
    setWelcomeStep,
    setUser,
    profile,
    setProfile,
    setPhone,
    setIsVerified,
    setIsCompleteProfile,
    setHoldAuthListener,
    deviceId,
  } = useStore();
  const [loaded, setLoaded] = useState(false);
  const { notify } = useNotify();
  const [oneSignal_id, setOneSignal_id] = useState<string | null>(null);
  const [bunnyImages, setBunnyImages] = useState<string[]>([]);
  const netInfo = useNetInfo();

  useEffect(() => {
    console.log("netInfo", netInfo);
  }, [netInfo]);

  useEffect(() => {
    const listBunnyImages = async () => {
      try {
        const storageZoneName = "application-images";
        const apiKey = "37fe7a29-5f43-4a37-aeb09f8bf5da-bb39-4074";
        const bucketPath = "/";

        if (!storageZoneName || !apiKey) {
          console.log(
            "[Bunny] Missing BUNNY_STORAGE_ZONE_NAME or BUNNY_STORAGE_API_KEY in expo config."
          );
          return;
        }

        const url = `https://storage.bunnycdn.com/${storageZoneName}${bucketPath}`;

        const response = await fetch(url, {
          method: "GET",
          headers: {
            AccessKey: apiKey,
          },
        });

        if (!response.ok) {
          console.log("[Bunny] Failed to list images", {
            status: response.status,
            statusText: response.statusText,
          });
          return;
        }

        const data = await response.json();

        const baseCdnUrl = "https://auth-images.b-cdn.net";
        const imageUrls = (Array.isArray(data) ? data : [])
          .filter((item) => !item.IsDirectory)
          .map((item) => `${baseCdnUrl}/${encodeURIComponent(item.ObjectName)}`);

        console.log("[Bunny] Image URLs:", imageUrls);
        setBunnyImages(imageUrls);
      } catch (error) {
        console.log("[Bunny] Error listing images", error);
      }
    };

    listBunnyImages();
  }, []);

  useEffect(() => {
    const oneSignal_idAsync = async () => {
      const oneSignal_id = await OneSignal.User.getOnesignalId();
      console.log(oneSignal_id);
      setOneSignal_id(oneSignal_id);
    };
    oneSignal_idAsync();
  }, []);

  GoogleSignin.configure({
    webClientId:
      "505540665138-p4426pn39f6jrnde2c2cnsqjlrf5cn1q.apps.googleusercontent.com",
    iosClientId:
      "505540665138-e3ngknj66u18bgkv2difdavgg5o5cko0.apps.googleusercontent.com",
  });

  const handleGoogleSignIn = useCallback(async () => {
    try {
      setHoldAuthListener(true);
      await GoogleSignin.hasPlayServices();
      console.log("hasPlayServices");
      const response = await GoogleSignin.signIn();
      console.log("response", response);
      if (response?.data?.idToken) {
        console.log(
          "Successfully got idToken from Google, now sending to Supabase..."
        );
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: response.data.idToken,
        });
        if (error) {
          console.log("Google error", error);
        }
        if (data) {
          try {
            const { data: profileData, error: profileError } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", data?.user?.id)
              .single();
            if (profileError) {
              console.log("Profile error", profileError);
            }
            const pass = async () => {
              const { data: updatedProfile, error: updateError } =
                await supabase
                  .from("profiles")
                  .update({
                    device_id: deviceId,
                    cooldown: null,
                    app_version: Constants.expoConfig?.version || "unknown",
                    oneSignal_id: oneSignal_id,
                  })
                  .eq("id", data?.user?.id)
                  .select("*")
                  .single();
              if (updateError) {
                console.log("Update error", updateError);
              }
              setUser(data.user);
              setProfile(updatedProfile);
              setPhone(updatedProfile.phone);
              setIsVerified(updatedProfile.verified);
              setIsCompleteProfile(updatedProfile.is_complete);
              setWelcomeStep(0);
              router.replace("/stacks/main-stack");
              return;
            };
            if (profileData) {
              // Reject if no device ID
              if (profileData.device_id === null) {
                notify({
                  id: Date.now(),
                  title: "لا يمكنك تسجيل الدخول من هذا الجهاز حالياً",
                  type: "warning",
                });
                const { error: updateError } = await supabase.auth.signOut();
                if (updateError) {
                  console.log("Sign out error", updateError);
                }
                console.log("login failed device id is null");
                return;
              }

              // Pass if same device
              if (profileData.device_id === deviceId) {
                await pass();
                console.log("login successful device id is the same");
                return;
              }

              // Different device - check cooldown
              if (
                profileData.cooldown === null ||
                profileData.cooldown > new Date()
              ) {
                notify({
                  id: Date.now(),
                  title: "لا يمكنك تسجيل الدخول من هذا الجهاز حالياً",
                  type: "warning",
                });
                const { error: updateError } = await supabase.auth.signOut();
                if (updateError) {
                  console.log("Sign out error", updateError);
                }
                console.log(
                  "login failed cooldown is not null or still active"
                );
                return;
              } else {
                await pass();
                console.log("login successful cooldown is null or expired");
              }
            }
          } catch (error: any) {
            console.log("Profile error", error);
          }
        }
      }
    } catch (error: any) {
      console.log("Google error", error);
    } finally {
      setHoldAuthListener(false);
    }
  }, [oneSignal_id, deviceId, setHoldAuthListener, setUser, setProfile, setPhone, setIsVerified, setIsCompleteProfile, setWelcomeStep, router, notify]);

  const handleAuthAction = useCallback(
    async (target: "SignUp" | "Login" | "none") => {

      if (!netInfo.isInternetReachable && profile?.id) {
        router.replace("/stacks/main-stack");
        return;
      }

      if (target !== "none") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        router.replace("/stacks/main-stack");
        return;
      }

      if (target === "none") {
        return;
      }
      navigation.navigate(target);
    },
    [navigation, router, profile?.id]
  );

  useEffect(() => {
    setLoaded(false);
    const timeout = setTimeout(async () => {
      await handleAuthAction("none");
      setLoaded(true);
    }, 2000);
    return () => clearTimeout(timeout);
  }, [handleAuthAction]);

  const bunnyMiddleIndex = Math.ceil(bunnyImages.length / 2);

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-primary-800">
      {!loaded && (
        <Animated.View
          exiting={FadeOut.duration(1000).delay(1000)}
          className="absolute top-0 left-0 right-0 bottom-0 bg-primary-800 z-50 items-center justify-center"
        >
          <Lerno color={getThemeColors().white} size={200} />
        </Animated.View>
      )}
      <View className="flex-1 w-full items-center gap-md justify-center relative">
        <Lerno
          color={getThemeColors().white}
          props={{ style: { zIndex: 10 } }}
          size={200}
        />
        <CText className="text-white text-4xl font-fsalbert-bold mb-6 z-10">
          لــــــــيـــــــرنو
        </CText>
        <View
          className="absolute top-0 left-0 right-0 bottom-0 flex-row gap-sm mx-sm overflow-hidden"
          pointerEvents="none"
        >
          <View className="flex-1 overflow-hidden">
            <InfiniteColumn
              speedMs={20000}
              blocks={useMemo(
                () =>
                  bunnyImages
                    .slice(0, bunnyMiddleIndex)
                    .map((url, index) => (
                      <Image
                        key={`c1-${index}`}
                        style={{
                          width: "100%",
                          aspectRatio: 9 / 16,
                          borderRadius: 8,
                        }}
                        source={{ uri: url }}
                      />
                    )),
                [bunnyImages, bunnyMiddleIndex]
              )}
            />
          </View>

          <View className="flex-1 overflow-hidden">
            <InfiniteColumn
              speedMs={24000}
              reverse
              blocks={useMemo(
                () =>
                  bunnyImages
                    .slice(bunnyMiddleIndex)
                    .map((url, index) => (
                      <Image
                        key={`c2-${index}`}
                        style={{
                          width: "100%",
                          aspectRatio: 9 / 16,
                          borderRadius: 8,
                        }}
                        source={{ uri: url }}
                      />
                    )),
                [bunnyImages, bunnyMiddleIndex]
              )}
            />
          </View>
        </View>
        <LinearGradient
          colors={["transparent", getThemeColors().primary[800]]}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />
      </View>

      <View className="items-center justify-center">
        <View className="p-xl gap-sm max-w-[600px] w-full">
          <Button
            title="تسجيل حساب جديد"
            onPress={() => handleAuthAction("SignUp")}
            color={getThemeColors().secondary}
            contentColor={getThemeColors().primary[800]}
          />
          <Button
            title="تسجيل الدخول"
            onPress={() => handleAuthAction("Login")}
            color={getThemeColors().secondary}
            variant="outlined"
            contentColor={getThemeColors().white}
          />
          <Button
            title="تسجيل الدخول بجوجل"
            onPress={handleGoogleSignIn}
            color={getThemeColors().primary[950]}
            contentColor={getThemeColors().white}
            leftIcon={<GoogleIcon color={getThemeColors().white} size={24} />}
          />
          <View className="flex-row gap-sm items-center">
            <TouchableOpacity className="p-sm bg-white/10 rounded-lg" onPress={() => Linking.openURL("https://www.instagram.com/lerno.iq?")}>
              <InstagramIcon color={getThemeColors().white} size={24} />
            </TouchableOpacity>
            <TouchableOpacity className="p-sm bg-white/10 rounded-lg" onPress={() => Linking.openURL("https://www.facebook.com/share/1GcpsD2Uwm/?mibextid=wwXIfr")}>
              <FaceBookIcon color={getThemeColors().white} size={24} />
            </TouchableOpacity>
            <TouchableOpacity className="p-sm bg-white/10 rounded-lg" onPress={() => Linking.openURL("https://t.me/@Lerno_regs")}>
              <TelegramIcon color={getThemeColors().white} size={24} />
            </TouchableOpacity>
            <CText className="text-white text-right flex-1 text-sm font-fsalbert-bold">تابعنا على</CText>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

type InfiniteColumnProps = {
  blocks: React.ReactNode[];
  speedMs?: number;
  reverse?: boolean;
};

function InfiniteColumn({
  blocks,
  speedMs = 20000,
  reverse = false,
}: InfiniteColumnProps) {
  const [contentHeight, setContentHeight] = useState(0);
  const DEFAULT_HEIGHT = 600;
  const effectiveHeight = contentHeight || DEFAULT_HEIGHT;

  const translateY = useSharedValue(0);

  useEffect(() => {
    if (effectiveHeight <= 0) return;
    translateY.value = 0;
    const start = reverse ? -effectiveHeight : 0;
    const end = reverse ? 0 : -effectiveHeight;
    translateY.value = start;
    translateY.value = withRepeat(
      withTiming(end, {
        duration: speedMs,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveHeight, speedMs, reverse]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[{ width: "100%" }, animatedStyle]}>
      <View
        className="gap-sm mb-sm"
        onLayout={(e) =>
          setContentHeight(Math.round(e.nativeEvent.layout.height))
        }
      >
        {blocks}
      </View>
      <View className="gap-sm mb-sm">{blocks}</View>
    </Animated.View>
  );
}
