import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { Check, XIcon } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Dimensions, ScrollView, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export default function MCQAnswerPage({
  currentResult,
  MCQ,
  selectedAnswer,
  setSelectedAnswer,
}: any) {
  const [animating, setAnimating] = useState(false);
  const isCorrect = currentResult !== null && currentResult.answer_index === currentResult.correct_answer_index;
  const screenWidth = Dimensions.get("window").width;

  // Generate particle configurations with random x positions
  const particles = useMemo(() => {
    return Array.from({ length: 20 }).map((_, index) => {
      // Random x position along the screen width (with some padding)
      const padding = 50;
      const randomX = padding + Math.random() * (screenWidth - padding * 2);
      // Random horizontal spread during animation
      const horizontalSpread = (Math.random() - 0.5) * 100;
      // Random upward distance (how high they go)
      const upwardDistance = -200 - Math.random() * 200;
      // Random rotation
      const rotation = (Math.random() - 0.5) * 720;

      return {
        id: index,
        startX: randomX,
        horizontalSpread,
        upwardDistance,
        rotation,
      };
    });
  }, [screenWidth]);

  // Trigger animation when currentResult is set
  useEffect(() => {
    if (currentResult !== null) {
      setAnimating(true);
      setTimeout(() => {
        setAnimating(false);
      }, 2000);
    }
  }, [currentResult]);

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

        // All particles appear at the same time
        opacity.value = withTiming(1, { duration: 100 });
        scale.value = withTiming(1, { 
          duration: 150,
          easing: Easing.out(Easing.cubic),
        });

        // Up then down sequence with gravity effect
        translateY.value = withSequence(
          // Go up (quick, decelerating)
          withTiming(config.upwardDistance, {
            duration: 300,
            easing: Easing.out(Easing.quad),
          }),
          // Fall back down (accelerating due to gravity)
          withTiming(0, {
            duration: 600,
            easing: Easing.in(Easing.quad), // Accelerates as it falls
          })
        );

        // Horizontal spread (smooth linear movement)
        translateX.value = withTiming(config.horizontalSpread, {
          duration: 900,
          easing: Easing.linear,
        });

        // Rotation (continuous spinning)
        rotation.value = withTiming(config.rotation, {
          duration: 900,
          easing: Easing.linear,
        });

        // Fade out after animation
        setTimeout(() => {
          opacity.value = withTiming(0, { duration: 300 });
          scale.value = withTiming(0.3, { duration: 300 });
        }, 1500);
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
            bottom: 0,
            left: config.startX - 12, // Center icon at random x position
          },
          animatedStyle,
        ]}
      >
        {isCorrect ? (
          <Check size={24} color={getThemeColors().success} />
        ) : (
          <XIcon size={24} color={getThemeColors().error} />
        )}
      </Animated.View>
    );
  };

  return (
    <View className="flex-1 relative">
      <ScrollView className="flex-1 mx-xl gap-sm" showsVerticalScrollIndicator={false}>
        <CText
          className="text-text-primary text-lg font-semibold"
          style={{
            textAlign: /^[a-zA-Z]/.test(MCQ?.question) ? "left" : "right",
            direction: /^[a-zA-Z]/.test(MCQ?.question) ? "ltr" : "rtl"
          }}
        >
          {MCQ?.question}
        </CText>
        <View className="flex gap-sm">
          {MCQ?.choices.map((choice: any, index: number) => (
            <TouchableOpacity
              activeOpacity={1}
              key={index}
              disabled={currentResult !== null}
              className={`flex-row-reverse items-center gap-sm p-4 rounded-lg
                              ${currentResult !== null
                  ? index === currentResult.correct_answer_index
                    ? "border-2 border-success bg-success"
                    : index === currentResult.answer_index
                      ? "border-2 border-error bg-error"
                      : "border-2 border-primary-500"
                  : selectedAnswer === index
                    ? "border-2 border-primary-500 bg-primary-500"
                    : "border-2 border-primary-500"
                }
                          `}
              onPress={() => setSelectedAnswer(index)}
            >
              <View className="w-4 h-4 bg-text-primary rounded-full" />
              <CText className="text-text-primary text-right text-lg flex-1">
                {choice}
              </CText>
              {currentResult !== null ? (
                index === currentResult.answer_index &&
                  index !== currentResult.correct_answer_index ? (
                  <XIcon size={24} color={getThemeColors().text.primary} />
                ) : index === currentResult.answer_index &&
                  index === currentResult.correct_answer_index ? (
                  <Check size={24} color={getThemeColors().text.primary} />
                ) : index === currentResult.correct_answer_index &&
                  index !== currentResult.answer_index ? (
                  <Check size={24} color={getThemeColors().text.primary} />
                ) : null
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      
      {/* Particle Animation Overlay */}
      <View className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none">
        {particles.map((config) => (
          <Particle key={config.id} config={config} isAnimating={animating} />
        ))}
      </View>
    </View>
  );
}
