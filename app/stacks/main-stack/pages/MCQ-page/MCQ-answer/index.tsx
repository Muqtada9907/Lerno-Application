import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { Check, XIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

export default function MCQAnswerPage({
  currentResult,
  MCQ,
  selectedAnswer,
  setSelectedAnswer,
}: any) {
  return (
    <View className="flex-1 mx-xl gap-sm justify-center">
      <CText
        className="text-text-primary text-lg font-semibold"
        style={{
          textAlign: /^[a-zA-Z]/.test(MCQ?.question) ? "left" : "right",
          direction: /^[a-zA-Z]/.test(MCQ?.question) ? "ltr" : "rtl"
        }}
      >
        {MCQ?.question}
      </CText>
      <View className="flex gap-sm">
        {MCQ?.choices.map((choice: any, index: number) => (
          <TouchableOpacity
            activeOpacity={1}
            key={index}
            disabled={currentResult !== null}
            className={`flex-row-reverse items-center gap-sm p-4 rounded-lg
                            ${currentResult !== null
                ? index === currentResult.correct_answer_index
                  ? "border-2 border-success bg-success"
                  : index === currentResult.answer_index
                    ? "border-2 border-error bg-error"
                    : "border-2 border-primary-500"
                : selectedAnswer === index
                  ? "border-2 border-primary-500 bg-primary-500"
                  : "border-2 border-primary-500"
              }
                        `}
            onPress={() => setSelectedAnswer(index)}
          >
            <View className="w-4 h-4 bg-text-primary rounded-full" />
            <CText className="text-text-primary text-right text-lg flex-1">
              {choice}
            </CText>
            {currentResult !== null ? (
              index === currentResult.answer_index &&
                index !== currentResult.correct_answer_index ? (
                <XIcon size={24} color={getThemeColors().text.primary} />
              ) : index === currentResult.answer_index &&
                index === currentResult.correct_answer_index ? (
                <Check size={24} color={getThemeColors().text.primary} />
              ) : index === currentResult.correct_answer_index &&
                index !== currentResult.answer_index ? (
                <Check size={24} color={getThemeColors().text.primary} />
              ) : null
            ) : null}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
