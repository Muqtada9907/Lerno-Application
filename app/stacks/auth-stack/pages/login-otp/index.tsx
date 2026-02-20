import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { KeyRound, LockIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  TouchableWithoutFeedback,
  View
} from "react-native";
import { AuthStackParamList } from "../../index";

type Props = NativeStackScreenProps<AuthStackParamList, "LoginOTP">;

export default function LoginOTP({ navigation, route }: Props) {
  const [otp, setOtp] = useState("");
  const { notify } = useNotify();
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(60);
  const [resendLoading, setResendLoading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const isTest = route.params.email === "muqtada7707@gmail.com";
  console.log(isTest)

  const getLocalizedError = (error: any) => {
    const errorMap: Record<string, string> = {
      "Invalid token": "رمز التحقق غير صحيح",
      "Token has expired": "انتهت صلاحية رمز التحقق",
      "Email not confirmed": "لم يتم تأكيد البريد الإلكتروني",
      "Too many requests": "محاولات كثيرة جداً، يرجى المحاولة لاحقاً",
      "Invalid email": "البريد الإلكتروني غير صحيح",
    };
    return errorMap[error.message] || "حدث خطأ في التحقق";
  };

  // countdown for resend action
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const interval = setInterval(() => {
      setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCountdown]);

  const resendOtp = async () => {
    if (resendLoading || resendCountdown > 0) return;
    setResendLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        route.params.email
      );
      if (error) {
        notify({
          id: Date.now(),
          title: "تعذر إعادة إرسال رمز التحقق. حاول لاحقاً",
          type: "error"
        });
        return;
      }
      setResendCountdown(60);
      notify({
        id: Date.now(),
        title: "تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني",
        type: "success"
      });
    } catch (err) {
      console.error("Resend OTP error:", err);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error"
      });
    } finally {
      setResendLoading(false);
    }
  };

  const resetPassword = async () => {
    if (otp.trim().length !== 6) {
      notify({
        id: Date.now(),
        title: "يرجى إدخال رمز تحقق مكون من 6 أرقام",
        type: "error"
      });
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      notify({
        id: Date.now(),
        title: "كلمة المرور الجديدة وتاكيدها يجب أن يكونا متطابقين",
        type: "error"
      });
      return;
    }
    if (newPassword.trim().length < 8) {
      notify({
        id: Date.now(),
        title: "كلمة المرور الجديدة يجب أن يكون طولها أكثر من 8 أحرف",
        type: "error"
      });
      return;
    }
    setLoading(true);
    try {
      // #region agent log
      const beforePayload = { sessionId: "9caf09", location: "login-otp/index.tsx:resetPassword:before-verifyOtp", message: "Reset password attempt", data: { emailRedacted: route.params.email ? route.params.email.slice(0, 2) + "***@" + (route.params.email.split("@")[1] || "") : "", tokenLength: otp.trim().length, newPasswordLength: newPassword.trim().length }, timestamp: Date.now(), hypothesisId: "H3-H5" };
      console.log("[DEBUG]", JSON.stringify(beforePayload));
      fetch("http://127.0.0.1:7489/ingest/3113d20b-cc3a-4e60-bb7e-64a4f0846143", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "9caf09" }, body: JSON.stringify(beforePayload) }).catch(() => {});
      // #endregion

      // First verify the OTP
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: route.params.email,
        token: otp.trim(),
        type: "recovery",
      });

      // #region agent log
      const verifyPayload = { sessionId: "9caf09", location: "login-otp/index.tsx:resetPassword:after-verifyOtp", message: "verifyOtp result", data: { verifyErrorMessage: verifyError?.message, verifyErrorStatus: verifyError?.status, verifyErrorCode: verifyError?.code }, timestamp: Date.now(), hypothesisId: "H3-H4" };
      console.log("[DEBUG]", JSON.stringify(verifyPayload));
      fetch("http://127.0.0.1:7489/ingest/3113d20b-cc3a-4e60-bb7e-64a4f0846143", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "9caf09" }, body: JSON.stringify(verifyPayload) }).catch(() => {});
      // #endregion

      if (verifyError) {
        notify({
          id: Date.now(),
          title: getLocalizedError(verifyError),
          type: "error"
        });
        return;
      }

      // If OTP is valid, update the password
      const { error } = await supabase.auth.updateUser({
        password: newPassword.trim(),
      });

      // #region agent log
      const updatePayload = { sessionId: "9caf09", location: "login-otp/index.tsx:resetPassword:after-updateUser", message: "updateUser result", data: { errorMessage: error?.message, errorStatus: error?.status, errorCode: error?.code }, timestamp: Date.now(), hypothesisId: "H4" };
      console.log("[DEBUG]", JSON.stringify(updatePayload));
      fetch("http://127.0.0.1:7489/ingest/3113d20b-cc3a-4e60-bb7e-64a4f0846143", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "9caf09" }, body: JSON.stringify(updatePayload) }).catch(() => {});
      // #endregion

      if (error) {
        notify({
          id: Date.now(),
          title: getLocalizedError(error),
          type: "error"
        });
        return;
      }
      notify({
        id: Date.now(),
        title: "تم اعادة تعيين كلمة المرور بنجاح",
        type: "success"
      });
      setTimeout(() => {
        navigation.navigate("Login");
      }, 2000);
    } catch (error) {
      console.error("Reset password error:", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error"
      });
    } finally {
      setLoading(false);
    }
  };

  const testerAccountGoBack = () => {
    notify({
      id: Date.now(),
      title: "تم اعادة تعيين كلمة المرور بنجاح",
      type: "success"
    });
    
    setTimeout(() => {
      navigation.goBack();
    }, 2000);
  }

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View className="items-center mx-lg gap-sm flex-1">
          <View className="flex-row flex-1 items-center gap-sm m-lg">
            <CText className="text-primary-800 text-2xl font-fsalbert-bold">ليرنو</CText>
            <Logo size={40} color={getThemeColors().primary[800]} />
          </View>
          <CText className="text-text-primary text-2xl font-fsalbert-bold mb-xs">
            تحقق من البريد الإلكتروني
          </CText>
          <CText className="text-text-secondary text-center mb-sm">
            تم إرسال رمز التحقق إلى
          </CText>
          <CText className="text-text-primary text-center font-semibold mb-6">
            {route.params.email}
          </CText>
          <Input
            placeholder="أدخل رمز التحقق (6 أرقام)"
            value={otp}
            onChangeText={(text) => {
              const filtered = text.replace(/[^0-9]/g, "").slice(0, 6);
              setOtp(filtered);
            }}
            rightIcon={
              <KeyRound size={20} color={getThemeColors().text.primary} />
            }
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={6}
          />
          <Input
            leftIcon={
              <LockIcon size={20} color={getThemeColors().text.primary} />
            }
            isPassword={true}
            placeholder="كلمة المرور الجديدة"
            value={newPassword}
            onChangeText={setNewPassword}
            autoCapitalize="none"
            inputMode="text"
            editable={!loading}
          />
          <Input
            leftIcon={
              <LockIcon size={20} color={getThemeColors().text.primary} />
            }
            isPassword={true}
            placeholder="تاكيد كلمة المرور الجديدة"
            value={confirmNewPassword}
            onChangeText={setConfirmNewPassword}
            autoCapitalize="none"
            inputMode="text"
            editable={!loading}
          />
          <View className="w-full my-2xl">
            <Button
              title="اعادة تعيين كلمة المرور"
              onPress={isTest ? testerAccountGoBack : resetPassword}
              color={getThemeColors().primary[800]}
              contentColor={getThemeColors().white}
              loading={loading}
              disabled={
                loading ||
                otp.trim().length !== 6 ||
                !newPassword.trim() ||
                !confirmNewPassword.trim() ||
                newPassword !== confirmNewPassword
              }
            />
            <Button
              title={
                resendCountdown > 0
                  ? `يمكنك إعادة الإرسال بعد ${resendCountdown}s`
                  : "إعادة إرسال الرمز"
              }
              onPress={resendOtp}
              variant="text"
              color={getThemeColors().primary[800]}
              contentColor={getThemeColors().primary[800]}
              disabled={resendCountdown > 0}
              loading={resendLoading}
              className="py-0"
            />
          </View>
          </View>
        </TouchableWithoutFeedback>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
