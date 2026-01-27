import { getThemeColors } from "@/theme";
import { Image } from "expo-image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, FlatList, Platform, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming
} from "react-native-reanimated";

function Carousel({ content, loading }: { content: string[]; loading: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const progress = useSharedValue(1);

  const { width: screenWidth } = Dimensions.get("window");
  const isPad = Platform.OS === "ios" && Platform.isPad;
  
  // For iPad: use max width of 700px, otherwise use full width minus padding
  const MAX_ITEM_WIDTH = 700;
  const ITEM_GAP = isPad ? 24 : 16;
  const ITEM_WIDTH = isPad 
    ? Math.min(MAX_ITEM_WIDTH, screenWidth - 64) 
    : screenWidth - 32;
  const SNAP_INTERVAL = ITEM_WIDTH + ITEM_GAP;

  const onScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / SNAP_INTERVAL);
    if (currentIndex !== activeIndex) {
      setActiveIndex(currentIndex);
    }
  };

  const onScrollBeginDrag = () => {
    setIsInteracting(true);
  };

  const onScrollEndDrag = (event: any) => {
    setIsInteracting(false);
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

  const scrollToIndex = useCallback((index: number) => {
    flatListRef.current?.scrollToIndex({
      index,
      animated: true,
    });
    setActiveIndex(index);
  }, []);

  const goToNext = useCallback(() => {
    if (loading || !content || content.length <= 1) return;
    const nextIndex = (activeIndex + 1) % content.length;
    scrollToIndex(nextIndex);
  }, [loading, content, activeIndex, scrollToIndex]);

  useEffect(() => {
    if (loading || isInteracting || !content || content.length === 0) {
      cancelAnimation(progress);
      progress.value = 1;
      return;
    }

    progress.value = 1;
    progress.value = withTiming(0, { duration: 3000, easing: Easing.linear }, (finished) => {
      if (finished) {
        runOnJS(goToNext)();
      }
    });

    return () => {
      cancelAnimation(progress);
    }
  }, [activeIndex, isInteracting, loading, content, goToNext, progress]);

  const ItemSeparator = () => <View style={{ width: ITEM_GAP }} />;

  // Calculate padding to center content on iPad
  const horizontalPadding = isPad 
    ? Math.max(ITEM_GAP, (screenWidth - ITEM_WIDTH) / 2)
    : ITEM_GAP;

  return (
    <View className="relative">
      <FlatList
        ref={flatListRef}
        horizontal
        inverted
        data={loading ? Array.from({ length: 4 }) : content}
        renderItem={({ item }) => (
          loading ? (
            <View style={{
              width: ITEM_WIDTH,
              aspectRatio: 16 / 9,
              backgroundColor: getThemeColors().gray[800],
              borderRadius: 16,
            }} />
          ) : (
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
          )
        )}
        ItemSeparatorComponent={ItemSeparator}
        showsHorizontalScrollIndicator={false}
        snapToInterval={SNAP_INTERVAL}
        snapToAlignment="start"
        contentContainerStyle={{
          overflow: "visible",
          paddingHorizontal: horizontalPadding,
        }}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        onScrollBeginDrag={onScrollBeginDrag}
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
        className="flex-row-reverse items-center mt-md self-center justify-center bg-quaternary gap-xs p-xs rounded-full"
      >
        {(loading ? Array.from({ length: 4 }) : content)?.map((_, index) => (
          <CarouselIndicator key={index} isActive={index === activeIndex} />
        ))}
      </View>
    </View>
  );
}

function CarouselIndicator({ isActive }: { isActive: boolean }) {
  const animatedStyle = useAnimatedStyle(() => ({
    width: withTiming(isActive ? 32 : 8, { duration: 300 }),
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className={`h-sm rounded-full ${isActive ? "bg-primary-800" : "bg-tertiary"}`}
    />
  );
}

export { Carousel };
