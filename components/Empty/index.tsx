import { Image, Text, View } from "react-native";

interface EmptyProps {
    message?: string;
}

export default function Empty({ message = "لا يوجد عناصر لعرضها" }: EmptyProps) {
    return (
        <View className="flex items-center">
            <Image source={require("./emptyVec.png")} className={`w-40 h-40`}
            style={{
                objectFit: "contain",
            }}
            />
            <Text className="text-center text-gray-500">{message}</Text>
        </View>
    );
}
