import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { router } from "expo-router";
import { LockIcon, LogIn, MailIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, AppState, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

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
          Alert.alert("جهاز غير مسموح", "هذا الحساب مسجل في جهاز آخر، تواصل معنا للمزيد من المعلومات.");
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-1 items-center justify-center gap-md p-4 min-h-screen">
        <Logo color={getThemeColors().primary[800]} />
        <Text className="text-primary-800 text-2xl font-bold mb-6">
          ليرنو
        </Text>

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
        />

        <Button
          title="نسيت كلمة المرور؟"
          onPress={signInWithEmail}
          color={getThemeColors().primary[800]}
          variant="text"
          className="ml-auto py-0"
        />

        <Button
          title="تسجيل الدخول"
          rightIcon={loading ? (
            <ActivityIndicator size="small" color={getThemeColors().text.primary} />
          ) : (
            <LogIn size={24} color={getThemeColors().white} />
          )}
          disabled={loading}
          onPress={signInWithEmail}
          color={getThemeColors().primary[800]}
          className="w-full"
          contentColor={getThemeColors().white}
        />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
