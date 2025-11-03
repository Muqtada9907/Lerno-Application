import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Animated, {
    Easing,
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
  const { setIsGuest, setIsTester } = useStore();

  const continueAsGuest = () => {
    setIsGuest(true);
    setIsTester(true);
    router.replace("/stacks/guests-stack");
  };

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-primary-800">
      <View className="flex-1 w-full items-center gap-md justify-center relative">
        <Logo
          color={getThemeColors().white}
          props={{ style: { zIndex: 10 } }}
        />
        <CText className="text-white text-2xl font-fsalbert-bold mb-6 z-10">ليرنو</CText>
        <View
          className="absolute top-0 left-0 right-0 bottom-0 flex-row gap-sm mx-sm overflow-hidden"
          pointerEvents="none"
        >
          <View className="flex-1 overflow-hidden">
            <InfiniteColumn
              speedMs={20000}
              blocks={useMemo(
                () => [
                  <Image
                    key="c1b1"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2350.PNG",
                    }}
                  />,
                  <Image
                    key="c1b2"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/2025-10-02%2016.05.51.jpg",
                    }}
                  />,
                  <Image
                    key="c1b3"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/2025-10-02%2016.05.44.jpg",
                    }}
                  />,
                  <Image
                    key="c1b4"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2353.PNG",
                    }}
                  />,
                  <Image
                    key="c1b5"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2351.PNG",
                    }}
                  />,
                ],
                []
              )}
            />
          </View>

          <View className="flex-1 overflow-hidden">
            <InfiniteColumn
              speedMs={24000}
              reverse
              blocks={useMemo(
                () => [
                  <Image
                    key="c2b1"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2350.PNG",
                    }}
                  />,
                  <Image
                    key="c2b2"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/2025-10-02%2016.05.39.jpg",
                    }}
                  />,
                  <Image
                    key="c2b3"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/2025-10-02%2016.04.35.jpg",
                    }}
                  />,
                  <Image
                    key="c2b4"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2352.PNG",
                    }}
                  />,
                  <Image
                    key="c2b5"
                    style={{ width: "100%", aspectRatio: 9/16, borderRadius: 8 }}
                    source={{
                      uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2351.PNG",
                    }}
                  />,
                ],
                []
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
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("SignUp");
            }}
            color={getThemeColors().secondary}
            contentColor={getThemeColors().primary[800]}
          />
          <Button
            title="تسجيل الدخول"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("Login");
            }}
            color={getThemeColors().secondary}
            variant="outlined"
            contentColor={getThemeColors().white}
          />
          <Button
            title="تسجيل الدخول كضيف"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              continueAsGuest();
            }}
            variant="text"
            contentColor={getThemeColors().white}
          />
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
