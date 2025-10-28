import { useEffect, useState } from "react";
import { PanResponder } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

export default function Slider({
  min = 0,
  max = 100,
  value = 50,
  className = "",
  track = "",
  onValueChange,
  onRelease,
  onIsChangingValueChange,
}: {
  min?: number;
  max?: number;
  value?: number;
  className?: string;
  track?: string;
  onValueChange?: (value: number) => void;
  onRelease?: (value: number) => void;
  onIsChangingValueChange?: (isChanging: boolean) => void;
}) {
  const [sliderValue, setSliderValue] = useState(value);
  const [sliderWidth, setSliderWidth] = useState(0);
  const [isChanging, setIsChanging] = useState(false);

  // Animated shared values
  const progress = useSharedValue((value - min) / (max - min));
  const changingSV = useSharedValue(0);

  useEffect(() => {
    // Ignore external value updates while user is dragging
    if (isChanging) return;
    setSliderValue(value);
    const target = (value - min) / (max - min);
    progress.value = withTiming(target, { duration: 200 });
  }, [value, isChanging, min, max, progress]);

  // Animate color changes based on isChanging
  useEffect(() => {
    changingSV.value = withTiming(isChanging ? 1 : 0, { duration: 150 });
  }, [isChanging, changingSV]);

  const calculateValue = (gestureX: number) => {
    if (sliderWidth === 0) return sliderValue;

    const percentage = Math.max(0, Math.min(1, gestureX / sliderWidth));
    const newValue = min + percentage * (max - min);
    return Math.max(min, Math.min(max, newValue));
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      const newValue = calculateValue(event.nativeEvent.locationX);
      setSliderValue(newValue);
      onValueChange?.(newValue);
      if (!isChanging) {
        setIsChanging(true);
        onIsChangingValueChange?.(true);
      }
      const p = (newValue - min) / (max - min);
      progress.value = p;
    },
    onPanResponderMove: (event) => {
      const newValue = calculateValue(event.nativeEvent.locationX);
      setSliderValue(newValue);
      onValueChange?.(newValue);
      const p = (newValue - min) / (max - min);
      progress.value = p;
    },
    onPanResponderRelease: (event) => {
      const newValue = calculateValue(event.nativeEvent.locationX);
      setSliderValue(newValue);
      onRelease?.(newValue);
      if (isChanging) {
        setIsChanging(false);
        onIsChangingValueChange?.(false);
      }
    },
    onPanResponderTerminate: () => {
      onRelease?.(sliderValue);
      if (isChanging) {
        setIsChanging(false);
        onIsChangingValueChange?.(false);
      }
    },
  });

  // Animated styles
  const containerAnimatedStyle = useAnimatedStyle(() => {
    const bg = interpolateColor(
      changingSV.value,
      [0, 1],
      ["rgba(255, 255, 255, 0.2)", "rgba(255, 255, 255, 0.4)"]
    );
    return {
      backgroundColor: bg,
    };
  });

  const fillAnimatedStyle = useAnimatedStyle(() => {
    const widthPx = Math.max(0, Math.min(1, progress.value)) * sliderWidth;
    const bg = interpolateColor(
      changingSV.value,
      [0, 1],
      ["rgba(72,64,163,0.8)", "rgba(92,84,183,1)"]
    );
    return {
      width: widthPx,
      backgroundColor: bg,
    };
  });

  return (
    <Animated.View
      style={containerAnimatedStyle}
      className={`w-full h-2 ${className}`}
      onLayout={(event) => {
        const { width } = event.nativeEvent.layout;
        setSliderWidth(width);
        // Ensure progress reflects new width smoothly for programmatic updates
        const p = (sliderValue - min) / (max - min);
        progress.value = withTiming(p, { duration: 150 });
      }}
      {...panResponder.panHandlers}
    >
      <Animated.View
        className={`h-full ${track}`}
        style={fillAnimatedStyle}
      />
    </Animated.View>
  );
}
