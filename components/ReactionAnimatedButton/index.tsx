import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withSpring,
    withTiming,
} from "react-native-reanimated";

const ReactionAnimatedButton = ({ className, children, particleChildren, onPress }: { className?: string, children: React.ReactNode, particleChildren: React.ReactNode, onPress?: () => void }) => {
  const [animating, setAnimating] = useState(false);
  
  // Generate particle configurations with random directions and delays
  const particles = useMemo(() => {
    return Array.from({ length: 10 }).map((_, index) => {
      const angle = (index * (360 / 10) + Math.random() * 30 - 15) * (Math.PI / 180);
      const distance = 40 + Math.random() * 30;
      const delay = index * 10 + Math.random() * 30;
      const duration = 150 + Math.random() * 200;

      return {
        id: index,
        translateX: Math.cos(angle) * distance,
        translateY: Math.sin(angle) * distance,
        rotation: (Math.random() - 0.5) * 360,
        delay,
        duration,
      };
    });
  }, []);

  const Particle = ({ config, isAnimating }: { config: typeof particles[0], isAnimating: boolean }) => {
    const opacity = useSharedValue(0);
    const scale = useSharedValue(0);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const rotation = useSharedValue(0);

    useEffect(() => {
      if (isAnimating) {
        // Reset values
        opacity.value = 0;
        scale.value = 0;
        translateX.value = 0;
        translateY.value = 0;
        rotation.value = 0;

        // Start animation
        opacity.value = withDelay(
          config.delay,
          withTiming(1, { duration: 100 })
        );
        scale.value = withDelay(
          config.delay,
          withSpring(1, {
            damping: 12,
            stiffness: 150,
          })
        );
        translateX.value = withDelay(
          config.delay,
          withSpring(config.translateX, {
            damping: 15,
            stiffness: 100,
          })
        );
        translateY.value = withDelay(
          config.delay,
          withSpring(config.translateY, {
            damping: 15,
            stiffness: 100,
          })
        );
        rotation.value = withDelay(
          config.delay,
          withSpring(config.rotation, {
            damping: 10,
            stiffness: 80,
          })
        );

        // Fade out and scale down
        const fadeOutTimeout = setTimeout(() => {
          opacity.value = withTiming(0, { duration: 200 });
          scale.value = withTiming(0.3, { duration: 200 });
        }, config.duration);

        return () => clearTimeout(fadeOutTimeout);
      } else {
        // Reset when animation stops
        opacity.value = 0;
        scale.value = 0;
        translateX.value = 0;
        translateY.value = 0;
        rotation.value = 0;
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAnimating, config]);

    const animatedStyle = useAnimatedStyle(() => {
      return {
        opacity: opacity.value,
        transform: [
          { translateX: translateX.value },
          { translateY: translateY.value },
          { scale: scale.value },
          { rotate: `${rotation.value}deg` },
        ],
      };
    });

    return (
      <Animated.View
        className="absolute"
        style={[
          {
            top: '50%',
            left: '50%',
            marginTop: -10,
            marginLeft: -10,
          },
          animatedStyle,
        ]}
      >
        {particleChildren}
      </Animated.View>
    );
  };

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setAnimating(true);
        onPress?.();
        setTimeout(() => {
          setAnimating(false);
        }, 600);
      }}
      className={["relative", className].join(" ")}
    >
      {children}
      <View className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none">
        {particles.map((config) => (
          <Particle key={config.id} config={config} isAnimating={animating} />
        ))}
      </View>
    </Pressable>
  );
};

export default ReactionAnimatedButton;
