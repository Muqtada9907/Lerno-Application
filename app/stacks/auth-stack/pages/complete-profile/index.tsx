import Button from "@/components/Button";
import Steps from "@/components/Steps";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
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
    Alert,
    Image,
    Keyboard,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type NavigationProp = {
  navigate: (screen: string, params?: any) => void;
};

// export default function CompleteProfile({ navigation }: { navigation?: NavigationProp }) {
//     const [username, setUsername] = useState("");
//     const [phone, setPhone] = useState("");
//     const [image, setImage] = useState<string | null>(null);
//     const [loading, setLoading] = useState(false);
//     const [imageProcessing, setImageProcessing] = useState(false);
//     const { user, deviceId } = useStore();

//     const normalizeUsername = (name: string) => name.trim().toLowerCase();

//     const getLocalizedError = (error: any) => {
//         const errorMap: Record<string, string> = {
//             'Username already exists': 'اسم المستخدم موجود بالفعل',
//             'Invalid username': 'اسم المستخدم غير صحيح',
//             'Username too short': 'اسم المستخدم قصير جداً',
//             'Username too long': 'اسم المستخدم طويل جداً',
//             'Invalid phone number': 'رقم الهاتف غير صحيح',
//             'Storage error': 'خطأ في رفع الصورة',
//             'Network error': 'خطأ في الاتصال',
//             'Permission denied': 'لا توجد صلاحية للوصول'
//         };
//         return errorMap[error.message] || 'حدث خطأ غير متوقع';
//     };

//     const validateForm = () => {
//         if (!username.trim()) {
//             Alert.alert("خطأ", "اسم المستخدم مطلوب");
//             return false;
//         }

//         if (username.trim().length < 3) {
//             Alert.alert("خطأ", "اسم المستخدم يجب أن يحتوي على 3 أحرف على الأقل");
//             return false;
//         }

//         if (username.trim().length > 20) {
//             Alert.alert("خطأ", "اسم المستخدم يجب أن يكون أقل من 20 حرف");
//             return false;
//         }

//         if (!/^[a-zA-Z0-9_\u0600-\u06FF]+$/.test(username.trim())) {
//             Alert.alert("خطأ", "اسم المستخدم يجب أن يحتوي على حروف وأرقام فقط");
//             return false;
//         }

//         if (phone.trim()) {
//             if (!/^07\d{9}$/.test(phone.trim())) {
//                 Alert.alert("خطأ", "رقم الهاتف يجب أن يبدأ بـ 07 ويحتوي على 11 رقم");
//                 return false;
//             }
//         }

//         return true;
//     };

//     const compressImage = async (uri: string, quality: number = 0.7): Promise<string> => {
//         try {
//             const manipulatedImage = await manipulateAsync(
//                 uri,
//                 [
//                     { resize: { width: 800, height: 800 } },
//                 ],
//                 {
//                     compress: quality,
//                     format: SaveFormat.JPEG,
//                 }
//             );

//             return manipulatedImage.uri;
//         } catch (error) {
//             console.error("Image compression error:", error);
//             throw error;
//         }
//     };

//     const checkImageSize = async (uri: string): Promise<number> => {
//         try {
//             const response = await fetch(uri);
//             const blob = await response.blob();
//             return blob.size;
//         } catch (error) {
//             console.error("Error checking image size:", error);
//             return 0;
//         }
//     };

//     const pickImage = async () => {
//         try {
//             const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

//             if (permissionResult.granted === false) {
//                 Alert.alert("خطأ", "يرجى السماح بالوصول إلى معرض الصور");
//                 return;
//             }

//             const result = await ImagePicker.launchImageLibraryAsync({
//                 mediaTypes: ImagePicker.MediaTypeOptions.Images,
//                 allowsEditing: true,
//                 aspect: [1, 1],
//                 quality: 1,
//             });

//             if (!result.canceled && result.assets[0]) {
//                 setImageProcessing(true);

//                 try {
//                     const selectedImageUri = result.assets[0].uri;

//                     let compressedUri = await compressImage(selectedImageUri, 0.7);
//                     let imageSize = await checkImageSize(compressedUri);

//                     if (imageSize > 5 * 1024 * 1024) {
//                         compressedUri = await compressImage(selectedImageUri, 0.5);
//                         imageSize = await checkImageSize(compressedUri);
//                     }

//                     if (imageSize > 5 * 1024 * 1024) {
//                         compressedUri = await compressImage(selectedImageUri, 0.3);
//                         imageSize = await checkImageSize(compressedUri);
//                     }

//                     if (imageSize > 5 * 1024 * 1024) {
//                         compressedUri = await compressImage(selectedImageUri, 0.15);
//                         imageSize = await checkImageSize(compressedUri);
//                     }

//                     if (imageSize > 5 * 1024 * 1024) {
//                         Alert.alert("خطأ", "الصورة كبيرة جداً حتى بعد الضغط. يرجى اختيار صورة أصغر");
//                         return;
//                     }

