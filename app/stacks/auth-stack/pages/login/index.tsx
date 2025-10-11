import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { router } from "expo-router";
import { LockIcon, LogIn, MailIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Text,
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
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);

  const { setUser, setIsCompleteProfile, setProfile, deviceId, setIsTester } =
    useStore();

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

  const validateForm = () => {
    if (!email.trim()) {
      Alert.alert("خطأ", "يرجى إدخال البريد الإلكتروني");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("خطأ", "يرجى إدخال بريد إلكتروني صحيح");
      return false;
    }

    if (!password) {
      Alert.alert("خطأ", "يرجى إدخال كلمة المرور");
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
    if (!validateForm()) return;

    setLoading(true);

    try {
      const { error, data } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });

      if (error) {
        Alert.alert("خطأ في تسجيل الدخول", getLocalizedError(error));
        setLoading(false);
        return;
      }

      if (!data.user) {
        Alert.alert("خطأ", "فشل في تسجيل الدخول");
        setLoading(false);
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profileData) {
        Alert.alert("خطأ", "فشل في جلب بيانات الحساب");
        setLoading(false);
        return;
      }

      const { device_id: profileDeviceId, cooldown } = profileData;
      const currentTime = new Date().toISOString();

      if (!cooldown) {
        if (profileDeviceId === deviceId) {
          const { error: updateError } = await supabase
            .from("profiles")
            .update({ device_id: deviceId, cooldown: null })
            .eq("id", data.user.id);

          if (updateError) {
            console.error("Error updating device_id/cooldown:", updateError);
            Alert.alert("خطأ", "فشل في تحديث بيانات الحساب");
            setLoading(false);
            return;
          }

          setUser(data.user);
          setProfile({ ...profileData, device_id: deviceId, cooldown: null });
          setIsTester(profileData.is_tester);
          setIsCompleteProfile(true);
          router.replace("/stacks/main-stack");
          return;
        } else {
          Alert.alert(
            "جهاز غير مسموح",
            "هذا الحساب مسجل في جهاز آخر، تواصل معنا للمزيد من المعلومات."
          );
          setLoading(false);
          return;
        }
      } else {
        if (profileDeviceId === deviceId) {
          const { error: updateError } = await supabase
            .from("profiles")
            .update({ device_id: deviceId, cooldown: null })
            .eq("id", data.user.id);

          if (updateError) {
            console.error("Error updating device_id/cooldown:", updateError);
            Alert.alert("خطأ", "فشل في تحديث بيانات الحساب");
            setLoading(false);
            return;
          }

          setUser(data.user);
          setProfile({ ...profileData, device_id: deviceId, cooldown: null });
          setIsTester(profileData.is_tester);
          setIsCompleteProfile(true);
          router.replace("/stacks/main-stack");
          return;
        } else {
          if (typeof cooldown === "string" && cooldown > currentTime) {
            Alert.alert(
              "جهاز غير مسموح",
              "لا يمكنك تسجيل الدخول من هذا الجهاز حتى انتهاء فترة الانتظار"
            );
            setLoading(false);
            return;
          } else {
            const { error: updateError } = await supabase
              .from("profiles")
              .update({ device_id: deviceId, cooldown: null })
              .eq("id", data.user.id);

            if (updateError) {
              console.error("Error updating device_id/cooldown:", updateError);
              Alert.alert("خطأ", "فشل في تحديث بيانات الحساب");
              setLoading(false);
              return;
            }

            setUser(data.user);
            setProfile({ ...profileData, device_id: deviceId, cooldown: null });
            setIsTester(profileData.is_tester);
            setIsCompleteProfile(true);
            router.replace("/stacks/main-stack");
            return;
          }
        }
      }
    } catch (error) {
      console.error("Login error:", error);
      Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
    } finally {
      setLoading(false);
    }
  }

  const forgotPassword = async () => {
    setResetPasswordLoading(true);
    try {
      if (email.trim() !== "") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase()
        );
        if (error) {
          Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
          return;
        }
        navigation.navigate("LoginOTP", { email: email.trim().toLowerCase() });
      } else {
        Alert.alert("خطأ", "يرجى إدخال البريد الإلكتروني أولاً");
        return;
      }
    } catch (error) {
      console.error("Reset password error:", error);
      Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
    } finally {
      setResetPasswordLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View className="items-center gap-sm flex-1">
          <View className="flex-row flex-1 bg-primary-100 w-full justify-center items-center gap-sm">
            <Text className="text-primary-500 text-center mx-xl text-xl font-normal">
              مرحبا بعودتك.
            </Text>
            <Text className="text-primary-800 text-2xl font-bold">ليرنو</Text>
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
    </KeyboardAvoidingView>
  );
}
