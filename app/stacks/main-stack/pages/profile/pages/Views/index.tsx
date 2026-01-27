import { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "expo-router";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    TouchableOpacity,
    View,
} from "react-native";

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

function formatDuration(seconds: number): string {
  const secNum = Math.floor(seconds);
  const hours = Math.floor(secNum / 3600);
  const minutes = Math.floor((secNum % 3600) / 60);
  const secs = secNum % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

function getDateGroupLabel(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();

  // Set time to midnight for accurate day comparison
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const viewDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const diffTime = today.getTime() - viewDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return "اليوم";
  } else if (diffDays === 1) {
    return "أمس";
  } else if (diffDays === 2) {
    return "منذ يومين";
  } else if (diffDays <= 7) {
    return `منذ ${diffDays} أيام`;
  } else if (diffDays <= 30) {
    const weeks = Math.floor(diffDays / 7);
    if (weeks === 1) {
      return "منذ أسبوع";
    } else if (weeks === 2) {
      return "منذ أسبوعين";
    } else {
      return `منذ ${weeks} أسابيع`;
    }
  } else {
    // For older dates, show the actual date
    return date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }
}

function groupViewsByDate(
  views: ViewWithVideoData[],
): Map<string, ViewWithVideoData[]> {
  const groups = new Map<string, ViewWithVideoData[]>();

  views.forEach((view) => {
    const dateLabel = getDateGroupLabel(view.updated_at);
    if (!groups.has(dateLabel)) {
      groups.set(dateLabel, []);
    }
    groups.get(dateLabel)!.push(view);
  });

  return groups;
}

