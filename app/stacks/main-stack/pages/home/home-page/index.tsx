import aiServiceGif from "@/assets/custom-icons/ai-service.gif";
import Card from "@/components/Cards/CourseCard";
import { Carousel } from "@/components/carousel";
import CText from "@/components/CustomTextCom";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { BookOpen, Brain, SearchIcon } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { MainStackParamList } from "../../../index";

export default function Home() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const { type, setType, profile, deviceId, isTester } = useStore();
  const [lastVideo, setLastVideo] = useState<any>(null);
  const { width } = useWindowDimensions();
  const numColumns = width >= 768 ? 2 : 1;

  const fetchLastVideo = useCallback(async () => {
    try {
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
          course.title.toLowerCase().includes("")
        );
      }, [courses])}
      keyExtractor={(item) => String(item.id)}
      renderItem={useCallback<ListRenderItem<any>>(
        ({ item }) => (
          <Card
            id={item.id}
            image={item.thumbnail}
            title={item.title}
            category={item.category}
            className={numColumns > 1 ? "flex-1" : undefined}
          />
        ),
        [numColumns]
      )}
      ListHeaderComponent={useMemo(
        () => (
          <>
            <Carousel
              content={[
                "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2420.PNG",
                "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2417.PNG",
                "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2418.PNG",
                "https://jezcvcmrwkkmumslewdp.supabase.co/storage/v1/object/public/coursesbucket/images/IMG_2419.PNG",
              ]}
            />

            {!isTester && (
              <View className="rounded-lg bg-background-secondary gap-md mt-md mx-md p-md flex-row items-center">
                <CText className="text-text-dark bg-primary-200 rounded-lg px-md py-xs text-right font-fsalbert-bold">
                  قريباً
                </CText>
                <CText className="text-text-primary flex-1 text-lg text-right font-fsalbert-bold">
                  خدمات الذكاء الاصطناعي
                </CText>
                <Image
                  source={aiServiceGif}
                  cachePolicy="memory-disk"
                  contentFit="contain"
                  style={{ width: 75, height: 75 }}
                />
              </View>
            )}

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

            <TouchableOpacity
              onPress={() => navigation.navigate("Search" as never)}
              className="bg-background-secondary rounded-lg p-md mx-md mt-md flex-row items-center gap-sm"
            >
              <CText className="text-text-primary text-right flex-1 font-fsalbert-bold">
                ابحث
              </CText>
              <SearchIcon size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>
          </>
        ),
        [
          type,
          lastVideo?.id,
          lastVideo?.title,
          profile?.views?.length,
          navigation,
          setType,
          isTester,
        ]
      )}
      ListEmptyComponent={useMemo(
        () => (
          <View className="items-center justify-center py-2xl">
            {loading ? (
              <ActivityIndicator />
            ) : (
              <CText className="text-text-secondary text-md">
                لا توجد نتائج
              </CText>
            )}
          </View>
        ),
        [loading]
      )}
      ListFooterComponent={useMemo(
        () =>
          loading ? (
            <View className="py-lg items-center">
              <ActivityIndicator />
            </View>
          ) : null,
        [loading]
      )}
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
