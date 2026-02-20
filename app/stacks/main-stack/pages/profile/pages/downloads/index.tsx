import { MainStackParamList } from "@/app/stacks/main-stack";
import BottomSheet from "@/components/BottomSheet";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { deleteDownload, DownloadMetadata, getDownloadedVideos } from "@/hooks/services/videoDownloadService";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import NetInfo from "@react-native-community/netinfo";
import { NavigationProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useNavigation } from "expo-router";
import { Download, HardDrive, Trash2 } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    TouchableOpacity,
    View,
} from "react-native";

interface DownloadedVideo {
  metadata: DownloadMetadata;
  video: any;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffDays > 7) {
    return date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } else if (diffDays > 0) {
    return `منذ ${diffDays} ${diffDays === 1 ? "يوم" : "أيام"}`;
  } else if (diffHours > 0) {
    return `منذ ${diffHours} ${diffHours === 1 ? "ساعة" : "ساعات"}`;
  } else if (diffMinutes > 0) {
    return `منذ ${diffMinutes} ${diffMinutes === 1 ? "دقيقة" : "دقائق"}`;
  } else {
    return "الآن";
  }
}

function DeleteConfirmModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <View className="items-center justify-center m-lg gap-lg">
      <CText
        className="text-text-primary text-lg font-fsalbert-bold"
        style={{ color: getThemeColors().text.primary }}
      >
        هل أنت متأكد من حذف هذا التنزيل؟
      </CText>
      <View className="flex-row items-center gap-md w-full">
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md"
          style={{ backgroundColor: getThemeColors().background.secondary }}
          onPress={onCancel}
        >
          <CText className="text-text-primary">إلغاء</CText>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 items-center justify-center rounded-lg p-md"
          style={{ backgroundColor: getThemeColors().error }}
          onPress={onConfirm}
        >
          <CText className="text-white font-fsalbert-bold">حذف</CText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function Downloads() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { profile } = useStore();
  const [downloads, setDownloads] = useState<DownloadedVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [courseThumbnails, setCourseThumbnails] = useState<Map<string, string>>(new Map());
  const deleteConfirmRef = useRef<BottomSheetModal>(null);
  const [videoToDelete, setVideoToDelete] = useState<string | null>(null);

  const fetchDownloads = useCallback(async () => {
    if (!profile?.id) return;

    try {
      setLoading(true);
      const downloadedMetadata = await getDownloadedVideos(profile.id);
      
      if (downloadedMetadata.length === 0) {
        setDownloads([]);
        return;
      }

      // Check internet connectivity before making network requests
      const netInfoState = await NetInfo.fetch();
      // Handle null values - if null, assume online (NetInfo still checking)
      const isOnline = !!(netInfoState.isConnected && (netInfoState.isInternetReachable ?? true));

      // Find videos that don't have stored videoData (need to fetch from DB)
      const metadataWithoutVideoData = downloadedMetadata.filter(
        (meta) => !meta.videoData
      );
      const videoIdsToFetch = metadataWithoutVideoData.map((meta) => meta.videoId);

      // Only fetch from Supabase if there are videos without stored data AND we have internet
      // This allows offline access to downloads with stored videoData
      let videosData: any[] = [];
      if (videoIdsToFetch.length > 0 && isOnline) {
        try {
          console.log("🌐 Online - fetching video data from Supabase");
          const { data, error } = await supabase
            .from("videos")
            .select("*")
            .in("id", videoIdsToFetch);
          
          if (error) {
            console.log("⚠️ Error fetching video data:", error.message);
            videosData = [];
          } else {
            videosData = data || [];
          }
        } catch (networkError: any) {
          // Network errors are expected in offline mode - continue with stored data
          console.log("❌ Network error fetching video data:", networkError.message);
          videosData = [];
        }
      } else if (videoIdsToFetch.length > 0 && !isOnline) {
        console.log("📴 Offline - skipping video data fetch, using stored data only");
      }

      const downloadsWithVideoData: DownloadedVideo[] = downloadedMetadata.map((metadata) => {
        // Priority: 1. Stored videoData, 2. Fetched from DB, 3. Minimal fallback
        const storedVideo = metadata.videoData;
        const fetchedVideo = videosData?.find((v: any) => v.id === metadata.videoId);
        
        return {
          metadata,
          video: storedVideo || fetchedVideo || {
            id: metadata.videoId,
            title: `فيديو (${metadata.videoId.substring(0, 8)}...)`,
          },
        };
      });

      // Fetch courses for thumbnails fallback (only if online)
      const courseIds = [
        ...new Set(
          downloadsWithVideoData
            .map((item) => item.video?.course)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      if (courseIds.length > 0 && isOnline) {
        try {
          console.log("🌐 Online - fetching course thumbnails from Supabase");
          const { data: coursesData, error } = await supabase
            .from("courses")
            .select("id, thumbnail")
            .in("id", courseIds);

          if (error) {
            console.log("⚠️ Error fetching course thumbnails:", error.message);
            setCourseThumbnails(new Map());
          } else {
            const thumbnailsMap = new Map<string, string>();
            coursesData?.forEach((course: any) => {
              if (course.thumbnail) {
                thumbnailsMap.set(course.id, course.thumbnail);
              }
            });
            setCourseThumbnails(thumbnailsMap);
          }
        } catch (networkError) {
          // Network errors are expected in offline mode - skip thumbnails
          console.log("❌ Network error fetching thumbnails:", networkError);
          setCourseThumbnails(new Map());
        }
      } else if (courseIds.length > 0 && !isOnline) {
        console.log("📴 Offline - skipping thumbnail fetch");
        setCourseThumbnails(new Map());
      }

      // Sort by download date (newest first)
      downloadsWithVideoData.sort((a, b) => {
        const dateA = new Date(a.metadata.downloadedAt).getTime();
        const dateB = new Date(b.metadata.downloadedAt).getTime();
        return dateB - dateA;
      });

      setDownloads(downloadsWithVideoData);
    } catch (error) {
      console.error("Error fetching downloads:", error);
      // Even on error, try to show downloads with stored videoData
      if (profile?.id) {
        try {
          const downloadedMetadata = await getDownloadedVideos(profile.id);
          const downloadsWithStoredData: DownloadedVideo[] = downloadedMetadata.map((metadata) => ({
            metadata,
            video: metadata.videoData || {
              id: metadata.videoId,
              title: `فيديو (${metadata.videoId.substring(0, 8)}...)`,
            },
          }));
          setDownloads(downloadsWithStoredData);
        } catch {
          setDownloads([]);
        }
      } else {
        setDownloads([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    fetchDownloads();
  }, [fetchDownloads]);

  const handleDeletePress = (videoId: string) => {
    setVideoToDelete(videoId);
    deleteConfirmRef.current?.present();
  };

  const handleDeleteConfirm = useCallback(async () => {
    if (!profile?.id || !videoToDelete) return;

    try {
      setDeletingIds((prev) => new Set(prev).add(videoToDelete));
      deleteConfirmRef.current?.dismiss();
      await deleteDownload(profile.id, videoToDelete);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      fetchDownloads();
    } catch (error) {
      console.error("Error deleting download:", error);
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(videoToDelete);
        return next;
      });
      setVideoToDelete(null);
    }
  }, [profile?.id, videoToDelete, fetchDownloads]);

  const handleDeleteCancel = useCallback(() => {
    deleteConfirmRef.current?.dismiss();
    setVideoToDelete(null);
  }, []);

  const handlePlay = (videoId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("WatchPage", { id: videoId });
  };

  // Calculate total storage used
  const totalStorage = useMemo(() => {
    return downloads.reduce((total, item) => total + (item.metadata.fileSize || 0), 0);
  }, [downloads]);

  if (loading && downloads.length === 0) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator
          size="large"
          color={getThemeColors().text.primary}
        />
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
            fetchDownloads();
          }}
        />
      }
    >
      {downloads.length === 0 ? (
        <View className="flex-1 mt-2xl">
          <Empty message="ليس لديك تنزيلات" />
        </View>
      ) : (
        <>
          <View className="mx-md mt-md mb-sm p-md bg-background-secondary rounded-lg">
            <View className="flex-row-reverse items-center justify-between">
              <View className="flex-row-reverse items-center gap-sm">
                <HardDrive size={20} color={getThemeColors().text.primary} />
                <CText className="text-text-primary text-base font-fsalbert-bold">
                  إجمالي المساحة المستخدمة
                </CText>
              </View>
              <CText className="text-text-primary text-base font-fsalbert-bold">
                {formatFileSize(totalStorage)}
              </CText>
            </View>
            <View className="flex-row-reverse items-center gap-sm mt-sm">
              <Download size={16} color={getThemeColors().text.secondary} />
              <CText className="text-text-secondary text-sm">
                {downloads.length} {downloads.length === 1 ? "فيديو" : "فيديو"}
              </CText>
            </View>
          </View>

          {downloads.map((item) => {
            const isDeleting = deletingIds.has(item.metadata.videoId);
            const thumbnail = item.video?.thumbnail;
            const courseId = item.video?.course;
            const courseThumbnail = courseId ? courseThumbnails.get(courseId) : null;
            const imageUri = thumbnail || courseThumbnail || undefined;
            
            return (
              <TouchableOpacity
                key={item.metadata.videoId}
                onPress={() => handlePlay(item.metadata.videoId)}
                disabled={isDeleting}
                className="mx-md"
                activeOpacity={0.7}
              >
                <Image
                  source={imageUri ? { uri: imageUri } : undefined}
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: getThemeColors().gray[800] }}
                />
                <View className="flex-row-reverse items-start justify-between">
                  <View className="flex-1 mx-md">
                    <CText className="text-text-primary font-fsalbert-bold text-right">
                      {item.video?.title || "فيديو غير معروف"}
                    </CText>
                    <View className="flex-row-reverse items-center gap-md mt-xs">
                      <CText className="text-text-secondary text-sm">
                        {formatFileSize(item.metadata.fileSize || 0)}
                      </CText>
                      <View className="w-1 h-1 bg-text-secondary rounded-full" />
                      <CText className="text-text-secondary text-sm">
                        {formatRelativeDate(new Date(item.metadata.downloadedAt))}
                      </CText>
                    </View>
                  </View>
                  <View>
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeletePress(item.metadata.videoId);
                      }}
                      disabled={isDeleting}
                      className="p-sm"
                      activeOpacity={0.7}
                    >
                      {isDeleting ? (
                        <ActivityIndicator
                          size="small"
                          color={getThemeColors().text.primary}
                        />
                      ) : (
                        <Trash2 size={20} color={getThemeColors().text.primary} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </>
      )}
      <BottomSheet
        modal
        ref={deleteConfirmRef}
        snapPoints={["25%"]}
        enableDynamicSizing={false}
      >
        <DeleteConfirmModal
          onConfirm={handleDeleteConfirm}
          onCancel={handleDeleteCancel}
        />
      </BottomSheet>
    </ScrollView>
  );
}