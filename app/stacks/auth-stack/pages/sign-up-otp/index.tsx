import Button from "@/components/Button";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LockIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { AuthStackParamList } from "../../index";

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUpOTP'>;

export default function SignUpOTP({ navigation, route }: Props) {
    const [otp, setOtp] = useState("");
    const { setUser, setIsVerified } = useStore();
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
            Alert.alert("خطأ", "يرجى إدخال رمز التحقق");
            return false;
        }
        
        if (otp.trim().length !== 6) {
            Alert.alert("خطأ", "رمز التحقق يجب أن يحتوي على 6 أرقام");
            return false;
        }
        
        if (!/^\d+$/.test(otp.trim())) {
            Alert.alert("خطأ", "رمز التحقق يجب أن يحتوي على أرقام فقط");
            return false;
        }
        
        return true;
    };

    const verifyOTP = async () => {
        if (!validateOTP()) return;
        
        setLoading(true);
        try {
            if (!route?.params?.email) {
                Alert.alert("خطأ", "البريد الإلكتروني مفقود");
                return;
            }
            
            const { error, data } = await supabase.auth.verifyOtp({
                token: otp.trim(),
                type: "email",
                email: route.params.email,
            });
            
            if (error) {
                Alert.alert("خطأ في التحقق", getLocalizedError(error));
            } else {
                Alert.alert("نجح", "تم التحقق بنجاح");
                setUser(data.user);
                setIsVerified(true);
                navigation.navigate("CompleteProfile");
            }
        } catch (error) {
            console.error("OTP verification error:", error);
            Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
        } finally {
            setLoading(false);
        }
    }

    const resendOTP = async () => {
        setLoading(true);
        try {
            if (!route?.params?.email) {
                Alert.alert("خطأ", "البريد الإلكتروني مفقود");
                return;
            }
            
            const { error } = await supabase.auth.resend({
                type: "signup",
                email: route.params.email,
            });
            
            if (error) {
                Alert.alert("خطأ في إعادة الإرسال", getLocalizedError(error));
            } else {
                Alert.alert("نجح", "تم إرسال رمز التحقق بنجاح");
                setResendCountdown(60);
            }
        } catch (error) {
            console.error("Resend OTP error:", error);
            Alert.alert("خطأ", "حدث خطأ في إعادة الإرسال. يرجى المحاولة مرة أخرى");
        } finally {
            setLoading(false);
        }
    }

    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <View className="flex-1 items-center justify-center gap-md p-4 min-h-screen">
                <Text className="text-text-primary text-2xl font-bold mb-xs">تحقق من البريد الإلكتروني</Text>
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
        </ScrollView>
    );
}