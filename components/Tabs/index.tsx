import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  ScrollView,
  TouchableOpacity,
  View
} from "react-native";
import Animated, {
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight
} from "react-native-reanimated";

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
  const [previousTab, setPreviousTab] = useState(activeTab);
  const { width: screenWidth } = Dimensions.get("window");
  const isPad = Platform.OS === "ios" && Platform.isPad;
  
  // Calculate direction immediately during render
  const isMovingForward = activeTab > previousTab;
  
  // Update previousTab after render
  useEffect(() => {
    setPreviousTab(activeTab);
  }, [activeTab]);

  const handleTabChange = (index: number) => {
    if (index === activeTab) return;
    setActiveTab(index);
  };

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="overflow-hidden rounded-lg bg-background-secondary"
        contentContainerStyle={{ 
          flexDirection: "row",
        }}
        style={{ direction: "rtl" }}
        contentContainerClassName="p-sm"
      >
        {tabs.map((tab, index) => (
          <TouchableOpacity key={index} onPress={() => handleTabChange(index)}>
            <View
              className={`flex-row rounded-md items-center justify-center gap-sm ${
                activeTab === index
                  ? "bg-primary-500"
                  : ""
              }`}
              style={{
                paddingVertical: isPad ? 16 : 6,
                paddingHorizontal: isPad ? 24 : 16,
              }}
            >
              {tab.icon}
              <CText className="font-fsalbert-bold" style={{ fontSize: isPad ? 18 : 16, color: activeTab === index ? getThemeColors().white : getThemeColors().text.primary }}>
                {tab.label}
              </CText>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Animated content area */}
      <Animated.View
        key={activeTab}
        entering={
          isMovingForward
            ? SlideInLeft.duration(300).springify().damping(100)
            : SlideInRight.duration(300).springify().damping(100)
        }
        exiting={
          isMovingForward
            ? SlideOutLeft.duration(200).springify().damping(100)
            : SlideOutRight.duration(200).springify().damping(100)
        }
        className="flex-1"
      >
        {tabs[activeTab].loading ? (
          <View className="py-2xl items-center justify-center">
            <ActivityIndicator
              size="small"
              color={getThemeColors().primary[500]}
            />
          </View>
        ) : (
          tabs[activeTab].content
        )}
      </Animated.View>
    </View>
  );
}
