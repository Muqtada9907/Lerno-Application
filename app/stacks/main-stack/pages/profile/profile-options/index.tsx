import { getThemeColors } from "@/theme";
import { ChevronLeftIcon } from "lucide-react-native";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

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
        <View className="bg-background-secondary mx-sm rounded-lg mb-sm">
            {options.map((option) => (
                <TouchableOpacity
                    key={option.label}
                    onPress={option.onPress}
                    className="flex-row items-center justify-end gap-md p-4"
                >
                    {!option.withoutLeftContent &&
                    <View className="mr-auto">
                        {option.leftContent !== undefined ? option.leftContent : defaultLeftContent}
                    </View>
                    }
                    <Text className="text-text-primary text-base">{option.label}</Text>
                    {option.icon}
                </TouchableOpacity>
            ))}
        </View>
    );
}

export default ProfileOptions;