import { getThemeColors } from "@/theme";
import { EyeIcon, EyeOffIcon } from "lucide-react-native";
import { useState } from "react";
import { TextInput, TextInputProps, TouchableOpacity, View } from "react-native";

interface InputProps extends TextInputProps {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
}

export default function Input({
  leftIcon,
  rightIcon,
  placeholder,
  onChangeText,
  isPassword = false,
  className = "",
  ...props
}: InputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  return (
    <View className={["flex-row items-center bg-background-secondary rounded-lg gap-md px-md mx-", className].join(" ")}>
      {leftIcon}
      
      <TextInput
        className="flex-1 placeholder:font-fsalbert-light text-text-primary focus:text-text-primary w-[calc(100%-24px)] h-[48px] py-sm my-sm text-right"
        autoCorrect={false}
        autoComplete="off"
        secureTextEntry={isPassword && !isPasswordVisible}
        onChangeText={(text) => {
          onChangeText?.(text);
        }}
        placeholder={placeholder}
        placeholderTextColor={getThemeColors().text.secondary}
        {...props}
      />

      {isPassword ? (
        <TouchableOpacity onPress={togglePasswordVisibility}>
          {isPasswordVisible ? (
            <EyeOffIcon
              size={24}
              stroke={getThemeColors().text.primary}
            />
          ) : (
            <EyeIcon
              size={24}
              stroke={getThemeColors().text.secondary}
            />
          )}
        </TouchableOpacity>
      ) : (
        rightIcon
      )}
    </View>
  );
}