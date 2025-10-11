import { getThemeColors } from "@/theme";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  TouchableOpacity,
  View,
} from "react-native";

function Carousel({ content }: { content: string[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const { width: screenWidth } = Dimensions.get("window");
  const ITEM_GAP = 16;
  const ITEM_WIDTH = screenWidth - 32;
  const SNAP_INTERVAL = ITEM_WIDTH + ITEM_GAP;

  const onScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / SNAP_INTERVAL);
    setActiveIndex(currentIndex);
  };

  const onScrollEndDrag = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    let proposedIndex = Math.round(contentOffsetX / SNAP_INTERVAL);

    const maxStep = 1;
    if (proposedIndex > activeIndex + maxStep)
      proposedIndex = activeIndex + maxStep;
    if (proposedIndex < activeIndex - maxStep)
      proposedIndex = activeIndex - maxStep;

    proposedIndex = Math.max(0, Math.min(proposedIndex, content.length - 1));
    if (proposedIndex !== activeIndex) {
      scrollToIndex(proposedIndex);
    }
  };

  const scrollToIndex = (index: number) => {
    flatListRef.current?.scrollToIndex({
      index,
      animated: true,
    });
    setActiveIndex(index);
  };

  const ItemSeparator = () => <View style={{ width: ITEM_GAP }} />;

  return (
    <View>
      <FlatList
        ref={flatListRef}
        horizontal
        inverted
        data={content}
        renderItem={({ item }) => (
          <Image
            source={{ uri: item }}
            cachePolicy="memory-disk"
            style={{
              width: ITEM_WIDTH,
              aspectRatio: 16 / 9,
              backgroundColor: getThemeColors().gray[800],
              borderRadius: 16,
            }}
          />
        )}
        ItemSeparatorComponent={ItemSeparator}
        showsHorizontalScrollIndicator={false}
        snapToInterval={SNAP_INTERVAL}
        snapToAlignment="start"
        contentContainerStyle={{
          overflow: "visible",
          paddingHorizontal: ITEM_GAP,
        }}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onScrollEndDrag}
        onScrollEndDrag={onScrollEndDrag}
        pagingEnabled={false}
        getItemLayout={(data, index) => ({
          length: SNAP_INTERVAL,
          offset: SNAP_INTERVAL * index,
          index,
        })}
      />
      <View className="flex-row-reverse items-center justify-center mt-md bg-quaternary gap-xs mx-auto p-xs rounded-full">
        {content?.map((_, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => scrollToIndex(index)}
            activeOpacity={0.7}
          >
            <View
              className={`h-sm rounded-full ${index === activeIndex ? "bg-primary-800 w-md" : "bg-tertiary w-sm"}`}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export { Carousel };
