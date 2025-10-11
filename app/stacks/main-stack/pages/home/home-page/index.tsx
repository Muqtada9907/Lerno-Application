import Card from "@/components/Cards/CourseCard";
import { Carousel } from "@/components/carousel";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import {
  BookOpen,
  Brain,
  ChevronLeftIcon,
  CircleQuestionMark,
  Play,
  SearchIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { MainStackParamList } from "../../../index";

export default function Home() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const { type, setType, profile, deviceId } = useStore();
  const [search, setSearch] = useState("");
  const [lastVideo, setLastVideo] = useState<any>(null);
  const { width } = useWindowDimensions();
  const numColumns = width >= 768 ? 2 : 1;

  const fetchLastVideo = useCallback(async () => {
    try {
      console.log(deviceId);
      setLoading(true);
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("id", profile?.views?.[profile?.views?.length - 1])
        .single();

      if (error) {
        console.log(error);
      }
      setLastVideo(data);
    } catch (error) {
      console.log(error);
    }
  }, [deviceId, profile?.views]);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      await fetchLastVideo();
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("type", type)
        .limit(10);
      if (error) {
        console.log(error);
      }
      setCourses(data || []);
    } catch (error) {
      console.log(error);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [type, fetchLastVideo]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return (
    <FlatList
      key={numColumns}
      className="pt-sm"
      contentContainerStyle={{ paddingBottom: 24 }}
      numColumns={numColumns}
      data={useMemo(() => {
        return courses.filter((course) =>
          course.title.toLowerCase().includes(search.toLowerCase())
        );
      }, [courses, search])}
      keyExtractor={(item) => String(item.id)}
      renderItem={useCallback<ListRenderItem<any>>(({ item }) => (
        <Card
          id={item.id}
          image={item.thumbnail}
          title={item.title}
          category={item.category}
          className={numColumns > 1 ? "flex-1" : undefined}
        />
      ), [numColumns])}
      ListHeaderComponent={useMemo(() => (
        <>
          <Carousel
            content={[
              "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2420.PNG",
              "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2417.PNG",
              "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2418.PNG",
              "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2419.PNG",
            ]}
          />

          {profile?.views?.length > 0 && (
            <Pressable
              className="flex-row-reverse items-center gap-md mx-md mt-md p-md bg-primary-800 rounded-lg"
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate("WatchPage", { id: lastVideo?.id });
              }}
            >
              <Play size={24} color={getThemeColors().white} />
              <View className="flex-1">
                <Text className="text-gray-200 text-right text-md">
                  اكمال المشاهدة
                </Text>
                <Text className="text-white text-right text-xl font-bold">
                  {lastVideo?.title}
                </Text>
              </View>
              <ChevronLeftIcon size={24} color={getThemeColors().white} />
            </Pressable>
          )}

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("MCQ_Bank" as never);
            }}
            className="flex-row-reverse gap-sm bg-background-secondary overflow-hidden rounded-lg items-center mx-md mt-md"
          >
            <View className="bg-secondary p-lg">
              <CircleQuestionMark size={32} color={getThemeColors().text.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-text-primary text-right text-xl font-bold">
                بنك الاسئلة
              </Text>
              <Text className="text-text-secondary text-right text-sm">
                جميع الاختبارات التي يمكنك اجرائها.
              </Text>
            </View>
            <View className="p-lg">
              <ChevronLeftIcon size={24} color={getThemeColors().text.primary} />
            </View>
          </Pressable>

          <View className="h-[1.5px] w-full bg-background-secondary my-md" />

          <View className="flex-row-reverse gap-sm items-center mx-md">
            {type === "أكاديمي" ? (
              <BookOpen size={24} color={getThemeColors().text.primary} />
            ) : (
              <Brain size={24} color={getThemeColors().text.primary} />
            )}
            <Text className="text-text-primary flex-1 text-right text-xl font-bold">
              {type !== "أكاديمي" ? "كورسات المهارات" : "الكورسات الأكاديمية"}
            </Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setType(type === "أكاديمي" ? "مهارات" : "أكاديمي")
              }}
              className="flex-row-reverse gap-sm items-center bg-secondary rounded-lg p-sm"
            >
              {type !== "أكاديمي" ? (
                <BookOpen size={16} color={getThemeColors().text.dark} />
              ) : (
                <Brain size={16} color={getThemeColors().text.dark} />
              )}
              <Text className="text-text-dark text-right text-sm">
                {type === "أكاديمي" ? "كورسات المهارات" : "الكورسات الأكاديمية"}
              </Text>
            </Pressable>
          </View>

          <Input
            placeholder="ابحث..."
            value={search}
            onChangeText={(text) => {
              setSearch(text);
            }}
            className="mx-md mt-md"
            rightIcon={<SearchIcon size={24} color={getThemeColors().text.primary} />}
          />
        </>
      ), [type, search, lastVideo?.id, lastVideo?.title, profile?.views?.length, navigation, setType])}
      ListEmptyComponent={
        useMemo(() => (
          <View className="items-center justify-center py-2xl">
            {loading ? (
              <ActivityIndicator />
            ) : (
              <Text className="text-text-secondary text-md">لا توجد نتائج</Text>
            )}
          </View>
        ), [loading])
      }
      ListFooterComponent={
        useMemo(() => (
          loading ? (
            <View className="py-lg items-center">
              <ActivityIndicator />
            </View>
          ) : null
        ), [loading])
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchCourses();
          }}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
    />
  );
}
