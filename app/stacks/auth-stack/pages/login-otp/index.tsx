import { Logo } from "@/assets/custom-icons";
import Button from "@/components/Button";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { KeyRound, LockIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Text,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { AuthStackParamList } from "../../index";

type Props = NativeStackScreenProps<AuthStackParamList, "LoginOTP">;

export default function LoginOTP({ navigation, route }: Props) {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(60);
  const [resendLoading, setResendLoading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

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
        Alert.alert("خطأ", "تعذر إعادة إرسال رمز التحقق. حاول لاحقاً");
        return;
      }
      setResendCountdown(60);
      Alert.alert("تم", "تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني");
    } catch (err) {
      console.error("Resend OTP error:", err);
      Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
    } finally {
      setResendLoading(false);
    }
  };

  const resetPassword = async () => {
    if (otp.trim().length !== 6) {
      Alert.alert("خطأ", "يرجى إدخال رمز تحقق مكون من 6 أرقام");
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      Alert.alert("خطأ", "كلمة المرور الجديدة وتاكيدها يجب أن يكونا متطابقين");
      return;
    }
    if (newPassword.trim().length < 8) {
      Alert.alert(
        "خطأ",
        "كلمة المرور الجديدة يجب أن يكون طولها أكثر من 8 أحرف"
      );
      return;
    }
    setLoading(true);
    try {
      // First verify the OTP
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: route.params.email,
        token: otp.trim(),
        type: "recovery",
      });

      if (verifyError) {
        Alert.alert("خطأ", getLocalizedError(verifyError));
        return;
      }

      // If OTP is valid, update the password
      const { error } = await supabase.auth.updateUser({
        password: newPassword.trim(),
      });
      if (error) {
        Alert.alert("خطأ", getLocalizedError(error));
        return;
      }
      Alert.alert("نجح", "تم اعادة تعيين كلمة المرور بنجاح", [
        {
          text: "موافق",
          onPress: () => navigation.navigate("Login"),
        },
      ]);
    } catch (error) {
      console.error("Reset password error:", error);
      Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View className="items-center mx-lg gap-sm flex-1">
          <View className="flex-row flex-1 items-center gap-sm m-lg">
            <Text className="text-primary-800 text-2xl font-bold">ليرنو</Text>
            <Logo size={40} color={getThemeColors().primary[800]} />
          </View>
          <Text className="text-text-primary text-2xl font-bold mb-xs">
            تحقق من البريد الإلكتروني
          </Text>
          <Text className="text-text-secondary text-center mb-sm">
            تم إرسال رمز التحقق إلى
          </Text>
          <Text className="text-text-primary text-center font-semibold mb-6">
            {route.params.email}
          </Text>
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
              onPress={resetPassword}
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
    </KeyboardAvoidingView>
  );
}
