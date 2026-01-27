import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import React from "react";
import { Pressable, PressableProps } from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import CText from "../../CustomTextCom";

interface TallButtonProps {
  title?: string;
  onPress?: () => void;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  className?: string;
  props?: PressableProps;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function TallButton({
  title,
  onPress,
  icon,
  iconPosition = "left",
  className,
  props,
}: TallButtonProps) {
  const isPressed = useSharedValue(false);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      shadowOffset: {
        width: 0,
        height: withTiming(isPressed.value ? 0 : 6, {
          duration: isPressed.value ? 50 : 150,
        }),
      },
      transform: [
        {
          translateY: withTiming(isPressed.value ? 0 : -6, {
            duration: isPressed.value ? 50 : 150,
          }),
        },
      ],
    };
  });

  return (
    <AnimatedPressable
      {...props}
      onPress={onPress}
      onPressIn={() => {
        isPressed.value = true;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      }}
      onPressOut={() => {
        isPressed.value = false;
      }}
      className={`bg-primary-500 border-2 border-primary-900 p-sm rounded-lg flex-row items-center justify-center gap-sm ${className}`}
      style={[
        {
          shadowColor: getThemeColors().primary[900],
          shadowOpacity: 1,
          shadowRadius: 0,
          elevation: 0,
          marginTop: 6,
        },
        animatedStyle,
      ]}
    >
      {icon && iconPosition === "right" && icon}
      {title && (
        <CText className="text-white font-fsalbert-bold text-xl">{title}</CText>
      )}
      {icon && iconPosition === "left" && icon}
    </AnimatedPressable>
  );
}
