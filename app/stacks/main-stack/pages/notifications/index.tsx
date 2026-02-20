import NotificationCard from "@/components/Cards/NotificationCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import NetInfo from "@react-native-community/netinfo";
import { FlashList } from "@shopify/flash-list";
import * as Haptics from "expo-haptics";
import { BellDot, WifiOff } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from "react-native";
import Animated, { SlideInLeft, SlideOutLeft } from "react-native-reanimated";

export type NotificationType =
  | "course_notify"
  | "new_video_notify"
  | "comment_reply_notify"
  | "warning"
  | "public_announcement"
  | "ad_notify";

export interface Notification {
  id: string;
  created_at?: string;
  sender_user_id?: string;
  receiver_course_id?: string | null;
  title: string;
  subtitle?: string | null;
  message?: string | null;
  notification_type?: NotificationType;
  redirect_url?: string | null;
  clicked?: boolean;
  image_url?: string | null;
}

// id: string;
// created_at?: string;
// sender_user_id?: string;
// specification?: string;
// receiver_course_id?: string | null;
// receiver_user_id?: string;
// title: string;
// subtitle?: string | null;
// message: string;
// redirect_url?: string | null;
// sent?: boolean;
// clicked?: boolean;
// received?: boolean;
// failed?: boolean;
// image_url?: string | null;
// notification_type?: string;

type FilterType = "1h" | "24h" | "7d" | "30d";

export default function Notifications() {
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(true)
  const [selectedNotification, setSelectedNotification] = useState<string[] | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>("1h");
  const { profile } = useStore();

  const filterNotificationsByDate = (notifications: Notification[], filter: FilterType) => {
    const now = new Date();
    let cutoffDate: Date;

    switch (filter) {
      case "1h":
        cutoffDate = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case "24h":
        cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "7d":
        cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        return notifications;
    }

    return notifications.filter((notification) => {
      if (!notification.created_at) return false;
      const notificationDate = new Date(notification.created_at);
      return notificationDate >= cutoffDate;
    });
  };

  const fetchNotifications = async () => {
    try {
      const netInfoState = await NetInfo.fetch();
      // Handle null values - if null, assume online (NetInfo still checking)
      const isReachable = netInfoState.isInternetReachable ?? true;
      setIsConnected(isReachable);
      if (isReachable) {
        const { data, error } = await supabase.from("OneSignal_notifications").select("*");
        if (error) {
          console.error("Error fetching notifications", error);
          return;
        }
        const fetchedNotifications = data || [];
        setAllNotifications(fetchedNotifications);
        setNotifications(filterNotificationsByDate(fetchedNotifications, selectedFilter));
      }
    } catch (error) {
      console.error("Error fetching notifications", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleReadAllNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from("OneSignal_notifications")
        .update({ clicked: true })
        .select("*")
        .in("id", selectedNotification || [])
        .eq("clicked", false)
        .gt("created_at", profile?.created_at);
      if (error) {
        console.error("Error reading all notifications", error);
        return;
      }
      if (data) {
        setAllNotifications((prevNotifications) =>
          prevNotifications.map((notification) => {
            const updatedNotification = data.find((updated) => updated.id === notification.id);
            return updatedNotification || notification;
          })
        );
        setNotifications((prevNotifications) =>
          prevNotifications.map((notification) => {
            const updatedNotification = data.find((updated) => updated.id === notification.id);
            return updatedNotification || notification;
          })
        );
      }
    }
    catch (error) {
      console.error("Error reading all notifications", error);
    }
    finally {
      setSelectedNotification(null);
    }
  }

  useEffect(() => {
    fetchNotifications();
  }, [NetInfo]);

  useEffect(() => {
    setNotifications(filterNotificationsByDate(allNotifications, selectedFilter));
  }, [selectedFilter, allNotifications]);

  return (
    <View className="flex-1">
      {loading && (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      )}
      {!loading && (
        <FlashList
          data={notifications}
          renderItem={({ item }) => <NotificationCard
            isSelected={selectedNotification !== null && selectedNotification.includes(item.id)}
            longPress={() => setSelectedNotification(
              selectedNotification?.includes(item.id) ? selectedNotification.filter(n => n !== item.id) : [item.id, ...(selectedNotification || [])]
            )}
            notification={item}
          />}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View className="h-md" />}
          className="px-md pt-md"
          ListHeaderComponent={() => (
            <View className="mb-md">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingHorizontal: 4 }}
                className="flex-row"
                style={{ direction: "rtl" }}
              >
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedFilter("1h");
                  }}
                  className={`px-sm py-xs rounded-lg ${selectedFilter === "1h"
                      ? "bg-secondary"
                      : "bg-background-secondary"
                    }`}
                >
                  <CText
                    className={`font-fsalbert-bold text-base ${selectedFilter === "1h"
                        ? "text-text-dark"
                        : "text-text-primary"
                      }`}
                  >
                    آخر ساعة
                  </CText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedFilter("24h");
                  }}
                  className={`px-sm py-xs rounded-lg ${selectedFilter === "24h"
                      ? "bg-secondary"
                      : "bg-background-secondary"
                    }`}
                >
                  <CText
                    className={`font-fsalbert-bold text-base ${selectedFilter === "24h"
                        ? "text-text-dark"
                        : "text-text-primary"
                      }`}
                  >
                    آخر 24 ساعة
                  </CText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedFilter("7d");
                  }}
                  className={`px-sm py-xs rounded-lg ${selectedFilter === "7d"
                      ? "bg-secondary"
                      : "bg-background-secondary"
                    }`}
                >
                  <CText
                    className={`font-fsalbert-bold text-base ${selectedFilter === "7d"
                        ? "text-text-dark"
                        : "text-text-primary"
                      }`}
                  >
                    آخر 7 أيام
                  </CText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedFilter("30d");
                  }}
                  className={`px-sm py-xs rounded-lg ${selectedFilter === "30d"
                      ? "bg-secondary"
                      : "bg-background-secondary"
                    }`}
                >
                  <CText
                    className={`font-fsalbert-bold text-base ${selectedFilter === "30d"
                        ? "text-text-dark"
                        : "text-text-primary"
                      }`}
                  >
                    آخر 30 يوم
                  </CText>
                </Pressable>
              </ScrollView>
            </View>
          )}
          refreshControl={<RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchNotifications();
            }}
          />}
          ListEmptyComponent={isConnected ? <Empty message="لا يوجد اشعارات" /> : (
            <View className="flex-1 h-[75vh] items-center justify-center">
              <WifiOff size={80} color={getThemeColors().text.muted} />
              <CText className="m-md text-text-muted text-lg font-fsalbert-bold">
                ليس لديك اتصال بالانترنت حاول مرة اخرى لاحقا.
              </CText>
            </View>
          )}
        />
      )}
      {selectedNotification !== null && selectedNotification.length > 0 && (
        <Animated.View entering={SlideInLeft.duration(300)} exiting={SlideOutLeft.duration(300)} className="absolute bottom-0 left-0 m-md">
          <Pressable onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
            handleReadAllNotifications();
          }} className="bg-background-secondary flex-row items-center justify-center gap-sm py-sm px-md rounded-full">
            <CText className="text-text-primary text-lg font-fsalbert-bold">
              قراءة الكل
            </CText>
            <BellDot size={24} color={getThemeColors().text.primary} />
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}
