import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import Steps from "@/components/Steps";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import {
  AlertTriangle,
  ArrowLeft,
  AtSignIcon,
  CheckCircle,
  Phone,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from "react-native";
import Animated, { Easing, Layout, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type NavigationProp = {
  navigate: (screen: string, params?: any) => void;
};

export default function CompleteProfile({
  navigation,
}: {
  navigation?: NavigationProp;
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const randomUsername = () =>
    `user${Math.floor(1000000 + Math.random() * 9000000)}`;
  const [username, setUsername] = useState<string>(randomUsername());
  const [usernameStatus, setUsernameStatus] = useState<string>("empty");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<string>("male");
  const [loading, setLoading] = useState(false);
  const { user, setProfile } = useStore();
  const { notify } = useNotify();

  // Animated sizes for gender avatars (avoid jump by tweening size)
  const maleProgress = useSharedValue(gender === "male" ? 1 : 0);
  const femaleProgress = useSharedValue(gender === "female" ? 1 : 0);

  const maleImageStyle = useAnimatedStyle(() => {
    const size = 100 + maleProgress.value * 50; // 100 -> 150
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
    };
  });

  const femaleImageStyle = useAnimatedStyle(() => {
    const size = 100 + femaleProgress.value * 50; // 100 -> 150
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
    };
  });

  // Update animations when gender changes
  useEffect(() => {
    maleProgress.value = withTiming(gender === "male" ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
    femaleProgress.value = withTiming(gender === "female" ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [gender, maleProgress, femaleProgress]);

  const AnimatedImage = Animated.createAnimatedComponent(Image);

  const handleGender = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .update({
          avatar_url:
            gender === "male"
              ? "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/MaleCharacter.png"
              : "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/femaleCharacter.png",
        })
        .eq("id", user?.id)
        .select("*")
        .single();
      if (error) {
        console.error("Error submitting gender", error);
        return;
      }
      if (data) {
        setProfile(data);
        setCurrentStep(1);
        return;
      }
    } catch (error) {
      console.error("Error submitting gender", error);
      return;
    } finally {
      setLoading(false);
    }
  };

  const checkUsername = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (
      !username ||
      username.trim().length < 3 ||
      username.trim().length > 20 ||
      !/^[a-zA-Z0-9\u0600-\u06FF]+$/.test(username.trim())
    ) {
      setUsernameStatus("invalid");
      return;
    }
    setUsernameStatus("checking");
    const { data, error } = await supabase
      .from("profiles")
      .update({ username: username })
      .eq("id", user?.id)
      .select("*")
      .single();

    if (error) {
      setUsernameStatus("invalid");
      return;
    }
    if (data) {
      setProfile(data);
      setUsernameStatus("available");
      return;
    }
    setUsernameStatus("invalid");
  };

  const SubmitPhone = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (phone === "") {
      navigation?.navigate?.("stacks/main-stack/index" as never);
      return;
    }
    if (!/^07\d{9}$/.test(phone)) {
      notify({
        id: Date.now(),
        title: "رقم الهاتف غير صالح. يجب أن يكون 11 رقم",
        type: "warning",
      });
      return;
    }
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          phone: phone,
        },
      });
      if (error) {
        console.error("Error submitting phone", error);
        throw error;
      }
      if (data) {
        navigation?.navigate?.("stacks/main-stack/index" as never);
      }
    } catch (error) {
      console.error("Error submitting phone", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error",
      });
    }
  };

  const steps = [
    {
      title: "الجنس",
      description: "الجنس",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-center">
          <View className="flex-2 items-end justify-center gap-sm">
            <CText className="text-text-primary text-center text-xl font-bold my-md">
              اختر الجنس
            </CText>
          </View>

          <View className="flex-row flex-1 items-center justify-center gap-sm">
            <TouchableOpacity onPress={() => setGender("male")}>
              <Animated.View layout={Layout.springify().damping(18).stiffness(220)}>
                <AnimatedImage
                  source={{
                    uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/MaleCharacter.png",
                  }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  style={maleImageStyle}
                  blurRadius={gender === "male" ? 0 : 200}
                />
              </Animated.View>
              <CText className="text-text-primary text-center text-lg my-md">
                الذكر
              </CText>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setGender("female")}>
              <Animated.View layout={Layout.springify().damping(18).stiffness(220)}>
                <AnimatedImage
                  source={{
                    uri: "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/femaleCharacter.png",
                  }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  style={femaleImageStyle}
                  blurRadius={gender === "female" ? 0 : 50}
                />
              </Animated.View>
              <CText className="text-text-primary text-center text-lg my-md">
                الأنثى
              </CText>
            </TouchableOpacity>
          </View>
          <Button
            title={loading ? "جاري التحميل..." : "التالي"}
            onPress={handleGender}
            loading={loading}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
          />
        </View>
      ),
    },
    {
      title: "اسم المستخدم",
      description: "اسم المستخدم",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-center">
          <View className="bg-background-secondary rounded-full p-md">
            <AtSignIcon size={48} color={getThemeColors().text.primary} />
          </View>
          <CText className="text-text-primary text-center text-lg my-md">
            اسم المستخدم
          </CText>
          <View className="flex-1 items-end justify-center gap-sm">
            <Input
              placeholder="اسم المستخدم"
              rightIcon={
                <AtSignIcon size={24} color={getThemeColors().text.primary} />
              }
              leftIcon={
                usernameStatus === "available" ? (
                  <CheckCircle size={24} color={getThemeColors().success} />
                ) : usernameStatus === "empty" ? null : usernameStatus ===
                  "checking" ? (
                  <ActivityIndicator
                    size="small"
                    color={getThemeColors().warning}
                  />
                ) : (
                  <AlertTriangle size={24} color={getThemeColors().error} />
                )
              }
              inputMode="text"
              maxLength={20}
              value={username}
              onChangeText={(text) => setUsername(text)}
              onSubmitEditing={checkUsername}
            />
            <View className="bg-background-secondary rounded-lg p-md gap-md">
              <CText className="text-text-secondary text-right text-md">
                *اسم المستخدم يساعد الآخرين في التعرف عليك. استخدم حروف وأرقام
                فقط (3-20 حرف)
              </CText>
              <CText className="text-text-secondary text-right text-md">
                *اسم المستخدم يجب أن يكون أقل من 20 حرف
              </CText>
              <CText className="text-text-secondary text-right text-md">
                *اسم المستخدم يجب أن يكون أكثر من 3 حرف
              </CText>
            </View>
          </View>
          <Button
            title={usernameStatus === "available" ? "التالي" : "تحقق"}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (usernameStatus === "available") {
                setCurrentStep(2);
              } else {
                checkUsername();
              }
            }}
            leftIcon={
              usernameStatus === "available" ? (
                <ArrowLeft size={24} color={getThemeColors().white} />
              ) : null
            }
            disabled={username.length < 3}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
          />
        </View>
      ),
    },

    {
      title: "رقم الهاتف",
      description: "رقم الهاتف",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-center">
          <View className="bg-background-secondary rounded-full p-md">
            <Phone size={48} color={getThemeColors().text.primary} />
          </View>
          <CText className="text-text-primary text-center text-lg my-md">
            رقم الهاتف
          </CText>
          <View className="flex-1 items-end justify-center gap-sm">
            <Input
              placeholder="رقم الهاتف"
              rightIcon={
                <AtSignIcon size={24} color={getThemeColors().text.primary} />
              }
              inputMode="numeric"
              value={phone}
              onChangeText={setPhone}
              maxLength={11}
            />
          </View>
          <Button
            title="انهاء"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              SubmitPhone();
            }}
            leftIcon={<ArrowLeft size={24} color={getThemeColors().white} />}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
          />
        </View>
      ),
    },
  ];

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="flex-1">
        <View className="m-lg">
          <Steps
            steps={steps.length}
            currentStep={currentStep}
            prevColor={"bg-primary-800"}
            nextColor={"bg-background-secondary"}
            className="flex-1"
          />
        </View>
        {steps[currentStep].content}
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
