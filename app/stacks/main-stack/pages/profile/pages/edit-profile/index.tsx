import Button from "@/components/Button";
import { useNotify } from "@/components/Notifys";
import Select from "@/components/Select";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import {
  AtSign,
  Camera,
  GlobeIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";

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
      avatar_url: profile?.avatar_url ?? "",
      country: profile?.country ?? "",
      governorate: profile?.governorate ?? "",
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

  const pickAvatarFromLibrary = useCallback(async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== "granted") {
        console.warn("Media library permission not granted");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        exif: false,
        selectionLimit: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selected = result.assets[0];
        if (selected.uri) {
          setForm((prev) => ({ ...prev, avatar_url: selected.uri }));
        }
      }
    } catch (error) {
      console.warn("Failed to pick image", error);
    }
  }, []);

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

  const uploadAvatarIfNeeded = useCallback(async (): Promise<string | null> => {
    try {
      const uri = form.avatar_url;
      const currentRemote = profile?.avatar_url ?? null;
      if (!uri) return currentRemote;
      if (uri.startsWith("http")) return uri; // already remote
      if (!user?.id) return currentRemote;

      const fileResponse = await fetch(uri);
      const arrayBuffer = await fileResponse.arrayBuffer();

      const lower = uri.toLowerCase();
      const isPng = lower.endsWith(".png");
      const isWebp = lower.endsWith(".webp");
      const ext = isPng ? "png" : isWebp ? "webp" : "jpg";
      const contentType = isPng
        ? "image/png"
        : isWebp
          ? "image/webp"
          : "image/jpeg";

      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, arrayBuffer, { contentType, upsert: true });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      return data.publicUrl ?? currentRemote;
    } catch (e) {
      console.warn("Avatar upload failed:", e);
      return profile?.avatar_url ?? null;
    }
  }, [form.avatar_url, profile?.avatar_url, user?.id]);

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

      const avatarPublicUrl = await uploadAvatarIfNeeded();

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
          avatar_url: avatarPublicUrl || null,
          country: form.country || null,
          governorate: form.governorate || null,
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
    uploadAvatarIfNeeded,
    setUser,
    setProfile,
    navigation,
    user?.id,
    loading,
    validate,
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
  }, [navigation]);

  return (
    <ScrollView
      className="bg-background-primary"
      contentContainerStyle={{ paddingVertical: 24 }}
    >
      <View className="flex-1 items-stretch justify-start px-sm pb-8 gap-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="تغيير الصورة الشخصية"
          accessibilityHint="افتح معرض الصور لتحديث الصورة الشخصية"
          onPress={pickAvatarFromLibrary}
          className="self-center"
        >
          <View className="w-40 mt-8 mb-6 aspect-square rounded-full overflow-hidden bg-background-secondary relative border-2 border-primary-700">
            {form.avatar_url ? (
              <Image
                source={{ uri: form.avatar_url }}
                className="w-full h-full"
              />
            ) : (
              <View className="bg-gray-700 w-full h-full" />
            )}
            <View className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/40 rounded-full p-4">
              <Camera size={32} color={getThemeColors().white} />
            </View>
          </View>
        </Pressable>
        <Text className="w-full text-right text-text-primary text-xl font-semibold mb-xs">
          عام
        </Text>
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
          <Text
            className="mx-sm -mt-xs text-right"
            style={{ color: getThemeColors().error, fontSize: 12 }}
          >
            {errors.name}
          </Text>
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
          <Text
            className="mx-sm -mt-xs text-right"
            style={{ color: getThemeColors().error, fontSize: 12 }}
          >
            {errors.username}
          </Text>
        ) : null}
        <Text className="w-full text-right text-text-primary text-xl font-semibold mt-sm mb-xs">
          خاص
        </Text>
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
          <Text
            className="mx-sm text-right"
            style={{ color: getThemeColors().error, fontSize: 12 }}
          >
            {errors.phone}
          </Text>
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
