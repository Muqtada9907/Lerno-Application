import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import CText from "../../CustomTextCom";

interface TallSelectButtonProps {
    title?: string;
    onPress?: (value: boolean) => void;
    className?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function TallSelectButton({ title, onPress, className }: TallSelectButtonProps) {
    const isPressed = useSharedValue(false);
    const [isSelected, setIsSelected] = useState(false);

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
            onPress={() => {
                isPressed.value = !isPressed.value;
                setIsSelected(!isSelected);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
                onPress?.(isPressed.value);
            }}
            className={`w-full border-2 px-md py-sm mt-sm rounded-lg flex-row items-center justify-center gap-sm ${isSelected ? "bg-success/40 border-success/100" : "border-primary-700 bg-primary-500"} ${className}`}
            style={[
                {
                    shadowColor: getThemeColors().primary[700],
                    shadowOpacity: 1,
                    shadowRadius: 0,
                    elevation: 0,
                },
                animatedStyle,
            ]}
        >
            <CText className="text-white flex-1 text-right font-fsalbert-bold text-xl">
                {title}
            </CText>
            <View className="w-8 h-8 border-2 border-white rounded-md" style={{ backgroundColor: isSelected ? getThemeColors().success : "white" }} />
        </AnimatedPressable>
    );
}