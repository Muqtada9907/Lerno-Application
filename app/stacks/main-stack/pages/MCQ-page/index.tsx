import MCQAnswerPage from "@/app/stacks/main-stack/pages/MCQ-page/MCQ-answer";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import Steps from "@/components/Steps";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import {
  Check,
  ChevronLeftIcon,
  CircleQuestionMark,
  Flag,
  Frown,
  Meh,
  MessageCircleQuestion,
  Play,
  RefreshCcw,
  Smile,
  Target,
  Trophy,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MCQPage() {
  const route = useRoute();
  const { profile, setProfile } = useStore();
  const { MCQ, MCQs, step } = route.params as {
    MCQ: any;
    MCQs: any;
    step?: number;
  };
  const [status, setStatus] = useState<"intro" | "answer" | "results">("intro");
  const [currentStep, setCurrentStep] = useState(step || 0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [currentResult, setCurrentResult] = useState<any>(null);
  const [replaying, setReplaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

  useEffect(() => {
    const fetchMCQAnswer = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("MCQ_answers")
          .select("*")
          .eq("user_id", profile.id)
          .eq("MCQ_id", MCQ.id)
          .single();

        if (error) {
          return;
        }

        if (
          data &&
          Array.isArray(data.answers) &&
          MCQs &&
          Array.isArray(MCQs)
        ) {
          const resultsArr = data.answers.map(
            (answerIdx: number, idx: number) => ({
              question: MCQs[idx]?.question,
              answer_index: answerIdx,
              correct_answer_index: MCQs[idx]?.correct_choice_index,
              points: data.points,
            })
          );
          setResults(resultsArr);
          setStatus("results");
        }
      } finally {
        setLoading(false);
      }
    };

    if (profile && profile.id && MCQ && MCQ.id && MCQs && MCQs.length > 0) {
      fetchMCQAnswer();
    }
  }, [profile, MCQ, MCQs]);

  const handleAnswer = (answer: any) => {
    const isCorrect = answer === MCQs[currentStep].correct_choice_index;
    const newResult = {
      question: MCQs[currentStep].question,
      answer_index: answer,
      correct_answer_index: MCQs[currentStep].correct_choice_index,
      points: isCorrect ? MCQs[currentStep].points : 0,
    };
    setCurrentResult(newResult);
    setResults([...results, newResult]);
    setSelectedAnswer(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleNext = () => {
    if (selectedAnswer !== null) {
      handleAnswer(selectedAnswer);
    } else {
      setCurrentResult(null);
      if (currentStep === MCQs.length - 1) {
        setStatus("results");
        insertAnswer();
      } else {
        setCurrentStep(currentStep + 1);
      }
    }
    setSelectedAnswer(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const insertAnswer = async () => {
    try {
      if (replaying) {
        return;
      }
      setLoading(true);
      const answers = results.map((r) => r.answer_index);
      const totalPoints = results
        .map((r) => r.points)
        .reduce((a, b) => a + b, 0);

      const { error } = await supabase.from("MCQ_answers").insert([
        {
          user_id: profile.id,
          MCQ_id: MCQ.id,
          answers,
          points: totalPoints,
        },
      ]);

      if (error) {
        console.error(
          "Error inserting MCQ answer:",
          error.message,
          error.details
        );
      } else {
        const { data: updatedProfile, error: updateError } = await supabase
          .from("profiles")
          .update({
            points: profile.points + totalPoints,
          })
          .eq("id", profile.id)
          .select("*")
          .maybeSingle();

        if (updateError) {
          console.error("Error updating profile points:", updateError);
          setProfile({ ...profile, points: profile.points + totalPoints });
        } else if (updatedProfile) {
          setProfile(updatedProfile);
        } else {
          setProfile({ ...profile, points: profile.points + totalPoints });
        }
      }
    } catch (err) {
      console.error("Unexpected error inserting MCQ answer:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={["bottom", "top"]} className="flex-1">
      <View className="h-1 w-12 bg-background-primary rounded-full mx-auto my-4" />
      {status === "intro" && loading && (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator
            size="large"
            color={getThemeColors().primary[500]}
          />
        </View>
      )}
      {status === "intro" && !loading && (
        <View className="flex-1">
          <View className="flex-1 items-center justify-center gap-sm">
            <MessageCircleQuestion
              size={48}
              color={getThemeColors().text.primary}
            />
            <CText className="text-text-primary w-4/5 text-lg text-center font-semibold">
              {MCQ.title}
            </CText>
            <View
              className={`flex-row items-center justify-center gap-sm rounded-full pr-xs pl-4 py-xs ${
                MCQs.length > 15
                  ? "bg-error"
                  : MCQs.length > 10
                    ? "bg-warning"
                    : "bg-success"
              }`}
            >
              <CText className="text-text-primary text-lg font-semibold">
                {MCQs.length} سؤال
              </CText>
              <CircleQuestionMark
                size={24}
                color={getThemeColors().text.primary}
              />
            </View>
            <View
              className={`flex-row items-center justify-center gap-sm rounded-full pr-xs pl-4 py-xs ${
                MCQ.difficulty === "سهل"
                  ? "bg-success"
                  : MCQ.difficulty === "متوسط"
                    ? "bg-warning"
                    : "bg-error"
              }`}
            >
              <CText className="text-text-primary text-lg font-semibold">
                {MCQ.difficulty}
              </CText>
              {MCQ.difficulty === "سهل" ? (
                <Smile size={24} color={getThemeColors().text.primary} />
              ) : MCQ.difficulty === "متوسط" ? (
                <Meh size={24} color={getThemeColors().text.primary} />
              ) : (
                <Frown size={24} color={getThemeColors().text.primary} />
              )}
            </View>
            <View className="flex-row items-center justify-center gap-sm rounded-full pr-xs pl-4 py-xs bg-background-secondary">
              <CText className="text-text-primary text-lg font-semibold">
                {MCQs.map((MCQ: any) => MCQ.points).reduce(
                  (a: number, b: number) => a + b,
                  0
                )}{" "}
                نقاط
              </CText>
              <Flag size={24} color={getThemeColors().text.primary} />
            </View>
          </View>
          <Button
            title="بدء الاختبار"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setStatus("answer");
            }}
            color={getThemeColors().primary[500]}
            className="mx-xl mb-sm"
            contentColor={getThemeColors().white}
            rightIcon={<Play size={20} color={getThemeColors().white} />}
          />
          <Button
            title="رجوع"
            onPress={() => {
              navigation.goBack();
            }}
            color={getThemeColors().background.secondary}
            className="mx-xl"
            contentColor={getThemeColors().text.primary}
            leftIcon={
              <ChevronLeftIcon
                size={20}
                color={getThemeColors().text.primary}
              />
            }
          />
        </View>
      )}
      {status === "answer" && (
        <View className="flex-1">
          <Steps
            steps={MCQs.length}
            currentStep={currentStep}
            prevColor={"bg-primary-500"}
            nextColor={"bg-primary-950"}
            className="mx-xl"
          />
          <MCQAnswerPage
            currentResult={currentResult}
            MCQ={MCQs[currentStep]}
            selectedAnswer={selectedAnswer}
            setSelectedAnswer={setSelectedAnswer}
          />
          <View className="flex-row items-center gap-smjustify-end mx-xl">
            <CText className="text-text-secondary mr-auto text-md font-semibold">
              {MCQs[currentStep].points} نقطة
            </CText>
            <CText className="text-text-primary text-lg font-semibold">
              السؤال -
              {currentStep === 0
                ? " الاول"
                : currentStep === 1
                  ? " الثاني"
                  : currentStep === 2
                    ? " الثالث"
                    : currentStep + 1}
            </CText>
            <CircleQuestionMark
              size={24}
              color={getThemeColors().text.primary}
            />
          </View>
          <Button
            title={
              currentResult === null
                ? selectedAnswer === null
                  ? "اختر الاجابة"
                  : "اختيار"
                : "التالي"
            }
            leftIcon={
              <ChevronLeftIcon size={24} color={getThemeColors().white} />
            }
            onPress={handleNext}
            className={`m-xl  ${
                currentResult === null
                  ? selectedAnswer === null
                    ? "pointer-events-none"
                    : ""
                  : ""
            }`}
            color={
              currentResult === null
                ? selectedAnswer === null
                  ? getThemeColors().gray[500]
                  : getThemeColors().primary[800]
                : getThemeColors().primary[800]
              }
            contentColor={
              currentResult === null
                ? selectedAnswer === null
                  ? getThemeColors().text.primary
                  : getThemeColors().white
                : getThemeColors().white
              }
            variant={
              currentResult === null
                ? selectedAnswer === null
                  ? "outlined"
                  : "primary"
                : "primary"
              }
          />
        </View>
      )}
      {status === "results" && !loading && (
        <View className="flex-1">
          <View className="flex-row items-center justify-center gap-sm mb-sm">
            <Trophy size={32} color={getThemeColors().warning} />
            <CText className="text-warning text-2xl font-fsalbert-bold">
              النتيجة النهائية
            </CText>
          </View>
          <View className="flex-1 justify-center">
            <View className="flex-row-reverse justify-between mx-xl mb-sm items-center">
              <View className="items-center">
                <CText className="text-warning text-3xl font-fsalbert-bold">
                  {results
                    .filter(
                      (result) =>
                        result.answer_index === result.correct_answer_index
                    )
                    .reduce((total, result) => {
                      const questionIndex = results.indexOf(result);
                      return total + (MCQs[questionIndex]?.points || 0);
                    }, 0)}{" "}
                  /{" "}
                  {MCQs.reduce(
                    (total: number, mcq: any) => total + mcq.points,
                    0
                  )}
                </CText>
                <View className="flex-row items-center gap-1">
                  <Target size={16} color={getThemeColors().warning} />
                  <CText className="text-text-secondary">نقطة</CText>
                </View>
              </View>

              <View className="items-center">
                <View
                  className={`flex-row items-center justify-center gap-sm rounded-full pr-xs pl-4 py-xs ${
                    MCQ.difficulty === "سهل"
                      ? "bg-success"
                      : MCQ.difficulty === "متوسط"
                        ? "bg-warning"
                        : "bg-error"
                  }`}
                >
                  <CText className="text-white text-lg font-semibold">
                    مستوى {MCQ.difficulty}
                  </CText>
                  {MCQ.difficulty === "سهل" ? (
                    <Smile size={24} color={getThemeColors().white} />
                  ) : MCQ.difficulty === "متوسط" ? (
                    <Meh size={24} color={getThemeColors().white} />
                  ) : (
                    <Frown size={24} color={getThemeColors().white} />
                  )}
                </View>
              </View>
            </View>

            <ScrollView className="mx-xl">
              {results.map((result, index) => {
                const isCorrect =
                  result.answer_index === result.correct_answer_index;
                const questionPoints = MCQs[index]?.points || 0;

                return (
                  <View
                    key={index}
                    className={`border-[0.2px] mb-sm rounded-lg p-3 ${isCorrect ? "bg-green-50 border-success" : "bg-red-50 border-error"}`}
                  >
                    <View className="flex-row-reverse items-center justify-between mb-xs">
                      <View className="flex-row items-center gap-sm">
                        <CText className="text-text-dark font-fsalbert-bold text-lg">
                          السؤال {index + 1}
                        </CText>
                        {isCorrect ? (
                          <Check size={20} color={getThemeColors().success} />
                        ) : (
                          <X size={20} color={getThemeColors().error} />
                        )}
                      </View>
                      <CText
                        className={`font-fsalbert-bold ${isCorrect ? "text-success" : "text-error"}`}
                      >
                        {isCorrect ? questionPoints : 0} / {questionPoints} نقاط
                      </CText>
                    </View>

                    <CText className="text-text-dark font-fsalbert text-right text-sm mb-xs">
                      {result.question}
                    </CText>

                    <View className="gap-xs">
                      <CText
                        className={`text-sm text-right font-medium ${isCorrect ? "text-success" : "text-error"}`}
                      >
                        إجابتك: {MCQs[index]?.choices[result.answer_index]}
                      </CText>
                      {!isCorrect && (
                        <CText className="text-success text-sm text-right font-medium">
                          الإجابة الصحيحة:{" "}
                          {MCQs[index]?.choices[result.correct_answer_index]}
                        </CText>
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
          <Button
            title="اغلاق"
            onPress={() => navigation.goBack()}
            color={getThemeColors().primary[500]}
            contentColor={getThemeColors().white}
            className="mx-xl"
          />
          <Button
            title="اعادة الاختبار"
            onPress={() => {
              setStatus("intro");
              setCurrentStep(0);
              setSelectedAnswer(null);
              setCurrentResult(null);
              setResults([]);
              setReplaying(true);
            }}
            variant="outlined"
            color={getThemeColors().primary[500]}
            className="mx-xl mt-sm"
            contentColor={getThemeColors().primary[500]}
            leftIcon={
              <RefreshCcw size={20} color={getThemeColors().primary[500]} />
            }
          />
        </View>
      )}
      {status === "results" && loading && (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator
            size="large"
            color={getThemeColors().primary[500]}
          />
        </View>
      )}
    </SafeAreaView>
  );
}
