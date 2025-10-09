import { View } from "react-native";

export default function Steps({
    steps,
    currentStep,
    prevColor,
    nextColor,
    className
}: { steps: number, currentStep: number, prevColor: string, nextColor: string, className: string }) {
    return (
        <View className={`flex-row-reverse gap-sm ${className}`}>
            {Array.from({ length: steps }).map((_, index) => (
                <View key={index} className={`flex-1 h-1 rounded-full ${index <= currentStep ? prevColor : nextColor}`} />
            ))}
        </View>
    );
}