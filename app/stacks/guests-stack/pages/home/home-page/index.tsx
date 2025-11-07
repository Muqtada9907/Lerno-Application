import Card from "@/components/Cards/CourseCard";
import { Carousel } from "@/components/carousel";
import CText from "@/components/CustomTextCom";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { BookOpen, Brain, SearchIcon } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    ListRenderItem,
    RefreshControl,
    TouchableOpacity,
    useWindowDimensions,
    View
} from "react-native";

export default function Home() {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const { type, setType } = useStore();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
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
  }, [type]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const numColumns = isWide ? 2 : 1;

  return (
    <FlatList
      key={numColumns}
      className="pt-sm"
      contentContainerStyle={{ paddingBottom: 24 }}
      data={useMemo(() => {
        return courses.filter((course) =>
          course.title.toLowerCase().includes(search.toLowerCase())
        );
      }, [courses, search])}
      keyExtractor={(item) => String(item.id)}
      numColumns={numColumns}
      renderItem={useCallback<ListRenderItem<any>>(({ item }) => (
        <Card
          id={item.id}
          image={item.thumbnail}
          title={item.title}
          category={item.category}
          guest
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
          <View className="h-[1.5px] w-full bg-background-secondary my-md" />

          <View className="flex-row-reverse gap-sm items-center mx-md">
            {type === "أكاديمي" ? (
              <BookOpen size={24} color={getThemeColors().text.primary} />
            ) : (
              <Brain size={24} color={getThemeColors().text.primary} />
            )}
            <CText className="text-text-primary flex-1 text-right text-xl font-fsalbert-bold">
              {type !== "أكاديمي" ? "كورسات المهارات" : "الكورسات الأكاديمية"}
            </CText>
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setType(type === "أكاديمي" ? "مهارات" : "أكاديمي");
              }}
              className="flex-row-reverse gap-sm items-center bg-secondary rounded-lg p-sm"
            >
              {type !== "أكاديمي" ? (
                <BookOpen size={16} color={getThemeColors().text.dark} />
              ) : (
                <Brain size={16} color={getThemeColors().text.dark} />
              )}
              <CText className="text-text-dark text-right text-sm">
                {type === "أكاديمي"
                  ? "كورسات المهارات"
                  : "الكورسات الأكاديمية"}
              </CText>
            </TouchableOpacity>
          </View>
          {loading && (
            <View className="flex h-[100vw] items-center justify-center">
              <ActivityIndicator />
            </View>
          )}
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
      ), [loading, search])}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={fetchCourses}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
    />
  );
}
