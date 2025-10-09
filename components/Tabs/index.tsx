import { getThemeColors } from "@/theme";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

interface TabsProps {
    tabs: {
        label: string;
        icon: React.ReactNode;
        loading?: boolean;
        content: React.ReactNode;
    }[];
    activeTab: number;
    setActiveTab: (tab: number) => void;
}

export default function Tabs({ tabs, activeTab, setActiveTab }: TabsProps) {
    return (
        <View>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mx-sm overflow-visible"
                contentContainerStyle={{ flexDirection: 'row' }}
                style={{ direction: 'rtl' }}
            >
                {tabs.map((tab, index) => (
                    <Pressable key={index} onPress={() => setActiveTab(index)}>
                        <View className={`flex-row items-center justify-center gap-sm py-sm px-8 ${activeTab === index ? "border-b-2 border-secondary" : "border-b-2 border-background-secondary"}`}>
                            {tab.icon}
                            <Text className="text-text-primary font-semibold text-lg">{tab.label}</Text>
                        </View>
                    </Pressable>
                ))}
            </ScrollView>
            {tabs[activeTab].loading ? (
                <View className="py-2xl items-center justify-center">
                    <ActivityIndicator size="small" color={getThemeColors().primary[500]} />
                </View>
            ) : (
                tabs[activeTab].content
            )}
        </View>
    );
}