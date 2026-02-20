import { FaceBookIcon, InstagramIcon, TelegramIcon } from "@/assets/custom-icons";
import CText from "@/components/CustomTextCom";
import ParallaxScrollView from "@/components/ParallaxScrollView";
import Input from "@/components/TextInput";
import { useDeleteAccount } from "@/hooks/functions/DeleteAccount";
import { useKeyboardHeight } from "@/hooks/functions/GetKeyboardHight";
import { useLogout } from "@/hooks/functions/LogOut";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useBottomSheetModal } from "@gorhom/bottom-sheet";
import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  AtSign,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  LogOutIcon,
  MapPinIcon,
  PhoneIcon,
  TrashIcon,
  UserIcon,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Keyboard,
  Linking,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import ProfileOptions from "../../profile-options";

type RuleStatus = "valid" | "invalid" | "neutral" | "checking";
type UsernameStatus = "idle" | "checking" | "available" | "taken";

interface Rule {
  label: string;
  check: (value: string) => RuleStatus;
}

const RuleIndicator = ({
  status,
  label,
}: {
  status: RuleStatus;
  label: string;
}) => {
  const colors = {
    valid: { icon: "#4ade80", text: "text-green-400", bg: "bg-green-500/20" },
    invalid: { icon: "#f87171", text: "text-red-400", bg: "bg-red-500/20" },
    neutral: { icon: "#9ca3af", text: "text-gray-400", bg: "bg-gray-500/20" },
    checking: {
      icon: "#fbbf24",
      text: "text-yellow-400",
      bg: "bg-yellow-500/20",
    },
  };

  return (
    <View className="flex-row items-center gap-sm">
      <CText
        className={`text-right text-sm font-fsalbert-light ${colors[status].text}`}
      >
        {label}
      </CText>
      <View
        className={`w-5 h-5 rounded-full items-center justify-center ${colors[status].bg}`}
      >
        {status === "checking" ? (
          <ActivityIndicator size={10} color={colors[status].icon} />
        ) : status === "valid" ? (
          <Check size={12} color={colors[status].icon} />
        ) : status === "invalid" ? (
          <X size={12} color={colors[status].icon} />
        ) : (
          <Circle size={12} color={colors[status].icon} />
        )}
      </View>
    </View>
  );
};

const usernameRules: Rule[] = [
  {
    label: "بين 3-20 حرف",
    check: (v) => {
      if (!v) return "neutral";
      return v.length >= 3 && v.length <= 20 ? "valid" : "invalid";
    },
  },
  {
    label: "يبدأ بحرف إنجليزي",
    check: (v) => {
      if (!v) return "neutral";
      return /^[a-zA-Z]/.test(v) ? "valid" : "invalid";
    },
  },
  {
    label: "أحرف إنجليزية وأرقام و _ فقط",
    check: (v) => {
      if (!v) return "neutral";
      return /^[a-zA-Z0-9_]+$/.test(v) ? "valid" : "invalid";
    },
  },
  {
    label: "بدون __ متتالية",
    check: (v) => {
      if (!v) return "neutral";
      return !/__/.test(v) ? "valid" : "invalid";
    },
  },
  {
    label: "لا ينتهي بـ _",
    check: (v) => {
      if (!v) return "neutral";
      return !/_$/.test(v) ? "valid" : "invalid";
    },
  },
];

