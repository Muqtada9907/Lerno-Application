import Card from "@/components/Cards/CourseCard";
import { Carousel } from "@/components/carousel";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { SearchIcon } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  RefreshControl,
  useWindowDimensions,
  View,
} from "react-native";

export default function Home() {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const { type } = useStore();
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
