import { getThemeColors } from "@/theme";
import React from "react";
import {
  ActivityIndicator,
  GestureResponderEvent,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type ButtonProps = {
  title: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "outlined" | "text";
  color?: string;
  size?: "small" | "medium" | "large";
  className?: string;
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
  textClassName = "",
  contentColor = getThemeColors().text.primary,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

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

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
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
        <Text 
          className={["font-semibold text-base", textClassName].join(" ")}
          style={{ color: contentColor }}
        >
          {title}
        </Text>
        {rightIcon && rightIcon}
        {children && children}
      </View>
    </TouchableOpacity>
  );
}