import { getThemeColors } from "@/theme";
import { FlashList } from "@shopify/flash-list";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import CText from "../../CustomTextCom";

interface ListItem {
  id: string | number;
  title: string;
}

interface TallSelectListProps {
  items: ListItem[];
  onItemPress?: (item: ListItem, isSelected: boolean) => void;
  onSelectionChange?: (selectedIds: (string | number)[]) => void;
  className?: string;
  multiple?: boolean;
  defaultSelectedIds?: (string | number)[];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function TallSelectListItem({
  item,
  isSelected,
  onPress,
  className,
  index,
  items,
}: {
  item: ListItem;
  isSelected: boolean;
  onPress: () => void;
  className?: string;
  index: number;
  items: ListItem[];
}) {
  const isPressed = useSharedValue(false);

  // Reset animation state when selection changes
  useEffect(() => {
    if (!isSelected) {
      isPressed.value = false;
    }
  }, [isSelected, isPressed]);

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
    <View>
      <AnimatedPressable
        onPress={() => {
          isPressed.value = !isPressed.value;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
          onPress();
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
        <CText className="text-white flex-1 text-right font-fsalbert-bold text-md">
          {item.title}
        </CText>
        <View
          className="w-8 h-8 border-2 border-white rounded-md"
          style={{
            backgroundColor: isSelected ? getThemeColors().success : "white",
          }}
        />
      </AnimatedPressable>
    </View>
  );
}

export default function TallSelectList({
  items,
  onItemPress,
  onSelectionChange,
  className,
  multiple = true,
  defaultSelectedIds = [],
}: TallSelectListProps) {
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>(
    multiple
      ? defaultSelectedIds
      : defaultSelectedIds.length > 0
        ? [defaultSelectedIds[0]]
        : []
  );

  const handleItemPress = (item: ListItem) => {
    let newSelectedIds: (string | number)[];

    if (multiple) {
      // Multiple selection: toggle the item
      if (selectedIds.includes(item.id)) {
        newSelectedIds = selectedIds.filter((id) => id !== item.id);
      } else {
        newSelectedIds = [...selectedIds, item.id];
      }
    } else {
      // Single selection: select only this item, or deselect if already selected
      if (selectedIds.includes(item.id)) {
        // Allow deselecting in single mode
        newSelectedIds = [];
      } else {
        // Select only this item (replaces any previous selection)
        newSelectedIds = [item.id];
      }
    }

    setSelectedIds(newSelectedIds);
    const isSelected = newSelectedIds.includes(item.id);
    onItemPress?.(item, isSelected);
    onSelectionChange?.(newSelectedIds);
  };

  const renderItem = ({ item, index }: { item: ListItem; index: number }) => (
    <TallSelectListItem
      item={item}
      isSelected={selectedIds.includes(item.id)}
      onPress={() => handleItemPress(item)}
      index={index}
      items={items}
    />
  );

  return (
    <View className={className}>
      <FlashList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
