import { Accordion } from "@/components/Accordion";
import Button from "@/components/Button";
import MCQCard from "@/components/Cards/MCQCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import LayoutList from "@/components/LayoutList";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import NetInfo from "@react-native-community/netinfo";
import { FlashList } from "@shopify/flash-list";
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
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
  View,
} from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

function MCQBankPage() {
  const [type, setType] = useState("الكل");
  const [courses, setCourses] = useState<any>([]);
  const [mcqs, setMcqs] = useState<any>([]);
  const [showFilters, setShowFilters] = useState(true);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMCQs, setLoadingMCQs] = useState(false);
  const [mcqsForDisplay, setMcqsForDisplay] = useState<any>([]);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(true);

  const { width: screenWidth } = Dimensions.get("window");
  const isPad = Platform.OS === "ios" && Platform.isPad;
  const MAX_CONTENT_WIDTH = 1000;
  const contentWidth = isPad
    ? Math.min(MAX_CONTENT_WIDTH, screenWidth - 64)
    : screenWidth;
  const horizontalPadding = isPad ? (screenWidth - contentWidth) / 2 : 0;
  const filterGap = isPad ? 20 : 12;

  const animateLayout = useCallback(
    () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut),
    []
  );

  useEffect(() => {
    if (
      Platform.OS === "android" &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        const state = await NetInfo.fetch();
        const hasInternet =
          Boolean(state.isConnected) && state.isInternetReachable !== false;
        if (isMounted) setIsConnected(hasInternet);
      } catch {
        if (isMounted) setIsConnected(true);
      }
    };

    init();
    const unsubscribe = NetInfo.addEventListener((state) => {
      const hasInternet =
        Boolean(state.isConnected) && state.isInternetReachable !== false;
      setIsConnected(hasInternet);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const fetchCourses = useCallback(async () => {
    try {
      const netInfoState = await NetInfo.fetch();
      const hasInternet =
        Boolean(netInfoState.isConnected) &&
        netInfoState.isInternetReachable !== false;
      setIsConnected(hasInternet);
      if (!hasInternet) return;

      setLoading(true);
      const [
        { data: dataCourses, error: errorCourses },
        { data: dataMcqs, error: errorMcqs },
      ] = await Promise.all([
        supabase.from("courses").select("*"),
        supabase.from("MCQ").select("*"),
      ]);

      if (errorCourses) console.error(errorCourses);
      if (errorMcqs) console.error(errorMcqs);

      setCourses(dataCourses);
      setMcqs(dataMcqs);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const normalizedSearch = useMemo(() => search.trim().toLowerCase(), [search]);

  const coursesByType = useMemo(
    () =>
      type === "الكل"
        ? courses
        : courses.filter((course: any) => course?.type === type),
    [courses, type]
  );

  const courseMcqCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    mcqs.forEach((mcq: any) => {
      if (!mcq?.course_id) return;
      counts[mcq.course_id] = (counts[mcq.course_id] ?? 0) + 1;
    });
    return counts;
  }, [mcqs]);

  const coursesToRender = useMemo(() => {
    if (!normalizedSearch) return coursesByType;

    return coursesByType.filter((course: any) => {
      const courseTitle = (course?.title ?? "").toLowerCase();
      return courseTitle.includes(normalizedSearch);
    });
  }, [coursesByType, normalizedSearch]);

  const sortedCoursesToRender = useMemo(
    () =>
      coursesToRender.slice().sort((a: any, b: any) => {
        const aCount = courseMcqCounts[a?.id] ?? 0;
        const bCount = courseMcqCounts[b?.id] ?? 0;
        return bCount - aCount;
      }),
    [courseMcqCounts, coursesToRender]
  );

  const fetchMcqs = useCallback(
    async (id: string) => {
      try {
        const ids = mcqs
          .filter((mcq: any) => mcq.course_id === id)
          .map((mcq: any) => mcq.id);

        setLoadingMCQs(true);
        const { data, error } = await supabase
          .from("MCQs")
          .select("*")
          .in("MCQ_id", ids);

        if (error) console.error(error);
        if (data) setMcqsForDisplay(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingMCQs(false);
      }
    },
    [mcqs]
  );

  const handleRefresh = useCallback(async () => {
    animateLayout();
    setRefreshing(true);
    await fetchCourses();
    setRefreshing(false);
  }, [animateLayout, fetchCourses]);

  const handleRetryConnection = useCallback(async () => {
    setRefreshing(true);
    try {
      const netInfoState = await NetInfo.fetch();
      const hasInternet =
        Boolean(netInfoState.isConnected) &&
        netInfoState.isInternetReachable !== false;
      setIsConnected(hasInternet);
      if (hasInternet) {
        await fetchCourses();
      }
    } finally {
      setRefreshing(false);
    }
  }, [fetchCourses]);

  const handleSearchChange = useCallback(
    (text: string) => {
      animateLayout();
      setSearch(text);
    },
    [animateLayout]
  );

  const handleToggleFilters = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateLayout();
    setShowFilters((prev) => !prev);
  }, [animateLayout]);

  const handleSelectType = useCallback(
    (nextType: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      animateLayout();
      setType(nextType);
    },
    [animateLayout]
  );

  const renderCourseAccordion = useCallback(
    (course: any) => {
      const courseMCQs = mcqs.filter((mcq: any) => mcq.course_id === course.id);
      const mcqForDisplay = courseMCQs;

      const isOpen = activeCourseId === course.id;

      return (
        <Animated.View entering={FadeInUp} exiting={FadeOutUp}>
          <LayoutList
            key={`layout-${course.id}`}
            preset="easeInEaseOut"
            dependencies={[mcqsForDisplay.length]}
          >
            <Accordion
              key={course.id}
              title={course.title}
              className="mx-md mt-sm"
              isOpen={isOpen}
              onToggle={(nextOpen) => {
                setActiveCourseId(nextOpen ? course.id : null);
                if (nextOpen) {
                  fetchMcqs(course.id);
                }
              }}
              rightIcon={
                <Book
                  size={isPad ? 28 : 24}
                  color={
                    mcqForDisplay.length > 0
                      ? getThemeColors().secondary
                      : getThemeColors().gray[500]
                  }
                />
              }
              leftContent={
                <CText
                  className={`font-semibold ${isPad ? "text-base" : "text-sm"} ${mcqForDisplay.length > 0 ? "text-text-primary" : "text-gray-500"}`}
                >
                  {mcqForDisplay.length > 0
                    ? mcqForDisplay.length
                    : "لا يوجد أسئلة"}
                </CText>
              }
            >
              {!loadingMCQs &&
                mcqForDisplay.map((mcq: any, index: number) => (
                  <MCQCard
                    key={mcq.id}
                    mcq_item={mcq}
                    mcqsRows={mcqsForDisplay.filter(
                      (m: any) => m.MCQ_id === mcq.id
                    )}
                    index={index}
                  />
                ))}
              {mcqForDisplay.length === 0 && !loadingMCQs && (
                <CText
                  className={`text-text-secondary text-center font-semibold ${isPad ? "text-base" : "text-sm"}`}
                >
                  لا يوجد أسئلة
                </CText>
              )}
              {loadingMCQs && (
                <View className="items-center mt-lg">
                  <ActivityIndicator size={isPad ? "large" : "small"} />
                </View>
              )}
            </Accordion>
          </LayoutList>
        </Animated.View>
      );
    },
    [
      activeCourseId,
      fetchMcqs,
      isPad,
      loadingMCQs,
      mcqs,
      mcqsForDisplay.length,
      normalizedSearch,
    ]
  );

  if (!isConnected) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1">
        <View className="flex-1 items-center justify-center px-xl">
          <Empty message="لا يوجد انترنت" />
          <Button
            title="إعادة المحاولة"
            onPress={handleRetryConnection}
            loading={refreshing}
            color={getThemeColors().primary[800]}
            contentColor={getThemeColors().white}
            viewClassName="mt-lg"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1">
      <FlashList
        data={sortedCoursesToRender}
        keyExtractor={(item: any) => String(item.id)}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        renderItem={({ item }) => renderCourseAccordion(item)}
        ListHeaderComponent={
          <View
            style={isPad ? { paddingHorizontal: horizontalPadding } : {}}
            className="w-full"
          >
            <View className="flex-row items-center gap-sm mx-xl mt-lg mb-sm">
              <View className="flex-1">
                <CText
                  className={`text-text-primary text-right font-semibold ${isPad ? "text-2xl" : "text-xl"}`}
                >
                  بنك الأسئلة
                </CText>
              </View>
              <MessageCircleQuestion
                size={isPad ? 40 : 36}
                color={getThemeColors().text.primary}
              />
            </View>
            <View style={isPad ? { width: contentWidth } : { width: "100%" }}>
              <Input
                placeholder="ابحث عن اختبار او كورس..."
                onChangeText={handleSearchChange}
                inputMode="text"
                className="mx-md"
                rightIcon={
                  <SlidersHorizontal
                    size={isPad ? 28 : 24}
                    color={
                      !showFilters
                        ? getThemeColors().text.primary
                        : getThemeColors().secondary
                    }
                    onPress={handleToggleFilters}
                  />
                }
                leftIcon={
                  <SearchIcon
                    size={isPad ? 28 : 24}
                    color={getThemeColors().text.primary}
                  />
                }
              />
              {showFilters && (
                <>
                  <LayoutList
                    className="flex-row-reverse items-center mx-md mt-sm"
                    style={{ gap: filterGap }}
                    dependencies={[type]}
                  >
                    <View
                      className={`rounded-lg gap-sm py-md flex-1 flex-col items-center justify-center ${type === "الكل" ? "bg-secondary" : "bg-background-secondary"}`}
                      style={{ minHeight: isPad ? 56 : 40 }}
                      onTouchEnd={() => handleSelectType("الكل")}
                    >
                      <Shuffle
                        size={isPad ? 28 : 24}
                        color={
                          type === "الكل"
                            ? getThemeColors().text.dark
                            : getThemeColors().text.primary
                        }
                        style={{ marginLeft: 4, marginRight: 2 }}
                      />
                      <CText
                        className={`font-semibold text-center ${isPad ? "text-base" : "text-sm"} ${type === "الكل" ? "text-text-dark" : "text-text-primary"}`}
                      >
                        الكل
                      </CText>
                    </View>
                    <View
                      className={`rounded-lg gap-sm py-md flex-1 flex-col items-center justify-center ${type === "أكاديمي" ? "bg-secondary" : "bg-background-secondary"}`}
                      style={{ minHeight: isPad ? 56 : 40 }}
                      onTouchEnd={() => handleSelectType("أكاديمي")}
                    >
                      <BookOpen
                        size={isPad ? 28 : 24}
                        color={
                          type === "أكاديمي"
                            ? getThemeColors().text.dark
                            : getThemeColors().text.primary
                        }
                        style={{ marginLeft: 4, marginRight: 2 }}
                      />
                      <CText
                        className={`font-semibold text-center ${isPad ? "text-base" : "text-sm"} ${type === "أكاديمي" ? "text-text-dark" : "text-text-primary"}`}
                      >
                        الاكاديمية
                      </CText>
                    </View>
                    <View
                      className={`rounded-lg gap-sm py-md flex-1 flex-col items-center justify-center ${type === "مهارات" ? "bg-secondary" : "bg-background-secondary"}`}
                      style={{ minHeight: isPad ? 56 : 40 }}
                      onTouchEnd={() => handleSelectType("مهارات")}
                    >
                      <Brain
                        size={isPad ? 28 : 24}
                        color={
                          type === "مهارات"
                            ? getThemeColors().text.dark
                            : getThemeColors().text.primary
                        }
                        style={{ marginLeft: 4, marginRight: 2 }}
                      />
                      <CText
                        className={`font-semibold text-center ${isPad ? "text-base" : "text-sm"} ${type === "مهارات" ? "text-text-dark" : "text-text-primary"}`}
                      >
                        المهارات
                      </CText>
                    </View>
                  </LayoutList>
                </>
              )}
              <CText
                className={`text-text-secondary mx-md mt-sm text-right font-semibold ${isPad ? "text-base" : "text-sm"}`}
              >
                الكورسات: {coursesToRender.length}
              </CText>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View className="items-center h-full justify-center">
              <ActivityIndicator size={isPad ? "large" : "small"} />
            </View>
          ) : (
            <View className="items-center mt-lg">
              <Empty message="لا توجد نتائج مطابقة" />
            </View>
          )
        }
        contentContainerStyle={
          isPad
            ? {
                paddingHorizontal: horizontalPadding,
                alignItems: "center",
                paddingBottom: 24,
              }
            : { paddingBottom: 24 }
        }
        ListFooterComponent={<View style={{ height: 8 }} />}
      />
    </SafeAreaView>
  );
}

export default MCQBankPage;
