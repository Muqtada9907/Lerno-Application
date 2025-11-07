import { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import WebPage from "@/components/WebPage";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  Eye,
  FileText,
  LogOutIcon,
  PaletteIcon,
  ShieldCheck,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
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
    streak,
    highestStreak,
  } = useStore();
  const { confirm } = useNotify();
  const [loading, setLoading] = useState("");
  const [loadingViews, setLoadingViews] = useState(false);
  const [views, setViews] = useState<
    { title: string; course_thumbnail: string; id: string }[]
  >([]);
  const [refreshing, setRefreshing] = useState(false);
  const [webPageVisible, setWebPageVisible] = useState(false);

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
    const logout = await confirm({
      id: Date.now(),
      title: "هل انت متآكد؟",
      desc: "سيؤدي ذلك الى تسجيل خروجك ولن تستطيع تسجيل الدخول من جهاز اخر حتى انقضاء الفترة الزمنية",
      type: "warning",
    });
    if (logout) {
      setTimeout(async () => {
        setLoading("logout");
        const cooldownTime =
          profile?.isTester === true
            ? new Date().toISOString()
            : new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
        await supabase
          .from("profiles")
          .update({
            cooldown: cooldownTime,
          })
          .eq("id", user?.id);
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
        setIsVerified(false);
        setIsCompleteProfile(false);
        navigation.navigate("stacks/auth-stack/index" as never);
        setLoading("");
      }, 2000);
    }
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
      className="flex-1"
    >
      <View className="relative h-48 border-b border-background-secondary items-center mb-md justify-center">
        <LinearGradient
          colors={["#00c8ff8b", "#00c8ff00"]}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
          }}
        />
        <View className="flex-row items-center gap-sm">
          <Image
            source={require("@/assets/custom-icons/wired-flat-2550-logo-tinder-loop-cycle.gif")}
            contentFit="cover"
            cachePolicy="memory-disk"
            style={{
              width: 36,
              height: 48,
            }}
          />
          <View className="w-2 h-2 bg-secondary rounded-full" />
          <CText className="text-secondary text-3xl text-center font-fsalbert">
            {streak.length}
          </CText>
        </View>

        <CText className="text-text-primary text-md text-center font-fsalbert-bold">
          سلسلة الايام المتتالية في التعلم
        </CText>
        <CText className="text-text-secondary text-sm text-center font-fsalbert">
          اعلى سلسلة متتالية {highestStreak}
        </CText>
      </View>
      {profile?.views.length > 0 && (
        <>
          <View className="flex-row-reverse items-center gap-sm mb-md mx-md">
            <Eye color={getThemeColors().text.primary} size={32} />
            <CText className="text-text-primary text-right flex-1">
              نشاط المشاهدة
            </CText>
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
              ? Array.from({ length: 3 }).map((_, index) => (
                  <View key={index} className="flex items-start">
                    <View
                      style={{
                        height: 156,
                        aspectRatio: 16 / 9,
                        borderRadius: 16,
                        backgroundColor: getThemeColors().gray[900],
                      }}
                    />
                    <View className="h-4 w-1/2 m-sm bg-gray-900 rounded-lg" />
                  </View>
                ))
              : views.reverse().map((view) => (
                  <TouchableOpacity
                    onPress={() => {
                      navigationMainStack.navigate("WatchPage", {
                        id: view.id,
                      });
                    }}
                    key={view.id}
                  >
                    <Image
                      source={{ uri: view.course_thumbnail }}
                      cachePolicy="memory-disk"
                      contentFit="cover"
                      style={{
                        height: 156,
                        aspectRatio: 16 / 9,
                        borderRadius: 16,
                      }}
                    />
                    <CText className="text-text-primary w-full text-left m-sm">
                      {view.title}
                    </CText>
                  </TouchableOpacity>
                ))}
          </ScrollView>
        </>
      )}
      <View className="mx-md mb-md flex-row items-center gap-sm"></View>
      <ProfileOptions
        options={[
          {
            label: "اختباراتي",
            icon: <FileText color={getThemeColors().primary[500]} size={24} />,
            onPress: () => {
              navigation.navigate("MyMCQs" as never);
            },
          },
          // {
          //   label: "المشاهدة لاحقا",
          //   icon: <ListVideo color={getThemeColors().primary[500]} size={24} />,
          //   onPress: () => {
          //     navigation.navigate("MyMCQs" as never);
          //   },
          // },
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
          // {
          //   label: "اعدادات المشاهدة",
          //   icon: (
          //     <PlayCircle color={getThemeColors().primary[500]} size={24} />
          //   ),
          //   onPress: () => {
          //     navigation.navigate("ThemePage" as never);
          //   },
          // },
          {
            label: "سياسات الخصوصية",
            icon: (
              <ShieldCheck color={getThemeColors().primary[500]} size={24} />
            ),
            onPress: () => {
              setWebPageVisible(true);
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
      <WebPage
        title="سياسة الخصوصية وشروط الاستخدام"
        url="https://lerno.academy/privacy"
        visible={webPageVisible}
        setVisible={setWebPageVisible}
      />
    </ScrollView>
  );
}
