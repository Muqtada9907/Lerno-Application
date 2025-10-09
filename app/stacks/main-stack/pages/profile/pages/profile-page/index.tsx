import { MainStackParamList } from "@/app/stacks/main-stack";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import {
  Bookmark,
  ChevronLeftIcon,
  Eye,
  FileText,
  LogOutIcon,
  PaletteIcon,
  ShieldCheck,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import ProfileOptions from "../../profile-options";

export default function ProfilePage() {
  const navigationMainStack =
    useNavigation<NavigationProp<MainStackParamList>>();
  const navigation = useNavigation();
  const {
    user,
    profile,
    setUser,
    setProfile,
    setIsTester,
    setIsVerified,
    setIsCompleteProfile,
  } = useStore();
  const [loading, setLoading] = useState("");
  const [loadingViews, setLoadingViews] = useState(false);
  const [views, setViews] = useState<
    { title: string; course_thumbnail: string; id: string }[]
  >([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadViews = async () => {
    try {
      setLoadingViews(true);
      const { data: viewsData, error: viewsError } = await supabase
        .from("videos")
        .select("title, course, id")
        .in("id", profile?.views)
        .order("created_at", { ascending: false })
        .limit(10);

      const courses = viewsData?.map((view) => view.course) || [];
      const { data: coursesData } = await supabase
        .from("courses")
        .select("thumbnail, id")
        .in("id", courses);
      if (viewsError) {
        console.error("Error loading views:", viewsError);
      }
      setViews(
        viewsData?.map((view) => ({
          title: view.title,
          course_thumbnail:
            coursesData?.find((course) => course.id === view.course)
              ?.thumbnail || "",
          id: view.id,
        })) || []
      );
    } catch (error) {
      console.error("Error loading views:", error);
    } finally {
      setLoadingViews(false);
    }
  };

  useEffect(() => {
    loadViews();
  }, []);

  const logout = async () => {
    Alert.alert("تسجيل الخروج", "هل أنت متأكد من تسجيل الخروج؟", [
      {
        text: "تسجيل الخروج",
        onPress: async () => {
          setLoading("logout");
          await supabase
            .from("profiles")
            .update({
              cooldown: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
            })
            .eq("id", user?.id);
          await supabase.auth.signOut();
          setUser(null);
          setProfile(null);
          setIsVerified(false);
          setIsCompleteProfile(false);
          navigation.navigate("stacks/auth-stack/index" as never);
          setLoading("");
        },
      },
      { text: "الغاء", style: "cancel" },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      loadViews();
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      if (currentUser) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .single();

        setUser(currentUser);
        setProfile(profile);
        setIsTester(profile.is_tester);
      }
    } catch (error) {
      console.error("Error refreshing profile:", error);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
      className="pt-md flex-1"
    >
      {profile?.views.length > 0 && (
        <>
          <View className="flex-row-reverse items-center gap-sm mb-md mx-md">
            <Eye color={getThemeColors().text.primary} size={32} />
            <Text className="text-text-primary text-right flex-1">
              نشاط المشاهدة
            </Text>
            {/* <Button
          size="small"
          title="المزيد"
          leftIcon={
            <ChevronLeftIcon color={getThemeColors().text.dark} size={20} />
          }
          onPress={() => {
            navigation.navigate("ProfileViews" as never);
          }}
          color={getThemeColors().quaternary}
          contentColor={getThemeColors().text.dark}
        /> */}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 16 }}
            className="mx-md overflow-visible mb-md items"
            style={{ direction: "rtl" }}
          >
            {loadingViews
              ? Array.from({ length: 10 }).map((_, index) => (
                  <View key={index} className="flex items-end">
                    <View className="h-52 aspect-video bg-gray-900 rounded-lg" />
                    <View className="h-4 w-1/2 m-sm bg-gray-900 rounded-lg" />
                  </View>
                ))
              : views.reverse().map((view) => (
                  <Pressable
                    onPress={() => {
                      navigationMainStack.navigate("WatchPage", {
                        id: view.id,
                      });
                    }}
                    key={view.id}
                  >
                    <Image
                      source={{ uri: view.course_thumbnail }}
                      className="h-52 aspect-video bg-gray-900 rounded-lg"
                    />
                    <Text className="text-text-primary w-full text-left m-sm">
                      {view.title}
                    </Text>
                  </Pressable>
                ))}
          </ScrollView>
        </>
      )}
      <ProfileOptions
        options={[
          {
            label: "المحفوظات",
            icon: <Bookmark color={getThemeColors().primary[500]} size={24} />,
            onPress: () => {
              navigation.navigate("Bookmarks" as never);
            },
            leftContent: (
              <View className="flex-row items-center gap-sm">
                <ChevronLeftIcon
                  color={getThemeColors().text.primary}
                  size={24}
                />
                <Text className="text-text-primary">
                  {profile?.bookmark_courses.length +
                    (profile?.bookmark_videos !== null ? profile?.bookmark_videos.length : 0)}
                </Text>
              </View>
            ),
          },
          {
            label: "اختباراتي",
            icon: <FileText color={getThemeColors().primary[500]} size={24} />,
            onPress: () => {
              navigation.navigate("MyMCQs" as never);
            },
          },
        ]}
      />
      <ProfileOptions
        options={[
          {
            label: "المضهر",
            icon: (
              <PaletteIcon color={getThemeColors().primary[500]} size={24} />
            ),
            onPress: () => {
              navigation.navigate("ThemePage" as never);
            },
          },
          {
            label: "سياسات الخصوصية",
            icon: (
              <ShieldCheck color={getThemeColors().primary[500]} size={24} />
            ),
            onPress: () => {
              Linking.openURL("https://lerno.academy/privacy");
            },
          },
          {
            label: "تسجيل الخروج",
            icon:
              loading === "logout" ? (
                <ActivityIndicator
                  size="small"
                  color={getThemeColors().primary[500]}
                />
              ) : (
                <LogOutIcon color={getThemeColors().warning} size={24} />
              ),
            onPress: logout,
            withoutLeftContent: true,
          },
        ]}
      />
    </ScrollView>
  );
}
