import CText from "@/components/CustomTextCom";
import TallButton from "@/components/TallComponents/TallButton";
import TallSelectList from "@/components/TallComponents/TallSelectList";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  CheckCircle2,
  ChevronLeft,
  Frown,
  Meh,
  MessageCircleQuestion,
  Smile,
  XCircle,
  XIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  runOnJS,
  SlideInDown,
  SlideInLeft,
  SlideOutDown,
  SlideOutRight,
  SlideOutUp,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomOutUp,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MCQPage() {
  const route = useRoute();
  const navigation = useNavigation();
  const { profile, setProfile } = useStore();
  const { MCQ } = route.params as {
    MCQ: any;
  };
  const [MCQs, setMCQs] = useState<any[]>([]);
  const [steps, setSteps] = useState<number>(0);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState<number | null>(null);
  const progressWidth = useSharedValue(0);
  const lastHapticMilestone = useSharedValue(-1);
  const [points, setPoints] = useState<number>(0);
  const animatedPoints = useSharedValue(0);
  const [displayPoints, setDisplayPoints] = useState<number>(0);
  const [showResults, setShowResults] = useState<boolean>(false);

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  useAnimatedReaction(
    () => progressWidth.value,
    (current) => {
      const milestone = Math.floor(current / 10) * 10;
      if (milestone > lastHapticMilestone.value && milestone >= 1) {
        lastHapticMilestone.value = milestone;
        runOnJS(triggerHaptic)();
      }
    }
  );

  useAnimatedReaction(
    () => animatedPoints.value,
    (current) => {
      runOnJS(setDisplayPoints)(Math.floor(current));
    }
  );

  const animatedProgressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  const handleAnswer = (answer: number) => {
    setAnswers([...answers, answer]);
    setCurrentAnswer(null);
  };

  useEffect(() => {
    async function fetchMCQs() {
      setLoading(true);
      try {
        // Check if user has already solved this MCQ
        const { data: existingAnswer, error: answerError } = await supabase
          .from("MCQ_answers")
          .select("*")
          .eq("MCQ_id", MCQ.id)
          .eq("user_id", profile?.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        const { data, error } = await supabase
          .from("MCQs")
          .select("*")
          .eq("MCQ_id", MCQ.id);
        if (error) {
          console.error("Error fetching MCQs", error);
          return;
        }
        if (data) {
          setMCQs(data);
          setSteps(data.length + 2);

          // If user has already solved this MCQ, show results directly
          if (existingAnswer && !answerError) {
            setAnswers(existingAnswer.answers || []);
            setPoints(existingAnswer.points || 0);
            setDisplayPoints(existingAnswer.points || 0);
            animatedPoints.value = existingAnswer.points || 0;
            setShowResults(true);
            setCurrentStep(data.length + 2); // Set to final step to skip quiz
          }
        }
      } catch (error) {
        console.error("Error fetching MCQs", error);
      } finally {
        setLoading(false);
      }
    }
    if (profile?.id) {
      fetchMCQs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [MCQ.id, profile?.id]);

  useEffect(() => {
    async function insertAnswer() {
      // Check if user has already solved this MCQ
      const { data: existingAnswer } = await supabase
        .from("MCQ_answers")
        .select("*")
        .eq("MCQ_id", MCQ.id)
        .eq("user_id", profile?.id)
        .maybeSingle();

      // Skip insert if user has already solved it
      if (existingAnswer) {
        setShowResults(false);
        progressWidth.value = withTiming(100, {
          duration: 1500,
          easing: Easing.out(Easing.ease),
        });
        setTimeout(() => {
          setShowResults(true);
        }, 2500);
        return;
      }

      let calculatedPoints = 0;
      MCQs.forEach((mcq, index) => {
        if (
          answers[index] !== undefined &&
          mcq.correct_choice_index !== undefined
        ) {
          if (answers[index] === mcq.correct_choice_index) {
            calculatedPoints += mcq.points || 1;
          }
        }
      });

      setPoints(calculatedPoints);
      animatedPoints.value = 0;
      animatedPoints.value = withTiming(calculatedPoints, {
        duration: 1500,
        easing: Easing.out(Easing.ease),
      });

      try {
        const { data, error } = await supabase.from("MCQ_answers").insert({
          MCQ_id: MCQ.id,
          user_id: profile?.id,
          answers: answers,
          points: calculatedPoints,
        });
        if (error) {
          console.error("Error inserting answer", error);
        }
        if (data) {
          const { data: profileData, error: profileError } = await supabase
            .from("profiles")
            .update({
              points: profile?.points + calculatedPoints,
            })
            .eq("id", profile?.id)
            .select("*")
            .eq("id", profile?.id)
            .single();

          if (profileError) {
            console.error("Error updating profile", profileError);
          }
          if (profileData) {
            setProfile({ ...profile, points: profileData.points });
          }
        }
      } catch (error) {
        console.error("Error inserting answer", error);
      } finally {
        setShowResults(false);
        progressWidth.value = withTiming(100, {
          duration: 1500,
          easing: Easing.out(Easing.ease),
        });
        setTimeout(() => {
          setShowResults(true);
        }, 2500);
      }
    }
    if (currentStep === steps) {
      progressWidth.value = 0;
      lastHapticMilestone.value = -1;
      insertAnswer();
    }
  }, [
    currentStep,
    steps,
    progressWidth,
    lastHapticMilestone,
    MCQs,
    answers,
    MCQ.id,
    profile?.id,
    profile,
    setProfile,
    animatedPoints,
  ]);

  return (
    <SafeAreaView edges={["bottom", "top"]} className="flex-1 bg-primary-800">
      {loading && (
        <Animated.View
          exiting={SlideOutRight.duration(300)}
          className="flex-1 items-center justify-center gap-lg"
        >
          <ActivityIndicator size="large" color={getThemeColors().white} />
          <CText className="text-white text-center text-xl font-fsalbert-bold">
            جاري التحميل...
          </CText>
        </Animated.View>
      )}
      {!loading && (
        <>
          {currentStep === 1 && (
            <Animated.View
              entering={FadeIn.duration(300)}
              exiting={FadeOut.duration(300)}
              className="h-[400px] w-full absolute top-0 left-0 right-0 bottom-0"
            >
              <LinearGradient
                colors={[
                  MCQ.difficulty === "سهل"
                    ? "green"
                    : MCQ.difficulty === "متوسط"
                      ? "orange"
                      : "red",
                  "transparent",
                ]}
                style={{ width: "100%", height: "100%", opacity: 0.5 }}
              />
            </Animated.View>
          )}
          {currentStep !== steps && (
            <Animated.View
              entering={SlideInLeft.duration(300)}
              exiting={SlideOutUp.duration(300).delay(300)}
              className="flex-row items-center justify-center gap-md m-xl"
            >
              <CText className="text-white text-lg font-fsalbert-bold bg-primary-500 border-2 border-primary-900 border-b-[6px] px-md py-0 rounded-lg">
                {currentStep}/{steps}
              </CText>
              <View className="flex-1 p-xs overflow-hidden items-end gap-sm bg-primary-500 rounded-lg">
                <View
                  className="h-5 min-w-5 bg-primary-100 rounded-full"
                  style={{
                    width: `${(currentStep / steps) * 100}%`,
                  }}
                />
              </View>
              <TallButton
                icon={<XIcon size={24} color={getThemeColors().white} />}
                onPress={() => {
                  navigation.goBack();
                }}
                className=""
              />
            </Animated.View>
          )}
          {currentStep === 1 && (
            <Animated.View
              entering={SlideInLeft.duration(300).delay(150)}
              exiting={SlideOutRight.duration(300)}
              className="flex-1 items-center justify-center px-xl gap-sm"
            >
              <View className="h-1/2 items-center justify-center gap-sm">
                {MCQ.difficulty === "سهل" && (
                  <Smile size={60} color={getThemeColors().white} />
                )}
                {MCQ.difficulty === "متوسط" && (
                  <Meh size={60} color={getThemeColors().white} />
                )}
                {MCQ.difficulty === "صعب" && (
                  <Frown size={60} color={getThemeColors().white} />
                )}
                <CText className="text-white text-center text-xl font-fsalbert-bold">
                  {MCQ.difficulty}
                </CText>
              </View>
              <View className="flex-row items-center gap-sm bg-primary-600 rounded-lg px-md py-sm">
                <CText className="text-white text-right text-lg font-fsalbert-bold">
                  {MCQ.title}
                </CText>
                <View className="w-1 h-6 bg-primary-500 rounded-full" />
                <MessageCircleQuestion
                  size={24}
                  color={getThemeColors().white}
                />
              </View>
            </Animated.View>
          )}
          {currentStep > 1 && currentStep < steps && (
            <Animated.View
              entering={SlideInLeft.duration(300)}
              key={currentStep}
              exiting={SlideOutRight.duration(300)}
              className="flex-1 items-center justify-start px-xl gap-sm"
            >
              <CText className="text-white text-center text-md font-fsalbert-bold">
                السؤال{" "}
                {currentStep - 1 === 1
                  ? "الاول"
                  : currentStep === steps
                    ? "الاخير"
                    : currentStep - 1}
              </CText>
              <CText className="text-white text-center text-xl font-fsalbert-bold">
                {MCQs[currentStep - 2]?.question}
              </CText>
              <View className="flex-1 items-center justify-center gap-sm w-full">
                <TallSelectList
                  items={MCQs[currentStep - 2]?.choices?.map(
                    (choice: any, index: number) => ({
                      id: index,
                      title: choice,
                    })
                  )}
                  multiple={false}
                  onItemPress={(item, isSelected) => {
                    if (isSelected) {
                      setCurrentAnswer(item.id as number);
                    } else {
                      setCurrentAnswer(null);
                    }
                  }}
                  className="flex-1 w-full"
                />
              </View>
            </Animated.View>
          )}
          {currentStep === steps && !showResults && (
            <Animated.View
              entering={FadeIn.duration(300).delay(300)}
              exiting={ZoomOutUp.duration(500).delay(300)}
              className="flex-1 items-center justify-center"
            >
              <CText className="text-white text-center text-xl font-fsalbert-bold">
                {displayPoints} نقطة
              </CText>
              <View className="w-[200px] p-xs overflow-hidden items-end gap-sm bg-primary-500 rounded-lg">
                <Animated.View
                  className="h-5 min-w-5 bg-primary-100 rounded-full"
                  style={animatedProgressStyle}
                />
              </View>
            </Animated.View>
          )}
          {showResults && (
            <Animated.View
              entering={SlideInDown.duration(500).delay(300)}
              className="flex-1"
            >
              <ScrollView
                className="flex-1 px-xl"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 32 }}
              >
                <View className="items-center justify-center gap-md py-lg">
                  <View className="items-center justify-center gap-sm">
                    <CText className="text-white text-center text-3xl font-fsalbert-bold">
                      {displayPoints} نقطة
                    </CText>
                    <CText className="text-white text-center text-md font-fsalbert">
                      من أصل{" "}
                      {MCQs.reduce(
                        (total, mcq) => total + (mcq.points || 1),
                        0
                      )}{" "}
                      نقطة
                    </CText>
                  </View>

                  <View className="flex-row items-center gap-sm bg-primary-600 rounded-lg px-md py-sm w-full">
                    <CText className="text-white text-right text-lg font-fsalbert-bold flex-1">
                      {MCQ.title}
                    </CText>
                    <View className="w-1 h-6 bg-primary-500 rounded-full" />
                    <MessageCircleQuestion
                      size={24}
                      color={getThemeColors().white}
                    />
                  </View>

                  <View className="flex-row gap-md p-sm bg-primary-500 border-2 border-primary-700 border-b-[6px] rounded-lg w-full">
                    <View className="flex-1 items-center justify-center">
                      <CText className="text-white text-right text-2xl font-fsalbert-bold">
                        {
                          MCQs.filter(
                            (mcq, index) =>
                              answers[index] !== undefined &&
                              answers[index] === mcq.correct_choice_index
                          ).length
                        }
                      </CText>
                      <CText className="text-white text-right text-sm font-fsalbert">
                        الاجابات الصحيحة
                      </CText>
                    </View>
                    <View className="flex-1 items-center justify-center">
                      <CText className="text-white text-right text-2xl font-fsalbert-bold">
                        {MCQs.reduce(
                          (total, mcq) => total + (mcq.points || 1),
                          0
                        ) - displayPoints}
                      </CText>
                      <CText className="text-white text-right text-sm font-fsalbert">
                        الاجابات الخاطئة
                      </CText>
                    </View>
                    <View className="flex-1 items-center justify-center">
                      <CText className="text-white text-right text-2xl font-fsalbert-bold">
                        {MCQs.reduce(
                          (total, mcq) => total + (mcq.points || 1),
                          0
                        )}
                      </CText>
                      <CText className="text-white text-right text-sm font-fsalbert">
                        الاجمالي
                      </CText>
                    </View>
                  </View>
                </View>

                <View className="gap-md">
                  {MCQs.map((mcq: any, index: number) => {
                    const userAnswer = answers[index];
                    const isCorrect = userAnswer === mcq.correct_choice_index;
                    return (
                      <View
                        key={index}
                        className="bg-primary-600 rounded-lg px-md py-md gap-sm"
                      >
                        <View className="flex-row items-center gap-sm">
                          <CText className="text-white text-right flex-1 text-md font-fsalbert-bold">
                            السؤال {index + 1}
                          </CText>
                          {isCorrect ? (
                            <CheckCircle2
                              size={20}
                              color={getThemeColors().success}
                            />
                          ) : (
                            <XCircle size={20} color={getThemeColors().error} />
                          )}
                        </View>

                        <CText className="text-white text-right text-lg font-fsalbert-bold">
                          {mcq.question}
                        </CText>

                        <View className="gap-sm mt-sm">
                          {mcq.choices?.map(
                            (choice: string, choiceIndex: number) => {
                              const isCorrectChoice =
                                choiceIndex === mcq.correct_choice_index;
                              const isUserWrongChoice =
                                choiceIndex === userAnswer && !isCorrect;

                              return (
                                <View
                                  key={choiceIndex}
                                  className={`flex-row items-center justify-between gap-sm border-2 px-md py-sm rounded-lg ${
                                    isCorrectChoice
                                      ? "bg-success/40 border-success/100"
                                      : isUserWrongChoice
                                        ? "bg-error/40 border-error/100"
                                        : "bg-primary-500 border-primary-700"
                                  }`}
                                >
                                  <CText
                                    className={`text-right text-md font-fsalbert-bold flex-1 ${
                                      isCorrectChoice || isUserWrongChoice
                                        ? "text-white"
                                        : "text-white"
                                    }`}
                                  >
                                    {choice}
                                  </CText>
                                  {isCorrectChoice && (
                                    <CheckCircle2
                                      size={20}
                                      color={getThemeColors().success}
                                    />
                                  )}
                                  {isUserWrongChoice && (
                                    <XCircle
                                      size={20}
                                      color={getThemeColors().error}
                                    />
                                  )}
                                  {!isCorrectChoice && !isUserWrongChoice && (
                                    <View className="w-5 h-5 border-2 border-white rounded-md" />
                                  )}
                                </View>
                              );
                            }
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
              <TallButton
                title="اغلاق"
                onPress={() => navigation.goBack()}
                className="m-md"
              />
            </Animated.View>
          )}
          {currentStep !== steps && (
            <Animated.View
              entering={SlideInLeft.duration(300).delay(300)}
              exiting={SlideOutDown.duration(300).delay(300)}
              className="p-xl gap-md"
            >
              <TallButton
                title={
                  currentStep === 1
                    ? "ابدأ"
                    : currentAnswer === null
                      ? "اختر الاجابة"
                      : "التالي"
                }
                icon={<ChevronLeft size={24} color={getThemeColors().white} />}
                iconPosition="right"
                props={{
                  disabled: currentAnswer === null && currentStep !== 1,
                }}
                onPress={() => {
                  setCurrentStep(currentStep + 1);
                  if (currentStep !== 1) {
                    handleAnswer(currentAnswer || 0);
                  }
                }}
              />
            </Animated.View>
          )}
        </>
      )}
    </SafeAreaView>
  );
}
