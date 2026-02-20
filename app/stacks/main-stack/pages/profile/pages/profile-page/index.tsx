import { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import WebPage from "@/components/WebPage";
import { getDownloadedVideos } from "@/hooks/services/videoDownloadService";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import {
  ChevronLeftIcon,
  Download,
  Eye,
  FileText,
  PaletteIcon,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Linking,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import ProfileOptions from "../../profile-options";

type ViewWithVideoData = {
  id: string;
  video_id: string;
  title: string;
  course_thumbnail: string;
  video_thumbnail: string;
  watch_duration: number;
  last_watch_time: number;
  video_duration: number;
  updated_at: string;
};

export default function ProfilePage() {
  const navigationMainStack =
    useNavigation<NavigationProp<MainStackParamList>>();
  const navigation = useNavigation();
  const {
    user,
    profile,
    setUser,
    setProfile,
  } = useStore();
  const [loadingViews, setLoadingViews] = useState(false);
  const [views, setViews] = useState<ViewWithVideoData[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [webPageVisible, setWebPageVisible] = useState(false);
  const [downloadsCount, setDownloadsCount] = useState(0);
  const realtimeSubscriptionRef = useRef<any>(null);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastReloadTimeRef = useRef<number>(0);

  const loadViews = useCallback(async () => {
    if (!profile?.id) {
      setViews([]);
      return;
    }

    try {
      setLoadingViews(true);

      // Fetch views with video data using a join query
      const { data: viewsData, error: viewsError } = await supabase
        .from("views")
        .select(
          `
          id,
          video_id,
          watch_duration,
          last_watch_time,
          video_duration,
          updated_at,
          videos!inner(
            id,
            title,
            thumbnail,
            course
          )
        `,
        )
        .eq("user_id", profile.id)
        .order("updated_at", { ascending: false })
        .limit(10);

      if (viewsError) {
        console.error("Error loading views:", viewsError);
        setViews([]);
        return;
      }

      if (!viewsData || viewsData.length === 0) {
        setViews([]);
        return;
      }

      // Extract unique course IDs to fetch course thumbnails
      const courseIds = [
        ...new Set(
          viewsData
            .map((view: any) => view.videos?.course)
            .filter(Boolean) as string[],
        ),
      ];

      // Fetch courses in parallel for better performance
      const { data: coursesData } = await supabase
        .from("courses")
        .select("id, thumbnail")
        .in("id", courseIds.length > 0 ? courseIds : ["no-match"]);

      // Create a map for quick lookup
      const courseMap = new Map(
        coursesData?.map((course: any) => [course.id, course.thumbnail]) || [],
      );

      // Transform the data to match the expected format
      const transformedViews: ViewWithVideoData[] = viewsData
        .map((view: any) => {
          const video = view.videos;
          if (!video) return null;

          return {
            id: view.id,
            video_id: view.video_id,
            title: video.title || "",
            course_thumbnail: video.course
              ? courseMap.get(video.course) || ""
              : "",
            video_thumbnail: video.thumbnail || "",
            watch_duration: view.watch_duration || 0,
            last_watch_time: view.last_watch_time || 0,
            video_duration: view.video_duration || 0,
            updated_at: view.updated_at || "",
          };
        })
        .filter(Boolean) as ViewWithVideoData[];

      setViews(transformedViews);
    } catch (error) {
      console.error("Error loading views:", error);
      setViews([]);
    } finally {
      setLoadingViews(false);
    }
  }, [profile?.id]);

  const loadDownloadsCount = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const downloads = await getDownloadedVideos(profile.id);
      setDownloadsCount(downloads.length);
    } catch (error) {
      console.error("Error loading downloads count:", error);
      setDownloadsCount(0);
    }
  }, [profile?.id]);

  // Set up realtime subscription for views updates
  useEffect(() => {
    if (!profile?.id) return;

    // Load initial views
    loadViews();

    // Constants for debouncing and throttling
    const RELOAD_DEBOUNCE_MS = 2000; // Wait 2 seconds before reloading
    const MIN_RELOAD_INTERVAL_MS = 3000; // Minimum 3 seconds between reloads

    // Subscribe to realtime updates for user's views
    const channel = supabase
      .channel(`profile-views-${profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to insert, update, delete
          schema: "public",
          table: "views",
          filter: `user_id=eq.${profile.id}`,
        },
        (payload: { new?: any; old?: any; eventType: string }) => {
          // Clear any pending reload
          if (reloadTimerRef.current) {
            clearTimeout(reloadTimerRef.current);
            reloadTimerRef.current = null;
          }

          const now = Date.now();

          // Check if we should reload based on minimum interval
          if (now - lastReloadTimeRef.current < MIN_RELOAD_INTERVAL_MS) {
            // Too soon since last reload, schedule for later
            const delay =
              MIN_RELOAD_INTERVAL_MS - (now - lastReloadTimeRef.current);
            reloadTimerRef.current = setTimeout(() => {
              loadViews();
              lastReloadTimeRef.current = Date.now();
              reloadTimerRef.current = null;
            }, delay);
            return;
          }

          // When a view is created or updated, reload the views list
          if (payload.new) {
            const updatedAt = (payload.new as any).updated_at;
            if (updatedAt) {
              const updateTime = new Date(updatedAt).getTime();
              // Only reload if update was recent (within 10 minutes) to avoid unnecessary reloads
              if (now - updateTime < 10 * 60 * 1000) {
                // Debounce reload to avoid multiple rapid reloads
                reloadTimerRef.current = setTimeout(() => {
                  loadViews();
                  lastReloadTimeRef.current = Date.now();
                  reloadTimerRef.current = null;
                }, RELOAD_DEBOUNCE_MS);
              }
            } else {
              // No updated_at, reload after debounce
              reloadTimerRef.current = setTimeout(() => {
                loadViews();
                lastReloadTimeRef.current = Date.now();
                reloadTimerRef.current = null;
              }, RELOAD_DEBOUNCE_MS);
            }
          } else if (payload.eventType === "DELETE") {
            // If a view was deleted, reload after short debounce
            reloadTimerRef.current = setTimeout(() => {
              loadViews();
              lastReloadTimeRef.current = Date.now();
              reloadTimerRef.current = null;
            }, 500);
          }
        },
      )
      .subscribe();

    realtimeSubscriptionRef.current = channel;

    return () => {
      // Clear any pending reload timer
      if (reloadTimerRef.current) {
        clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = null;
      }

      // Unsubscribe from realtime
      if (realtimeSubscriptionRef.current) {
        supabase.removeChannel(realtimeSubscriptionRef.current);
        realtimeSubscriptionRef.current = null;
      }
    };
  }, [profile?.id, loadViews]);

  useEffect(() => {
    loadDownloadsCount();
  }, [loadDownloadsCount]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      loadViews();
      loadDownloadsCount();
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
      {!user?.user_metadata.email_verified && (
        <View
          className="items-center justify-center m-md mb-0 rounded-lg p-md border-dashed border-warning border"
          style={{ backgroundColor: "rgba(255, 153, 0, 0.18)" }}
        >
          <TriangleAlert color={getThemeColors().text.primary} size={48} />

          <CText className="text-text-primary text-md text-center font-fsalbert-bold">
            حسابك غير مؤكد!
          </CText>
          <CText className="text-text-primary text-sm text-center font-fsalbert">
            لم تقم بادخال الرمز المكون من 6 ارقام لتآكيد حسابك!
          </CText>
          <TouchableOpacity
            className="bg-warning rounded-lg px-sm mt-sm"
            onPress={() => {
              Linking.openURL(
                `https://lerno.academy/verify?email=${user?.user_metadata.email}`,
              );
            }}
          >
            <CText className="text-text-primary text-sm text-center font-fsalbert-bold">
              اعادة تآكيد حسابك
            </CText>
          </TouchableOpacity>
        </View>
      )}
      {views.length > 0 && (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 16 }}
            className="m-md overflow-visible"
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
              : views
                  .slice(0, 5)
                  .sort(
                    (a, b) =>
                      new Date(b.updated_at).getTime() -
                      new Date(a.updated_at).getTime(),
                  )
                  .map((view) => (
                    <TouchableOpacity
                      onPress={() => {
                        navigationMainStack.navigate("WatchPage", {
                          id: view.video_id,
                        });
                      }}
                      key={view.id}
                      className="w-80"
                    >
                      <View
                        className="w-full overflow-hidden relative"
                        style={{
                          aspectRatio: 16 / 9,
                          borderRadius: 16,
                          borderColor: getThemeColors().border.primary,
                          borderWidth: 1,
                        }}
                      >
                        <Image
                          source={{
                            uri: view.video_thumbnail || view.course_thumbnail,
                          }}
                          cachePolicy="memory-disk"
                          contentFit="cover"
                          style={{
                            width: "100%",
                            height: "100%",
                          }}
                        />
                        <View className="absolute bottom-0 right-0 m-sm bg-black/30 px-sm rounded-sm">
                          <CText className="text-white text-sm font-fsalbert-bold">
                            {(() => {
                              const secNum = parseInt(
                                String(view.video_duration),
                                10,
                              );
                              const hours = Math.floor(secNum / 3600);
                              const minutes = Math.floor((secNum % 3600) / 60);
                              const seconds = secNum % 60;
                              return [
                                hours > 0
                                  ? String(hours).padStart(2, "0") + ":"
                                  : "",
                                String(minutes).padStart(2, "0"),
                                ":",
                                String(seconds).padStart(2, "0"),
                              ].join("");
                            })()}
                          </CText>
                        </View>
                        <View className="absolute h-1 w-full bg-background-tertiary bottom-0 items-end">
                          <View
                            className="h-full bg-primary-500"
                            style={{
                              width: `${(view.last_watch_time / view.video_duration) * 100}%`,
                            }}
                          />
                        </View>
                      </View>

                      <CText className="text-text-primary w-full text-left line-clamp-1">
                        {view.title}
                      </CText>
                    </TouchableOpacity>
                  ))}
          </ScrollView>
          <ProfileOptions
            options={[
              {
                label: "عرض المشاهدات",
                icon: <Eye color={getThemeColors().primary[500]} size={24} />,
                leftContent: (
                  <View className="flex-row items-center gap-sm">
                    <ChevronLeftIcon
                      size={24}
                      color={getThemeColors().text.primary}
                    />
                    <CText className="text-text-primary text-lg font-fsalbert-bold">
                      {views.length}
                    </CText>
                  </View>
                ),
                onPress: () => {
                  navigation.navigate("Views" as never);
                },
              },
            ]}
          />
        </>
      )}
      <ProfileOptions
        options={[
          {
            label: "التنزيلات",
            icon: <Download color={getThemeColors().primary[500]} size={24} />,
            leftContent: (
              <View className="flex-row items-center gap-sm">
                <ChevronLeftIcon
                  size={24}
                  color={getThemeColors().text.primary}
                />
                <CText className="text-text-primary text-lg font-fsalbert-bold">
                  {downloadsCount}
                </CText>
              </View>
            ),
            onPress: () => {
              navigation.navigate("Downloads" as never);
            },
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
        options={profile?.is_tester ? [
          {
            label: "المظهر",
            icon: (
              <PaletteIcon color={getThemeColors().primary[500]} size={24} />
            ),
            onPress: () => {
              navigation.navigate("ThemePage" as never);
            },
          }
        ] : [
          {
            label: "المظهر",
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
              setWebPageVisible(true);
            },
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