//                     setImage(compressedUri);
//                 } catch (compressionError) {
//                     console.error("Image compression error:", compressionError);
//                     Alert.alert("خطأ", "حدث خطأ في معالجة الصورة");
//                 } finally {
//                     setImageProcessing(false);
//                 }
//             }
//         } catch (error) {
//             console.error("Image picker error:", error);
//             Alert.alert("خطأ", "حدث خطأ في اختيار الصورة");
//             setImageProcessing(false);
//         }
//     };

//     const completeProfile = async () => {
//         if (!validateForm()) return;

//         try {
//             setLoading(true);

//             const normalized = normalizeUsername(username);

//             let avatarUrl = null;

//             if (image) {
//                 try {
//                     const fileExt = image.split('.').pop()?.toLowerCase() || 'jpg';
//                     const fileName = `${user.id}-${Date.now()}.${fileExt}`;

//                     const allowedFormats = ['jpg', 'jpeg', 'png', 'webp'];
//                     if (!allowedFormats.includes(fileExt)) {
//                         Alert.alert("خطأ", "نوع الصورة غير مدعوم. يرجى استخدام JPG، PNG، أو WebP");
//                         return;
//                     }

//                     const response = await fetch(image);
//                     if (!response.ok) {
//                         throw new Error('Failed to fetch image');
//                     }

//                     const arrayBuffer = await response.arrayBuffer();

//                     const mimeType = fileExt === 'jpg' ? 'image/jpeg' : `image/${fileExt}`;
//                     const { error: errorImage } = await supabase.storage
//                         .from('avatars')
//                         .upload(fileName, arrayBuffer, {
//                             contentType: mimeType,
//                             upsert: false
//                         });

//                     if (errorImage) {
//                         console.error("Image upload error:", errorImage);
//                         Alert.alert("خطأ", "فشل في رفع الصورة. يرجى المحاولة مرة أخرى");
//                         return;
//                     }

//                     const { data } = supabase.storage
//                         .from('avatars')
//                         .getPublicUrl(fileName);

//                     avatarUrl = data.publicUrl;
//                 } catch (imageError) {
//                     console.error("Image processing error:", imageError);
//                     Alert.alert("خطأ", "حدث خطأ في معالجة الصورة");
//                     return;
//                 }
//             }

//             const { error } = await supabase
//                 .from('profiles')
//                 .upsert({
//                     id: user.id,
//                     username: normalized,
//                     avatar_url: avatarUrl,
//                     device_id: deviceId,
//                     updated_at: new Date().toISOString(),
//                 }, {
//                     onConflict: 'id'
//                 });

//             if (error) {
//                 const isDuplicate = (error as any)?.code === '23505' ||
//                     (typeof error.message === 'string' && error.message.toLowerCase().includes('duplicate key'));
//                 if (isDuplicate) {
//                     Alert.alert("خطأ", "اسم المستخدم مستخدم بالفعل");
//                     return;
//                 }
//                 console.error("Profile update error:", error);
//                 throw error;
//             }

//             const metadata: Record<string, any> = { profile_completed: true };
//             if (phone?.trim()) {
//                 metadata.phone = phone.trim();
//             }
//             const { error: errorUser } = await supabase.auth.updateUser({ data: metadata });
//             if (errorUser) {
//                 console.error("User metadata update error:", errorUser);
//             }

//             Alert.alert("نجح", "تم إكمال الملف الشخصي بنجاح");
//             useStore.setState({ isCompleteProfile: true });

//             if (navigation) {
//                 navigation.navigate("stacks/main-stack/index");
//             }

//         } catch (error) {
//             console.error("Complete profile error:", error);
//             Alert.alert("خطأ", getLocalizedError(error));
//         } finally {
//             setLoading(false);
//         }
//     }

//     return (
//         <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
//             <View className="flex-1 items-center justify-center gap-md p-4 min-h-screen">
//                 <Text className="text-text-primary text-2xl font-bold mb-6">إكمال الملف الشخصي</Text>

//                 <View className="items-center mb-sm">
//                     {imageProcessing ? (
//                         <View className="w-32 h-32 rounded-full bg-gray-700 items-center justify-center border-2 border-primary-600">
//                             <Text className="text-primary-600 text-xs text-center">جاري المعالجة...</Text>
//                         </View>
//                     ) : image ? (
//                         <TouchableOpacity onPress={pickImage} disabled={loading || imageProcessing}>
//                             <Image source={{ uri: image }} className="w-32 h-32 rounded-full border-2 border-primary-600" />
//                             <View className="absolute bottom-0 right-0 bg-primary-600 rounded-full p-2">
//                                 <Camera size={16} color={getThemeColors().white} />
//                             </View>
//                         </TouchableOpacity>
//                     ) : (
//                         <TouchableOpacity onPress={pickImage} disabled={loading || imageProcessing}>
//                             <View className="w-32 h-32 rounded-full bg-gray-700 items-center justify-center border-2 border-gray-500">
//                                 <Camera size={32} color={getThemeColors().white} />
//                             </View>
//                         </TouchableOpacity>
//                     )}
//                     <Text className="text-text-secondary text-sm mt-sm text-center">
//                         {imageProcessing ? "جاري ضغط الصورة..." : "اضغط لإضافة صورة شخصية (اختياري)"}
//                     </Text>
//                 </View>

