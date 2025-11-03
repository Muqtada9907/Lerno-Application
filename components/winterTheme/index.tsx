import { LinearGradient } from "expo-linear-gradient";
import { Snowflake } from "lucide-react-native";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface WinterThemeContextType {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

const WinterThemeContext = createContext<WinterThemeContextType | undefined>(undefined);

export const useWinterTheme = () => {
  const context = useContext(WinterThemeContext);
  if (!context) {
    throw new Error("useWinterTheme must be used within a WinterThemeProvider");
  }
  return context;
};

interface WinterThemeProviderProps {
  children: ReactNode;
}

export const WinterThemeProvider = ({ children }: WinterThemeProviderProps) => {
  const [enabled, setEnabled] = useState(true); // Start enabled
  return (
    <WinterThemeContext.Provider value={{ enabled, setEnabled }}>
      {enabled && <WinterTheme />}
      {children}
    </WinterThemeContext.Provider>
  );
};

// Configuration
const SNOWFLAKE_COUNT = 25; // Control quantity

const SnowflakeItem = ({ 
  delay, 
  left, 
  duration, 
  size, 
  rotationDuration, 
  scaleDuration,
  color
}: { 
  delay: number; 
  left: number; 
  duration: number; 
  size: number;
  rotationDuration: number;
  scaleDuration: number;
  color: string;
}) => {
  const { height } = useWindowDimensions();
  const translateY = useSharedValue(-100);
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // Ensure starting values
    translateY.value = -100;
    rotation.value = 0;
    scale.value = 1; // Explicitly start at full size
    opacity.value = 1;

    // Falling animation - stops at 30% of screen height
    translateY.value = withDelay(
      delay,
      withRepeat(
        withTiming(height * 0.3, {
          duration,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );

    // Rotation animation (continuous spinning)
    rotation.value = withDelay(
      delay,
      withRepeat(
        withTiming(360, {
          duration: rotationDuration,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );

    // Scale animation: start at 1, slowly decrease to 0, then reverse back to 1
    scale.value = 1;
    scale.value = withDelay(
      delay,
      withRepeat(
        withTiming(0, {
          duration: scaleDuration,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true // reverse: 1 → 0 → 1 → 0 ...
      )
    );

    // Opacity animation: fade out as they fall
    opacity.value = withDelay(
      delay,
      withRepeat(
        withTiming(0, {
          duration,
          easing: Easing.out(Easing.ease),
        }),
        -1,
        false
      )
    );
  }, [height, delay, duration, rotationDuration, scaleDuration, translateY, rotation, scale, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotation.value}deg` },
      { scale: scale.value },
    ],
    opacity: opacity.value,
    position: 'absolute',
    left: `${left}%`,
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Snowflake size={size} color={color} />
    </Animated.View>
  );
};

const WinterTheme = () => {
  const snowflakes = useMemo(() => {
    return Array.from({ length: SNOWFLAKE_COUNT }, (_, i) => {
      // Better staggering: distribute delays evenly + add randomness
      const baseDelay = (i / SNOWFLAKE_COUNT) * 10000; // Spread over 10 seconds
      const randomOffset = Math.random() * 3000; // Add 0-3s random offset
      
      // Random color between rgb(185,232,234) and white
      const colors = ["rgb(185,232,234)", "rgba(255, 255, 255, 1)"];
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      return {
        id: i,
        left: Math.random() * 100, // Random horizontal position (0-100%)
        delay: baseDelay + randomOffset, // Better distributed delays
        duration: 8000 + Math.random() * 7000, // Fall duration (8-15s) - more variation
        size: 20 + Math.random() * 28, // Random size (20-48)
        rotationDuration: 3000 + Math.random() * 4000, // Rotation speed (3-7s per 360°)
        scaleDuration: 2000 + Math.random() * 2000, // Pulse speed (2-4s per cycle)
        color,
      };
    });
  }, []);

  return (
    <View className="absolute z-10 top-0 left-0 right-0 bottom-0 pointer-events-none">
      <View className="absolute top-0 left-0 right-0 bottom-0">
        {snowflakes.map((flake) => (
          <SnowflakeItem
            key={flake.id}
            left={flake.left}
            delay={flake.delay}
            duration={flake.duration}
            size={flake.size}
            rotationDuration={flake.rotationDuration}
            scaleDuration={flake.scaleDuration}
            color={flake.color}
          />
        ))}
      </View>
      <LinearGradient
        colors={["rgb(185,232,234)", "rgba(185,232,234, 0)"]}
        style={{ width: "100%", height: "20%", opacity: 0.5 }}
      />
    </View>
  );
};

export default WinterThemeProvider;
