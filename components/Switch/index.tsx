import { View } from "react-native";

export default function Switch({ isActive, switchToActive }: { isActive: boolean, switchToActive: (isActive: boolean) => void }) {
  return (
    <View className="relative bg-background-secondary rounded-full p-xs w-16 h-10">
      <View className={`w-8 h-8 rounded-full absolute top-1 ${isActive ? "right-1 bg-success" : "left-1 bg-white"}`} />
    </View>
  );
}