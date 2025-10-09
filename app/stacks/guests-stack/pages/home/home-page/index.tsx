import Card from "@/components/Cards/CourseCard";
import { Carousel } from "@/components/carousel";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { SearchIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";

export default function Home() {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const { type } = useStore();

  const fetchCourses = async () => {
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
  };

  useEffect(() => {
    fetchCourses();
  }, [type]);

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={fetchCourses}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
      className="pt-sm"
    >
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
      {courses.filter((course) => course.title.toLowerCase().includes(search.toLowerCase())).map((course) => (
        <Card
          key={course.id}
          id={course.id}
          image={course.thumbnail}
          title={course.title}
          category={course.category}
          guest
        />
      ))}
    </ScrollView>
  );
}
