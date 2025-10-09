import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { LockIcon, LogIn, MailIcon, UserIcon } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

type NavigationProp = {
  navigate: (screen: string, params?: any) => void;
};

export default function SignUpPage({
  navigation,
}: {
  navigation: NavigationProp;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { setUser } = useStore();
  // Intentionally do not persist user on sign-up; wait until verification/login

  const getLocalizedError = (error: any) => {
    const errorMap: Record<string, string> = {
      "User already registered": "هذا البريد الإلكتروني مسجل بالفعل",
      "Invalid email": "البريد الإلكتروني غير صحيح",
      "Password should be at least 6 characters":
        "كلمة المرور يجب أن تحتوي على 6 أحرف على الأقل",
      "Signup requires a valid password": "يرجى إدخال كلمة مرور صحيحة",
      "Unable to validate email address: invalid format":
        "تنسيق البريد الإلكتروني غير صحيح",
      "Email rate limit exceeded":
        "تم تجاوز الحد المسموح لإرسال الرسائل، يرجى المحاولة لاحقاً",
    };
    return errorMap[error.message] || error.message;
  };

  const validateForm = () => {
    if (!displayName.trim()) {
      Alert.alert("خطأ", "يرجى إدخال اسم المستخدم");
      return false;
    }

    if (displayName.trim().length < 2) {
      Alert.alert("خطأ", "اسم المستخدم يجب أن يحتوي على حرفين على الأقل");
      return false;
    }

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

    if (password.length < 6) {
      Alert.alert("خطأ", "كلمة المرور يجب أن تحتوي على 6 أحرف على الأقل");
      return false;
    }

    // Enhanced password validation
    if (!/(?=.*[a-zA-Z])/.test(password)) {
      Alert.alert("خطأ", "كلمة المرور يجب أن تحتوي على حرف واحد على الأقل");
      return false;
    }

    if (!confirmPassword) {
      Alert.alert("خطأ", "يرجى تأكيد كلمة المرور");
      return false;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        "خطأ",
        "كلمة المرور وتأكيد كلمة المرور يجب أن تكون متطابقتين"
      );
      return false;
    }

    return true;
  };

  const signUp = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Ensure no existing session or stale store state is active before attempting sign-up
      setUser(null);
      try {
        await supabase.auth.signOut();
      } catch {}

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
          },
        },
      });

      if (error) {
        if (error.message === "User already registered") {
          Alert.alert(
            "الحساب موجود",
            "هذا البريد الإلكتروني مسجل بالفعل. هل تريد الانتقال لتسجيل الدخول؟",
            [
              { text: "إلغاء", style: "cancel" },
              { text: "تسجيل الدخول", onPress: () => navigation.navigate("Login") },
            ]
          );
        } else {
          Alert.alert("خطأ في التسجيل", getLocalizedError(error));
        }
      } else if (data?.user) {
        // Supabase behavior: if trying to sign up an existing user, "user" may be returned
        // but identities is an empty array. Use that to detect existing accounts without Edge Functions.
        const identities = (data.user as any)?.identities as any[] | undefined;
        if (Array.isArray(identities) && identities.length === 0) {
          Alert.alert(
            "الحساب موجود",
            "هذا البريد الإلكتروني مسجل بالفعل. هل تريد الانتقال لتسجيل الدخول؟",
            [
              { text: "إلغاء", style: "cancel" },
              { text: "تسجيل الدخول", onPress: () => navigation.navigate("Login") },
            ]
          );
          setLoading(false);
          return;
        }

        // New user path → proceed to OTP
        navigation.navigate("SignUpOTP", { email: email.trim().toLowerCase() });
      }
    } catch (error) {
      console.error("Signup error:", error);
      Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
    } finally {
      setLoading(false);
    }
  };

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
        <Text className="text-primary-800 text-2xl font-bold mb-6">ليرنو</Text>

        <Input
          rightIcon={
            <UserIcon size={24} color={getThemeColors().text.primary} />
          }
          placeholder="اسم المستخدم"
          value={displayName}
          onChangeText={setDisplayName}
          inputMode="text"
          editable={!loading}
        />

        <Input
          rightIcon={
            <MailIcon size={24} color={getThemeColors().text.primary} />
          }
          placeholder="البريد الإلكتروني"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          inputMode="email"
          keyboardType="email-address"
          editable={!loading}
        />

        <Input
          rightIcon={
            <LockIcon size={24} color={getThemeColors().text.primary} />
          }
          isPassword={true}
          placeholder="كلمة المرور"
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          inputMode="text"
          editable={!loading}
        />

        <Input
          rightIcon={
            <LockIcon size={24} color={getThemeColors().text.primary} />
          }
          isPassword={true}
          placeholder="تأكيد كلمة المرور"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          autoCapitalize="none"
          inputMode="text"
          editable={!loading}
        />

        <Button
          title={loading ? "جاري التسجيل..." : "التسجيل"}
          disabled={loading}
          onPress={signUp}
          color={getThemeColors().primary[800]}
          className="w-full"
          rightIcon={loading ? (
            <ActivityIndicator size="small" color={getThemeColors().text.primary} />
          ) : (
            <LogIn size={24} color={getThemeColors().white} />
          )}
          contentColor={getThemeColors().white}
        />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
