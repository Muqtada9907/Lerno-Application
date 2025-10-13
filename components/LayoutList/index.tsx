import React, { useEffect, useMemo, useRef } from "react";
import { LayoutAnimation, View, ViewProps } from "react-native";

type LayoutPreset = "easeInEaseOut" | "linear" | "spring";

type LayoutListProps = ViewProps & {
  dependencies?: unknown[];
  preset?: LayoutPreset;
  children: React.ReactNode;
  enabled?: boolean;
};

export default function LayoutList({
  dependencies = [],
  preset = "easeInEaseOut",
  children,
  enabled = true,
  ...viewProps
}: LayoutListProps) {
  const childrenCount = React.Children.count(children);
  const prevCountRef = useRef(childrenCount);
  const prevDepsRef = useRef<string>("");

  const depsKey = useMemo(() => JSON.stringify(dependencies), [dependencies]);

  // Handle layout animation when children count changes
  useEffect(() => {
    if (!enabled) return;
    
    if (prevCountRef.current !== childrenCount) {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets[preset]);
        prevCountRef.current = childrenCount;
      } catch (error) {
        console.warn("LayoutAnimation failed:", error);
      }
    }
  }, [childrenCount, preset, enabled]);

  // Handle layout animation when dependencies change
  useEffect(() => {
    if (!enabled || prevDepsRef.current === depsKey) return;
    
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets[preset]);
      prevDepsRef.current = depsKey;
    } catch (error) {
      console.warn("LayoutAnimation failed:", error);
    }
  }, [depsKey, preset, enabled]);

  return (
    <View {...viewProps}>
      {children}
    </View>
  );
}


