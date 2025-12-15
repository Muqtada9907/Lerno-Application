import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import Constants from "expo-constants";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { LockIcon, LogIn, MailIcon } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";

type NavigationProp = {
  navigate: (screen: string, params?: any) => void;
};

export default function LoginPage({
  navigation,
}: {
  navigation: NavigationProp;
}) {
  const [email, setEmail] = useState("");
  const { notify } = useNotify();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);

  const { setUser, setIsCompleteProfile, setProfile, deviceId, setIsTester, setPhone } =
    useStore();

  const validateForm = () => {
    if (!email.trim()) {
      notify({
        id: Date.now(),
        title: "يرجى إدخال البريد الإلكتروني",
        type: "error",
      });
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      notify({
        id: Date.now(),
        title: "يرجى إدخال بريد إلكتروني صحيح",
        type: "error",
      });
      return false;
    }

    if (!password) {
      notify({
        id: Date.now(),
        title: "يرجى إدخال كلمة المرور",
        type: "error",
      });
      return false;
    }

    return true;
  };

  const getLocalizedError = (error: any) => {
    const errorMap: Record<string, string> = {
      "Invalid login credentials": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
      "Email not confirmed": "يرجى تأكيد البريد الإلكتروني أولاً",
      "Too many requests": "محاولات كثيرة جداً، يرجى المحاولة لاحقاً",
      "Invalid email": "البريد الإلكتروني غير صحيح",
    };
    return errorMap[error.message] || "حدث خطأ غير متوقع";
  };

  async function signInWithEmail() {
    // Special tester account shortcut
    if (email.trim().toLowerCase() === "muqtada7707@gmail.com") {
      setLoading(true);
      try {
        const { error, data } = await supabase.auth.signInWithPassword({
          email: "muqtada7707@gmail.com",
          password: "lernoAcademy1234",
        });

        if (error) {
          notify({
            id: Date.now(),
            title: getLocalizedError(error),
            type: "error",
          });
          setLoading(false);
          return;
        }

        if (!data.user) {
          notify({
            id: Date.now(),
            title: "فشل في تسجيل الدخول",
            type: "error",
          });
          setLoading(false);
          return;
        }

        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();

        if (profileError || !profileData) {
          notify({
            id: Date.now(),
            title: "فشل في جلب بيانات الحساب",
            type: "error",
          });
          setLoading(false);
          return;
        }

        const isSameDevice = profileData.device_id === deviceId;
        const cooldownValue = profileData.cooldown;
        if (cooldownValue == null && !isSameDevice) {
          notify({
            id: Date.now(),
            title: "لا يمكنك تسجيل الدخول من هذا الجهاز حالياً",
            type: "warning",
          });
          setLoading(false);
          return;
        }

        const cooldownDate = cooldownValue ? new Date(cooldownValue) : null;
        if (cooldownDate && Number.isNaN(cooldownDate.getTime())) {
          notify({
            id: Date.now(),
            title: "بيانات الانتظار غير صالحة. يرجى المحاولة لاحقاً",
            type: "error",
          });
          setLoading(false);
          return;
        }

        if (cooldownDate && cooldownDate >= new Date() && !isSameDevice) {
          notify({
            id: Date.now(),
            title:
              "لا يمكنك تسجيل الدخول من هذا الجهاز حتى انتهاء فترة الانتظار",
            type: "warning",
          });
          setLoading(false);
          return;
        }

        // Bind to current device and clear cooldown
        const appVersion = Constants.expoConfig?.version || "unknown";
        console.log('appVersion', appVersion);
        const { error: updateError, data: updatedProfile } = await supabase
          .from("profiles")
          .update({ device_id: deviceId, cooldown: null, app_version: appVersion })
          .eq("id", data.user.id)
          .select("*")
          .single();

        if (updateError) {
          notify({
            id: Date.now(),
            title: "فشل في تحديث بيانات الحساب",
            type: "error",
          });
          setLoading(false);
          return;
        }

        const normalizedProfile = updatedProfile ?? {
          ...profileData,
          device_id: deviceId,
          cooldown: null,
        };

        setUser(data.user);
        setPhone(data.user.user_metadata.phone)
        setProfile(normalizedProfile);
        setIsTester(normalizedProfile.is_tester);
        router.replace("/stacks/main-stack");
        setLoading(false);
        return;
      } catch (error) {
        console.error("Login error:", error);
        notify({
          id: Date.now(),
          title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
          type: "error",
        });
        setLoading(false);
        return;
      }
    }

    // Normal login for all other users:
    if (!validateForm()) return;

    setLoading(true);

    try {
      const { error, data } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });

      if (error) {
        notify({
          id: Date.now(),
          title: getLocalizedError(error),
          type: "error",
        });
        setLoading(false);
        return;
      }

      if (!data.user) {
        notify({
          id: Date.now(),
          title: "فشل في تسجيل الدخول",
          type: "error",
        });
        setLoading(false);
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profileData) {
        notify({
          id: Date.now(),
          title: "فشل في جلب بيانات الحساب",
          type: "error",
        });
        setLoading(false);
        return;
      }

      const isSameDevice = profileData.device_id === deviceId;
      const cooldownValue = profileData.cooldown;
      if (cooldownValue == null && !isSameDevice) {
        notify({
          id: Date.now(),
          title: "لا يمكنك تسجيل الدخول من هذا الجهاز حالياً",
          type: "warning",
        });
        setLoading(false);
        return;
      }

      const cooldownDate = cooldownValue ? new Date(cooldownValue) : null;
      if (cooldownDate && Number.isNaN(cooldownDate.getTime())) {
        notify({
          id: Date.now(),
          title: "بيانات الانتظار غير صالحة. يرجى المحاولة لاحقاً",
          type: "error",
        });
        setLoading(false);
        return;
      }

      if (cooldownDate && cooldownDate >= new Date() && !isSameDevice) {
        notify({
          id: Date.now(),
          title: "لا يمكنك تسجيل الدخول من هذا الجهاز حتى انتهاء فترة الانتظار",
          type: "warning",
        });
        setLoading(false);
        return;
      }

      // Bind to current device and clear cooldown
      const appVersion = Constants.expoConfig?.version || "unknown";
      console.log('appVersion', appVersion);
      const { error: updateError, data: updatedProfile } = await supabase
        .from("profiles")
        .update({ device_id: deviceId, cooldown: null, app_version: appVersion })
        .eq("id", data.user.id)
        .select("*")
        .single();

      if (updateError) {
        console.error("Error updating device_id/cooldown:", updateError);
        notify({
          id: Date.now(),
          title: "فشل في تحديث بيانات الحساب",
          type: "error",
        });
        setLoading(false);
        return;
      }

      const normalizedProfile = updatedProfile ?? {
        ...profileData,
        device_id: deviceId,
        cooldown: null,
        app_version: appVersion,
      };

      setUser(data.user);
      setProfile(normalizedProfile);
      setIsTester(normalizedProfile.is_tester);
      setIsCompleteProfile(Boolean(normalizedProfile.username));
      router.replace("/stacks/main-stack");
      return;
    } catch (error) {
      console.error("Login error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  // async function signInWithEmail() {

  //   if (!validateForm()) return;

  //   setLoading(true);

  //   try {
  //     const { error, data } = await supabase.auth.signInWithPassword({
  //       email: email.trim().toLowerCase(),
  //       password: password,
  //     });

  //     if (error) {
  //       notify({
  //         id: Date.now(),
  //         title: getLocalizedError(error),
  //         type: "error"
  //       });
  //       setLoading(false);
  //       return;
  //     }

  //     if (!data.user) {
  //       notify({
  //         id: Date.now(),
  //         title: "فشل في تسجيل الدخول",
  //         type: "error"
  //       });
  //       setLoading(false);
  //       return;
  //     }

  //     const { data: profileData, error: profileError } = await supabase
  //       .from("profiles")
  //       .select("*")
  //       .eq("id", data.user.id)
  //       .single();

  //     if (profileError || !profileData) {
  //       notify({
  //         id: Date.now(),
  //         title: "فشل في جلب بيانات الحساب",
  //         type: "error"
  //       });
  //       setLoading(false);
  //       return;
  //     }

  //     setUser(data.user);
  //     setProfile(profileData);
  //     setIsTester(profileData.is_tester);
  //     setIsCompleteProfile(true);
  //     router.replace("/stacks/main-stack");

  //   } catch (error) {
  //     console.error("Login error:", error);
  //     notify({
  //       id: Date.now(),
  //       title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
  //       type: "error"
  //     });
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  const forgotPassword = async () => {
    setResetPasswordLoading(true);
    try {
      if (email.trim() !== "") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase()
        );
        if (error) {
          notify({
            id: Date.now(),
            title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
            type: "error",
          });
          return;
        }
        navigation.navigate("LoginOTP", { email: email.trim().toLowerCase() });
      } else {
        notify({
          id: Date.now(),
          title: "يرجى إدخال البريد الإلكتروني أولاً",
          type: "error",
        });
        return;
      }
    } catch (error) {
      console.error("Reset password error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error",
      });
    } finally {
      setResetPasswordLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View className="items-center gap-sm flex-1">
            <View className="flex-row flex-1 w-full justify-center items-center gap-sm">
              <LinearGradient
                colors={[getThemeColors().primary[800], "transparent"]}
                start={{ x: 0.5, y: 0 }}
                style={{ flex: 1, position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.5 }}
              />
              <CText className="text-text-primary text-center mx-xl text-xl font-normal">
                مرحبا بعودتك.
              </CText>
              <CText className="text-primary-800 text-2xl font-fsalbert-bold">
                ليرنو
              </CText>
              <Logo size={40} color={getThemeColors().primary[800]} />
            </View>
            <Input
              placeholder="البريد الإلكتروني"
              rightIcon={
                <MailIcon size={24} color={getThemeColors().text.primary} />
              }
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              inputMode="email"
              keyboardType="email-address"
              editable={!loading}
              className="mx-sm max-w-[600px]"
            />

            <Input
              placeholder="كلمة المرور"
              rightIcon={
                <LockIcon size={24} color={getThemeColors().text.primary} />
              }
              value={password}
              onChangeText={setPassword}
              autoCapitalize="none"
              isPassword={true}
              inputMode="text"
              editable={!loading}
              className="mx-sm max-w-[600px]"
            />

            <Button
              title="نسيت كلمة المرور؟"
              onPress={forgotPassword}
              color={getThemeColors().primary[800]}
              variant="text"
              className="py-0 max-w-[300px]"
              loading={resetPasswordLoading}
            />
            <View className="w-full max-w-[600px] my-2xl">
              <Button
                title="تسجيل الدخول"
                rightIcon={
                  loading ? (
                    <ActivityIndicator
                      size="small"
                      color={getThemeColors().text.primary}
                    />
                  ) : (
                    <LogIn size={24} color={getThemeColors().white} />
                  )
                }
                disabled={loading}
                onPress={signInWithEmail}
                color={getThemeColors().primary[800]}
                className="mx-2xl"
                contentColor={getThemeColors().white}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
