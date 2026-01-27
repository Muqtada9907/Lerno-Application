import { View } from "react-native";

export default function Steps({
  steps,
  currentStep,
  prevColor,
  nextColor,
  className,
}: {
  steps: number;
  currentStep: number;
  prevColor: string;
  nextColor: string;
  className?: string;
}) {
  return (
    <View className={`flex-row gap-sm h-1 ${className}`}>
      {Array.from({ length: steps }).map((_, index) => (
        <View
          key={index}
          className={`flex-1 h-full rounded-full ${index <= currentStep ? prevColor : nextColor}`}
        />
      ))}
    </View>
  );
}