//                 <Input
//                     rightIcon={<AtSign size={24} color={getThemeColors().text.primary} />}
//                     placeholder="اسم المستخدم (مطلوب)"
//                     value={username}
//                     onChangeText={(text) => {
//                         const filtered = text.replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, "").slice(0, 20);
//                         setUsername(filtered);
//                     }}
//                     inputMode="text"
//                     maxLength={20}
//                     editable={!loading}
//                 />

//                 <View className="flex-row gap-sm mb-md ml-auto mr-sm">
//                     <Text className="text-text-secondary flex-1 text-sm text-right">
//                         اسم المستخدم يساعد الآخرين في التعرف عليك. استخدم حروف وأرقام فقط (3-20 حرف)
//                     </Text>
//                     <CircleQuestionMark size={16} color={getThemeColors().text.secondary} />
//                 </View>

//                 <Input
//                     rightIcon={<PhoneIcon size={24} color={getThemeColors().text.primary} />}
//                     leftIcon={
//                         <Text className="text-text-secondary bg-gray-200 px-sm py-1 rounded-lg font-bold text-xs">
//                             +964 | العراق
//                         </Text>
//                     }
//                     placeholder="07xxxxxxxx (اختياري)"
//                     value={phone}
//                     onChangeText={(text) => {
//                         const filtered = text.replace(/[^0-9]/g, "").slice(0, 11);
//                         setPhone(filtered);
//                     }}
//                     inputMode="tel"
//                     keyboardType="phone-pad"
//                     maxLength={11}
//                     editable={!loading}
//                 />

//                 <View className="flex-row gap-sm mb-md ml-auto mr-sm">
//                     <Text className="text-text-secondary flex-1 text-sm text-right">
//                         رقم الهاتف اختياري ولكن يساعد في استرداد الحساب. يجب أن يبدأ بـ 07
//                     </Text>
//                     <CircleQuestionMark size={16} color={getThemeColors().text.secondary} />
//                 </View>

//                 <View className="w-full">
//                     <Button
//                         title={
//                             loading ? "جاري الحفظ..." :
//                             imageProcessing ? "جاري معالجة الصورة..." :
//                             "إكمال الملف الشخصي"
//                         }
//                         disabled={loading || imageProcessing || !username.trim() || username.trim().length < 3}
//                         onPress={completeProfile}
//                         color={getThemeColors().primary[500]}
//                         contentColor={getThemeColors().white}
//                     />
//                 </View>
//             </View>
//         </ScrollView>
//     );
// }
export default function CompleteProfile({
  navigation,
}: {
  navigation?: NavigationProp;
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("");
  const [usernameStatus, setUsernameStatus] = useState<string>("empty");
  const [phone, setPhone] = useState("");
  const { user, profile, setProfile } = useStore();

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
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("صلاحية مطلوبة", "يرجى السماح بالوصول إلى الصور");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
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
      Alert.alert("خطأ", err?.message || "فشل اختيار/رفع الصورة");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    setCurrentStep(profile?.avatar_url ? 1 : 0);
  }, [profile]);

  const checkUsername = async () => {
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
      Alert.alert("خطأ", "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى");
    }
  };

  const steps = [
    {
      title: "حدد الصورة الشخصية",
      description: "حدد الصورة الشخصية",
      content: (
        <View className="px-lg py-md flex-1 items-center justify-between">
          <View className="items-center mb-md flex-1 justify-center">
            <TouchableOpacity onPress={pickImage} disabled={uploading}>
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
            onPress={() =>
              setCurrentStep((s) => Math.min(s + 1, steps.length - 1))
            }
            leftIcon={<ArrowLeft size={24} color={getThemeColors().white} />}
            disabled={uploading || !uploadedUrl}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
            className="w-full"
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
            onPress={() =>
              usernameStatus === "available"
                ? setCurrentStep(2)
                : checkUsername()
            }
            leftIcon={
              usernameStatus === "available" ? (
                <ArrowLeft size={24} color={getThemeColors().white} />
              ) : null
            }
            disabled={username.length < 3}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
            className="w-full"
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
            onPress={() => SubmitPhone()}
            leftIcon={<ArrowLeft size={24} color={getThemeColors().white} />}
            color={getThemeColors().primary[800]}
            contentColor="#ffffff"
            className="w-full"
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
            className="w-full"
          />
        </View>
        {steps[currentStep].content}
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