function UsernameChangeModal({
  oldUsername,
  userId,
}: {
  oldUsername: string;
  userId: string;
}) {
  const { dismiss } = useBottomSheetModal();
  const { setProfile, profile } = useStore();
  const [username, setUsername] = useState(oldUsername || "");
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>("idle");
  const keyboardHeight = useKeyboardHeight();
  const trimmed = username.trim();
  const allRulesValid = usernameRules.every(
    (rule) => rule.check(trimmed) === "valid"
  );
  const isUnchanged = trimmed === oldUsername;
  const isChecking = usernameStatus === "checking";
  const canSubmit = allRulesValid && !isUnchanged && !isChecking;

  const getUniqueStatus = (): RuleStatus => {
    if (!trimmed || !allRulesValid) return "neutral";
    if (isUnchanged) return "neutral";
    if (isChecking) return "checking";
    if (usernameStatus === "available") return "valid";
    if (usernameStatus === "taken") return "invalid";
    return "neutral";
  };

  const handleConfirm = async () => {
    if (!canSubmit) return;

    setUsernameStatus("checking");

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ username: trimmed })
        .eq("id", userId);

      if (error) {
        // If update fails, username is taken (unique constraint)
        setUsernameStatus("taken");
      } else {
        // Success - update local state and dismiss
        setUsernameStatus("available");
        setProfile({
          ...profile,
          username: trimmed,
        });
        dismiss();
      }
    } catch {
      setUsernameStatus("taken");
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View className="items-center justify-center m-lg gap-lg">
        <CText className="text-lg" style={{ color: getThemeColors().text.primary }}>
          اختر اسم المستخدم الجديد
        </CText>
        <Input
          placeholder="اسم المستخدم"
          value={username}
          onChangeText={(text) => {
            setUsername(text.toLowerCase().replace(/\s/g, ""));
            setUsernameStatus("idle");
          }}
          editable={usernameStatus !== "checking"}
          className="border-[0.5px] border-dashed border-gray-300 rounded-lg"
          style={{ color: getThemeColors().text.primary }}
          rightIcon={<AtSign size={24} color={getThemeColors().text.primary} />}
          leftIcon={
            <CText
              className={`text-sm ${username.length > 20 ? "text-red-400" : "text-gray-300"}`}
            >
              {username.length}/20
            </CText>
          }
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View className="items-end justify-center gap-sm w-full"
          style={{ paddingBottom: keyboardHeight }}
        >
          {usernameRules.map((rule, index) => (
            <RuleIndicator
              key={index}
              status={rule.check(trimmed)}
              label={rule.label}
            />
          ))}
          <RuleIndicator
            status={getUniqueStatus()}
            label={
              isChecking
                ? "جارٍ التحقق..."
                : usernameStatus === "taken"
                  ? "اسم المستخدم مستخدم"
                  : usernameStatus === "available"
                    ? "اسم المستخدم متاح"
                    : isUnchanged
                      ? "اسم المستخدم الحالي"
                      : "اسم فريد (سيتم التحقق)"
            }
          />
        </View>
        <View className="flex-row items-center gap-md w-full">
          <TouchableOpacity
            className={`flex-1 items-center justify-center rounded-lg p-md ${canSubmit ? "bg-primary-500" : "bg-gray-600"}`}
            onPress={handleConfirm}
            disabled={!canSubmit}
          >
            {isChecking ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <CText className="text-white">تاكيد</CText>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
            onPress={() => dismiss()}
            disabled={isChecking}
          >
            <CText className="text-white">الغاء</CText>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

function DisplayNameChangeModal({
  oldDisplayName,
  userId,
}: {
  oldDisplayName: string;
  userId: string;
}) {
  const { dismiss } = useBottomSheetModal();
  const { setUser, user } = useStore();
  const [displayName, setDisplayName] = useState(oldDisplayName || "");
  const [loading, setLoading] = useState(false);
  const keyboardHeight = useKeyboardHeight();
  const handleConfirm = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.updateUser({
        data: {
          display_name: displayName,
          name: displayName,
        },
      });

      if (error) {
        console.error(error);
      } else {
        setUser(data.user);
        dismiss();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View className="items-center justify-center m-lg gap-lg">
        <CText className="text-text-primary text-lg" style={{ color: getThemeColors().text.primary }}>
          اختر الاسم الثلاثي الجديد
        </CText>
        <Input
          placeholder="الاسم الثلاثي"
          value={displayName}
          onChangeText={(text) => {
            setDisplayName(text);
          }}
          className="border-[0.5px] border-dashed border-gray-300 rounded-lg"
          style={{ color: getThemeColors().text.primary }}
          rightIcon={<UserIcon size={24} color={getThemeColors().text.primary} />}
        />
        <View
          className="flex-row items-center gap-md w-full"
          style={{ paddingBottom: keyboardHeight }}
        >
          <TouchableOpacity
            className="flex-1 items-center justify-center rounded-lg p-md bg-primary-500"
            onPress={handleConfirm}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <CText className="text-white">تاكيد</CText>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
            onPress={() => dismiss()}
          >
            <CText className="text-white">الغاء</CText>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableWithoutFeedback>
  )
}

const MALE_AVATAR =
  "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/MaleCharacter.png";
const FEMALE_AVATAR =
  "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/femaleCharacter.png";
const AVATAR_OPTIONS = [
  { uri: MALE_AVATAR, label: "ذكر", gender: "male" },
  { uri: FEMALE_AVATAR, label: "أنثى", gender: "female" },
];
const SWIPE_THRESHOLD = 50;

function AvatarChangeModal({
  oldAvatarUrl,
  userId,
}: {
  oldAvatarUrl: string;
  userId: string;
}) {
  const { dismiss } = useBottomSheetModal();
  const { profile, setProfile } = useStore();
  const [loading, setLoading] = useState(false);

  const isFemale =
    oldAvatarUrl?.includes("female") || oldAvatarUrl?.includes("Female");
  const [selectedGender, setSelectedGender] = useState(
    isFemale ? "female" : "male"
  );

  const currentIndex = useSharedValue(isFemale ? 1 : 0);
  const translateX = useSharedValue(0);
  const screenWidth = Dimensions.get("window").width;

  const oldGender = isFemale ? "female" : "male";
  const isUnchanged = selectedGender === oldGender;
  const canSubmit = !isUnchanged && !loading;

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const updateSelection = (index: number) => {
    setSelectedGender(AVATAR_OPTIONS[index].gender);
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      const shouldSwipeLeft =
        event.translationX < -SWIPE_THRESHOLD &&
        currentIndex.value < AVATAR_OPTIONS.length - 1;
      const shouldSwipeRight =
        event.translationX > SWIPE_THRESHOLD && currentIndex.value > 0;

      if (shouldSwipeLeft) {
        currentIndex.value = currentIndex.value + 1;
        runOnJS(triggerHaptic)();
        runOnJS(updateSelection)(currentIndex.value);
      } else if (shouldSwipeRight) {
        currentIndex.value = currentIndex.value - 1;
        runOnJS(triggerHaptic)();
        runOnJS(updateSelection)(currentIndex.value);
      }

      translateX.value = withSpring(0, { damping: 100, stiffness: 200 });
    });

  const tapGesture = Gesture.Tap().onEnd((event) => {
    const tapX = event.x;
    const centerX = screenWidth / 2;

    if (tapX < centerX && currentIndex.value > 0) {
      currentIndex.value = currentIndex.value - 1;
      runOnJS(triggerHaptic)();
      runOnJS(updateSelection)(currentIndex.value);
    } else if (
      tapX > centerX &&
      currentIndex.value < AVATAR_OPTIONS.length - 1
    ) {
      currentIndex.value = currentIndex.value + 1;
      runOnJS(triggerHaptic)();
      runOnJS(updateSelection)(currentIndex.value);
    }
  });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const maleAvatarStyle = useAnimatedStyle(() => {
    const baseOffset = (0 - currentIndex.value) * 120;
    const dragOffset = translateX.value * 0.5;
    const totalOffset = baseOffset + dragOffset;

    const scale = interpolate(Math.abs(baseOffset), [0, 120], [1, 0.7]);
    const opacity = interpolate(Math.abs(baseOffset), [0, 120], [1, 0.5]);

    return {
      transform: [
        {
          translateX: withTiming(totalOffset, {
            duration: 200,
            easing: Easing.out(Easing.cubic),
          }),
        },
        { scale: withTiming(scale, { duration: 200 }) },
      ],
      opacity: withTiming(opacity, { duration: 200 }),
      zIndex: 0 === Math.round(currentIndex.value) ? 10 : 1,
    };
  });

  const femaleAvatarStyle = useAnimatedStyle(() => {
    const baseOffset = (1 - currentIndex.value) * 120;
    const dragOffset = translateX.value * 0.5;
    const totalOffset = baseOffset + dragOffset;

    const scale = interpolate(Math.abs(baseOffset), [0, 120], [1, 0.7]);
    const opacity = interpolate(Math.abs(baseOffset), [0, 120], [1, 0.5]);

    return {
      transform: [
        {
          translateX: withTiming(totalOffset, {
            duration: 200,
            easing: Easing.out(Easing.cubic),
          }),
        },
        { scale: withTiming(scale, { duration: 200 }) },
      ],
      opacity: withTiming(opacity, { duration: 200 }),
      zIndex: 1 === Math.round(currentIndex.value) ? 10 : 1,
    };
  });

  const avatarStyles = [maleAvatarStyle, femaleAvatarStyle];

  const leftArrowStyle = useAnimatedStyle(() => ({
    opacity: withTiming(currentIndex.value > 0 ? 0.8 : 0, { duration: 200 }),
  }));

  const rightArrowStyle = useAnimatedStyle(() => ({
    opacity: withTiming(
      currentIndex.value < AVATAR_OPTIONS.length - 1 ? 0.8 : 0,
      { duration: 200 }
    ),
  }));

  const handleConfirm = async () => {
    if (!canSubmit) return;

    try {
      setLoading(true);
      const newAvatarUrl =
        selectedGender === "male" ? MALE_AVATAR : FEMALE_AVATAR;

      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: newAvatarUrl })
        .eq("id", userId);

      if (error) {
        console.error(error);
      } else {
        setProfile({ ...profile, avatar_url: newAvatarUrl });
        dismiss();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="items-center justify-center m-lg gap-lg">
      <CText className="text-text-primary text-lg" style={{ color: getThemeColors().text.primary }}>
        اختر الصورة الشخصية الجديدة
      </CText>

      <GestureDetector gesture={composedGesture}>
        <View className="relative w-full h-[180px] items-center justify-center">
          {/* Left Arrow */}
          <Animated.View
            style={leftArrowStyle}
            className="absolute left-4 z-20"
          >
            <ChevronLeft size={32} color={getThemeColors().text.primary} />
          </Animated.View>

          {/* Avatars */}
          {AVATAR_OPTIONS.map((avatar, index) => (
            <Animated.View
              key={avatar.gender}
              style={[avatarStyles[index], { position: "absolute" }]}
              className="items-center"
            >
              <View className="w-[120px] h-[120px] rounded-full overflow-hidden">
                <Image
                  source={{ uri: avatar.uri }}
                  style={{ width: "100%", height: "100%" }}
                  cachePolicy="memory-disk"
                />
              </View>
              <CText className="text-text-primary text-center text-lg font-fsalbert-bold mt-sm">
                {avatar.label}
              </CText>
            </Animated.View>
          ))}

          {/* Right Arrow */}
          <Animated.View
            style={rightArrowStyle}
            className="absolute right-4 z-20"
          >
            <ChevronRight size={32} color={getThemeColors().text.primary} />
          </Animated.View>
        </View>
      </GestureDetector>

      <CText className="text-text-muted text-center text-sm" style={{ color: getThemeColors().text.muted }}>
        اسحب أو انقر للاختيار
      </CText>

      <View className="flex-row items-center gap-md w-full">
        <TouchableOpacity
          className={`flex-1 items-center justify-center rounded-lg p-md ${canSubmit ? "bg-primary-500" : "bg-gray-600"}`}
          onPress={handleConfirm}
          disabled={!canSubmit}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <CText className="text-white">تاكيد</CText>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
          onPress={() => dismiss()}
          disabled={loading}
        >
          <CText className="text-white">الغاء</CText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const phoneRules: Rule[] = [
  {
    label: "يجب أن يكون 11 رقم",
    check: (v) => {
      if (!v) return "neutral";
      return v.length === 11 ? "valid" : "invalid";
    },
  },
  {
    label: "يبدأ بـ 07",
    check: (v) => {
      if (!v) return "neutral";
      return v.startsWith("07") ? "valid" : "invalid";
    },
  },
];

function PhoneNumberChangeModal({
  oldPhoneNumber,
  userId,
}: {
  oldPhoneNumber: string;
  userId: string;
}) {
  const { dismiss } = useBottomSheetModal();
  const { setUser } = useStore();
  const [phoneNumber, setPhoneNumber] = useState(oldPhoneNumber || "");
  const [loading, setLoading] = useState(false);
  const keyboardHeight = useKeyboardHeight();

  const trimmed = phoneNumber.trim();
  const allRulesValid = phoneRules.every(
    (rule) => rule.check(trimmed) === "valid"
  );
  const isUnchanged = trimmed === oldPhoneNumber;
  const canSubmit = allRulesValid && !isUnchanged && !loading;

  const handleConfirm = async () => {
    if (!canSubmit) return;

    try {
      setLoading(true);
      const { data, error } = await supabase.auth.updateUser({
        data: {
          phone: trimmed,
        },
      });

      if (error) {
        console.error(error);
      } else {
        setUser(data.user);
        dismiss();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View className="items-center justify-center m-lg gap-lg">
        <CText className="text-lg" style={{ color: getThemeColors().text.primary }}>
          اختر رقم الهاتف الجديد
        </CText>
        <Input
          placeholder="رقم الهاتف"
          value={phoneNumber}
          onChangeText={(text) => {
            // Only allow digits
            setPhoneNumber(text.replace(/[^0-9]/g, ""));
          }}
          editable={!loading}
          maxLength={11}
          keyboardType="phone-pad"
          inputMode="numeric"
          className="border-[0.5px] border-dashed border-gray-300 rounded-lg"
          style={{ color: getThemeColors().text.primary }}
          rightIcon={
            <PhoneIcon size={24} color={getThemeColors().text.primary} />
          }
          leftIcon={
            <CText
              className={`text-sm ${phoneNumber.length > 11 ? "text-red-400" : "text-gray-300"}`}
            >
              {phoneNumber.length}/11
            </CText>
          }
        />
        <View className="items-end justify-center gap-sm w-full"
          style={{ paddingBottom: keyboardHeight }}
        >
          {phoneRules.map((rule, index) => (
            <RuleIndicator
              key={index}
              status={rule.check(trimmed)}
              label={rule.label}
            />
          ))}
          {isUnchanged && trimmed && (
            <RuleIndicator status="neutral" label="رقم الهاتف الحالي" />
          )}
        </View>
        <View className="flex-row items-center gap-md w-full">
          <TouchableOpacity
            className={`flex-1 items-center justify-center rounded-lg p-md ${canSubmit ? "bg-primary-500" : "bg-gray-600"}`}
            onPress={handleConfirm}
            disabled={!canSubmit}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <CText className="text-white">تاكيد</CText>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
            onPress={() => dismiss()}
            disabled={loading}
          >
            <CText className="text-white">الغاء</CText>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

function LogoutConfirmModal({ onConfirm }: { onConfirm: () => void }) {
  const { dismiss } = useBottomSheetModal();

  return (
    <View className="items-center justify-center m-lg gap-lg">
      <CText className="text-text-primary text-lg" style={{ color: getThemeColors().text.primary }}>
        هل انت متآكد من تسجيل خروجك؟
      </CText>
      <View className="flex-row items-center gap-md w-full">
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
          onPress={() => dismiss()}
        >
          <CText className="text-white">الغاء</CText>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md bg-error"
          onPress={onConfirm}
        >
          <CText className="text-white">تاكيد</CText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function DeleteAccountConfirmModal({ onConfirm }: { onConfirm: () => void }) {
  const { dismiss } = useBottomSheetModal();
  const { profile } = useStore();
  const [username, setUsername] = useState("");

  const canSubmit = username === profile?.username;

  return (
    <View className="items-center justify-center m-lg gap-lg">
      <CText className="text-text-primary text-lg" style={{ color: getThemeColors().text.primary }}>
        هل انت متآكد من حذف حسابك؟
      </CText>
      <Input
        placeholder="ادخل اسم المستخدم للتآكيد"
        value={username}
        onChangeText={(text) => setUsername(text)}
        className="border-[0.5px] border-dashed border-warning rounded-lg"
        rightIcon={<UserIcon size={24} color={getThemeColors().text.primary} />}
      />
      <View className="flex-row items-center gap-md w-full">
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
          onPress={() => dismiss()}
        >
          <CText className="text-white">الغاء</CText>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md bg-error"
          onPress={onConfirm}
          disabled={!canSubmit}
        >
          <CText className="text-white">تاكيد</CText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const GOVERNORATES = [
  "بغداد",
  "البصرة",
  "نينوى",
  "أربيل",
  "النجف",
  "كربلاء",
  "السليمانية",
  "دهوك",
  "الأنبار",
  "ديالى",
  "كركوك",
  "صلاح الدين",
  "بابل",
  "ذي قار",
  "واسط",
  "ميسان",
  "المثنى",
  "القادسية",
];
const LOCATION_SWIPE_THRESHOLD = 50;

function LocationItem({
  governorate,
  index,
  currentIndex,
  translateX,
}: {
  governorate: string;
  index: number;
  currentIndex: { value: number };
  translateX: { value: number };
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const diff = index - currentIndex.value;
    const baseOffset = diff * 120;
    const dragOffset = translateX.value * 0.5;
    const totalOffset = baseOffset + dragOffset;

    const absDistance = Math.abs(diff);
    const scale = interpolate(absDistance, [0, 1, 2, 3], [1, 0.85, 0.7, 0.55]);
    const opacity = interpolate(absDistance, [0, 1, 2, 3], [1, 0.7, 0.4, 0.15]);

    return {
      transform: [
        {
          translateX: withSpring(totalOffset, {
            damping: 20,
            stiffness: 150,
            mass: 0.5,
          }),
        },
        {
          scale: withSpring(scale, {
            damping: 20,
            stiffness: 150,
            mass: 0.5,
          }),
        },
      ],
      opacity: withSpring(opacity, {
        damping: 20,
        stiffness: 150,
        mass: 0.5,
      }),
      zIndex: 10 - absDistance,
    };
  });

  return (
    <Animated.View
      style={[animatedStyle, { position: "absolute" }]}
      className="items-center justify-center bg-background-secondary px-xl py-md rounded-xl"
    >
      <CText className="text-center text-xl font-fsalbert-bold" style={{ color: currentIndex.value === index ? getThemeColors().black : getThemeColors().text.secondary }}>
        {governorate}
      </CText>
    </Animated.View>
  );
}

function ChangeLocationModal() {
  const { dismiss } = useBottomSheetModal();
  const { profile, setProfile } = useStore();
  const [loading, setLoading] = useState(false);

  const initialIndex = Math.max(
    0,
    GOVERNORATES.findIndex((g) => g === profile?.governorate)
  );
  const [selectedLocation, setSelectedLocation] = useState(
    profile?.governorate || GOVERNORATES[0]
  );

  const currentIndex = useSharedValue(initialIndex);
  const translateX = useSharedValue(0);
  const screenWidth = Dimensions.get("window").width;

  const isUnchanged = selectedLocation === profile?.governorate;
  const canSubmit = !isUnchanged && !loading;

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const updateSelection = (index: number) => {
    setSelectedLocation(GOVERNORATES[index]);
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      const shouldSwipeLeft =
        event.translationX < -LOCATION_SWIPE_THRESHOLD &&
        currentIndex.value < GOVERNORATES.length - 1;
      const shouldSwipeRight =
        event.translationX > LOCATION_SWIPE_THRESHOLD && currentIndex.value > 0;

      if (shouldSwipeLeft) {
        currentIndex.value = currentIndex.value + 1;
        runOnJS(triggerHaptic)();
        runOnJS(updateSelection)(currentIndex.value);
      } else if (shouldSwipeRight) {
        currentIndex.value = currentIndex.value - 1;
        runOnJS(triggerHaptic)();
        runOnJS(updateSelection)(currentIndex.value);
      }

      translateX.value = withSpring(0, {
        damping: 20,
        stiffness: 150,
        mass: 0.5,
      });
    });

  const tapGesture = Gesture.Tap().onEnd((event) => {
    const tapX = event.x;
    const centerX = screenWidth / 2;

    if (tapX < centerX && currentIndex.value > 0) {
      currentIndex.value = currentIndex.value - 1;
      runOnJS(triggerHaptic)();
      runOnJS(updateSelection)(currentIndex.value);
    } else if (tapX > centerX && currentIndex.value < GOVERNORATES.length - 1) {
      currentIndex.value = currentIndex.value + 1;
      runOnJS(triggerHaptic)();
      runOnJS(updateSelection)(currentIndex.value);
    }
  });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const handleConfirm = async () => {
    if (!canSubmit) return;

    try {
      setLoading(true);
      const { error } = await supabase
        .from("profiles")
        .update({ governorate: selectedLocation })
        .eq("id", profile?.id);

      if (error) {
        console.error(error);
      } else {
        setProfile({ ...profile, governorate: selectedLocation });
        dismiss();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="items-center justify-center m-lg gap-lg">
      <CText className="text-text-primary text-lg" style={{ color: getThemeColors().text.primary }}>اختر المحافظة</CText>

      <GestureDetector gesture={composedGesture}>
        <View className="relative w-full h-[100px] items-center justify-center overflow-hidden">
          {GOVERNORATES.map((governorate, index) => (
            <LocationItem
              key={governorate}
              governorate={governorate}
              index={index}
              currentIndex={currentIndex}
              translateX={translateX}
            />
          ))}
          <View className="absolute top-1/2 left-1/2 w-24 h-12 bg-gray-200 rounded-lg"
            style={{ transform: [{ translateX: "-50%" }, { translateY: "-50%" }] }}
          />
        </View>
      </GestureDetector>

      <View className="flex-row items-center gap-md w-full">
        <TouchableOpacity
          className={`flex-1 items-center justify-center rounded-lg p-md ${canSubmit ? "bg-primary-500" : "bg-gray-600"}`}
          onPress={handleConfirm}
          disabled={!canSubmit}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <CText className="text-white">تاكيد</CText>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md bg-gray-900"
          onPress={() => dismiss()}
          disabled={loading}
        >
          <CText className="text-white">الغاء</CText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function EditProfile() {
  const { profile, user } = useStore();
  const { logout } = useLogout();
  const { deleteAccount } = useDeleteAccount();

  const handleDeleteAccount = async () => {
    await deleteAccount();
  };

  return (
    <ParallaxScrollView
      headerImage={
        <View className="w-full h-full">
          <Image
            source={{ uri: profile?.avatar_url }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
          />
        </View>
      }
      headerContent={
        <View className="items-end justify-end relative w-full h-full">
          <LinearGradient
            colors={["transparent", "rgba(0, 0, 0, 0.5)"]}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
          <CText className="text-white text-2xl text-right font-fsalbert-bold mx-md">
            {user?.user_metadata.display_name || user?.user_metadata.name}
          </CText>

          <CText className="text-white text-lg text-right font-fsalbert-regular mx-md">
            {user?.user_metadata.email}
          </CText>
        </View>
      }
      headerBackgroundColor={{
        dark: getThemeColors().background.primary,
        light: getThemeColors().background.secondary,
      }}
      headerHeight={Dimensions.get("window").width}
    >
      <ProfileOptions
        className="mt-md"
        options={[
          {
            label: "الصورة الشخصية",
            icon: <Camera size={24} color={getThemeColors().primary[500]} />,
            onPress: () => { },
            leftContent: (
              <Image
                source={{ uri: profile?.avatar_url }}
                style={{ width: 24, height: 24, borderRadius: 12 }}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ),
            modal: (
              <AvatarChangeModal
                oldAvatarUrl={profile?.avatar_url || ""}
                userId={user?.id || ""}
              />
            ),
            modalProps: {
              snapPoints: ["75%"],
            },
          },
          {
            label: "اسم المستخدم",
            icon: <AtSign size={24} color={getThemeColors().primary[500]} />,
            onPress: () => { },
            leftContent: (
              <CText className="text-text-primary text-sm font-fsalbert-light">
                @{profile?.username}
              </CText>
            ),
            modal: (
              <UsernameChangeModal
                oldUsername={profile?.username || ""}
                userId={user?.id || ""}
              />
            ),
            modalProps: {
              snapPoints: ["60%"],
              enableDynamicSizing: true,
              enablePanDownToClose: true,
            },
          },
          {
            label: "الاسم الثلاثي",
            icon: <UserIcon size={24} color={getThemeColors().primary[500]} />,
            onPress: () => { },
            leftContent: (
              <CText className="text-text-primary text-sm font-fsalbert-light">
                {user?.user_metadata.display_name || user?.user_metadata.name}
              </CText>
            ),
            modal: (
              <DisplayNameChangeModal
                oldDisplayName={user?.user_metadata.display_name || user?.user_metadata.name || ""}
                userId={user?.id || ""}
              />
            ),
            modalProps: {
              snapPoints: ["75%"],
            },
          },
          {
            label: "رقم الهاتف",
            icon: <PhoneIcon size={24} color={getThemeColors().primary[500]} />,
            onPress: () => { },
            leftContent: (
              <CText className="text-text-primary text-sm font-fsalbert-light">
                {user?.user_metadata.phone}
              </CText>
            ),
            modal: (
              <PhoneNumberChangeModal
                oldPhoneNumber={user?.user_metadata.phone || ""}
                userId={user?.id || ""}
              />
            ),
            modalProps: {
              snapPoints: ["75%"],
            },
          },
        ]}
      />
      <ProfileOptions
        options={[
          {
            label: "الموقع",
            icon: (
              <MapPinIcon size={24} color={getThemeColors().primary[500]} />
            ),
            onPress: () => { },
            leftContent: (
              <CText className="text-text-primary text-sm font-fsalbert-light">
                {profile?.country} / {profile?.governorate}
              </CText>
            ),
            modal: <ChangeLocationModal />,
            modalProps: {
              snapPoints: ["75%"],
            },
          },
          {
            label: "تسجيل الخروج",
            icon: <LogOutIcon size={24} color={getThemeColors().warning} />,
            modal: <LogoutConfirmModal onConfirm={logout} />,
            modalProps: {
              snapPoints: ["75%"],
            },
            onPress: () => { },
          },
          {
            label: "حذف الحساب",
            icon: <TrashIcon size={24} color={getThemeColors().error} />,
            modal: (
              <DeleteAccountConfirmModal onConfirm={handleDeleteAccount} />
            ),
            modalProps: {
              snapPoints: ["75%"],
            },
            onPress: () => { },
          },
        ]}
      />
      {!profile.is_tester && (
        <View className="flex-row justify-center items-center">
          <TouchableOpacity className="p-sm rounded-lg" onPress={() => Linking.openURL("https://www.instagram.com/lerno.iq?")}>
            <InstagramIcon color={getThemeColors().text.primary} size={24} />
          </TouchableOpacity>
          <TouchableOpacity className="p-sm rounded-lg" onPress={() => Linking.openURL("https://www.facebook.com/share/1GcpsD2Uwm/?mibextid=wwXIfr")}>
            <FaceBookIcon color={getThemeColors().text.primary} size={24} />
          </TouchableOpacity>
          <TouchableOpacity className="p-sm rounded-lg" onPress={() => Linking.openURL("https://t.me/@Lerno_regs")}>
            <TelegramIcon color={getThemeColors().text.primary} size={24} />
          </TouchableOpacity>
        </View>
      )}
      <CText className="text-text-primary text-sm text-center font-fsalbert-light mx-md mb-3xl">
        الاصدار {Constants.expoConfig?.version}
      </CText>
    </ParallaxScrollView>
  );
}
