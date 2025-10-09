import { MainStackParamList } from "@/app/stacks/main-stack";
import CircleProgress from "@/components/CircleProgress";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { CheckCircleIcon, ChevronDown, ChevronLeft, ChevronUp, VideoIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

interface ChapterProps {
    title: string;
    items: any[];
}

export default function Chapter({ title, items }: ChapterProps) {
    const { profile } = useStore();
    const navigation = useNavigation<NavigationProp<MainStackParamList>>();
    const [expanded, setExpanded] = useState(false);

    return (
        <View>
            <Pressable
                onPress={() => setExpanded((prev) => !prev)}
                className="flex-row items-center justify-between px-sm py-3 gap-md bg-background-secondary rounded-lg my-md"
            >
                {expanded ? (
                    <ChevronUp color={getThemeColors().secondary} size={20} />
                ) : (
                    <ChevronDown color={getThemeColors().text.primary} size={20} />
                )}
                <Text className="text-lg font-bold text-text-primary text-right flex-1">{title}</Text>
                {items.length > 0 && items.every((item) => profile?.views?.includes(item.id)) ? (
                    <CheckCircleIcon color={getThemeColors().success} size={20} />
                ) : (
                    <CircleProgress
                        size={20}
                        stroke={getThemeColors().secondary}
                        progress={items.length > 0 ? items.filter((item) => profile?.views?.includes(item.id)).length / items.length : 0}
                        strokeWidth={10}
                        props={{ className: "mr-xs" }}
                    />
                )}
            </Pressable>
            {expanded && (
                <View className="gap-md">
                    {items.length === 0 ? (
                        <Text className="text-text-secondary text-lg text-center py-xs">لا يوجد عناصر</Text>
                    ) : (
                        items.map((item, idx) => (
                            <Pressable
                                onPress={() => navigation.navigate("WatchPage", { id: item.id })}
                                key={item.id || idx}
                                className="flex-row items-center justify-end gap-sm p-4 mx-sm bg-background-tertiary rounded-lg"
                            >
                                {profile?.views?.includes(item.id) ? (
                                    <CheckCircleIcon color={getThemeColors().success} size={20} />
                                ) : (
                                    <ChevronLeft color={getThemeColors().text.primary} size={20} />
                                )}
                                <Text className="text-text-primary text-lg text-right flex-1">
                                    {item.title || String(item)}
                                </Text>
                                <VideoIcon color={getThemeColors().text.primary} size={20} />
                            </Pressable>
                        ))
                    )}
                </View>
            )}
        </View>
    );
}