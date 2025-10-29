import CText from "@/components/CustomTextCom";
import { Image } from "expo-image";
import { View } from "react-native";

interface EmptyProps {
  message?: string;
}

export default function Empty({
  message = "لا يوجد عناصر لعرضها",
}: EmptyProps) {
  return (
    <View className="flex items-center">
      <Image
        source={require("./emptyVec.png")}
        cachePolicy="memory-disk"
        contentFit="contain"
        style={{
          width: 160,
          height: 160,
        }}
      />
      <CText className="text-center text-gray-500">{message}</CText>
    </View>
  );
}
