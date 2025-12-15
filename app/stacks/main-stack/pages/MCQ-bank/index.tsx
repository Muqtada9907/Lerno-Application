import { Accordion } from "@/components/Accordion";
import MCQCard from "@/components/Cards/MCQCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import LayoutList from "@/components/LayoutList";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import {
  Book,
  BookOpen,
  Brain,
  MessageCircleQuestion,
  SearchIcon,
  Shuffle,
  SlidersHorizontal,
} from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  RefreshControl,
  ScrollView,
  UIManager,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function MCQBankPage() {
  const [type, setType] = useState("الكل");
  const [courses, setCourses] = useState<any>([]);
  const [mcqs, setMcqs] = useState<any>([]);
  const [mcqsQuestions, setMcqsQuestions] = useState<any>([]);
  const [showFilters, setShowFilters] = useState(true);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const animateLayout = () =>
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

  useEffect(() => {
    if (
      Platform.OS === "android" &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      let query = supabase.from("courses").select("*");
      let queryMcqs = supabase.from("MCQ").select("*");
      let queryMcqsQuestions = supabase.from("MCQs").select("*");
      const { data, error } = await query;
      const { data: dataMcqs, error: errorMcqs } = await queryMcqs;
      const { data: dataMcqsQuestions } = await queryMcqsQuestions;
      if (errorMcqs) {
        console.error(errorMcqs);
      }
      if (error) {
        console.error(error);
      } else {
        animateLayout();
        setCourses(data);
        setMcqs(dataMcqs);
        setMcqsQuestions(dataMcqsQuestions);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const normalizedSearch = search.trim().toLowerCase();
  const coursesByType =
    type === "الكل"
      ? courses
      : courses.filter((course: any) => course?.type === type);
  const coursesToRender = !normalizedSearch
    ? coursesByType
    : coursesByType.filter((course: any) => {
      const courseTitle = (course?.title ?? "").toLowerCase();
      if (courseTitle.includes(normalizedSearch)) return true;
      const courseMCQs = mcqs.filter(
        (mcq: any) => mcq.course_id === course.id
      );
      return courseMCQs.some((mcq: any) =>
        (mcq?.title ?? "").toLowerCase().includes(normalizedSearch)
      );
    });

  return (
    <SafeAreaView edges={["top"]} className="flex-1">
      <View className="flex-row items-center gap-sm mx-xl mt-lg mb-sm ">
        <View className="flex-1">
          <CText className="text-text-primary text-right text-xl font-semibold">
            بنك الأسئلة
          </CText>
        </View>
        <MessageCircleQuestion
          size={36}
          color={getThemeColors().text.primary}
        />
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              animateLayout();
              setRefreshing(true);
              fetchCourses();
              setRefreshing(false);
            }}
          />
        }
      >
        <Input
          placeholder="ابحث عن اختبار او كورس..."
          onChangeText={(text) => {
            animateLayout();
            setSearch(text);
          }}
          inputMode="text"
          className="mx-md"
          rightIcon={
            <SlidersHorizontal
              size={24}
              color={
                !showFilters
                  ? getThemeColors().text.primary
                  : getThemeColors().secondary
              }
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                animateLayout();
                setShowFilters(!showFilters);
              }}
            />
          }
          leftIcon={
            <SearchIcon size={24} color={getThemeColors().text.primary} />
          }
        />
        {showFilters && (
          <>
            <LayoutList
              className="flex-row-reverse items-center gap-sm mx-md mt-sm"
              dependencies={[type]}
            >
              <View
                className={`rounded-lg gap-sm py-md flex-1 flex-col items-center justify-center ${type === "الكل" ? "bg-secondary" : "bg-background-secondary"}`}
                style={{ minHeight: 40 }}
                onTouchEnd={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  animateLayout();
                  setType("الكل");
                }}
              >
                <Shuffle
                  size={24}
                  color={
                    type === "الكل"
                      ? getThemeColors().text.dark
                      : getThemeColors().text.primary
                  }
                  style={{ marginLeft: 4, marginRight: 2 }}
                />
                <CText
                  className={`text-sm font-semibold text-center ${type === "الكل" ? "text-text-dark" : "text-text-primary"}`}
                >
                  الكل
                </CText>
              </View>
              <View
                className={`rounded-lg gap-sm py-md flex-1 flex-col items-center justify-center ${type === "أكاديمي" ? "bg-secondary" : "bg-background-secondary"}`}
                style={{ minHeight: 40 }}
                onTouchEnd={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  animateLayout();
                  setType("أكاديمي");
                }}
              >
                <BookOpen
                  size={24}
                  color={
                    type === "أكاديمي"
                      ? getThemeColors().text.dark
                      : getThemeColors().text.primary
                  }
                  style={{ marginLeft: 4, marginRight: 2 }}
                />
                <CText
                  className={`text-sm font-semibold text-center ${type === "أكاديمي" ? "text-text-dark" : "text-text-primary"}`}
                >
                  الاكاديمية
                </CText>
              </View>
              <View
                className={`rounded-lg gap-sm py-md flex-1 flex-col items-center justify-center ${type === "مهارات" ? "bg-secondary" : "bg-background-secondary"}`}
                style={{ minHeight: 40 }}
                onTouchEnd={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  animateLayout();
                  setType("مهارات");
                }}
              >
                <Brain
                  size={24}
                  color={
                    type === "مهارات"
                      ? getThemeColors().text.dark
                      : getThemeColors().text.primary
                  }
                  style={{ marginLeft: 4, marginRight: 2 }}
                />
                <CText
                  className={`text-sm font-semibold text-center ${type === "مهارات" ? "text-text-dark" : "text-text-primary"}`}
                >
                  المهارات
                </CText>
              </View>
            </LayoutList>
          </>
        )}
        <CText className="text-text-secondary mx-md mt-sm text-right text-sm font-semibold">
          الكورسات: {coursesToRender.length}
        </CText>
        {loading && (
          <View className="items-center h-full justify-center">
            <ActivityIndicator />
          </View>
        )}
        <View className="pb-md">
          {!loading &&
            coursesToRender.length > 0 &&
            coursesToRender
              .slice() // make a shallow copy to avoid mutating original
              .sort((a: any, b: any) => {
                const aCount = mcqs.filter(
                  (mcq: any) => mcq.course_id === a.id
                ).length;
                const bCount = mcqs.filter(
                  (mcq: any) => mcq.course_id === b.id
                ).length;
                return bCount - aCount; // descending order
              })
              .map((course: any) => {
                const courseMCQs = mcqs.filter(
                  (mcq: any) => mcq.course_id === course.id
                );
                const mcqsForDisplay = !normalizedSearch
                  ? courseMCQs
                  : courseMCQs.filter((mcq: any) =>
                    (mcq?.title ?? "").toLowerCase().includes(normalizedSearch)
                  );

                return (
                  <LayoutList
                    key={`layout-${course.id}`}
                    preset="easeInEaseOut"
                    dependencies={[mcqsForDisplay.length]}
                  >
                    <Accordion
                      key={course.id}
                      title={course.title}
                      className="mx-md mt-sm"
                      rightIcon={
                        <Book
                          size={24}
                          color={
                            courseMCQs.length > 0
                              ? getThemeColors().secondary
                              : getThemeColors().gray[500]
                          }
                        />
                      }
                      leftContent={
                        <CText
                          className={`text-sm font-semibold ${courseMCQs.length > 0 ? "text-text-primary" : "text-gray-500"}`}
                        >
                          {courseMCQs.length > 0
                            ? courseMCQs.length
                            : "لا يوجد أسئلة"}
                        </CText>
                      }
                    >
                      {mcqsForDisplay.map((mcq: any, index: number) => (
                        <MCQCard
                          key={mcq.id}
                          mcq_item={mcq}
                          mcqsRows={mcqsQuestions?.filter(
                            (mcqQuestion: any) => mcqQuestion.MCQ_id === mcq.id
                          )}
                          index={index}
                        />
                      ))}
                      {mcqsForDisplay.length === 0 && (
                        <CText className="text-text-secondary text-sm text-center font-semibold">
                          لا يوجد أسئلة
                        </CText>
                      )}
                    </Accordion>
                  </LayoutList>
                );
              })}
        </View>
        {!loading && coursesToRender.length === 0 && (
          <View className="items-center mt-lg">
            <Empty message="لا توجد نتائج مطابقة" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export default MCQBankPage;
