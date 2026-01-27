import { useEffect, useRef, useState } from "react";
import { PanResponder } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming
} from "react-native-reanimated";

export default function Slider({
  min = 0,
  max = 100,
  value = 50,
  className = "",
  track = "",
  points = [],
  onValueChange,
  onRelease,
  onIsChangingValueChange,
}: {
  min?: number;
  max?: number;
  value?: number;
  className?: string;
  track?: string;
  points?: { value: number; color: string }[];
  onValueChange?: (value: number) => void;
  onRelease?: (value: number) => void;
  onIsChangingValueChange?: (isChanging: boolean) => void;
}) {
  const [sliderValue, setSliderValue] = useState(value);
  const [sliderWidth, setSliderWidth] = useState(0);
  const [isChanging, setIsChanging] = useState(false);
  const initialValueRef = useRef(value);
  const initialXRef = useRef(0);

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
      // Store the initial value and X position when user starts dragging
      const startX = event.nativeEvent.locationX;
      initialValueRef.current = sliderValue;
      initialXRef.current = startX;
      if (!isChanging) {
        setIsChanging(true);
        onIsChangingValueChange?.(true);
      }
    },
    onPanResponderMove: (event) => {
      if (sliderWidth === 0) return;

      // Calculate the delta (movement amount) from the initial position
      const currentX = event.nativeEvent.locationX;
      const deltaX = currentX - initialXRef.current;

      // Convert deltaX to a value delta based on slider width
      const valueRange = max - min;
      const deltaValue = (deltaX / sliderWidth) * valueRange;

      // Add the delta to the initial value
      const newValue = Math.max(
        min,
        Math.min(max, initialValueRef.current + deltaValue),
      );

      setSliderValue(newValue);
      onValueChange?.(newValue);
      const p = (newValue - min) / (max - min);
      progress.value = p;
    },
    onPanResponderRelease: (event) => {
      if (sliderWidth === 0) {
        if (isChanging) {
          setIsChanging(false);
          onIsChangingValueChange?.(false);
        }
        return;
      }

      // Calculate final value based on movement
      const currentX = event.nativeEvent.locationX;
      const deltaX = currentX - initialXRef.current;
      const valueRange = max - min;
      const deltaValue = (deltaX / sliderWidth) * valueRange;
      const newValue = Math.max(
        min,
        Math.min(max, initialValueRef.current + deltaValue),
      );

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
      ["rgba(255, 255, 255, 0.3)", "rgba(255, 255, 255, 0.4)"],
    );
    return {
      backgroundColor: bg,
      height: interpolate(changingSV.value, [0, 1], [8, 12]),
    };
  });

  const fillAnimatedStyle = useAnimatedStyle(() => {
    const widthPx = Math.max(0, Math.min(1, progress.value)) * sliderWidth;
    const bg = interpolateColor(
      changingSV.value,
      [0, 1],
      ["rgba(72,64,163,0.8)", "rgba(92,84,183,1)"],
    );
    return {
      width: widthPx,
      backgroundColor: bg,
    };
  });
  const thumbAnimatedStyle = useAnimatedStyle(() => {
    return {
      left: interpolate(progress.value, [0, 1], [0, sliderWidth]),
    };
  });

  return (
    <Animated.View
      style={containerAnimatedStyle}
      className={`w-full rounded-full ${className}`}
      onLayout={(event) => {
        const { width } = event.nativeEvent.layout;
        setSliderWidth(width);
        const p = (sliderValue - min) / (max - min);
        progress.value = withTiming(p, { duration: 150 });
      }}
      {...panResponder.panHandlers}
    >
      <Animated.View
        className={`h-full rounded-full ${track}`}
        style={fillAnimatedStyle}
      />
      <Animated.View
        className="rounded-full pointer-events-none absolute top-1/2 bg-primary-800"
        style={[
          thumbAnimatedStyle,
          {
            transform: [{ translateY: "-50%" }, { translateX: "-50%" }],
            width: interpolate(changingSV.value, [0, 1], [10, 16]),
            height: interpolate(changingSV.value, [0, 1], [10, 16]),
          },
        ]}
      />
      {points.map((point) => (
        <Animated.View
          key={point.value}
          className="w-[1px] h-full"
          style={{
            backgroundColor: point.color,
            position: "absolute",
            left: point.value * sliderWidth,
            top: 0,
          }}
        />
      ))}
    </Animated.View>
  );
}
