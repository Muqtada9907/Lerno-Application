import { MainStackParamList } from "@/app/stacks/main-stack";
import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { Book, ChevronLeftIcon, Flag, Frown, Meh, Smile } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  View
} from "react-native";

interface MCQ {
  id: string;
  course_id: string;
  created_at: string;
  difficulty: string;
  title: string;
  video_id: string;
}

interface MCQAnswer {
  id: string;
  MCQ_id: string;
  user_id: string;
  answers: any[];
  created_at: string;
  points: number | null;
}

interface MyMCQItem {
  mcq: MCQ;
  mcq_answer: MCQAnswer;
}

export default function MyMCQs() {
  const { profile } = useStore();
  const navigationMainStack =
    useNavigation<NavigationProp<MainStackParamList>>();
  const [MCQS, setMCQS] = useState<MyMCQItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingButton, setLoadingButton] = useState(false);

  const fetchMcqs = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("MCQ_answers")
        .select("*")
        .eq("user_id", profile?.id);

      if (error) {
        console.error("Error fetching mcqs", error);
        return;
      }
      if (data.length === 0) {
        setMCQS([]);
        return;
      }
      if (data) {
        const ids = data.map((item: MCQAnswer) => item.MCQ_id);
        const { data: mcqs, error } = await supabase
          .from("MCQ")
          .select("*")
          .in("id", ids);

        if (error) {
          console.error("Error fetching mcqs", error);
          return;
        }
        if (mcqs) {
          setMCQS(
            data.map((item: MCQAnswer) => ({
              mcq_answer: item,
              mcq: mcqs.find((mcq: MCQ) => mcq.id === item.MCQ_id),
            }))
          );
        }
      }
    } catch (error) {
      console.error("Error fetching mcqs", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMcqs();
  }, [profile]);

  const mcqNavigate = async ({mcq}: {mcq: MCQ}) => {
    try {
      setLoadingButton(true);
      const { data, error } = await supabase
        .from("MCQs")
        .select("*")
        .eq("MCQ_id", mcq.id);
      if (error) {
        console.error("Error fetching mcq", error);
        return;
      }
      if (data) {
        navigationMainStack.navigate("MCQPage", { MCQ: mcq, MCQs: data });
      }
    } catch (error) {
      console.error("Error fetching mcq", error);
    } finally {
      setLoadingButton(false);
    }
  };

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchMcqs();
          }}
        />
      }
    >
      <View className="flex-row-reverse items-center gap-sm mx-md">
        <View className="flex-1 items-center gap-sm bg-background-secondary rounded-lg p-sm py-lg">
            <Flag color={getThemeColors().primary[800]} size={32} />
          <CText className="text-text-primary">لديك {profile?.points} نقطة</CText>
        </View>
        <View className="flex-1 items-center gap-sm bg-background-secondary rounded-lg p-sm py-lg">
          <Book color={getThemeColors().primary[800]} size={32} />
          <CText className="text-text-primary">تم الاجابة على {MCQS.length} مسألة</CText>
        </View>
      </View>

      {loading && (
        <View className="flex-1 m-2xl items-center justify-center">
          <ActivityIndicator />
        </View>
      )}
      {!loading && MCQS.length === 0 && (
        <View className="flex-1 m-2xl items-center justify-center">
          <CText className="text-text-primary text-base">لا يوجد مسائل</CText>
        </View>
      )}
      {!loading &&
        MCQS.length > 0 &&
        MCQS.map((MCQ_answer) => (
          <View
            key={MCQ_answer.mcq_answer.id}
            className="flex-row-reverse items-start justify-between p-md m-md bg-background-secondary rounded-lg gap-sm"
          >
            <Book color={getThemeColors().primary[800]} size={32} />
            <View className="flex-1 gap-md">
              <CText className="text-text-primary text-right text-base">
                {MCQ_answer.mcq.title}
              </CText>

              <View className="flex-row-reverse items-center gap-sm">
                <View className="flex-row-reverse flex-1 items-center justify-center gap-sm p-sm bg-background-primary rounded-lg">
                  <Flag color={getThemeColors().primary[800]} size={20} />
                  <CText className="text-text-primary">
                    نقاط: {MCQ_answer.mcq_answer.points || 0}
                  </CText>
                </View>
                <View className="flex-row-reverse flex-1 items-center justify-center gap-sm p-sm bg-background-primary rounded-lg">
                  {MCQ_answer.mcq.difficulty === "سهل" && (
                    <Smile color={getThemeColors().primary[800]} size={20} />
                  )}
                  {MCQ_answer.mcq.difficulty === "متوسط" && (
                    <Meh color={getThemeColors().primary[800]} size={20} />
                  )}
                  {MCQ_answer.mcq.difficulty === "صعب" && (
                    <Frown color={getThemeColors().primary[800]} size={20} />
                  )}
                  <CText className="text-text-primary">
                    {MCQ_answer.mcq.difficulty}
                  </CText>
                </View>
              </View>
              <Button
                title="عرض التفاصيل"
                leftIcon={
                  <ChevronLeftIcon size={20} color={getThemeColors().white} />
                }
                onPress={() => mcqNavigate({mcq: MCQ_answer.mcq})}
                color={getThemeColors().primary[800]}
                contentColor={getThemeColors().white}
                loading={loadingButton}
              />
            </View>
          </View>
        ))}
    </ScrollView>
  );
}
