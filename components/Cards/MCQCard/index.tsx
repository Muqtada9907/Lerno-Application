import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import {
  ChevronLeftIcon,
  CircleQuestionMark,
  Flag,
  Frown,
  Meh,
  Smile,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

export default function MCQCard({
  mcq_item,
  mcqsRows,
  index,
}: {
  mcq_item: any;
  mcqsRows?: any;
  index: number;
}) {
  const navigation = useNavigation();

  const questionsArray = Array.isArray(mcqsRows) ? mcqsRows : [];
  const questionsCount = questionsArray.length;

  const totalPoints = questionsArray.reduce((acc: number, mcq: any) => {
    if (mcq && typeof mcq.points === "number") {
      return acc + mcq.points;
    }
    return acc;
  }, 0);

  return (
    <TouchableOpacity
      key={mcq_item.id}
      onPress={() => {
        (navigation as any).navigate("MCQPage", {
          MCQ: mcq_item,
          MCQs: questionsArray,
        });
      }}
      disabled={questionsCount === 0}
      style={{
        opacity: questionsCount === 0 ? 0.5 : 1,
      }}
      className="bg-background-secondary mb-sm gap-md rounded-lg p-4 flex-row-reverse items-start justify-between"
    >
      <View className="items-center gap-sm">
        <CircleQuestionMark size={16} color={getThemeColors().text.primary} />
        <CText className="text-text-primary">{index + 1}</CText>
      </View>
      <View className="flex-1 gap-md">
        <CText className="text-text-primary text-auto">
          {mcq_item?.title || ""}
        </CText>
        <View className="flex-row-reverse justify-start items-center gap-md">
          {mcqsRows && (
            <View className="flex-row items-center gap-sm">
              <CText className="text-success">{questionsCount === 0 ? "جاري تجهيز المسألة" : questionsCount + " سؤال"}</CText>
              <CircleQuestionMark size={16} color={getThemeColors().success} />
            </View>
          )}
          <View className="flex-row items-center gap-sm">
            <CText className="text-warning">{mcq_item?.difficulty || ""}</CText>
            {mcq_item?.difficulty === "صعب" ? (
              <Frown size={16} color={getThemeColors().warning} />
            ) : mcq_item?.difficulty === "متوسط" ? (
              <Meh size={16} color={getThemeColors().warning} />
            ) : mcq_item?.difficulty === "سهل" ? (
              <Smile size={16} color={getThemeColors().warning} />
            ) : null}
          </View>
          {mcqsRows && (
            <View className="flex-row items-center gap-sm">
              <CText className="text-tertiary">{totalPoints} نقطة</CText>
              <Flag size={16} color={getThemeColors().tertiary} />
            </View>
          )}
        </View>
      </View>
      {questionsCount > 0 && (
        <ChevronLeftIcon size={24} color={getThemeColors().text.primary} />
      )}
    </TouchableOpacity>
  );
}
