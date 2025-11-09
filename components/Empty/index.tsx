import CText from "@/components/CustomTextCom";
import { Image } from "expo-image";
import { View } from "react-native";

interface EmptyProps {
  message?: string;
  search?: boolean;
}

export default function Empty({
  message = "لا يوجد عناصر لعرضها",
  search = false,
}: EmptyProps) {
  return (
    <View className="flex items-center">
      <Image
        source={search ? require("./emptyVec.png") : require("./emptyVec1.png")}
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
