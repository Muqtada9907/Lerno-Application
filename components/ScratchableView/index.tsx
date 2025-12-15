import { View } from "react-native";

interface ScratchableViewProps {
  children: React.ReactNode;
  className?: string;
}

export default function ScratchableView({ children, className }: ScratchableViewProps) {
  return (
    <View className={`relative ${className}`}>
      <View className="absolute top-0 left-0 right-0 bottom-0 bg-background-secondary">
        {children}
      </View>
    </View>
  );
}
