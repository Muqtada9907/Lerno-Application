import { MainStackParamList } from "@/app/stacks/main-stack";
import Card from "@/components/Cards/CourseCard";
import CText from "@/components/CustomTextCom";
import Input from "@/components/TextInput";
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
  ScrollView,
  TouchableOpacity,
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
        <Input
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
        <TouchableOpacity
          className={`flex-1 py-md flex-row-reverse rounded-md items-center justify-center gap-sm ${selectedTab === "videos" ? "bg-secondary" : ""}`}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSelectedTab("videos")
          }}
        >
          <Video size={24} color={getThemeColors().text.primary} />
          <CText className="text-text-primary text-lg">الفيديوهات</CText>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-md flex-row-reverse rounded-md items-center justify-center gap-sm ${selectedTab === "courses" ? "bg-secondary" : ""}`}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSelectedTab("courses")
          }}
        >
          <BookOpen size={24} color={getThemeColors().text.primary} />
          <CText className="text-text-primary text-lg">الكورسات</CText>
        </TouchableOpacity>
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
                  type={course.type}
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
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    navigation.navigate("WatchPage", { id: video.id });
                  }}
                  key={video.id}
                  className="flex-row-reverse items-center">
                  <Play size={24} color={getThemeColors().text.primary} />
                  <CText className="text-text-primary text-lg flex-1">{video.title}</CText>
                  <ChevronLeft size={24} color={getThemeColors().text.primary} />
                </TouchableOpacity>
              ))
          )}
        </ScrollView>
      )}
    </View>
  );
}
