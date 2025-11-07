import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { CheckIcon } from "lucide-react-native";
import { useState } from "react";
import { Modal, View } from "react-native";
import Button from "../Button";
import CText from "../CustomTextCom";
interface TutorialContent {
  title: string;
  icon: React.ReactNode;
  description?: string;
}

interface TutorialProps {
  title: string;
  content: TutorialContent[];
  description?: string;
}

export default function Tutorial({
  title,
  content,
  description,
}: TutorialProps) {
  const { seenTutorials, setSeenTutorials } = useStore();
  const [visible, setVisible] = useState(!seenTutorials.includes(title));

  return (
    <Modal visible={visible} transparent={true}>
      <BlurView
        intensity={20}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <LinearGradient
        colors={["rgba(0, 0, 0, 0.9)", getThemeColors().primary[950]]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />

      <View className="flex-1 items-center justify-center">
        <View className="flex-1 items-center justify-center">
          <CText className="text-2xl font-fsalbert-bold text-white">{title}</CText>
        </View>
        {content.map((item, index) => (
          <View
            key={index}
            className={`flex-row-reverse border-b border-white/10 py-sm items-center justify-center gap-sm mx-2xl${index === content.length - 1 ? " border-b-0" : ""}`}
          >
            <View className="">{item.icon}</View>
            <View className="flex-1">
              <CText className="text-white text-right font-fsalbert-bold text-lg">
                {item.title}
              </CText>
              {item.description && (
                <CText className="text-white/50 text-right font-fsalbert-bold text-sm">
                  {item.description}
                </CText>
              )}
            </View>
          </View>
        ))}

        <View className="flex-1 items-center justify-center gap-sm">
          {description && (
            <CText className="text-white font-fsalbert-bold mb-lg">{description}</CText>
          )}
          <Button
            title="فهمت"
            onPress={() => setVisible(false)}
            rightIcon={<CheckIcon size={24} color={getThemeColors().black} />}
            color={getThemeColors().white}
            contentColor={getThemeColors().black}
          />
          <Button
            title="لا تقم بعرضها مرة أخرى"
            onPress={() => {
              setVisible(false);
              setSeenTutorials([...seenTutorials, title]);
            }}
            variant="text"
            size="small"
            contentColor={getThemeColors().white}
          />
        </View>
      </View>
    </Modal>
  );
}
