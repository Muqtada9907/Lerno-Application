import CText from "@/components/CustomTextCom";
import { Image } from "expo-image";
import { Dimensions, Platform, View } from "react-native";

interface EmptyProps {
  message?: string;
  search?: boolean;
}

export default function Empty({
  message = "لا يوجد عناصر لعرضها",
  search = false,
}: EmptyProps) {
  const { width: screenWidth } = Dimensions.get("window");
  const isPad = Platform.OS === "ios" && Platform.isPad;
  const imageSize = isPad ? 240 : 160;

  return (
    <View className="flex items-center" style={{ paddingVertical: isPad ? 48 : 24 }}>
      <Image
        source={search ? require("./emptyVec.png") : require("./emptyVec1.png")}
        cachePolicy="memory-disk"
        contentFit="contain"
        style={{
          width: imageSize,
          height: imageSize,
        }}
      />
      <CText className="text-center text-gray-500" style={{ fontSize: isPad ? 18 : 14, marginTop: isPad ? 16 : 8 }}>
        {message}
      </CText>
    </View>
  );
}
