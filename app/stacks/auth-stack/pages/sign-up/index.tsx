import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import WebPage from "@/components/WebPage";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { usePathname } from "expo-router";
import {
  ChevronLeft,
  LockIcon,
  LogIn,
  MailIcon,
  UserIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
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

export default function SignUpPage({
  navigation,
}: {
  navigation: NavigationProp;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [webPageVisible, setWebPageVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const pathname = usePathname();

  const { setUser, user, isVerified } = useStore();
  const { notify } = useNotify();

  // Clear loading when user is successfully authenticated and verified
  useEffect(() => {
    if (user && isVerified && googleLoading) {
      console.log('✅ Clearing Google loading state - user authenticated');
      setGoogleLoading(false);
    }
  }, [user, isVerified, googleLoading]);

  // Clear loading if we navigate away from sign-up page
  useEffect(() => {
    if (!pathname?.includes('sign-up') && googleLoading) {
      console.log('✅ Clearing Google loading state - navigated away');
      setGoogleLoading(false);
    }
  }, [pathname, googleLoading]);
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
      notify({
        id: Date.now(),
        title: "يرجى إدخال اسم المستخدم",
        type: "error",
      });
      return false;
    }

    if (displayName.trim().length < 2) {
      notify({
        id: Date.now(),
        title: "اسم المستخدم يجب أن يحتوي على حرفين على الأقل",
        type: "error",
      });
      return false;
    }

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

    if (password.length < 6) {
      notify({
        id: Date.now(),
        title: "كلمة المرور يجب أن تحتوي على 6 أحرف على الأقل",
        type: "error",
      });
      return false;
    }

    if (!/(?=.*[a-zA-Z])/.test(password)) {
      notify({
        id: Date.now(),
        title: "كلمة المرور يجب أن تحتوي على حرف واحد على الأقل",
        type: "error",
      });
      return false;
    }

    if (!confirmPassword) {
      notify({
        id: Date.now(),
        title: "يرجى تأكيد كلمة المرور",
        type: "error",
      });
      return false;
    }

    if (password !== confirmPassword) {
      notify({
        id: Date.now(),
        title: "كلمة المرور وتأكيد كلمة المرور يجب أن تكون متطابقتين",
        type: "error",
      });
      return false;
    }

    return true;
  };

  const signUp = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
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
          notify({
            id: Date.now(),
            title:
              "هذا البريد الإلكتروني مسجل بالفعل. هل تريد الانتقال لتسجيل الدخول؟",
            type: "warning",
          });
          setTimeout(() => {
            navigation.navigate("Login");
          }, 2000);
        } else {
          notify({
            id: Date.now(),
            title: getLocalizedError(error),
            type: "error",
          });
        }
      } else if (data?.user) {
        const identities = (data.user as any)?.identities as any[] | undefined;
        if (Array.isArray(identities) && identities.length === 0) {
          notify({
            id: Date.now(),
            title:
              "هذا البريد الإلكتروني مسجل بالفعل. هل تريد الانتقال لتسجيل الدخول؟",
            type: "warning",
          });
          setTimeout(() => {
            navigation.navigate("Login");
          }, 2000);
          setLoading(false);
          return;
        }

        navigation.navigate("SignUpOTP", { email: email.trim().toLowerCase() });
      }
    } catch (error) {
      console.error("Signup error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error",
      });
    } finally {
      setLoading(false);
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
          <View className="items-center mx-lg gap-sm py-lg">
            <View className="flex-row justify-center items-center gap-sm py-xl">
              <CText className="text-primary-800 text-2xl font-fsalbert-bold">
                ليرنو
              </CText>
              <Logo size={40} color={getThemeColors().primary[800]} />
            </View>

            <CText className="text-primary-500 text-center mx-2xl text-lg font-light mb-sm">
              انضم لتجربتنا المميزة واستكشف عالم مليء بمتعة المعرفة.
            </CText>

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
            <View className="w-full items-end gap-sm">
              <CText className="text-text-primary text-right text-sm">
                عند تسجيلك فانت توافق على:
              </CText>
              <Button
                title="سياسة الخصوصية وشروط الاستخدام"
                leftIcon={
                  <ChevronLeft size={24} color={getThemeColors().tertiary} />
                }
                contentColor={getThemeColors().tertiary}
                onPress={() => {
                  setWebPageVisible(true);
                }}
                variant="text"
                size="small"
              />
            </View>
            <View className="w-full my-2xl">
              <Button
                title={loading ? "جاري التسجيل..." : "التسجيل"}
                disabled={loading}
                onPress={signUp}
                color={getThemeColors().primary[800]}
                className="w-full"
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
                contentColor={getThemeColors().white}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </ScrollView>
      <WebPage
        title="سياسة الخصوصية وشروط الاستخدام"
        url="https://lerno.academy/privacy"
        visible={webPageVisible}
        setVisible={setWebPageVisible}
      />
    </KeyboardAvoidingView>
  );
}
