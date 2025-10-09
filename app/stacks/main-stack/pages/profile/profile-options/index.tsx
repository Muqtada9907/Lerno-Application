import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { ChevronLeftIcon } from "lucide-react-native";
import React from "react";
import { Pressable, Text, View } from "react-native";

type Option = {
    label: string;
    icon: React.ReactNode;
    onPress: () => void;
    leftContent?: React.ReactNode;
    withoutLeftContent?: boolean;
};

type ProfileOptionsProps = {
    options: Option[];
};

function ProfileOptions({
    options,
}: ProfileOptionsProps) {
    const defaultLeftContent = (
        <ChevronLeftIcon size={24} color={getThemeColors().text.primary} />
    );

    return (
        <View className="bg-background-secondary mx-md rounded-lg mb-md">
            {options.map((option) => (
                <Pressable
                    key={option.label}
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        option.onPress();
                    }}
                    className="flex-row items-center justify-end gap-md p-md"
                >
                    {!option.withoutLeftContent &&
                    <View className="mr-auto">
                        {option.leftContent !== undefined ? option.leftContent : defaultLeftContent}
                    </View>
                    }
                    <Text className="text-text-primary text-base flex-1 text-right">{option.label}</Text>
                    {option.icon}
                </Pressable>
            ))}
        </View>
    );
}

export default ProfileOptions;