export default function Views() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { profile } = useStore();
  const [views, setViews] = useState<ViewWithVideoData[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Set<string>>(
    new Set(["اليوم"]), // Open "Today" by default
  );
  const realtimeSubscriptionRef = useRef<any>(null);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastReloadTimeRef = useRef<number>(0);

  const loadViews = useCallback(async () => {
    if (!profile?.id) {
      setViews([]);
      return;
    }

    try {
      setLoading(true);

      // Fetch all views with video data using a join query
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
        .order("updated_at", { ascending: false });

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
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  // Set up realtime subscription for views updates
  useEffect(() => {
    if (!profile?.id) return;

    // Load initial views
    loadViews();

    // Constants for debouncing and throttling
    const RELOAD_DEBOUNCE_MS = 2000;
    const MIN_RELOAD_INTERVAL_MS = 3000;

    // Subscribe to realtime updates for user's views
    const channel = supabase
      .channel(`profile-views-list-${profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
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
            const delay =
              MIN_RELOAD_INTERVAL_MS - (now - lastReloadTimeRef.current);
            reloadTimerRef.current = setTimeout(() => {
              loadViews();
              lastReloadTimeRef.current = Date.now();
              reloadTimerRef.current = null;
            }, delay);
            return;
          }

          if (payload.new) {
            const updatedAt = (payload.new as any).updated_at;
            if (updatedAt) {
              const updateTime = new Date(updatedAt).getTime();
              if (now - updateTime < 10 * 60 * 1000) {
                reloadTimerRef.current = setTimeout(() => {
                  loadViews();
                  lastReloadTimeRef.current = Date.now();
                  reloadTimerRef.current = null;
                }, RELOAD_DEBOUNCE_MS);
              }
            } else {
              reloadTimerRef.current = setTimeout(() => {
                loadViews();
                lastReloadTimeRef.current = Date.now();
                reloadTimerRef.current = null;
              }, RELOAD_DEBOUNCE_MS);
            }
          } else if (payload.eventType === "DELETE") {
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
      if (reloadTimerRef.current) {
        clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = null;
      }

      if (realtimeSubscriptionRef.current) {
        supabase.removeChannel(realtimeSubscriptionRef.current);
        realtimeSubscriptionRef.current = null;
      }
    };
  }, [profile?.id, loadViews]);

  const handleVideoPress = (videoId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("WatchPage", { id: videoId });
  };

  const toggleAccordion = (dateLabel: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOpenAccordions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(dateLabel)) {
        newSet.delete(dateLabel);
      } else {
        newSet.add(dateLabel);
      }
      return newSet;
    });
  };

  // Group views by date
  const groupedViews = useMemo(() => {
    return groupViewsByDate(views);
  }, [views]);

  // Ensure "اليوم" (Today) is open when it appears
  useEffect(() => {
    if (groupedViews.has("اليوم") && !openAccordions.has("اليوم")) {
      setOpenAccordions((prev) => new Set(prev).add("اليوم"));
    }
  }, [groupedViews, openAccordions]);

  // Sort date groups: Today, Yesterday, etc.
  const sortedDateGroups = useMemo(() => {
    const order: Record<string, number> = {
      اليوم: 0,
      أمس: 1,
      "منذ يومين": 2,
    };

    return Array.from(groupedViews.entries()).sort((a, b) => {
      const orderA = order[a[0]] !== undefined ? order[a[0]] : 999;
      const orderB = order[b[0]] !== undefined ? order[b[0]] : 999;

      if (orderA !== orderB) {
        return orderA - orderB;
      }

      // For same order, sort by the date itself (newer first)
      if (a[1][0] && b[1][0]) {
        return (
          new Date(b[1][0].updated_at).getTime() -
          new Date(a[1][0].updated_at).getTime()
        );
      }

      return 0;
    });
  }, [groupedViews]);

  if (loading && views.length === 0) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={getThemeColors().text.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadViews();
          }}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
    >
      {views.length === 0 ? (
        <View className="flex-1 mt-2xl">
          <Empty message="ليس لديك مشاهدات" />
        </View>
      ) : (
        <>
          <View className="gap-md mx-md mb-md mt-md">
            {sortedDateGroups.map(([dateLabel, dateViews]) => {
              const isOpen = openAccordions.has(dateLabel);
              return (
                <View key={dateLabel} className="mb-md">
                  <TouchableOpacity
                    onPress={() => toggleAccordion(dateLabel)}
                    activeOpacity={0.7}
                    className="flex-row-reverse items-center gap-md mb-md"
                  >
                    <CText className="text-text-primary text-base font-fsalbert-bold">
                      {dateLabel}
                    </CText>
                    <View className="flex-1 border-dashed border-text-primary border-b-[1px]" />
                    {isOpen ? (
                      <ChevronUpIcon
                        size={24}
                        color={getThemeColors().text.primary}
                      />
                    ) : (
                      <ChevronDownIcon
                        size={24}
                        color={getThemeColors().text.primary}
                      />
                    )}
                  </TouchableOpacity>
                  {isOpen && (
                    <View className="gap-md">
                      {dateViews.map((view) => (
                        <TouchableOpacity
                          key={view.id}
                          onPress={() => handleVideoPress(view.video_id)}
                          activeOpacity={0.7}
                        >
                          <View
                            className="relative w-full aspect-video rounded-lg overflow-hidden"
                            style={{ aspectRatio: 16 / 9 }}
                          >
                            <Image
                              source={{
                                uri: view.video_thumbnail || view.course_thumbnail,
                              }}
                              cachePolicy="memory-disk"
                              contentFit="cover"
                              style={{ width: "100%", height: "100%" }}
                            />
                            <LinearGradient
                              colors={["transparent", "rgba(0, 0, 0, 0.7)"]}
                              style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                              }}
                            />
                            {/* Video duration overlay */}
                            <View className="absolute top-2 left-2 bg-black/70 px-sm py-xs rounded-md">
                              <CText className="text-white text-xs font-fsalbert-bold">
                                {formatDuration(view.video_duration)}
                              </CText>
                            </View>
                            {/* Progress bar */}
                            {view.video_duration > 0 && (
                              <View className="absolute bottom-0 left-0 right-0 h-1 bg-background-tertiary">
                                <View
                                  className="h-full bg-primary-500"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      (view.last_watch_time /
                                        view.video_duration) *
                                        100,
                                    )}%`,
                                  }}
                                />
                              </View>
                            )}
                          </View>

                          <View className="px-md flex-row-reverse items-center gap-sm mt-sm">
                            <CText className="text-text-primary text-right text-base font-fsalbert-bold line-clamp-2 flex-1">
                              {view.title}
                            </CText>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}
