import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { ChevronLeftIcon } from "lucide-react-native";
import React from "react";
import { TouchableOpacity, View } from "react-native";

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
                <TouchableOpacity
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
                    <CText className="text-text-primary flex-1 text-base text-right">{option.label}</CText>
                    {option.icon}
                </TouchableOpacity>
            ))}
        </View>
    );
}

export default ProfileOptions;