import { getThemeColors } from "@/theme";
import type { PropsWithChildren, ReactElement } from "react";
import { Dimensions, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
} from "react-native-reanimated";

const HEADER_HEIGHT = Dimensions.get("window").width * (9 / 16);

type Props = PropsWithChildren<{
  headerImage: ReactElement;
  headerContent?: ReactElement;
  headerContentClassName?: string;
  headerBackgroundColor: { dark: string; light: string };
  headerHeight?: number;
}>;

export default function ParallaxScrollView({
  children,
  headerImage,
  headerContent,
  headerContentClassName,
  headerBackgroundColor,
  headerHeight = HEADER_HEIGHT,
}: Props) {
  const backgroundColor = getThemeColors().background.primary;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollOffset(scrollRef);
  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: interpolate(
            scrollOffset.value,
            [-headerHeight, 0, headerHeight],
            [-headerHeight / 2, 0, headerHeight * 0.75]
          ),
        },
        {
          scale: interpolate(
            scrollOffset.value,
            [-headerHeight, 0, headerHeight],
            [2, 1, 1]
          ),
        },
      ],
    };
  });

  return (
    <Animated.ScrollView
      ref={scrollRef}
      className="flex-1"
      style={{ backgroundColor }}
      scrollEventThrottle={16}
    >
      <Animated.View
        className="overflow-hidden"
        style={[
          {
            height: headerHeight,
            backgroundColor: headerBackgroundColor.light,
          },
          headerAnimatedStyle,
        ]}
      >
        {headerImage}
      </Animated.View>
      {headerContent && (
        <Animated.View
          className={`absolute bottom-0 top-0 left-0 right-0 items-end justify-end ${headerContentClassName}`}
          style={{
            height: headerHeight,
          }}
        >
          {headerContent}
        </Animated.View>
      )}
      <View className="flex-1 overflow-hidden bg-background-primary">
        {children}
      </View>
    </Animated.ScrollView>
  );
}
