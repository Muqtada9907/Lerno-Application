import CText from "@/components/CustomTextCom";
import { useStore } from "@/hooks/useStore";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Dimensions, View } from "react-native";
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

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = 50;

const male =
  "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/MaleCharacter.png";
const female =
  "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/avatars/femaleCharacter.png";

const avatars = [
  { uri: male, label: "ذكر", gender: "male" },
  { uri: female, label: "أنثى", gender: "female" },
];

export default function ChoseProfilePicture() {
  const { profile, setProfile } = useStore();
  const currentIndex = useSharedValue(profile?.gender === "female" ? 1 : 0);
  const translateX = useSharedValue(0);

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const updateGender = (index: number) => {
    const gender = avatars[index].gender;
    setProfile({ ...profile, gender });
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      const shouldSwipeLeft =
        event.translationX < -SWIPE_THRESHOLD && currentIndex.value < avatars.length - 1;
      const shouldSwipeRight =
        event.translationX > SWIPE_THRESHOLD && currentIndex.value > 0;

      if (shouldSwipeLeft) {
        currentIndex.value = currentIndex.value + 1;
        runOnJS(triggerHaptic)();
        runOnJS(updateGender)(currentIndex.value);
      } else if (shouldSwipeRight) {
        currentIndex.value = currentIndex.value - 1;
        runOnJS(triggerHaptic)();
        runOnJS(updateGender)(currentIndex.value);
      }

      translateX.value = withSpring(0, { damping: 100, stiffness: 200 });
    });

  const tapGesture = Gesture.Tap().onEnd((event) => {
    const tapX = event.x;
    const centerX = SCREEN_WIDTH / 2;

    if (tapX < centerX && currentIndex.value > 0) {
      // Tapped left side - go to previous
      currentIndex.value = currentIndex.value - 1;
      runOnJS(triggerHaptic)();
      runOnJS(updateGender)(currentIndex.value);
    } else if (tapX > centerX && currentIndex.value < avatars.length - 1) {
      // Tapped right side - go to next
      currentIndex.value = currentIndex.value + 1;
      runOnJS(triggerHaptic)();
      runOnJS(updateGender)(currentIndex.value);
    }
  });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const maleAvatarStyle = useAnimatedStyle(() => {
    const baseOffset = (0 - currentIndex.value) * SCREEN_WIDTH * 0.6;
    const dragOffset = translateX.value * 0.5;
    const totalOffset = baseOffset + dragOffset;

    const scale = interpolate(
      Math.abs(baseOffset),
      [0, SCREEN_WIDTH * 0.6],
      [1, 0.7]
    );

    const opacity = interpolate(
      Math.abs(baseOffset),
      [0, SCREEN_WIDTH * 0.6],
      [1, 0.5]
    );

    return {
      transform: [
        { translateX: withTiming(totalOffset, { duration: 200, easing: Easing.out(Easing.cubic) }) },
        { scale: withTiming(scale, { duration: 200 }) },
      ],
      opacity: withTiming(opacity, { duration: 200 }),
      zIndex: 0 === Math.round(currentIndex.value) ? 10 : 1,
    };
  });

  const femaleAvatarStyle = useAnimatedStyle(() => {
    const baseOffset = (1 - currentIndex.value) * SCREEN_WIDTH * 0.6;
    const dragOffset = translateX.value * 0.5;
    const totalOffset = baseOffset + dragOffset;

    const scale = interpolate(
      Math.abs(baseOffset),
      [0, SCREEN_WIDTH * 0.6],
      [1, 0.7]
    );

    const opacity = interpolate(
      Math.abs(baseOffset),
      [0, SCREEN_WIDTH * 0.6],
      [1, 0.5]
    );

    return {
      transform: [
        { translateX: withTiming(totalOffset, { duration: 200, easing: Easing.out(Easing.cubic) }) },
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
    opacity: withTiming(currentIndex.value < avatars.length - 1 ? 0.8 : 0, { duration: 200 }),
  }));

  return (
    <View className="items-center justify-end flex-1">
      <GestureDetector gesture={composedGesture}>
        <View className="relative w-full flex-1 items-center justify-center">
          {/* Left Arrow */}
          <Animated.View
            style={leftArrowStyle}
            className="absolute left-4 top-1/2 z-20"
          >
            <ChevronLeft size={40} color="white" />
          </Animated.View>

          {/* Avatars */}
          {avatars.map((avatar, index) => (
            <Animated.View
              key={avatar.gender}
              style={[
                avatarStyles[index],
                { position: "absolute" },
              ]}
              className="items-center"
            >
              <View className="w-[180px] h-[180px] rounded-full overflow-hidden">
                <Image
                  source={{ uri: avatar.uri }}
                  style={{ width: "100%", height: "100%" }}
                  cachePolicy="memory-disk"
                />
              </View>
              <CText className="text-white text-center text-2xl font-fsalbert-bold mt-md">
                {avatar.label}
              </CText>
            </Animated.View>
          ))}

          {/* Right Arrow */}
          <Animated.View
            style={rightArrowStyle}
            className="absolute right-4 top-1/2 z-20"
          >
            <ChevronRight size={40} color="white" />
          </Animated.View>
        </View>
      </GestureDetector>

      <CText className="text-white text-center mx-xl text-2xl font-fsalbert-bold">
        اختر الجنس
      </CText>
      <CText className="text-gray-300 text-center mx-2xl text-lg font-fsalbert-light">
        اسحب لليمين او اليسار للاختيار
      </CText>
    </View>
  );
}
