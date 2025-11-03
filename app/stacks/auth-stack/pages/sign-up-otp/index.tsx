import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LockIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, ScrollView, TouchableWithoutFeedback, View } from "react-native";
import { AuthStackParamList } from "../../index";

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUpOTP'>;

export default function SignUpOTP({ navigation, route }: Props) {
    const [otp, setOtp] = useState("");
    const { setUser, setIsVerified, deviceId } = useStore();
    const { notify } = useNotify();
    const [loading, setLoading] = useState(false);
    const [resendCountdown, setResendCountdown] = useState(60);

    const getLocalizedError = (error: any) => {
        const errorMap: Record<string, string> = {
            'Invalid token': 'رمز التحقق غير صحيح',
            'Token has expired': 'انتهت صلاحية رمز التحقق',
            'Email not confirmed': 'لم يتم تأكيد البريد الإلكتروني',
            'Too many requests': 'محاولات كثيرة جداً، يرجى المحاولة لاحقاً',
            'Invalid email': 'البريد الإلكتروني غير صحيح'
        };
        return errorMap[error.message] || 'حدث خطأ في التحقق';
    };

    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (resendCountdown > 0) {
            interval = setInterval(() => {
                setResendCountdown(prev => prev - 1);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [resendCountdown]);

    const validateOTP = () => {
        if (!otp.trim()) {
            notify({
                id: Date.now(),
                title: "يرجى إدخال رمز التحقق",
                type: "error"
            });
            return false;
        }
        
        if (otp.trim().length !== 6) {
            notify({
                id: Date.now(),
                title: "رمز التحقق يجب أن يحتوي على 6 أرقام",
                type: "error"
            });
            return false;
        }
        
        if (!/^\d+$/.test(otp.trim())) {
            notify({
                id: Date.now(),
                title: "رمز التحقق يجب أن يحتوي على أرقام فقط",
                type: "error"
            });
            return false;
        }
        
        return true;
    };

    const verifyOTP = async () => {
        if (!validateOTP()) return;
        
        setLoading(true);
        try {
            if (!route?.params?.email) {
                notify({
                    id: Date.now(),
                    title: "البريد الإلكتروني مفقود",
                    type: "error"
                });
                return;
            }
            
            const { error, data } = await supabase.auth.verifyOtp({
                token: otp.trim(),
                type: "email",
                email: route.params.email,
            });

            const { error: updateError } = await supabase
                .from("profiles")
                .update({ device_id: deviceId })
                .eq("id", data?.user?.id);

            if (updateError) {
                console.error("Error updating device_id:", updateError);
                notify({
                    id: Date.now(),
                    title: "حدث خطأ في تحديث بيانات الحساب",
                    type: "error"
                });
            }
            if (error) {
                notify({
                    id: Date.now(),
                    title: getLocalizedError(error),
                    type: "error"
                });
            } else {
                notify({
                    id: Date.now(),
                    title: "تم التحقق بنجاح",
                    type: "success"
                });
                setUser(data.user);
                setIsVerified(true);
                navigation.navigate("CompleteProfile");
            }
        } catch (error) {
            console.error("OTP verification error:", error);
            notify({
                id: Date.now(),
                title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
                type: "error"
            });
        } finally {
            setLoading(false);
        }
    }

    const resendOTP = async () => {
        setLoading(true);
        try {
            if (!route?.params?.email) {
                notify({
                    id: Date.now(),
                    title: "البريد الإلكتروني مفقود",
                    type: "error"
                });
                return;
            }
            
            const { error } = await supabase.auth.resend({
                type: "signup",
                email: route.params.email,
            });
            
            if (error) {
                notify({
                    id: Date.now(),
                    title: getLocalizedError(error),
                    type: "error"
                });
            } else {
                notify({
                    id: Date.now(),
                    title: "تم إرسال رمز التحقق بنجاح",
                    type: "success"
                });
                setResendCountdown(60);
            }
        } catch (error) {
            console.error("Resend OTP error:", error);
            notify({
                id: Date.now(),
                title: "حدث خطأ في إعادة الإرسال. يرجى المحاولة مرة أخرى",
                type: "error"
            });
        } finally {
            setLoading(false);
        }
    }

    return (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
            <ScrollView 
                contentContainerStyle={{ flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                    <View className="flex-1 items-center justify-center gap-md p-4 min-h-screen">
                <CText className="text-text-primary text-2xl font-fsalbert-bold mb-xs">تحقق من البريد الإلكتروني</CText>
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
                    rightIcon={<LockIcon size={24} color={getThemeColors().text.primary} />}
                    inputMode="numeric"
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={!loading}
                />
                
                <View className="w-full gap-3 mt-sm">
                    <Button
                        title={loading ? "جاري التحقق..." : "تحقق"}
                        disabled={loading || otp.length !== 6}
                        onPress={verifyOTP}
                        color={getThemeColors().primary[800]}
                        contentColor={getThemeColors().white}
                    />
                    
                    <Button
                        title={
                            resendCountdown > 0
                                ? `إعادة الإرسال بعد ${resendCountdown} ثانية`
                                : "إعادة إرسال رمز التحقق"
                        }
                        disabled={loading || resendCountdown > 0}
                        onPress={resendOTP}
                        color={getThemeColors().primary[600]}
                        contentColor={getThemeColors().white}
                    />
                </View>
                    </View>
                </TouchableWithoutFeedback>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}