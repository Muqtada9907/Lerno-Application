import React, { useEffect, useState } from "react";
import { PanResponder, View } from "react-native";

export default function Slider({
  min = 0,
  max = 100,
  value = 50,
  className = "",
  track = "",
  onValueChange,
}: {
  min?: number;
  max?: number;
  value?: number;
  className?: string;
  track?: string;
  onValueChange?: (value: number) => void;
}) {
  const [sliderValue, setSliderValue] = useState(value);
  const [sliderWidth, setSliderWidth] = useState(0);

  useEffect(() => {
    setSliderValue(value);
  }, [value]);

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
    },
    onPanResponderMove: (event, gestureState) => {
      const newValue = calculateValue(gestureState.moveX);
      setSliderValue(newValue);
      onValueChange?.(newValue);
    },
  });

  const percentage = (sliderValue - min) / (max - min);

  return (
    <View
      className={`w-full h-2 bg-gray-400 ${className}`}
      onLayout={(event) => {
        const { width } = event.nativeEvent.layout;
        setSliderWidth(width);
      }}
      {...panResponder.panHandlers}
    >
      <View
        className={`bg-primary-800 h-full ${track}`}
        style={{
          width: `${percentage * 100}%`,
        }}
      />
    </View>
  );
}
