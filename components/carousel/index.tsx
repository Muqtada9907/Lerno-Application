import { getThemeColors } from "@/theme";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import { Dimensions, FlatList, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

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
    <View className="relative">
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
      <View
        style={{ transform: "translateX(-25%)" }}
        className="absolute flex-row-reverse items-center bottom-md left-1/2 justify-center bg-quaternary gap-xs p-xs rounded-full"
      >
        {(() => {
          const AnimatedStyle = (index: number) => useAnimatedStyle(() => ({
            width: withTiming(index === activeIndex ? 16 : 8, { duration: 300 }),
          }));
          return content?.map((_, index) => (
            <Animated.View
              style={AnimatedStyle(index)}
              key={index}
              className={`h-sm rounded-full ${index === activeIndex ? "bg-primary-800" : "bg-tertiary"}`}
            />
          ));
        })()}
      </View>
    </View>
  );
}

export { Carousel };
