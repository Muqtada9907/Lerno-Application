import React, { memo, useMemo } from "react";
import { ViewProps } from "react-native";
import Animated, { Easing, Layout, LinearTransition } from "react-native-reanimated";

type LayoutPreset = "easeInEaseOut" | "linear" | "spring";

type LayoutListProps = ViewProps & {
  dependencies?: unknown[];
  preset?: LayoutPreset;
  children: React.ReactNode;
  enabled?: boolean;
};

function LayoutList({
  dependencies = [],
  preset = "easeInEaseOut",
  children,
  enabled = true,
  ...viewProps
}: LayoutListProps) {
  // Map preset to a Reanimated layout transition
  const layoutTransition = useMemo(() => {
    switch (preset) {
      case "linear":
        return LinearTransition.duration(200).easing(Easing.linear);
      case "spring":
        return Layout.springify().damping(18).stiffness(220);
      case "easeInEaseOut":
      default:
        return Layout.duration(250).easing(Easing.inOut(Easing.quad));
    }
  }, [preset]);

  return (
    <Animated.View {...viewProps} layout={enabled ? layoutTransition : undefined}>
      {children}
    </Animated.View>
  );
}

export default memo(LayoutList);


