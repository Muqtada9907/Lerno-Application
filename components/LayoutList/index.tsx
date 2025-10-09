import React, { useEffect, useMemo, useRef } from "react";
import { LayoutAnimation, Platform, UIManager, View, ViewProps } from "react-native";

type LayoutPreset = "easeInEaseOut" | "linear" | "spring";

type LayoutListProps = ViewProps & {
  dependencies?: unknown[];
  preset?: LayoutPreset;
  children: React.ReactNode;
};

export default function LayoutList({
  dependencies = [],
  preset = "easeInEaseOut",
  children,
  ...viewProps
}: LayoutListProps) {
  useEffect(() => {
    if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const childrenCount = React.Children.count(children);
  const prevCountRef = useRef(childrenCount);

  const depsKey = useMemo(() => JSON.stringify(dependencies), [dependencies]);

  useEffect(() => {
    if (prevCountRef.current !== childrenCount) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets[preset]);
      prevCountRef.current = childrenCount;
    }
  }, [childrenCount, preset]);

  useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets[preset]);
  }, [depsKey, preset]);

  return (
    <View {...viewProps}>
      {children}
    </View>
  );
}


