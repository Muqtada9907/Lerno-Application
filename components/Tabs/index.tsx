import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  View
} from "react-native";
import Animated, {
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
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
      {/* Tabs header */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mx-sm overflow-visible"
        contentContainerStyle={{ flexDirection: "row" }}
        style={{ direction: "rtl" }}
      >
        {tabs.map((tab, index) => (
          <TouchableOpacity key={index} onPress={() => handleTabChange(index)}>
            <View
              className={`flex-row items-center justify-center gap-sm py-sm px-8 ${
                activeTab === index
                  ? "border-b-2 border-secondary"
                  : "border-b-2 border-background-secondary"
              }`}
            >
              {tab.icon}
              <CText className="text-text-primary font-semibold text-lg">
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
