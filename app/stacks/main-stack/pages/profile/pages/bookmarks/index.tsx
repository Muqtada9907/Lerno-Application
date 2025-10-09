import { MainStackParamList } from "@/app/stacks/main-stack";
import Card from "@/components/Cards/CourseCard";
import TextInput from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useNavigation } from "expo-router";
import { BookOpen, ChevronLeft, Play, SearchIcon, Video } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    View
} from "react-native";

export default function Bookmarks() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { profile } = useStore();
  const [search, setSearch] = useState("");
  const [courses, setCourses] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<"courses" | "videos">(
    "courses"
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .in("id", profile?.bookmark_courses);
        const { data: videosData, error: videosError } = await supabase
          .from("videos")
          .select("*")
          .in("id", profile?.bookmark_videos);
        if (error || videosError) {
          console.error(error);
        } else {
          setCourses(data);
          setVideos(videosData);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profile]);

  return (
    <View className="flex-1 relative">
      <View className="mt-sm mx-md z-10">
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="ابحث في الدورات..."
          autoFocus={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          leftIcon={
            <SearchIcon size={24} color={getThemeColors().text.primary} />
          }
        />
      </View>
      <View className="z-10 flex-row-reverse items-center gap-sm mt-md mx-md bg-background-secondary rounded-lg p-sm">
        <Pressable
          className={`flex-1 py-md flex-row-reverse rounded-md items-center justify-center gap-sm ${selectedTab === "videos" ? "bg-secondary" : ""}`}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSelectedTab("videos")
          }}
        >
          <Video size={24} color={getThemeColors().text.primary} />
          <Text className="text-text-dark text-lg">الفيديوهات</Text>
        </Pressable>
        <Pressable
          className={`flex-1 py-md flex-row-reverse rounded-md items-center justify-center gap-sm ${selectedTab === "courses" ? "bg-secondary" : ""}`}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSelectedTab("courses")
          }}
        >
          <BookOpen size={24} color={getThemeColors().text.primary} />
          <Text className="text-text-dark text-lg">الكورسات</Text>
        </Pressable>
      </View>
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator
            size="large"
            color={getThemeColors().text.primary}
          />
        </View>
      ) : (
        <ScrollView
        keyboardDismissMode="on-drag"
        className="overflow-visible"
        >
          {selectedTab === "courses" ? (
            courses
              .filter((course: any) =>
                course.title.toLowerCase().includes(search.toLowerCase())
              )
              .map((course: any) => (
                <Card
                  key={course.id}
                  id={course.id}
                  image={course.thumbnail}
                  title={course.title}
                  category={course.category}
                />
              ))
          ) : (
            videos
              .filter((video: any) =>
                video.title.toLowerCase().includes(search.toLowerCase())
              )
              .map((video: any) => (
                <Pressable
                onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    navigation.navigate("WatchPage", { id: video.id });
                }}
                key={video.id}
                className="flex-row-reverse items-center">
                    <Play size={24} color={getThemeColors().text.primary} />
                    <Text className="text-text-primary text-lg flex-1">{video.title}</Text>
                    <ChevronLeft size={24} color={getThemeColors().text.primary} />
                </Pressable>
              ))
          )}
        </ScrollView>
      )}
    </View>
  );
}
