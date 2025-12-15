import Button from "@/components/Button";
import { useNotify } from "@/components/Notifys";
import Steps from "@/components/Steps";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { CommonActions, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, TouchableWithoutFeedback, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import ChosePhoneNumber from "./Steps/ChosePhoneNumber";
import ChoseProfilePicture from "./Steps/ChoseProfilePicture";
import ChoseTheme from "./Steps/ChoseTheme";
import ChoseUsername from "./Steps/ChoseUsername";
import Interducing from "./Steps/Interducing";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Username validation helper
const validateUsername = (value: string) => {
  const trimmed = value.trim();
  const errors: string[] = [];

  if (trimmed.length === 0) {
    errors.push("اسم المستخدم مطلوب");
  } else {
    if (trimmed.length < 3) {
      errors.push("يجب أن يكون 3 أحرف على الأقل");
    }
    if (trimmed.length > 20) {
      errors.push("يجب ألا يتجاوز 20 حرف");
    }
    if (!/^[a-zA-Z]/.test(trimmed)) {
      errors.push("يجب أن يبدأ بحرف إنجليزي");
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      errors.push("يسمح فقط بالأحرف الإنجليزية والأرقام و _");
    }
    if (/__/.test(trimmed)) {
      errors.push("لا يسمح بشرطتين متتاليتين __");
    }
    if (/_$/.test(trimmed)) {
      errors.push("لا يمكن أن ينتهي بـ _");
    }
  }

  return {
    isValid: errors.length === 0 && trimmed.length >= 3,
    errors,
  };
};

// Phone validation helper
const validatePhone = (value: string) => {
  const trimmed = value.trim();
  const isValidLength = trimmed.length === 11;
  const isValidFormat = /^07\d{9}$/.test(trimmed);

  return {
    isValid: isValidLength && isValidFormat,
    isValidLength,
    isValidFormat,
  };
};

export default function Welcome() {
  const {
    welcomeStep,
    setWelcomeStep,
    profile,
    setProfile,
    setPhone: setStorePhone,
    user,
    setUser,
  } = useStore();
  const { notify } = useNotify();
  const [currentStep, setCurrentStep] = useState(welcomeStep);
  const prevStepRef = useRef(welcomeStep);
  const navigation = useNavigation();
  const [username, setUsername] = useState(profile?.username ?? "");
  const [phone, setPhone] = useState(user?.user_metadata?.phone ?? "");
  const [loading, setLoading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);

  const usernameValidation = validateUsername(username);
  const phoneValidation = validatePhone(phone);

  // Check username availability and update profile
  const checkAndUpdateUsername = async (): Promise<boolean> => {
    const userId = profile?.id || user?.id;
    if (!usernameValidation.isValid || !userId) return false;

    setLoading(true);
    setUsernameStatus("checking");

    try {
      // Check if username already exists (excluding current user)
      const { data: existingUser, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username.trim().toLowerCase())
        .neq("id", userId)
        .maybeSingle();

      if (checkError) {
        console.error("Error checking username:", checkError);
        notify({
          id: Date.now(),
          title: "حدث خطأ أثناء التحقق من اسم المستخدم",
          type: "error",
        });
        setUsernameStatus("idle");
        return false;
      }

      if (existingUser) {
        // Username is taken
        setUsernameStatus("taken");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        notify({
          id: Date.now(),
          title: "اسم المستخدم مستخدم بالفعل",
          type: "error",
        });
        return false;
      }

      // Username is available, update profile
      const { data: updatedProfile, error: updateError } = await supabase
        .from("profiles")
        .update({ username: username.trim().toLowerCase() })
        .eq("id", userId)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating username:", updateError);
        notify({
          id: Date.now(),
          title: "حدث خطأ أثناء حفظ اسم المستخدم",
          type: "error",
        });
        setUsernameStatus("idle");
        return false;
      }

      // Success
      setProfile(updatedProfile);
      setUsernameStatus("available");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    } catch (error) {
      console.error("Unexpected error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع",
        type: "error",
      });
      setUsernameStatus("idle");
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Update profile picture (avatar_url) based on selected gender
  const updateProfilePicture = async (): Promise<boolean> => {
    const userId = profile?.id || user?.id;
    if (!userId) {
      console.log("No user ID for profile picture update");
      return false;
    }

    // Get selected gender from profile (set by ChoseProfilePicture component)
    const selectedGender = profile?.gender || "male";
    const avatarUrl =
      selectedGender === "female"
        ? "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/femaleCharacter.png"
        : "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/MaleCharacter.png";

    setLoading(true);

    try {
      console.log("Updating profile picture:", {
        gender: selectedGender,
        avatarUrl,
      });

      const { data: updatedProfile, error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", userId)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating profile picture:", updateError);
        notify({
          id: Date.now(),
          title: "حدث خطأ أثناء حفظ الصورة الشخصية",
          type: "error",
        });
        return false;
      }

      console.log("Profile picture updated successfully:", updatedProfile);
      setProfile(updatedProfile);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    } catch (error) {
      console.error("Unexpected error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع",
        type: "error",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Update phone number in auth user metadata
  const updatePhone = async (): Promise<boolean> => {
    if (!phoneValidation.isValid || !user?.id) {
      console.log("Phone validation failed or no user:", {
        isValid: phoneValidation.isValid,
        userId: user?.id,
      });
      return false;
    }

    setLoading(true);

    try {
      const formattedPhone = phone.trim();
      console.log("Updating phone to:", formattedPhone);

      // Update phone in auth user metadata
      const { data, error: updateError } = await supabase.auth.updateUser({
        data: {
          phone: formattedPhone,
        },
      });

      if (updateError) {
        console.error("Error updating phone:", updateError);
        notify({
          id: Date.now(),
          title: "حدث خطأ أثناء حفظ رقم الهاتف",
          type: "error",
        });
        return false;
      }

      console.log("Phone updated successfully:", data.user);

      setStorePhone(formattedPhone);
      setUser({ ...user, phone: formattedPhone });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    } catch (error) {
      console.error("Unexpected error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع",
        type: "error",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: "intreducing",
      component: <Interducing />,
      canPass: true,
      onNext: null,
    },
    {
      title: "chose-theme",
      component: <ChoseTheme />,
      canPass: true,
      onNext: null,
    },
    {
      title: "chose-profile-picture",
      component: <ChoseProfilePicture />,
      canPass: !loading,
      onNext: updateProfilePicture,
    },
    {
      title: "chose-username",
      component: (
        <ChoseUsername
          username={username}
          setUsername={(val) => {
            setUsername(val);
            setUsernameStatus("idle"); // Reset status when username changes
          }}
          loading={loading}
          setLoading={setLoading}
          validation={usernameValidation}
          usernameStatus={usernameStatus}
        />
      ),
      canPass: usernameValidation.isValid && !loading,
      onNext: checkAndUpdateUsername,
    },
    {
      title: "chose-phone-number",
      component: (
        <ChosePhoneNumber phone={phone} setPhone={setPhone} loading={loading} />
      ),
      canPass: phoneValidation.isValid && !loading,
      onNext: updatePhone,
    },
  ];

  useEffect(() => {
    if (welcomeStep !== prevStepRef.current) {
      const goingForward = welcomeStep > prevStepRef.current;

      // Animate out
      translateX.value = withTiming(
        goingForward ? -SCREEN_WIDTH : SCREEN_WIDTH,
        { duration: 200, easing: Easing.out(Easing.cubic) },
        () => {
          // After animating out, update the step and animate in
        }
      );
      opacity.value = withTiming(0, { duration: 150 });

      // Update step and animate in after a short delay
      setTimeout(() => {
        setCurrentStep(welcomeStep);
        translateX.value = goingForward ? SCREEN_WIDTH : -SCREEN_WIDTH;
        translateX.value = withTiming(0, {
          duration: 250,
          easing: Easing.out(Easing.cubic),
        });
        opacity.value = withTiming(1, { duration: 200 });
      }, 200);

      prevStepRef.current = welcomeStep;
    }
  }, [welcomeStep, translateX, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  const nextStep = async () => {
    if (!steps[currentStep].canPass) return;

    const currentStepData = steps[currentStep];

    // If step has an onNext handler, call it and wait for result
    if (currentStepData.onNext) {
      const success = await currentStepData.onNext();
      if (!success) return; // Don't proceed if onNext failed
    }

    // If this is the last step, finish onboarding
    if (currentStep >= steps.length - 1) {
      // Reset welcomeStep for next time
      setWelcomeStep(0);
      // Reset navigation to MainTabs (removes Welcome from stack)
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "MainTabs" }],
        })
      );
      return;
    }

    setWelcomeStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setWelcomeStep(currentStep - 1);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="bg-primary-800 flex-1 justify-end">
        <Animated.View style={animatedStyle} className="flex-1">
          {steps[currentStep].component}
        </Animated.View>
        <View className="p-2xl gap-md">
          <Steps
            steps={steps.length}
            currentStep={currentStep}
            prevColor={"bg-primary-100"}
            nextColor={"bg-primary-600"}
            className="w-32 mx-auto"
          />
          <Button
            title={currentStep === steps.length - 1 ? "ابدأ" : "التالي"}
            onPress={nextStep}
            color={getThemeColors().primary[500]}
            contentColor={getThemeColors().white}
          />
          {currentStep > 0 && (
            <Button
              title="السابق"
              onPress={prevStep}
              size="small"
              contentColor={getThemeColors().white}
              variant="text"
            />
          )}
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
