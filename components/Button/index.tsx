import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import React from "react";
import {
  ActivityIndicator,
  GestureResponderEvent,
  TouchableOpacity,
  View
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type ButtonProps = {
  title?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "outlined" | "text";
  color?: string;
  size?: "small" | "medium" | "large";
  className?: string;
  viewClassName?: string;
  activeOpacity?: number;
  textClassName?: string;
  children?: React.ReactNode;
  contentColor?: string;
};

export default function Button({
  title,
  leftIcon,
  rightIcon,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
  color = "#3b82f6",
  size = "medium",
  className = "",
  viewClassName = "",
  activeOpacity = 1,
  textClassName = "",
  contentColor = getThemeColors().text.primary,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const fadeAnim = useSharedValue(1);

  const containerStyle = (() => {
    switch (variant) {
      case "outlined":
        return { backgroundColor: "transparent", borderWidth: 1, borderColor: color };
      case "text":
        return { backgroundColor: "transparent", borderWidth: 0 };
      case "primary":
      default:
        return { backgroundColor: color };
    }
  })();

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: fadeAnim.value,
    };
  });

  const handlePressIn = () => {
    if (isDisabled) return;
    fadeAnim.value = withTiming(0.1, { duration: 100 });
  };

  const handlePressOut = () => {
    if (isDisabled) return;
    fadeAnim.value = withTiming(1, { duration: 100 });
  };

  const handlePress = (event: GestureResponderEvent) => {
    if (isDisabled) return;
    if (onPress) {
      onPress(event);
    }
  };

  return (
    <Animated.View style={animatedStyle} className={viewClassName}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={activeOpacity}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        style={containerStyle}
        className={[
          "rounded-lg flex-row items-center justify-center",
          variant === "outlined" ? "border" : "",
          isDisabled ? "opacity-60" : "opacity-100",
          size === "small" ? "py-xs px-sm" : size === "medium" ? "py-3 px-sm" : "py-sm px-6",
          className
        ].join(" ")}
        {...props}
      >
        <View className="flex-row items-center justify-center gap-sm">
          {loading && (
            <ActivityIndicator 
              size="small" 
              color={contentColor} 
              className="mr-xs" 
            />
          )}
          {leftIcon && leftIcon}
          {title && (
          <CText 
            className={["font-semibold", textClassName].join(" ")}
            style={{ color: contentColor }}
          >
            {title}
          </CText>
          )}
          {rightIcon && rightIcon}
          {children && children}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}