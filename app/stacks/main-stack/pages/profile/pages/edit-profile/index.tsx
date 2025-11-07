import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import Select from "@/components/Select";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import {
  AtSign,
  GlobeIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import Animated, { Easing, Layout, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

export default function EditProfile() {
  const navigation = useNavigation();
  const {
    profile,
    user,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
  } = useStore();
  const { confirm } = useNotify();
  const { notify } = useNotify();
  const initialForm = useMemo(
    () => ({
      name: user?.user_metadata?.display_name ?? "",
      phone: user?.user_metadata?.phone ?? "",
      username: profile?.username ?? "",
      country: profile?.country ?? "",
      governorate: profile?.governorate ?? "",
      avatar_url: profile?.avatar_url ?? "",
    }),
    [profile, user]
  );

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<{
    name?: string;
    username?: string;
    phone?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  // Avatar size animation setup
  const maleUrl = "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/MaleCharacter.png";
  const femaleUrl = "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/femaleCharacter.png";

  const maleProgress = useSharedValue(form.avatar_url === maleUrl ? 1 : 0);
  const femaleProgress = useSharedValue(form.avatar_url === femaleUrl ? 1 : 0);

  useEffect(() => {
    maleProgress.value = withTiming(form.avatar_url === maleUrl ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
    femaleProgress.value = withTiming(form.avatar_url === femaleUrl ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [form.avatar_url, maleProgress, femaleProgress]);

  const AnimatedImage = Animated.createAnimatedComponent(Image);

  const maleImageStyle = useAnimatedStyle(() => {
    const size = 100 + maleProgress.value * 50; // 100 -> 150
    return { width: size, height: size, borderRadius: size / 2 } as const;
  });

  const femaleImageStyle = useAnimatedStyle(() => {
    const size = 100 + femaleProgress.value * 50; // 100 -> 150
    return { width: size, height: size, borderRadius: size / 2 } as const;
  });

  const hasChanges = useMemo(() => {
    return (
      form.name !== initialForm.name ||
      form.phone !== initialForm.phone ||
      form.username !== initialForm.username ||
      form.avatar_url !== initialForm.avatar_url ||
      form.country !== initialForm.country ||
      form.governorate !== initialForm.governorate
    );
  }, [form, initialForm]);

  const validate = useCallback((current: typeof form) => {
    const nextErrors: { name?: string; username?: string; phone?: string } = {};
    if (current.name && current.name.length > 20) {
      nextErrors.name = "الاسم يجب ألا يزيد عن 20 حرفًا";
    }
    if (current.username && !/^[A-Za-z0-9]+$/.test(current.username)) {
      nextErrors.username =
        "اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام فقط";
    }
    if (current.phone && !/^07\d{9}$/.test(current.phone)) {
      nextErrors.phone = "رقم الهاتف يجب أن يبدأ بـ 07 ويتكون من 11 رقمًا";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, []);

  const handleSave = useCallback(async () => {
    if (loading) return;
    const isValid = validate(form);
    if (!isValid) {
      notify({
        id: Date.now(),
        title: "يرجى تصحيح الأخطاء قبل الحفظ",
        type: "error",
      });
      return;
    }
    try {
      setLoading(true);

      const updateAuthPromise = supabase.auth.updateUser({
        data: {
          display_name: form.name || "",
          phone: form.phone || "",
        },
      });

      const updateProfilePromise = supabase
        .from("profiles")
        .update({
          username: form.username || null,
          country: form.country || null,
          governorate: form.governorate || null,
          avatar_url: form.avatar_url || null,
        })
        .eq("id", user?.id)
        .select("*")
        .single();

      const [authResult, profileResult] = await Promise.all([
        updateAuthPromise,
        updateProfilePromise,
      ]);

      if (authResult.error) throw authResult.error;
      if (profileResult.error) throw profileResult.error;

      if (authResult.data?.user) setUser(authResult.data.user as any);
      if (profileResult.data) setProfile(profileResult.data as any);

      notify({
        id: Date.now(),
        title: "تم تحديث ملفك الشخصي بنجاح",
        type: "success",
      });
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } catch (e: any) {
      console.error(e);
      notify({
        id: Date.now(),
        title: e?.message ?? "حدث خطأ أثناء الحفظ",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [
    form,
    setUser,
    setProfile,
    navigation,
    user?.id,
    loading,
    validate,
    notify,
  ]);

  const handleCancel = useCallback(() => {
    setForm(initialForm);
    setErrors({});
    navigation.goBack();
  }, [initialForm, navigation]);

  const handleDeleteAccount = useCallback(async () => {
    const logout = await confirm({
      id: Date.now(),
      title: "هل انت متآكد؟",
      desc: "سيؤدي ذلك الى حذف حسابك نهائيا وتعطيله ولن يمكنك تسجيل الدخول مرة اخرى.",
      type: "warning",
    });
    if (logout) {
      setTimeout(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        supabase
          .from("profiles")
          .update({
            cooldown: null,
            device_id: null,
          })
          .eq("id", user?.id);
        supabase.auth.signOut();
        setUser(null);
        setProfile(null);
        setIsVerified(false);
        setIsCompleteProfile(false);
        navigation.navigate("stacks/auth-stack/index" as never);
      }, 2000);
    }
  }, [
    navigation,
    confirm,
    user?.id,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
  ]);

  return (
    <ScrollView
      className="bg-background-primary"
      contentContainerStyle={{ paddingVertical: 24 }}
    >
      <View className="flex-1 items-stretch justify-start px-sm pb-8 gap-md">
        <View className="flex-row items-center justify-center gap-sm">
          <TouchableOpacity
            onPress={() => setForm((prev) => ({ ...prev, avatar_url: maleUrl }))}
          >
            <Animated.View layout={Layout.springify().damping(18).stiffness(220)}>
              <AnimatedImage
                source={{ uri: maleUrl }}
                contentFit="cover"
                cachePolicy="memory-disk"
                style={maleImageStyle}
                blurRadius={form.avatar_url === maleUrl ? 0 : 200}
              />
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setForm((prev) => ({ ...prev, avatar_url: femaleUrl }))}>
            <Animated.View layout={Layout.springify().damping(18).stiffness(220)}>
              <AnimatedImage
                source={{ uri: femaleUrl }}
                contentFit="cover"
                cachePolicy="memory-disk"
                style={femaleImageStyle}
                blurRadius={form.avatar_url === femaleUrl ? 0 : 200}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>

        <CText className="w-full text-right text-text-primary text-xl font-semibold mb-xs">
          عام
        </CText>
        <Input
          placeholder="الاسم"
          value={form.name}
          onChangeText={(text) => {
            const next = { ...form, name: text };
            setForm(next);
            if (errors.name) validate(next);
          }}
          maxLength={20}
          rightIcon={
            <UserIcon size={24} color={getThemeColors().text.primary} />
          }
        />
        {errors.name ? (
          <CText
            className="mx-sm -mt-xs text-right"
            style={{ color: getThemeColors().error, fontSize: 12 }}
          >
            {errors.name}
          </CText>
        ) : null}
        <Input
          placeholder="اسم المستخدم"
          value={form.username}
          onChangeText={(text) => {
            const next = { ...form, username: text };
            setForm(next);
            validate(next);
          }}
          autoCapitalize="none"
          rightIcon={<AtSign size={24} color={getThemeColors().text.primary} />}
        />
        {errors.username ? (
          <CText
            className="mx-sm -mt-xs text-right"
            style={{ color: getThemeColors().error, fontSize: 12 }}
          >
            {errors.username}
          </CText>
        ) : null}
        <CText className="w-full text-right text-text-primary text-xl font-semibold mt-sm mb-xs">
          خاص
        </CText>
        <Input
          placeholder="رقم الهاتف"
          value={form.phone}
          onChangeText={(text) => {
            const next = { ...form, phone: text };
            setForm(next);
            validate(next);
          }}
          keyboardType="phone-pad"
          rightIcon={
            <PhoneIcon size={24} color={getThemeColors().text.primary} />
          }
        />
        {errors.phone ? (
          <CText
            className="mx-sm text-right"
            style={{ color: getThemeColors().error, fontSize: 12 }}
          >
            {errors.phone}
          </CText>
        ) : null}
        <Select
          placeholder="الدولة"
          value={form.country}
          onSelect={(text) => {
            setForm((prev) => ({ ...prev, country: text }));
          }}
          options={[{ label: "العراق", value: "العراق" }]}
          leftIcon={
            <GlobeIcon size={24} color={getThemeColors().text.primary} />
          }
        />
        <Select
          placeholder="المحافظة"
          value={form.governorate}
          onSelect={(text) => {
            setForm((prev) => ({ ...prev, governorate: text }));
          }}
          leftIcon={
            <MapPinIcon size={24} color={getThemeColors().text.primary} />
          }
          options={[
            { label: "البصرة", value: "البصرة" },
            { label: "بغداد", value: "بغداد" },
            { label: "بابل", value: "بابل" },
            { label: "الموصل", value: "الموصل" },
            { label: "النجف", value: "النجف" },
            { label: "القادسية", value: "القادسية" },
            { label: "كركوك", value: "كركوك" },
            { label: "الناصرية", value: "الناصرية" },
            { label: "السليمانية", value: "السليمانية" },
            { label: "ذي قار", value: "ذي قار" },
            { label: "ديالى", value: "ديالى" },
            { label: "صلاح الدين", value: "صلاح الدين" },
            { label: "كربلاء", value: "كربلاء" },
            { label: "نينوى", value: "نينوى" },
            { label: "المثنى", value: "المثنى" },
            { label: "الأنبار", value: "الأنبار" },
            { label: "ميسان", value: "ميسان" },
            { label: "واسط", value: "واسط" },
          ]}
        />
        <View className="flex-row justify-between gap-sm">
          <Button
            title="حفظ"
            onPress={handleSave}
            loading={loading}
            disabled={loading || !hasChanges}
            viewClassName="flex-1"
            color={getThemeColors().primary[800]}
            textClassName="font-semibold tracking-wide"
            contentColor={getThemeColors().white}
            variant="primary"
          />
          <Button
            title="الغاء"
            onPress={handleCancel}
            color={getThemeColors().error}
            textClassName="font-semibold tracking-wide"
            viewClassName="flex-1"
            variant="text"
          />
        </View>
        <Button
          title="حذف الحساب"
          onPress={handleDeleteAccount}
          color={getThemeColors().error}
          contentColor={getThemeColors().white}
          textClassName="font-semibold tracking-wide"
        />
      </View>
    </ScrollView>
  );
}
