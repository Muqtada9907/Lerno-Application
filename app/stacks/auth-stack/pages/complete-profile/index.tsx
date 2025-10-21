import Button from "@/components/Button";
import { useNotify } from "@/components/Notifys";
import Steps from "@/components/Steps";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import {
  AlertTriangle,
  ArrowLeft,
  AtSignIcon,
  Camera,
  CheckCircle,
  Phone,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Platform,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type NavigationProp = {
  navigate: (screen: string, params?: any) => void;
};

export default function CompleteProfile({
  navigation,
}: {
  navigation?: NavigationProp;
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const randomUsername = () => `user${Math.floor(1000000 + Math.random() * 9000000)}`;
  const [username, setUsername] = useState<string>(randomUsername());
  const [usernameStatus, setUsernameStatus] = useState<string>("empty");
  const [phone, setPhone] = useState("");
  const { user, profile, setProfile } = useStore();
  const { notify } = useNotify();

  const ONE_MB = 1024 * 1024;

  const checkUriSize = async (uri: string): Promise<number> => {
    const res = await fetch(uri);
    const arrayBuffer = await res.arrayBuffer();
    return arrayBuffer.byteLength;
  };

  const compressToUnderOneMB = async (uri: string): Promise<string> => {
    let quality = 0.8;
    let width = 1000;
    let lastUri = uri;

    for (let attempt = 0; attempt < 7; attempt++) {
      const manipulated = await manipulateAsync(
        lastUri,
        [{ resize: { width } }],
        { compress: quality, format: SaveFormat.JPEG }
      );

      const res = await fetch(manipulated.uri);
      const arrayBuffer = await res.arrayBuffer();
      if (arrayBuffer.byteLength <= ONE_MB) {
        return manipulated.uri;
      }

      // tighten compression, then reduce dimensions as needed
      if (quality > 0.3) {
        quality = Math.max(0.2, quality - 0.2);
      } else {
        width = Math.max(320, Math.round(width * 0.75));
      }
      lastUri = manipulated.uri;
    }

    throw new Error("Image too large after compression");
  };

  const uploadToSupabaseFromUri = async (uri: string): Promise<string> => {
    const userId = (user as any)?.id || "guest";
    const fileName = `${userId}-${Date.now()}.jpg`;
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
    const { error } = await supabase.storage
      .from("avatars")
      .upload(fileName, arrayBuffer, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (error) {
      throw error;
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
    const publicUrl = data.publicUrl;

    // Update the profile.avatar_url in supabase
    const { error: updateError, data: updatedProfile } = await supabase
      .from("profiles")
      .update({ avatar_url: publicUrl })
      .eq("id", userId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    // Update the useStore profile to the updated one
    setProfile(updatedProfile);

    return publicUrl;
  };

  const pickImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (Platform.OS === "ios") {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          notify({
            id: Date.now(),
            title: "عذرا، يرجى السماح بالوصول الى معرض الصور للاستمرار",
            type: "error"
          });
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      setUploading(true);
      setUploadedUrl(null);

      const originalUri = result.assets[0].uri;
      // quick short-circuit: if already < 1MB, still convert to JPEG to standardize
      let size = await checkUriSize(originalUri);
      let compressedUri: string;
      if (size <= ONE_MB) {
        const manipulated = await manipulateAsync(
          originalUri,
          [{ resize: { width: 1000 } }],
          { compress: 0.9, format: SaveFormat.JPEG }
        );
        compressedUri = manipulated.uri;
      } else {
        compressedUri = await compressToUnderOneMB(originalUri);
      }

      setAvatarUri(compressedUri);
      const publicUrl = await uploadToSupabaseFromUri(compressedUri);
      setUploadedUrl(publicUrl);
    } catch (err: any) {
      console.error("Image pick/upload error", err);
      notify({
        id: Date.now(),
        title: err?.message || "فشل اختيار/رفع الصورة",
        type: "error"
      });
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    setCurrentStep(profile?.avatar_url ? 1 : 0);
  }, [profile]);

  const checkUsername = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (
      !username ||
      username.trim().length < 3 ||
      username.trim().length > 20 ||
      !/^[a-zA-Z0-9\u0600-\u06FF]+$/.test(username.trim())
    ) {
      setUsernameStatus("invalid");
      return;
    }
    setUsernameStatus("checking");
    const { data, error } = await supabase
      .from("profiles")
      .update({ username: username })
      .eq("id", user?.id)
      .select("*")
      .single();

    if (error) {
      setUsernameStatus("invalid");
      return;
    }
    if (data) {
      setProfile(data);
      setUsernameStatus("available");
      return;
    }
    setUsernameStatus("invalid");
  };

  const SubmitPhone = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (phone === "" || !/^07\d{9}$/.test(phone)) {
      navigation?.navigate?.("stacks/main-stack/index" as never);
      return;
    }
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          phone: phone,
        },
      });
      if (error) {
        console.error("Error submitting phone", error);
        throw error;
      }
      if (data) {
        navigation?.navigate?.("stacks/main-stack/index" as never);
      }
    } catch (error) {
      console.error("Error submitting phone", error);
      notify({
        id: Date.now(),
        title: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى",
        type: "error"
      });
    }
  };

  const steps = [
    {
      title: "حدد الصورة الشخصية",
      description: "حدد الصورة الشخصية",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-between">
          <View className="items-center mb-md flex-1 justify-center">
            <TouchableOpacity onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              pickImage()
            }} disabled={uploading}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  className="w-32 h-32 rounded-full border-2 border-primary-600"
                />
              ) : (
                <View className="w-32 h-32 rounded-full items-center justify-center border-2 border-gray-400">
                  <Camera size={28} color="#6b7280" />
                </View>
              )}
            </TouchableOpacity>
            {uploading ? (
              <ActivityIndicator
                size="small"
                color={getThemeColors().success}
              />
            ) : (
              <Text className="text-center mt-sm">اضغط لاختيار صورة</Text>
            )}
            {uploadedUrl && (
              <View className="flex-row bg-background-secondary mt-lg px-sm py-xs rounded-md items-center gap-sm">
                <Text className="text-success">تم الرفع بنجاح</Text>
                <CheckCircle size={20} color={getThemeColors().success} />
              </View>
            )}
          </View>
          <Button
            title="التالي"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setCurrentStep((s) => Math.min(s + 1, steps.length - 1))
            }}
            leftIcon={<ArrowLeft size={24} color={getThemeColors().white} />}
            disabled={uploading || !uploadedUrl}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
          />
        </View>
      ),
    },

    {
      title: "اسم المستخدم",
      description: "اسم المستخدم",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-center">
          <View className="bg-background-secondary rounded-full p-md">
            <AtSignIcon size={48} color={getThemeColors().text.primary} />
          </View>
          <Text className="text-text-primary text-center text-lg my-md">
            اسم المستخدم
          </Text>
          <View className="flex-1 items-end justify-center gap-sm">
            <Input
              placeholder="اسم المستخدم"
              rightIcon={
                <AtSignIcon size={24} color={getThemeColors().text.primary} />
              }
              leftIcon={
                usernameStatus === "available" ? (
                  <CheckCircle size={24} color={getThemeColors().success} />
                ) : usernameStatus === "empty" ? null : usernameStatus ===
                  "checking" ? (
                  <ActivityIndicator
                    size="small"
                    color={getThemeColors().warning}
                  />
                ) : (
                  <AlertTriangle size={24} color={getThemeColors().error} />
                )
              }
              inputMode="text"
              maxLength={20}
              value={username}
              onChangeText={(text) => setUsername(text)}
              onSubmitEditing={checkUsername}
            />
            <View className="bg-background-secondary rounded-lg p-md gap-md">
              <Text className="text-text-secondary text-right text-md">
                *اسم المستخدم يساعد الآخرين في التعرف عليك. استخدم حروف وأرقام
                فقط (3-20 حرف)
              </Text>
              <Text className="text-text-secondary text-right text-md">
                *اسم المستخدم يجب أن يكون أقل من 20 حرف
              </Text>
              <Text className="text-text-secondary text-right text-md">
                *اسم المستخدم يجب أن يكون أكثر من 3 حرف
              </Text>
            </View>
          </View>
          <Button
            title={usernameStatus === "available" ? "التالي" : "تحقق"}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              usernameStatus === "available"
                ? setCurrentStep(2)
                : checkUsername()
            }}
            leftIcon={
              usernameStatus === "available" ? (
                <ArrowLeft size={24} color={getThemeColors().white} />
              ) : null
            }
            disabled={username.length < 3}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
          />
        </View>
      ),
    },

    {
      title: "رقم الهاتف",
      description: "رقم الهاتف",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-center">
          <View className="bg-background-secondary rounded-full p-md">
            <Phone size={48} color={getThemeColors().text.primary} />
          </View>
          <Text className="text-text-primary text-center text-lg my-md">
            رقم الهاتف
          </Text>
          <View className="flex-1 items-end justify-center gap-sm">
            <Input
              placeholder="رقم الهاتف"
              rightIcon={
                <AtSignIcon size={24} color={getThemeColors().text.primary} />
              }
              inputMode="numeric"
              value={phone}
              onChangeText={setPhone}
              maxLength={11}
            />
          </View>
          <Button
            title="انهاء"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              SubmitPhone()
            }}
            leftIcon={<ArrowLeft size={24} color={getThemeColors().white} />}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
          />
        </View>
      ),
    },
  ];

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="flex-1">
        <View className="m-lg">
          <Steps
            steps={steps.length}
            currentStep={currentStep}
            prevColor={"bg-primary-800"}
            nextColor={"bg-background-secondary"}
            className="flex-1"
          />
        </View>
        {steps[currentStep].content}
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
