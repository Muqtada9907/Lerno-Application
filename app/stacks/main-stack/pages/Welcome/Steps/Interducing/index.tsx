import CText from "@/components/CustomTextCom";
import { Image } from "expo-image";
import { View } from "react-native";

export default function Interducing() {
  return (
    <View className="items-center justify-end flex-1">
      <Image
        source={require("@/assets/custom-icons/book.gif")}
        style={{ width: 150, height: 150, margin: 24 }}
        resizeMode="contain"
        cachePolicy="memory-disk"
      />
      <CText className="text-white text-center mx-xl text-2xl font-fsalbert-bold">
        اهلا بك في منصة ليرنو التعليمية
      </CText>
      <CText className="text-gray-300 text-center mx-2xl text-lg font-fsalbert-light">
        تعلم واختبر نفسك وكن من الاوائل في مجالك ان كانت دراستك اكاديمية او مهارات
      </CText>
    </View>
  );
}
