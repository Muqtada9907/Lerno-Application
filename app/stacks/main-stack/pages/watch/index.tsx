import CText from "@/components/CustomTextCom";
import { VideoPlayerHandle } from "@/components/VideoPlayer";
import VideoPlayerContext from "@/components/VideoPlayer/VideoContext";
import { updateStreak } from "@/hooks/functions/streak";
import {
  deleteDownload,
  downloadManager,
  downloadVideo,
  getDownloadMetadata,
  isVideoDownloaded,
} from "@/hooks/services/videoDownloadService";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Clipboard from "expo-clipboard";
import {
  Bookmark,
  BookmarkCheck,
  Bot,
  ChartNoAxesCombined,
  Check,
  CheckCircleIcon,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  ExternalLink,
  ListVideo,
  MessageCircle,
  Pen,
  Reply,
  Send,
  XIcon,
} from "lucide-react-native";
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Dimensions,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Play, QuestionMarkIcon } from "@/assets/custom-icons";
import BottomSheet from "@/components/BottomSheet";
import ResourceCard, { Resource } from "@/components/Cards/Resource_Card";
import VideoCard from "@/components/Cards/VideoCard";
import CircleProgress from "@/components/CircleProgress";
import Comment, { CommentProps } from "@/components/Comment";
import { useNotify } from "@/components/Notifys";
import PDFReaderComponent from "@/components/PDFReaderComponent";
import TallSelectList from "@/components/TallComponents/TallSelectList";
import Input from "@/components/TextInput";
import { BottomSheetModal, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { usePreventScreenCapture } from "expo-screen-capture";
import Animated, {
  FadeIn,
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import type { MainStackParamList } from "../../index";

const AILoadingIndicator = () => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 800 }),
        withTiming(1, { duration: 800 })
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 800 }),
        withTiming(0.5, { duration: 800 })
      ),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View className="items-center justify-center py-2xl">
      <Animated.View style={animatedStyle}>
        <Bot size={64} color={getThemeColors().primary[500]} />
      </Animated.View>
      <CText className="text-text-secondary text-md mt-md text-center">
        جاري تحليل المحتوى...
      </CText>
    </View>
  );
};

const isArabicChar = (char: string): boolean => {
  if (!char) return false;
  const code = char.charCodeAt(0);
  return (
    (code >= 0x0600 && code <= 0x06ff) || // Arabic
    (code >= 0x0750 && code <= 0x077f) || // Arabic Supplement
    (code >= 0x08a0 && code <= 0x08ff) || // Arabic Extended-A
    (code >= 0xfb50 && code <= 0xfdff) || // Arabic Presentation Forms-A
    (code >= 0xfe70 && code <= 0xfeff)
  ); // Arabic Presentation Forms-B
};

const parseCodeBlock = (
  line: string
): {
  isCode: boolean;
  language?: string;
  title?: string;
  content?: string;
} | null => {
  const codeBlockRegex = /\[code:([^:]+):([^\]]+)\]([\s\S]*?)\[\/code\]/;
  const match = line.match(codeBlockRegex);
  if (match) {
    return {
      isCode: true,
      language: match[1],
      title: match[2],
      content: match[3].trim(),
    };
  }
  return null;
};

const parseFormattedText = (text: string) => {
  const parts: {
    text: string;
    style: "bold" | "light" | "regular";
    color?: string;
    bgColor?: string;
  }[] = [];
  let currentText = "";
  let currentStyle: "bold" | "light" | "regular" = "regular";
  let currentColor: string | undefined;
  let currentBgColor: string | undefined;
  let i = 0;

  while (i < text.length) {
    // Check for [color:colorName]...[/color]
    if (text[i] === "[" && text.substring(i).startsWith("[color:")) {
      const endTag = text.indexOf("[/color]", i);
      if (endTag > i) {
        if (currentText) {
          parts.push({
            text: currentText,
            style: currentStyle,
            color: currentColor,
            bgColor: currentBgColor,
          });
          currentText = "";
        }
        const colorStart = text.indexOf(":", i) + 1;
        const colorEnd = text.indexOf("]", i);
        currentColor = text.substring(colorStart, colorEnd);
        i = colorEnd + 1;
        continue;
      }
    }

    if (text[i] === "[" && text.substring(i).startsWith("[/color]")) {
      if (currentText) {
        parts.push({
          text: currentText,
          style: currentStyle,
          color: currentColor,
          bgColor: currentBgColor,
        });
        currentText = "";
      }
      currentColor = undefined;
      i += 8;
      continue;
    }

    if (text[i] === "[" && text.substring(i).startsWith("[bg:")) {
      const endTag = text.indexOf("[/bg]", i);
      if (endTag > i) {
        if (currentText) {
          parts.push({
            text: currentText,
            style: currentStyle,
            color: currentColor,
            bgColor: currentBgColor,
          });
          currentText = "";
        }
        const bgStart = text.indexOf(":", i) + 1;
        const bgEnd = text.indexOf("]", i);
        currentBgColor = text.substring(bgStart, bgEnd);
        i = bgEnd + 1;
        continue;
      }
    }

    if (text[i] === "[" && text.substring(i).startsWith("[/bg]")) {
      if (currentText) {
        parts.push({
          text: currentText,
          style: currentStyle,
          color: currentColor,
          bgColor: currentBgColor,
        });
        currentText = "";
      }
      currentBgColor = undefined;
      i += 5;
      continue;
    }

    if (text[i] === "*" && i + 1 < text.length && text[i + 1] === "*") {
      if (currentText) {
        parts.push({
          text: currentText,
          style: currentStyle,
          color: currentColor,
          bgColor: currentBgColor,
        });
        currentText = "";
      }
      currentStyle = currentStyle === "bold" ? "regular" : "bold";
      i += 2;
      continue;
    }

    if (text[i] === "*" && (i + 1 >= text.length || text[i + 1] !== "*")) {
      if (currentText) {
        parts.push({
          text: currentText,
          style: currentStyle,
          color: currentColor,
          bgColor: currentBgColor,
        });
        currentText = "";
      }
      currentStyle = currentStyle === "light" ? "regular" : "light";
      i += 1;
      continue;
    }

    currentText += text[i];
    i++;
  }

  if (currentText) {
    parts.push({
      text: currentText,
      style: currentStyle,
      color: currentColor,
      bgColor: currentBgColor,
    });
  }

  return parts.length > 0 ? parts : [{ text, style: "regular" as const }];
};

const parseColor = (colorName: string): string => {
  const colorMap: Record<string, string> = {
    red: "#ef4444",
    green: "#10b981",
    blue: "#3b82f6",
    yellow: "#f59e0b",
    orange: "#f97316",
    purple: "#a855f7",
    pink: "#ec4899",
    gray: "#6b7280",
    black: "#000000",
    white: "#ffffff",
    success: "#10b981",
    error: "#ef4444",
    warning: "#f59e0b",
    info: "#3b82f6",
  };
  return colorMap[colorName.toLowerCase()] || colorName;
};

const CodeBlock = ({
  language,
  title,
  content,
}: {
  language: string;
  title?: string;
  content: string;
}) => {
  const { notify } = useNotify();

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(content);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      notify({
        id: Date.now(),
        title: "تم نسخ الكود",
        type: "success",
      });
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  return (
    <View className="mb-md rounded-lg overflow-hidden border border-primary-500">
      {(title || language) && (
        <View className="flex-row-reverse items-center justify-between bg-background-secondary px-md py-sm">
          <View className="flex-row-reverse items-center gap-sm">
            {title && (
              <CText className="text-text-primary font-fsalbert-bold text-sm">
                {title}
              </CText>
            )}
            {language && (
              <View className="bg-primary-500 rounded px-sm py-xs">
                <CText className="text-white text-xs font-fsalbert">
                  {language}
                </CText>
              </View>
            )}
          </View>
          <TouchableOpacity
            onPress={handleCopy}
            className="flex-row-reverse items-center gap-xs bg-primary-500 rounded px-sm py-xs"
          >
            <Copy size={16} color={getThemeColors().white} />
            <CText className="text-white text-xs font-fsalbert">نسخ</CText>
          </TouchableOpacity>
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        className="bg-background-secondary"
        contentContainerStyle={{ padding: 16 }}
      >
        <Text
          style={{
            fontFamily: "monospace",
            color: getThemeColors().text.primary,
            fontSize: 14,
            lineHeight: 20,
          }}
          selectable
        >
          {content}
        </Text>
      </ScrollView>
    </View>
  );
};

const AnimatedTextLines = ({ text }: { text: string }) => {
  const lines = text.split("\n").filter((line) => line.trim().length > 0);

  return (
    <View className="gap-md">
      {lines.map((line, index) => {
        const trimmedLine = line.trim();

        const codeBlock = parseCodeBlock(trimmedLine);
        if (codeBlock?.isCode && codeBlock.content) {
          return (
            <Animated.View
              key={index}
              entering={FadeIn.duration(400).delay(index * 150)}
            >
              <CodeBlock
                language={codeBlock.language || ""}
                title={codeBlock.title}
                content={codeBlock.content}
              />
            </Animated.View>
          );
        }

        // Regular text line
        const isArabic = isArabicChar(trimmedLine[0]);
        const formattedParts = parseFormattedText(trimmedLine);

        return (
          <Animated.View
            key={index}
            entering={FadeIn.duration(400).delay(index * 150)}
          >
            <CText
              className="text-text-primary text-lg"
              style={{
                textAlign: isArabic ? "right" : "left",
                direction: isArabic ? "rtl" : "ltr",
                lineHeight: 32, // Increased line height
                writingDirection: isArabic ? "rtl" : "ltr",
              }}
            >
              {formattedParts.map((part, partIndex) => {
                let fontFamily = "FSAlbertArabicRegular";
                if (part.style === "bold") {
                  fontFamily = "FSAlbertArabicBold";
                } else if (part.style === "light") {
                  fontFamily = "FSAlbertArabicLight";
                }

                const textColor =
                  "color" in part && part.color
                    ? parseColor(part.color)
                    : getThemeColors().text.primary;
                const backgroundColor =
                  "bgColor" in part && part.bgColor
                    ? parseColor(part.bgColor)
                    : undefined;

                return (
                  <Text
                    key={partIndex}
                    style={{
                      fontFamily,
                      color: textColor,
                      backgroundColor: backgroundColor,
                      paddingHorizontal: backgroundColor ? 4 : 0,
                      paddingVertical: backgroundColor ? 2 : 0,
                      borderRadius: backgroundColor ? 4 : 0,
                    }}
                  >
                    {part.text}
                  </Text>
                );
              })}
            </CText>
          </Animated.View>
        );
      })}
    </View>
  );
};

// Extract ChaptersList as a memoized component to prevent rerenders
const ChaptersList = memo(
  ({
    chapters,
    videos,
    videoUrls,
    viewedVideoIds,
    mcqRows,
    currentVideoId,
    course,
    courseThumbnail,
    isTablet,
    width,
    navigation,
    themeColors,
  }: {
    chapters: any;
    videos: any;
    videoUrls: any;
    viewedVideoIds: Set<string>;
    mcqRows: any;
    currentVideoId: string;
    course?: string;
    courseThumbnail: string | null;
    isTablet: boolean;
    width: number;
    navigation: any;
    themeColors: ReturnType<typeof getThemeColors>;
  }) => {
    const tabletContainerStyle = useMemo(
      () =>
        isTablet
          ? {
            width: Math.min(width - 32, 980),
            alignSelf: "center" as const,
          }
          : undefined,
      [isTablet, width]
    );

    return (
      <View style={tabletContainerStyle} className={`m-md mt-0`}>
        <FlashList
          data={chapters || []}
          renderItem={({ item: chapter }) => (
            <ChapterItem
              chapter={chapter}
              videos={videos}
              videoUrls={videoUrls}
              viewedVideoIds={viewedVideoIds}
              mcqRows={mcqRows}
              currentVideoId={currentVideoId}
              course={course}
              courseThumbnail={courseThumbnail}
              isTablet={isTablet}
              navigation={navigation}
              themeColors={themeColors}
            />
          )}
          keyExtractor={(chapter: any) => String(chapter.id)}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View className="h-md" />}
        />
      </View>
    );
  }
);

ChaptersList.displayName = "ChaptersList";

// Extract ChapterItem as memoized component
const ChapterItem = memo(
  ({
    chapter,
    videos,
    videoUrls,
    viewedVideoIds,
    mcqRows,
    currentVideoId,
    course,
    courseThumbnail,
    isTablet,
    navigation,
    themeColors,
  }: {
    chapter: any;
    videos: any;
    videoUrls: any;
    viewedVideoIds: Set<string>;
    mcqRows: any;
    currentVideoId: string;
    course?: string;
    courseThumbnail: string | null;
    isTablet: boolean;
    navigation: any;
    themeColors: ReturnType<typeof getThemeColors>;
  }) => {
    const chapterVideos = useMemo(
      () => videos?.filter((video: any) => video.chapter === chapter.id) || [],
      [videos, chapter.id]
    );

    return (
      <View>
        <View className="flex-row items-center border-dashed border-[1px] border-gray-500 gap-sm mt-md mb-sm bg-primary-100 p-sm rounded-lg">
          <CText className="text-primary-800 flex-1 text-right text-lg font-fsalbert-bold">
            {chapter.title}
          </CText>
          <ListVideo size={36} color={getThemeColors().primary[800]} />
        </View>
        <View className="flex-1">
          {chapterVideos.map((video: any, index: number) => (
            <View key={String(video.id)}>
              <VideoItem
                video={video}
                index={index}
                totalVideos={chapterVideos.length}
                viewedVideoIds={viewedVideoIds}
                videoUrls={videoUrls}
                mcqRows={mcqRows}
                currentVideoId={currentVideoId}
                course={course}
                courseThumbnail={courseThumbnail}
                isTablet={isTablet}
                navigation={navigation}
                themeColors={themeColors}
              />
              {index < chapterVideos.length - 1 && <View className="h-md" />}
            </View>
          ))}
        </View>
      </View>
    );
  }
);

ChapterItem.displayName = "ChapterItem";

// Extract VideoItem as memoized component
const VideoItem = memo(
  ({
    video,
    index,
    totalVideos,
    viewedVideoIds,
    videoUrls,
    mcqRows,
    currentVideoId,
    course,
    courseThumbnail,
    isTablet,
    navigation,
    themeColors,
  }: {
    video: any;
    index: number;
    totalVideos: number;
    viewedVideoIds: Set<string>;
    videoUrls: any;
    mcqRows: any;
    currentVideoId: string;
    course?: string;
    courseThumbnail: string | null;
    isTablet: boolean;
    navigation: any;
    themeColors: ReturnType<typeof getThemeColors>;
  }) => {
    const isViewed = viewedVideoIds.has(video.id);
    const hasUrl = !!videoUrls?.find((v: any) => v.video_id === video.id)
      ?.video_id;

    const chapterMcqs = useMemo(
      () => mcqRows?.filter((m: any) => m.video_id === video.id) || [],
      [mcqRows, video.id]
    );

    const handleMcqPress = useCallback(
      (m: any) => {
        navigation.navigate("MCQPage", {
          MCQ: m,
        });
      },
      [navigation]
    );

    return (
      <View className="flex-row-reverse gap-sm">
        <View className="flex-col items-center gap-sm">
          {index === 0 ? (
            <View className="flex-1" />
          ) : (
            <View
              className={`flex-1 border-dashed border-l-[2px] border-${isViewed ? "success" : "primary-500"}`}
            />
          )}
          {isViewed ? (
            <View className="w-6 h-6 bg-success rounded-full items-center justify-center">
              <Check size={12} color={themeColors.white} />
            </View>
          ) : (
            <View className="w-6 h-6 bg-primary-500 rounded-full items-center justify-center">
              <Play size={12} color={themeColors.white} />
            </View>
          )}
          {index === totalVideos - 1 ? (
            <View className="flex-1" />
          ) : (
            <View
              className={`flex-1 border-dashed border-l-[2px] border-${isViewed ? "success" : "primary-500"}`}
            />
          )}
        </View>
        <View className="gap-sm flex-1">
          <VideoCard
            video={{
              id: video.id,
              title: video.title,
              thumbnail: video.thumbnail,
            }}
            currentVideoId={currentVideoId}
            isViewed={isViewed}
            hasUrl={hasUrl}
            course={course}
            fallbackThumbnail={courseThumbnail || undefined}
          />
          {chapterMcqs.map((m: any) => (
            <TouchableOpacity
              key={m.id}
              className="flex-row items-center gap-sm"
              onPress={() => handleMcqPress(m)}
            >
              <View className="flex-row items-center gap-sm bg-background-secondary p-sm rounded-lg flex-1">
                <CText className="text-text-primary text-xs text-right font-fsalbert flex-1">
                  {m.title}
                </CText>
                <QuestionMarkIcon size={24} color={themeColors.primary[800]} />
              </View>
              <View className="h-4 w-4 m-md bg-primary-800 rounded-sm" />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }
);

VideoItem.displayName = "VideoItem";

function WatchPage() {
  usePreventScreenCapture();
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const playerRef = useRef<VideoPlayerHandle | null>(null);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const route = useRoute();
  const { id, course } = route.params as { id: string; course?: string };
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const {
    profile,
    setProfile,
    setStreak,
    setHighestStreak,
    streak,
    highestStreak,
    downloadingVideos,
    updateDownloadProgress,
    removeDownloadingVideo,
  } = useStore();
  const [loading, setLoading] = useState("video");
  const { notify } = useNotify();
  const { winterTheme, setWinterTheme } = useStore();
  const previousWinterTheme = useRef<boolean | null>(null);
  const [video, setVideo] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [remoteVideoUrl, setRemoteVideoUrl] = useState<string>("");
  const [chapters, setChapters] = useState<any>(null);
  const { bottom: safeAreaInsets, top: safeAreaTop } = useSafeAreaInsets();
  const [videos, setVideos] = useState<any>(null);
  const [videoUrls, setVideoUrls] = useState<any>(null);
  const [mcqRows, setMcqRows] = useState<any>(null);
  const [viewedVideoIds, setViewedVideoIds] = useState<Set<string>>(new Set());
  const [courseThumbnail, setCourseThumbnail] = useState<string | null>(null);
  const [comment, setComment] = useState<string>("");
  const [comments, setComments] = useState<CommentProps[]>([]);
  const [showAiSimplified, setShowAiSimplified] = useState(false);
  const [aiLoading, setAiLoading] = useState(true);
  const [showAiText, setShowAiText] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);
  const [miniQuiz, setMiniQuiz] = useState<any>(null);
  const [addComentLoading, setAddComentLoading] = useState(false);
  const commentsBottomSheetRef = useRef<BottomSheetModal>(null);
  const [goingFullScreen, setGoingFullScreen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const infoBottomSheetRef = useRef<BottomSheetModal>(null);
  const downloadVideosBottomSheetRef = useRef<BottomSheetModal>(null);
  const [selectedDownloadQuality, setSelectedDownloadQuality] =
    useState<string>("720p");
  const [resource, setResource] = useState<Resource[] | null>(null);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(
    null
  );
  const [downloadingState, setDownloadingState] = useState<
    "downloading" | "downloaded" | "pending" | null | number
  >(null);
  const [replyingTo, setReplyingTo] = useState<{
    display_name: string;
    id: string;
    comment: string;
  } | null>(null);
  const viewUpdateIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const lastWatchTimeRef = useRef<number>(0);
  const watchDurationAccumulatorRef = useRef<number>(0);
  const lastUpdateTimeRef = useRef<number>(Date.now());
  const courseViewsSubscriptionRef = useRef<any>(null);
  const viewRecordIdRef = useRef<string | null>(null);
  const previousVideoTimeRef = useRef<number>(0);
  const wasPlayingRef = useRef<boolean>(false);
  const hasSeekedToLastPositionRef = useRef<boolean>(false);
  const lastWatchTimeForSeekRef = useRef<number>(0);
  const pendingDbUpdateRef = useRef<{
    last_watch_time: number;
    watch_duration: number;
    video_duration: number | null;
  } | null>(null);
  const courseVideoIdsRef = useRef<Set<string>>(new Set());

  // Memoize theme colors to prevent recreating objects
  const themeColors = useMemo(() => getThemeColors(), []);

  // Memoize tablet-specific styles
  const tabletContainerStyle = useMemo(
    () =>
      isTablet
        ? {
          width: Math.min(width - 32, 980),
          alignSelf: "center" as const,
        }
        : undefined,
    [isTablet, width]
  );

  // Memoize formatted views count
  const formattedViews = useMemo(
    () =>
      Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(Number(video?.views ?? 0)),
    [video?.views]
  );

  // Memoize bookmark state
  const isBookmarked = useMemo(
    () => profile?.bookmark_videos?.includes(id) ?? false,
    [profile?.bookmark_videos, id]
  );

  // Memoize download button text
  const downloadButtonText = useMemo(() => {
    if (downloadingState === "downloaded") return "حذف التنزيل";
    if (downloadingState === "pending") return "إلغاء";
    if (typeof downloadingState === "number") return "إلغاء";
    return "تنزيل";
  }, [downloadingState]);

  const AddComment = async () => {
    setAddComentLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const { data, error } = await supabase
        .from("comments")
        .insert({
          user_id: profile.id,
          video_id: id,
          course_id: course,
          comment: comment,
          replied_to: replyingTo?.id || null,
        })
        .select("*")
        .single();

      if (error) {
        console.error(error);
      }
      if (data) {
        setComments([data, ...comments]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddComentLoading(false);
      setComment("");
      setReplyingTo(null);
    }
  };

  const OpenComments = async () => {
    commentsBottomSheetRef.current?.expand();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setComment("");
    try {
      setLoadingComments(true);
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("video_id", id)
        .eq("state", "accepted")
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
      }
      if (data) {
        setComments(data);
        console.log(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingComments(false);
    }
  };

  const onReply = useCallback(
    (display_name: string, id: string, comment: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setReplyingTo({ display_name, id, comment });
      console.log(display_name, id);
    },
    []
  );

  const seek_to = useCallback(async (time: number) => {
    const info = await playerRef.current?.getVideoInfo();
    playerRef.current?.seek(time / (info?.durationSeconds || 0));
  }, []);

  const handleInfoSheetExpand = useCallback(() => {
    infoBottomSheetRef.current?.expand();
  }, []);

  const handleNavigateToCourse = useCallback(() => {
    if (video?.course) {
      navigation.push("CoursePage", {
        id: String(video.course),
      });
    } else {
      navigation.goBack();
    }
  }, [video?.course, navigation]);

  useFocusEffect(
    useCallback(() => {
      if (previousWinterTheme.current === null) {
        previousWinterTheme.current = winterTheme;
      }
      setWinterTheme(false);
      return () => {
        if (previousWinterTheme.current !== null) {
          setWinterTheme(previousWinterTheme.current);
          previousWinterTheme.current = null;
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [navigation, setWinterTheme, winterTheme, isFullScreen])
  );

  // Helper function to sync views to database
  const syncViewsToDatabase = async () => {
    const recordId = viewRecordIdRef.current;
    if (!recordId) return;

    try {
      // Try to get current video info for most up-to-date data
      let updateData: {
        last_watch_time: number;
        watch_duration: number;
        video_duration?: number | null;
        updated_at: string;
      };

      if (pendingDbUpdateRef.current) {
        // Use pending update if available
        const pending = pendingDbUpdateRef.current;
        updateData = {
          last_watch_time: pending.last_watch_time,
          watch_duration: pending.watch_duration,
          updated_at: new Date().toISOString(),
        };

        if (pending.video_duration !== null && pending.video_duration > 0) {
          updateData.video_duration = pending.video_duration;
        }
      } else if (playerRef.current) {
        // Fallback: get current video info if no pending update
        const videoInfo = await playerRef.current.getVideoInfo();
        if (videoInfo) {
          updateData = {
            last_watch_time: Math.floor(videoInfo.currentTimeSeconds || 0),
            watch_duration: Math.floor(watchDurationAccumulatorRef.current),
            updated_at: new Date().toISOString(),
          };

          if (videoInfo.durationSeconds > 0) {
            updateData.video_duration = Math.floor(videoInfo.durationSeconds);
          }
        } else {
          return; // Can't get video info, skip sync
        }
      } else {
        return;
      }

      const { error: updateError } = await supabase
        .from("views")
        .update(updateData)
        .eq("id", recordId);

      if (updateError) {
        console.error("Error syncing view record:", updateError);
      } else {
        // Clear pending update after successful sync
        pendingDbUpdateRef.current = null;
        lastUpdateTimeRef.current = Date.now();
      }
    } catch (error) {
      console.error("Error in view sync:", error);
    }
  };

  // Detect when user quits the page or quits the app
  useEffect(() => {
    // Listen for app state changes (background/foreground)
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "background" || nextAppState === "inactive") {
        // Sync views to database when app goes to background or becomes inactive
        syncViewsToDatabase();
      }
    });

    // Cleanup: remove listener when component unmounts
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const updateAspectRatio = async () => {
      try {
        const vInfo = await playerRef.current?.getVideoInfo();
        if (vInfo?.videoWidth && vInfo?.videoHeight) {
          setAspectRatio(vInfo.videoWidth / vInfo.videoHeight);
        }
      } catch { }
    };

    const interval = setInterval(updateAspectRatio, 1000);
    updateAspectRatio();

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let isMounted = true;
    let fetchedVideoData: any = null;
    // Reset seek flag when video changes
    hasSeekedToLastPositionRef.current = false;
    lastWatchTimeForSeekRef.current = 0;

    const fetchData = async () => {
      setLoading("video");
      try {
        // Run initial queries in parallel for better performance
        const [localDownloadCheck, videoResult, videoUrlResult] =
          await Promise.all([
            // Check if video is downloaded locally (non-blocking)
            profile?.id
              ? isVideoDownloaded(profile.id, id).then(async (isDownloaded) => {
                if (isDownloaded) {
                  const metadata = await getDownloadMetadata(profile.id, id);
                  return { isDownloaded: true, metadata };
                }
                return { isDownloaded: false, metadata: null };
              })
              : Promise.resolve({ isDownloaded: false, metadata: null }),
            // Fetch video data
            supabase.from("videos").select("*").eq("id", id).maybeSingle(),
            // Fetch video URL
            supabase
              .from("urls")
              .select("url")
              .eq("video_id", id)
              .maybeSingle(),
          ]);

        let { isDownloaded, metadata: localMetadata } = localDownloadCheck;
        const { data: videoData, error: videoError } = videoResult;
        const { data: videoUrlData } = videoUrlResult;

        if (videoError) {
          console.error("Error fetching video:", videoError.message);
        }

        // Always store the remote URL for downloads if available
        if (videoUrlData?.url) {
          setRemoteVideoUrl(videoUrlData.url);
        }

        // Also check if downloaded using the Bunny Stream videoId from URL
        // (downloads are saved under the Bunny videoId, not the database ID)
        if (!isDownloaded && videoUrlData?.url && profile?.id) {
          const urlParts = videoUrlData.url.split("/").filter(Boolean);
          const bunnyVideoId =
            urlParts.length >= 1 ? urlParts[urlParts.length - 1] : null;
          if (bunnyVideoId && bunnyVideoId !== id) {
            const downloadedByBunnyId = await isVideoDownloaded(
              profile.id,
              bunnyVideoId
            );
            if (downloadedByBunnyId) {
              isDownloaded = true;
              localMetadata = await getDownloadMetadata(
                profile.id,
                bunnyVideoId
              );
            }
          }
        }

        // Set initial download state based on downloaded or currently downloading
        if (isMounted) {
          // Extract bunny videoId for checking download state
          const urlParts = videoUrlData?.url?.split("/").filter(Boolean) || [];
          const bunnyVideoId =
            urlParts.length >= 1 ? urlParts[urlParts.length - 1] : id;

          if (isDownloaded) {
            setDownloadingState("downloaded");
          } else if (downloadingVideos[bunnyVideoId] || downloadingVideos[id]) {
            // Check if currently downloading from global store (check both IDs)
            const currentProgress =
              downloadingVideos[bunnyVideoId] || downloadingVideos[id];
            if (currentProgress.status === "pending") {
              setDownloadingState("pending");
            } else if (currentProgress.status === "downloading") {
              setDownloadingState(currentProgress.progress);
            }
          } else {
            setDownloadingState(null);
          }
        }

        // If video not in database but is downloaded locally, use local data
        if (!videoData && isDownloaded && localMetadata) {
          console.log(
            "Video not in database but found locally, using downloaded version"
          );
          if (isMounted) {
            // Use stored video data if available, otherwise create minimal data
            if (localMetadata.videoData) {
              setVideo(localMetadata.videoData);
            } else {
              // Fallback to minimal data for older downloads
              setVideo({
                id: localMetadata.videoId,
                title: `فيديو محمل`,
                created_at: localMetadata.downloadedAt,
                views: 0,
              });
            }
            // Use local file path for playback
            setVideoUrl(localMetadata.filePath || "");
          }
          fetchedVideoData = null;
        } else if (!videoData) {
          console.error(
            "Video not found in database and not downloaded locally"
          );
          if (isMounted) {
            setLoading("");
            notify({
              id: Date.now(),
              title: "الفيديو غير متوفر",
              type: "error",
            });
            // Navigate back after a short delay
            setTimeout(() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              }
            }, 2000);
          }
          return;
        } else {
          // Video found in database
          if (isMounted) {
            setVideo(videoData);
            // Use local file if downloaded, otherwise use remote URL for playback
            if (isDownloaded && localMetadata?.filePath) {
              setVideoUrl(localMetadata.filePath);
            } else {
              setVideoUrl(videoUrlData?.url || "");
            }
          }
          fetchedVideoData = videoData;
        }

        let courseId = videoData?.course || course;

        // Fetch resource in parallel (doesn't depend on courseId)
        const resourcePromise = supabase
          .from("resources")
          .select("*")
          .eq("video_id", id);

        // --- Mini Quiz: setup promise to run in parallel with resources fetch
        // We get video id from videoData (videoData?.id), but for fallback if not present, use the "id" variable
        const miniQuizPromise = supabase
          .from("mini_quiz")
          .select("*")
          .eq("video_id", (videoData && videoData.id) || id);

        if (courseId) {
          // Fetch videos, MCQ data, and course thumbnail in parallel
          const [videosResult, mcqResult, courseResult] = await Promise.all([
            supabase
              .from("videos")
              .select("*")
              .eq("course", courseId)
              .order("order", { ascending: true })
              .order("created_at", { ascending: true }),
            supabase.from("MCQ").select("*").eq("course_id", String(courseId)),
            supabase
              .from("courses")
              .select("thumbnail")
              .eq("id", courseId)
              .maybeSingle(),
          ]);

          const { data: videosData, error: videosError } = videosResult;
          const { data: mcqData, error: mcqError } = mcqResult;
          const { data: courseData } = courseResult;

          if (videosError) {
            console.error(
              "Error fetching related videos:",
              videosError.message
            );
          }

          // Now fetch dependent data in parallel
          const videoIds = videosData?.map((v: any) => v.id) || [];
          const chapterIds = Array.isArray(videosData)
            ? [
              ...new Set(
                videosData.map((v: any) => v.chapter).filter(Boolean)
              ),
            ]
            : [];
          const mcqRows = mcqData || [];

          // Fetch views for all course videos using the new views system (in parallel)
          const [videoUrlsResult, chaptersResult, viewsResult] =
            await Promise.all([
              videoIds.length > 0
                ? supabase
                  .from("urls")
                  .select("video_id")
                  .in("video_id", videoIds)
                : Promise.resolve({ data: [] }),
              chapterIds.length > 0
                ? supabase
                  .from("chapters")
                  .select("*")
                  .in("id", chapterIds)
                  .order("order", { ascending: true })
                : Promise.resolve({ data: [] }),
              profile?.id && videoIds.length > 0
                ? supabase
                  .from("views")
                  .select("video_id")
                  .eq("user_id", profile.id)
                  .in("video_id", videoIds)
                : Promise.resolve({ data: [] }),
            ]);

          if (isMounted) {
            setVideos(videosData);
            setVideoUrls(videoUrlsResult.data || []);
            setChapters(chaptersResult.data || []);
            // Set course thumbnail for fallback
            if (courseData?.thumbnail) {
              setCourseThumbnail(courseData.thumbnail);
            }
            // Set viewed video IDs from the new views system
            const viewedIds = new Set<string>();
            if (viewsResult.data) {
              viewsResult.data.forEach((view: any) => {
                if (view.video_id) {
                  viewedIds.add(view.video_id);
                }
              });
            }
            setViewedVideoIds(viewedIds);
            // Update course video IDs ref for subscription filtering
            courseVideoIdsRef.current = new Set(videoIds);
            if (mcqError) {
              console.error("Error fetching MCQ rows:", mcqError.message);
              setMcqRows([]);
            } else {
              setMcqRows(mcqRows);
            }
          }
        } else {
          if (isMounted) {
            setVideos([]);
            setChapters([]);
            setMcqRows([]);
          }
        }

        // Await resource result and mini_quiz result in parallel
        const [resourceResponse, miniQuizResponse] = await Promise.all([
          resourcePromise,
          miniQuizPromise,
        ]);
        const { data: resourceData, error: resourceError } = resourceResponse;
        const { data: miniQuizData, error: miniQuizError } = miniQuizResponse;

        if (resourceError) {
          console.error("Error fetching resources:", resourceError.message);
        }
        if (miniQuizError) {
          console.error("Error fetching mini_quiz:", miniQuizError.message);
        }

        if (isMounted) {
          setResource(resourceData as Resource[]);
          console.log("Resource Data:", resourceData);
          setMiniQuiz(miniQuizData);
          if (miniQuizData) {
            console.log("Mini Quiz Data:", miniQuizData);
          }
        }
      } catch (err) {
        console.error("Unexpected error fetching video and related data:", err);
      } finally {
        // Set loading to empty FIRST to unblock the UI immediately
        setLoading("");

        // Run view/streak updates in background (non-blocking)
        if (profile && id) {
          // Fire and forget - don't await these
          (async () => {
            try {
              // Update daily learning streak locally (idempotent per day)
              updateStreak({
                streak,
                highestStreak,
                setStreak,
                setHighestStreak,
              });
            } catch (streakErr) {
              console.error("Error updating streak:", streakErr);
            }

            const isNewView = Array.isArray(profile.views)
              ? !profile.views.includes(id)
              : true;
            if (!isNewView) return;

            const updatedViews = Array.isArray(profile.views)
              ? [...profile.views, id]
              : [id];

            try {
              // Update profile views and video views in parallel
              await Promise.all([
                supabase
                  .from("profiles")
                  .update({ views: updatedViews })
                  .eq("id", profile.id),
                (async () => {
                  const currentViews = Number(fetchedVideoData?.views ?? 0);
                  const nextViews = currentViews + 1;
                  const { error: viewsError } = await supabase
                    .from("videos")
                    .update({ views: nextViews })
                    .eq("id", id);

                  if (viewsError) {
                    console.error(
                      "Error incrementing video views:",
                      viewsError.message
                    );
                  } else if (isMounted) {
                    setVideo((prev: any) => ({ ...prev, views: nextViews }));
                  }
                })(),
              ]);

              if (isMounted) {
                setProfile({ ...profile, views: updatedViews });
              }
            } catch (updateError) {
              console.error("Error updating views:", updateError);
            }
          })();
        }
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [
    id,
    course,
    profile,
    setProfile,
    streak,
    highestStreak,
    setStreak,
    setHighestStreak,
    winterTheme,
    setWinterTheme,
    downloadingVideos,
    navigation,
    notify,
  ]);

  // Subscribe to realtime updates for all course views
  useEffect(() => {
    if (!profile?.id) return;

    // Subscribe to realtime updates for all views for this user
    // We'll filter by video IDs in the callback using the ref
    const channel = supabase
      .channel(`course-views-${profile.id}-${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "views",
          filter: `user_id=eq.${profile.id}`,
        },
        (payload: { new?: any; old?: any; eventType: string }) => {
          if (payload.new) {
            const view = payload.new as any;
            // Only update if this view is for a video in the current course
            if (view.video_id && courseVideoIdsRef.current.has(view.video_id)) {
              setViewedVideoIds((prev) => new Set(prev).add(view.video_id));
            }
          } else if (payload.eventType === "DELETE" && payload.old) {
            const view = payload.old as any;
            // Remove from viewed set if deleted
            if (view.video_id && courseVideoIdsRef.current.has(view.video_id)) {
              setViewedVideoIds((prev) => {
                const newSet = new Set(prev);
                newSet.delete(view.video_id);
                return newSet;
              });
            }
          }
        }
      )
      .subscribe();

    courseViewsSubscriptionRef.current = channel;

    return () => {
      if (courseViewsSubscriptionRef.current) {
        supabase.removeChannel(courseViewsSubscriptionRef.current);
        courseViewsSubscriptionRef.current = null;
      }
    };
  }, [profile?.id, id]);

  const handleBookmark = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!profile) return;
    if (profile.bookmark_videos?.includes(id)) {
      // Remove bookmark
      setLoading("bookmark");
      const updatedBookmarks = profile.bookmark_videos.filter(
        (vid: string) => vid !== id
      );
      try {
        const { error } = await supabase
          .from("profiles")
          .update({ bookmark_videos: updatedBookmarks })
          .eq("id", profile.id);
        if (error) {
          console.error("Error removing bookmark:", error.message);
        } else {
          setProfile({ ...profile, bookmark_videos: updatedBookmarks });
        }
      } catch (err) {
        console.error("Unexpected error removing bookmark:", err);
      } finally {
        setLoading("");
      }
    } else {
      // Add bookmark
      setLoading("bookmark");
      const updatedBookmarks = [...(profile.bookmark_videos || []), id];
      try {
        const { error } = await supabase
          .from("profiles")
          .update({ bookmark_videos: updatedBookmarks })
          .eq("id", profile.id);
        if (error) {
          console.error("Error adding bookmark:", error.message);
        } else {
          setProfile({ ...profile, bookmark_videos: updatedBookmarks });
        }
      } catch (err) {
        console.error("Unexpected error adding bookmark:", err);
      } finally {
        setLoading("");
      }
    }
  };

  const handleDownload = async (quality?: string) => {
    console.log("handleDownload called", {
      profileId: profile?.id,
      videoUrl,
      remoteVideoUrl,
    });

    // Use remoteVideoUrl for downloads if available, otherwise try videoUrl
    const urlForDownload = remoteVideoUrl || videoUrl;

    if (!profile?.id || !urlForDownload) {
      console.log("Download failed: missing profile or url", {
        profileId: profile?.id,
        urlForDownload,
      });
      notify({
        id: Date.now(),
        title: "خطأ",
        type: "error",
      });
      return;
    }

    // Skip if videoUrl is a local file path
    if (
      urlForDownload.startsWith("file://") ||
      (urlForDownload.includes("/videos/") && urlForDownload.includes(".mp4"))
    ) {
      notify({
        id: Date.now(),
        title: "تم التنزيل",
        type: "note",
      });
      return;
    }

    // Extract libraryId and videoId from videoUrl (format: "libraryId/videoId")
    const parts = urlForDownload.split("/").filter(Boolean);
    const libraryId = parts.length >= 2 ? parts[parts.length - 2] : null;
    const videoId = parts.length >= 1 ? parts[parts.length - 1] : null;

    console.log("Parsed URL for download:", { libraryId, videoId, parts });

    if (!libraryId || !videoId) {
      console.log(
        "Download failed: could not parse libraryId/videoId from URL"
      );
      notify({
        id: Date.now(),
        title: "خطأ",
        type: "error",
      });
      return;
    }

    // Check if already downloaded
    const alreadyDownloaded = await isVideoDownloaded(profile.id, videoId);
    if (alreadyDownloaded) {
      setDownloadingState("downloaded");
      notify({
        id: Date.now(),
        title: "تم التنزيل",
        type: "note",
      });
      return;
    }

    // Check if already downloading
    if (downloadingVideos[videoId]) {
      notify({
        id: Date.now(),
        title: "قيد التنزيل",
        type: "note",
      });
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Update progress to pending immediately
      updateDownloadProgress(videoId, 0, "pending");
      setDownloadingState("pending");

      // Start download in background on next tick to avoid blocking UI
      // Use setTimeout to ensure it runs after current execution completes
      setTimeout(() => {
        downloadVideo(
          profile.id,
          videoId,
          libraryId,
          (progress) => {
            // Defer all state updates to next event loop tick to prevent blocking
            setTimeout(() => {
              updateDownloadProgress(
                videoId,
                progress.progress,
                progress.status,
                progress.error
              );

              // Update local downloading state
              if (progress.status === "downloading") {
                setDownloadingState(progress.progress);
              } else if (progress.status === "completed") {
                setDownloadingState("downloaded");
                notify({
                  id: Date.now(),
                  title: "تم التنزيل",
                  type: "success",
                });
                // Remove from downloading after a delay
                setTimeout(() => {
                  removeDownloadingVideo(videoId);
                }, 2000);
              } else if (progress.status === "error") {
                setDownloadingState(null);
                notify({
                  id: Date.now(),
                  title: "خطأ في التنزيل",
                  type: "error",
                });
                // Remove from downloading after a delay
                setTimeout(() => {
                  removeDownloadingVideo(videoId);
                }, 3000);
              }
            }, 0);
          },
          // Pass full video data to be stored with the download
          video
            ? {
              id: video.id,
              title: video.title,
              description: video.description,
              views: video.views,
              course: video.course,
              chapter: video.chapter,
              order: video.order,
              created_at: video.created_at,
              thumbnail: video.thumbnail,
              duration: video.duration,
            }
            : undefined
        ).catch((error) => {
          // Defer error handling to next tick
          setTimeout(() => {
            setDownloadingState(null);
            updateDownloadProgress(videoId, 0, "error", error.message);
          }, 0);
        });
      }, 0);
    } catch (error) {
      console.error("Error initiating download:", error);
      notify({
        id: Date.now(),
        title: "خطأ",
        type: "error",
      });
      removeDownloadingVideo(videoId);
    }
  };

  const handleDownloadButtonPress = (quality?: string) => {
    if (!video?.downloadable) return;
    const urlForDownload = remoteVideoUrl || videoUrl;
    const parts = urlForDownload.split("/").filter(Boolean);
    const videoIdFromUrl = parts.length >= 1 ? parts[parts.length - 1] : id;

    if (downloadingState === "downloaded") {
      // Show delete confirmation
      Alert.alert("حذف التنزيل", "هل أنت متأكد من حذف هذا الفيديو المحمل؟", [
        {
          text: "إلغاء",
          style: "cancel",
        },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            try {
              if (profile?.id) {
                await deleteDownload(profile.id, videoIdFromUrl);
                setDownloadingState(null);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                notify({
                  id: Date.now(),
                  title: "تم حذف التنزيل",
                  type: "success",
                });
              }
            } catch (error) {
              console.error("Error deleting download:", error);
              notify({
                id: Date.now(),
                title: "خطأ في الحذف",
                type: "error",
              });
            }
          },
        },
      ]);
    } else if (
      downloadingState === "pending" ||
      typeof downloadingState === "number"
    ) {
      // Show cancel confirmation
      Alert.alert("إلغاء التنزيل", "هل أنت متأكد من إلغاء التنزيل؟", [
        {
          text: "متابعة التنزيل",
          style: "cancel",
        },
        {
          text: "إلغاء التنزيل",
          style: "destructive",
          onPress: async () => {
            try {
              // Cancel the active download first
              await downloadManager.cancelDownload(videoIdFromUrl);

              // Remove from downloading videos
              removeDownloadingVideo(videoIdFromUrl);
              setDownloadingState(null);

              // Try to delete any partial download
              if (profile?.id) {
                await deleteDownload(profile.id, videoIdFromUrl).catch(
                  () => { }
                );
              }

              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              notify({
                id: Date.now(),
                title: "تم إلغاء التنزيل",
                type: "note",
              });
            } catch {
              // Still remove from state even if cancel fails
              removeDownloadingVideo(videoIdFromUrl);
              setDownloadingState(null);
            }
          },
        },
      ]);
    } else {
      // Start download with quality
      handleDownload(quality);
    }
  };

  useEffect(() => {
    console.log(
      "Info bottom sheet height:",
      Dimensions.get("window").height -
      (safeAreaTop + Dimensions.get("window").width * (9 / 16))
    );
  }, [safeAreaTop]);

  // Views tracking system with realtime updates
  useEffect(() => {
    if (!profile?.id || !id || !video) return;

    let isMounted = true;

    const setupViewTracking = async () => {
      try {
        // Check if view record exists
        const { data: existingView, error: fetchError } = await supabase
          .from("views")
          .select("*")
          .eq("user_id", profile.id)
          .eq("video_id", id)
          .maybeSingle();

        if (fetchError && fetchError.code !== "PGRST116") {
          // PGRST116 is "not found" which is expected
          console.error("Error fetching view record:", fetchError);
          return;
        }

        const videoDuration = video.duration || 0;
        let currentViewRecordId: string | null = null;

        if (existingView) {
          // View record exists, use it
          currentViewRecordId = existingView.id;
          if (isMounted) {
            viewRecordIdRef.current = existingView.id;
            const savedLastWatchTime = existingView.last_watch_time || 0;
            lastWatchTimeRef.current = savedLastWatchTime;
            watchDurationAccumulatorRef.current =
              existingView.watch_duration || 0;
            previousVideoTimeRef.current = savedLastWatchTime;
            // Store the last watch time for seeking (only if > 0 and video has duration)
            if (savedLastWatchTime > 0 && existingView.video_duration > 0) {
              lastWatchTimeForSeekRef.current = savedLastWatchTime;
            } else {
              lastWatchTimeForSeekRef.current = 0;
            }
            // Reset seek flag when switching videos
            hasSeekedToLastPositionRef.current = false;
            // Add to viewed video IDs set
            setViewedVideoIds((prev) => new Set(prev).add(id));
          }
        } else {
          // Create new view record
          const { data: newView, error: insertError } = await supabase
            .from("views")
            .insert({
              user_id: profile.id,
              video_id: id,
              watch_duration: 0,
              last_watch_time: 0,
              video_duration: videoDuration,
              updated_at: new Date().toISOString(),
            })
            .select("*")
            .single();

          if (insertError) {
            console.error("Error creating view record:", insertError);
            return;
          }

          currentViewRecordId = newView.id;
          if (isMounted) {
            viewRecordIdRef.current = newView.id;
            lastWatchTimeRef.current = 0;
            watchDurationAccumulatorRef.current = 0;
            previousVideoTimeRef.current = 0;
            lastWatchTimeForSeekRef.current = 0;
            // Reset seek flag when switching videos
            hasSeekedToLastPositionRef.current = false;
            // Add to viewed video IDs set when view record is created
            setViewedVideoIds((prev) => new Set(prev).add(id));
          }
        }

        // Realtime subscription removed - we're updating our own records,
        // so we don't need to listen to our own updates (reduces realtime message overhead)

        // Set up local tracking interval (no database writes during playback)
        if (isMounted && currentViewRecordId) {
          lastUpdateTimeRef.current = Date.now();
          previousVideoTimeRef.current = 0;
          wasPlayingRef.current = false;

          // Local tracking interval (1 second) - updates local refs only, no database writes
          viewUpdateIntervalRef.current = setInterval(async () => {
            const recordId = viewRecordIdRef.current;
            if (!isMounted || !recordId || !playerRef.current) return;

            try {
              // Get video info with timeout handling
              const videoInfo = await playerRef.current.getVideoInfo();
              if (!videoInfo) return;

              // Seek to last watch position once when video is ready
              if (
                !hasSeekedToLastPositionRef.current &&
                lastWatchTimeForSeekRef.current > 0 &&
                videoInfo.durationSeconds > 0 &&
                playerRef.current
              ) {
                const savedLastWatchTime = lastWatchTimeForSeekRef.current;

                // Calculate seek percentage (0-1)
                const seekPercent = Math.min(
                  0.99, // Don't seek to the very end (99% max)
                  savedLastWatchTime / videoInfo.durationSeconds
                );

                // Only seek if the position is meaningful:
                // - At least 5 seconds into the video
                // - Less than 95% of video (not too close to end)
                // - At least 1% into the video (not at the very start)
                if (
                  savedLastWatchTime >= 5 &&
                  seekPercent > 0.01 &&
                  seekPercent < 0.95
                ) {
                  try {
                    playerRef.current.seek(seekPercent);
                    hasSeekedToLastPositionRef.current = true;
                    // Update tracking refs to match the seeked position
                    previousVideoTimeRef.current = savedLastWatchTime;
                    lastWatchTimeRef.current = savedLastWatchTime;
                    console.log(
                      `Seeked to last watch position: ${savedLastWatchTime}s (${(seekPercent * 100).toFixed(1)}%)`
                    );
                    // Skip this update cycle after seeking to avoid incorrect tracking
                    return;
                  } catch (seekError) {
                    console.warn("Error seeking to last position:", seekError);
                    // Mark as attempted even if failed, so we don't retry indefinitely
                    hasSeekedToLastPositionRef.current = true;
                  }
                } else {
                  // Position too close to start or end, skip seeking
                  hasSeekedToLastPositionRef.current = true;
                }
              }

              const currentTime = videoInfo.currentTimeSeconds || 0;
              const duration = videoInfo.durationSeconds || 0;
              const isPaused = videoInfo.paused || false;
              const isPlaying = !isPaused && currentTime > 0;

              // Update last_watch_time to current video time
              const newLastWatchTime = Math.floor(currentTime);

              // Calculate watch duration based on video time progression, not wall-clock time
              let watchDurationToAdd = 0;

              if (isPlaying) {
                // Video is playing - calculate time difference based on video playback
                if (wasPlayingRef.current && previousVideoTimeRef.current > 0) {
                  // Calculate the actual time progressed in the video
                  const videoTimeDiff =
                    currentTime - previousVideoTimeRef.current;

                  // Only count positive progress (video moved forward)
                  // Cap at 2 seconds to handle large seeks (user seeking forward/backward)
                  if (videoTimeDiff > 0 && videoTimeDiff <= 2) {
                    watchDurationToAdd = videoTimeDiff;
                  } else if (videoTimeDiff < 0) {
                    // Video was seeked backward, don't count negative time
                    watchDurationToAdd = 0;
                  } else {
                    // Large jump (likely a seek), don't count it as watch time
                    watchDurationToAdd = 0;
                  }
                } else {
                  // First time playing or just started - add 1 second (interval duration)
                  // This handles the first tick when video starts
                  watchDurationToAdd = 1;
                }
              } else {
                // Video is paused - don't accumulate watch duration
                watchDurationToAdd = 0;
              }

              // Accumulate watch duration locally
              if (watchDurationToAdd > 0) {
                watchDurationAccumulatorRef.current += watchDurationToAdd;
              }

              // Update local refs immediately (no database write)
              lastWatchTimeRef.current = newLastWatchTime;
              previousVideoTimeRef.current = currentTime;
              wasPlayingRef.current = isPlaying;

              // Store pending update for database sync (only synced on app quit/page exit)
              pendingDbUpdateRef.current = {
                last_watch_time: newLastWatchTime,
                watch_duration: Math.floor(watchDurationAccumulatorRef.current),
                video_duration: duration > 0 ? Math.floor(duration) : null,
              };
            } catch (error) {
              // Handle errors gracefully - skip this update cycle without breaking the interval
              const errorMessage =
                error instanceof Error ? error.message : String(error);

              // Skip silently for common expected errors
              if (
                errorMessage.includes("timeout") ||
                errorMessage.includes("getVideoInfo timeout") ||
                errorMessage.includes("WebView not ready") ||
                errorMessage.includes("VideoPlayer unmounted") ||
                errorMessage.includes("not ready")
              ) {
                // These are expected in some scenarios (player not ready, timeout, etc.)
                // Silently skip this update cycle - the next cycle will try again
                return;
              }

              // For unexpected errors, log them but don't break the interval
              console.warn(
                "Unexpected error in view tracking interval:",
                errorMessage
              );
            }
          }, 1000); // Track locally every second (no database writes)
        }
      } catch (error) {
        console.error("Error setting up view tracking:", error);
      }
    };

    setupViewTracking();

    // Cleanup function
    return () => {
      isMounted = false;

      // Clear intervals
      if (viewUpdateIntervalRef.current) {
        clearInterval(viewUpdateIntervalRef.current);
        viewUpdateIntervalRef.current = null;
      }

      syncViewsToDatabase();

      viewRecordIdRef.current = null;
    };
  }, [profile?.id, id, video]);

  useEffect(() => {
    navigation.setOptions({
      gestureEnabled: !isFullScreen,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullScreen]);

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1"
      style={{
        backgroundColor: !isFullScreen
          ? themeColors.background.primary
          : "black",
      }}
    >
      <VideoPlayerContext
        playerRef={playerRef as React.RefObject<VideoPlayerHandle>}
        miniQuiz={miniQuiz}
        aspectRatio={aspectRatio}
        setGoingFullScreen={setGoingFullScreen}
        GoingFullScreen={goingFullScreen}
        videoUrl={videoUrl}
        chapters={chapters}
        videos={videos}
        videoInfo={video}
        isFullScreen={isFullScreen}
        setIsFullScreen={setIsFullScreen}
      />
      {!goingFullScreen && !isFullScreen && (
        <View className="flex-1">
          <ScrollView className="flex-1">
            <View
              style={tabletContainerStyle}
              className={isTablet ? "mt-md" : ""}
            >
              <TouchableOpacity
                onPress={handleInfoSheetExpand}
                className={`flex-row-reverse items-center gap-sm m-sm bg-background-secondary border-[1px] border-gray-500 border-dashed rounded-lg ${isTablet ? "px-lg py-lg" : "px-sm py-sm"}`}
              >
                <CText
                  className={`text-right text-text-primary font-fsalbert-bold px-sm flex-1 ${isTablet ? "text-xl" : "text-lg"}`}
                >
                  {video?.title}
                </CText>
                <CText
                  className={`text-right text-text-primary font-fsalbert ${isTablet ? "text-base" : "text-sm"}`}
                >
                  التفاصيل
                </CText>
                <ChevronLeft
                  size={isTablet ? 28 : 24}
                  color={themeColors.text.primary}
                />
              </TouchableOpacity>

              <View
                className={`mb-sm mx-sm gap-sm flex-row-reverse items-center ${isTablet ? "gap-md" : ""}`}
              >
                <TouchableOpacity
                  className={`flex-row items-center gap-sm rounded-lg ${isTablet ? "pl-lg pr-lg py-md" : "pl-md pr-sm"} ${isBookmarked ? "bg-secondary border border-dotted" : "bg-background-secondary border-[1px] border-gray-500 border-dashed"}`}
                  onPress={handleBookmark}
                >
                  <CText
                    className={`${isTablet ? "text-lg" : "text-md"} font-fsalbert-bold ${isBookmarked ? "text-black" : "text-text-primary"}`}
                  >
                    حفظ
                  </CText>
                  {loading === "bookmark" ? (
                    <ActivityIndicator
                      size="small"
                      color={
                        isBookmarked
                          ? themeColors.text.dark
                          : themeColors.text.primary
                      }
                    />
                  ) : isBookmarked ? (
                    <BookmarkCheck
                      size={20}
                      color={
                        isBookmarked
                          ? themeColors.text.dark
                          : themeColors.text.primary
                      }
                    />
                  ) : (
                    <Bookmark size={20} color={themeColors.text.primary} />
                  )}
                </TouchableOpacity>
                {video?.downloadable && (
                  <TouchableOpacity
                    className={`flex-row items-center gap-sm rounded-lg ${isTablet ? "pr-lg pl-lg py-md" : "pr-sm pl-md"} bg-background-secondary border-[1px] border-gray-500 border-dashed`}
                    onPress={() => {
                      if (downloadingState === null) {
                        downloadVideosBottomSheetRef.current?.present();
                      } else {
                        handleDownloadButtonPress();
                      }
                    }}
                  >
                    <CText
                      className={`${isTablet ? "text-lg" : "text-md"} font-fsalbert-bold text-text-primary`}
                    >
                      {downloadButtonText}
                    </CText>
                    {downloadingState === null && (
                      <Download size={20} color={themeColors.text.primary} />
                    )}
                    {downloadingState === "downloaded" && (
                      <CheckCircleIcon size={20} color={themeColors.success} />
                    )}
                    {typeof downloadingState === "number" && (
                      <CircleProgress
                        size={20}
                        progress={downloadingState / 100}
                        stroke={themeColors.success}
                      />
                    )}
                    {downloadingState === "pending" && (
                      <ActivityIndicator
                        size="small"
                        color={themeColors.text.primary}
                      />
                    )}
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  className={`flex-row items-center gap-sm rounded-lg ${isTablet ? "pr-lg pl-lg py-md" : "pr-sm pl-md"} bg-background-secondary border-[1px] border-gray-500 border-dashed`}
                  onPress={handleNavigateToCourse}
                >
                  <CText
                    className={`${isTablet ? "text-lg" : "text-md"} font-fsalbert-bold text-text-primary`}
                  >
                    عرض الكورس
                  </CText>
                  <ExternalLink
                    size={isTablet ? 24 : 20}
                    color={themeColors.text.primary}
                  />
                </TouchableOpacity>
              </View>
              <View
                className={`flex-row-reverse items-center gap-sm mx-sm mb-sm ${isTablet ? "gap-md" : ""}`}
              >
                <ChartNoAxesCombined
                  size={isTablet ? 20 : 16}
                  color={themeColors.success}
                />
                <CText
                  className={`text-success text-right font-fsalbert-bold ${isTablet ? "text-lg" : "text-md"}`}
                >
                  {formattedViews} مشاهدة
                </CText>
              </View>
            </View>

            <View
              style={
                isTablet
                  ? {
                    width: Math.min(width - 32, 980),
                    alignSelf: "center",
                  }
                  : undefined
              }
              className={isTablet ? "mt-md" : ""}
            >
              <TouchableOpacity
                onPress={OpenComments}
                className={`bg-background-secondary border-[1px] border-gray-500 border-dashed items-end rounded-lg mx-sm ${isTablet ? "p-lg" : "p-sm"}`}
              >
                <View
                  className={`flex-row-reverse gap-sm pb-sm w-full ${isTablet ? "gap-md" : ""}`}
                >
                  <MessageCircle
                    size={isTablet ? 28 : 24}
                    color={themeColors.text.primary}
                  />
                  <CText
                    className={`text-text-primary ${isTablet ? "text-lg" : ""}`}
                  >
                    التعليقات
                  </CText>
                </View>
                <View
                  className={`flex-row-reverse gap-sm bg-background-tertiary items-center rounded-md ${isTablet ? "p-md gap-md" : "p-sm"}`}
                >
                  <View
                    className={`bg-secondary rounded-full overflow-hidden ${isTablet ? "w-14 h-14" : "w-12 h-12"}`}
                  >
                    <Image
                      source={profile?.avatar_url}
                      style={{ width: "100%", height: "100%" }}
                      cachePolicy="memory-disk"
                      contentFit="cover"
                    />
                  </View>

                  <CText
                    className={`text-text-primary flex-1 text-right font-fsalbert-bold ${isTablet ? "text-xl" : "text-lg"}`}
                  >
                    قم باضافة تعليق مناسب!
                  </CText>
                </View>
              </TouchableOpacity>
            </View>
            <View className="h-[1px] mt-md bg-background-secondary" />
            <ChaptersList
              chapters={chapters}
              videos={videos}
              videoUrls={videoUrls}
              viewedVideoIds={viewedVideoIds}
              mcqRows={mcqRows}
              currentVideoId={id}
              course={course}
              courseThumbnail={courseThumbnail}
              isTablet={isTablet}
              width={width}
              navigation={navigation}
              themeColors={themeColors}
            />
          </ScrollView>
          <BottomSheet
            onClose={() => commentsBottomSheetRef.current?.close()}
            ref={commentsBottomSheetRef}
            snapPoints={["100%"]}
            scrollable
          >
            <BottomSheetScrollView
              className="flex-1 overflow-visible"
              style={{ marginBottom: safeAreaInsets }}
            >
              <CText className="text-text-primary text-lg text-center font-fsalbert-bold">
                التعليقات
              </CText>
              {replyingTo && (
                <View className="flex-row-reverse items-center gap-sm">
                  <Reply size={24} color={getThemeColors().text.primary} />
                  <CText className="text-text-primary text-md text-center font-fsalbert-bold">
                    {replyingTo.display_name}
                  </CText>
                  <CText className="text-text-primary flex-1 text-md text-right font-fsalbert">
                    {replyingTo.comment}
                  </CText>
                  <TouchableOpacity onPress={() => setReplyingTo(null)}>
                    <XIcon size={24} color={getThemeColors().text.primary} />
                  </TouchableOpacity>
                </View>
              )}
              <Input
                rightIcon={
                  <Pen size={24} color={getThemeColors().text.primary} />
                }
                value={comment}
                placeholder="اكتب تعليقا مناسبا"
                onChange={(e) => setComment(e.nativeEvent.text)}
                maxLength={150}
                leftIcon={
                  addComentLoading ? (
                    <ActivityIndicator />
                  ) : (
                    <TouchableOpacity
                      onPress={AddComment}
                      className={`bg-primary-800 p-sm rounded-md ${comment.length === 0 ? "bg-primary-400" : ""}`}
                      disabled={comment.length === 0}
                    >
                      <Send size={20} color={getThemeColors().white} />
                    </TouchableOpacity>
                  )
                }
              />
              <CText className="text-right mx-md text-text-primary">
                {comment.length}/150
              </CText>
              <FlashList
                data={[
                  {
                    id: "current-time",
                    label: "ادخل الوقت الحالي!",
                    className: "bg-tertiary flex-row items-center gap-sm px-sm",
                    icon: Clock,
                    onPress: async () => {
                      const info = await playerRef.current?.getVideoInfo();
                      if (info?.currentTimeFormatted && comment.length < 45) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setComment(
                          (prev) =>
                            `${prev}${prev.length > 0 ? " " : ""}${info.currentTimeFormatted
                            }`
                        );
                      }
                    },
                  },
                  {
                    id: "comment-1",
                    label: "كانت المحاضرة ممتعة!",
                    className: "bg-quaternary px-sm",
                    onPress: () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setComment("كانت المحاضرة ممتعة!");
                    },
                  },
                  {
                    id: "comment-2",
                    label: "شرح ممتاز، شكراً لك",
                    className: "bg-quaternary px-sm",
                    onPress: () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setComment("شرح ممتاز، شكراً لك");
                    },
                  },
                  {
                    id: "comment-3",
                    label: "لدي سؤال بخصوص...",
                    className: "bg-quaternary px-sm",
                    onPress: () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setComment("لدي سؤال بخصوص...");
                    },
                  },
                  {
                    id: "comment-4",
                    label: "هل يوجد ملفات مرفقة؟",
                    className: "bg-quaternary px-sm",
                    onPress: () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
                      setComment("هل يوجد ملفات مرفقة؟");
                    },
                  },
                ]}
                renderItem={({ item }) => {
                  const IconComponent = item.icon;
                  return (
                    <TouchableOpacity
                      className={`${item.className} border-[1px] mx-xs border-gray-500 border-dashed rounded-full`}
                      onPress={item.onPress}
                    >
                      {IconComponent && (
                        <IconComponent
                          size={18}
                          color={getThemeColors().black}
                        />
                      )}
                      <CText className="text-black font-fsalbert-bold text-sm">
                        {item.label}
                      </CText>
                    </TouchableOpacity>
                  );
                }}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-md"
              />
              {loadingComments && (
                <View className="flex-1">
                  <ActivityIndicator />
                </View>
              )}
              {comments.length === 0 && !loadingComments && (
                <CText className="text-black text-center p-md bg-quaternary rounded-lg m-2xl border border-dashed">
                  كن اول من يعلق على هذا الفيديو!
                </CText>
              )}
              {!loadingComments && comments.length > 0 && (
                <FlashList
                  ItemSeparatorComponent={() => <View className="h-md" />}
                  data={comments}
                  renderItem={({ item: comment }) => (
                    <Comment
                      onDelete={() =>
                        setComments(comments.filter((c) => c.id !== comment.id))
                      }
                      onReply={onReply}
                      comment={comment}
                      onSeek={seek_to}
                    />
                  )}
                  keyExtractor={(comment) => String(comment.id)}
                  scrollEnabled={false}
                />
              )}
            </BottomSheetScrollView>
          </BottomSheet>
          {resource !== null && (
            <BottomSheet
              onClose={() => {
                infoBottomSheetRef.current?.close();
                setSelectedResource(null);
                setShowAiSimplified(false);
                setAiLoading(true);
                setShowAiText(false);
              }}
              ref={infoBottomSheetRef}
              snapPoints={["100%"]}
              scrollable={!selectedResource}
            >
              {!selectedResource && !showAiSimplified ? (
                <BottomSheetScrollView
                  className="flex-1 overflow-visible"
                  style={{ marginBottom: safeAreaInsets }}
                >
                  <Animated.View
                    entering={SlideInLeft.duration(300)}
                    exiting={SlideOutLeft.duration(300)}
                    style={
                      isTablet
                        ? {
                          width: Math.min(width - 32, 980),
                          alignSelf: "center",
                        }
                        : undefined
                    }
                    className={isTablet ? "px-md" : ""}
                  >
                    <CText
                      className={`text-text-primary text-right font-fsalbert-bold ${isTablet ? "text-2xl" : "text-xl"}`}
                    >
                      {video?.title}
                    </CText>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8 }}
                      className="mb-sm"
                    >
                      <TouchableOpacity
                        className={`flex-row items-center gap-sm rounded-lg pr-sm pl-md bg-background-secondary border-[1px] border-gray-500 border-dashed`}
                        onPress={() => {
                          if (video?.course) {
                            navigation.navigate("CoursePage", {
                              id: String(video.course),
                            });
                          } else {
                            navigation.goBack();
                          }
                        }}
                      >
                        <CText
                          className={`text-md font-fsalbert-bold text-text-primary`}
                        >
                          عرض الكورس
                        </CText>
                        <ExternalLink
                          size={20}
                          color={getThemeColors().text.primary}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        className={`flex-row items-center gap-sm rounded-lg pl-md pr-sm ${profile?.bookmark_videos?.includes(id) ? "bg-secondary border border-dotted" : "bg-background-secondary border-[1px] border-gray-500 border-dashed"}`}
                        onPress={handleBookmark}
                      >
                        <CText
                          className={`text-md font-fsalbert-bold ${profile?.bookmark_videos?.includes(id) ? "text-black" : "text-text-primary"}`}
                        >
                          حفظ
                        </CText>
                        {loading === "bookmark" ? (
                          <ActivityIndicator
                            size="small"
                            color={
                              profile?.bookmark_videos?.includes(id)
                                ? getThemeColors().text.dark
                                : getThemeColors().text.primary
                            }
                          />
                        ) : profile?.bookmark_videos?.includes(id) ? (
                          <BookmarkCheck
                            size={20}
                            color={
                              profile?.bookmark_videos?.includes(id)
                                ? getThemeColors().text.dark
                                : getThemeColors().text.primary
                            }
                          />
                        ) : (
                          <Bookmark
                            size={20}
                            color={
                              profile?.bookmark_videos?.includes(id)
                                ? getThemeColors().text.dark
                                : getThemeColors().text.primary
                            }
                          />
                        )}
                      </TouchableOpacity>
                      {video?.downloadable && (
                        <TouchableOpacity
                          className={`flex-row items-center gap-sm rounded-lg pr-sm pl-md bg-background-secondary border-[1px] border-gray-500 border-dashed`}
                          onPress={() => {
                            if (downloadingState === null) {
                              downloadVideosBottomSheetRef.current?.present();
                            } else {
                              handleDownloadButtonPress();
                            }
                          }}
                        >
                          <CText
                            className={`text-md font-fsalbert-bold text-text-primary`}
                          >
                            {downloadingState === "downloaded"
                              ? "حذف التنزيل"
                              : downloadingState === "pending"
                                ? "إلغاء"
                                : typeof downloadingState === "number"
                                  ? "إلغاء"
                                  : "تنزيل"}
                          </CText>
                          {downloadingState === null && (
                            <Download
                              size={20}
                              color={getThemeColors().text.primary}
                            />
                          )}
                          {downloadingState === "downloaded" && (
                            <CheckCircleIcon
                              size={20}
                              color={getThemeColors().success}
                            />
                          )}
                          {typeof downloadingState === "number" && (
                            <CircleProgress
                              size={20}
                              progress={downloadingState / 100}
                              stroke={getThemeColors().success}
                            />
                          )}
                          {downloadingState === "pending" && (
                            <ActivityIndicator
                              size="small"
                              color={getThemeColors().text.primary}
                            />
                          )}
                        </TouchableOpacity>
                      )}
                      {video?.ai_simplified !== null && (
                        <TouchableOpacity
                          className={`flex-row items-center gap-sm rounded-lg pr-sm pl-md bg-background-secondary border-[1px] border-gray-500 border-dashed`}
                          onPress={() => {
                            setShowAiSimplified(true);
                            setAiLoading(true);
                            setShowAiText(false);
                            // Random delay between 2-5 seconds
                            const delay = 2000 + Math.random() * 3000;
                            setTimeout(() => {
                              setAiLoading(false);
                              setShowAiText(true);
                            }, delay);
                          }}
                        >
                          <CText
                            className={`text-md font-fsalbert-bold text-primary-500`}
                          >
                            التلخيص بالذكاء الاصطناعي
                          </CText>
                          <Bot
                            size={20}
                            color={getThemeColors().primary[500]}
                          />
                        </TouchableOpacity>
                      )}
                    </ScrollView>
                    <View className="flex-row-reverse items-center gap-sm">
                      <ChartNoAxesCombined
                        size={16}
                        color={getThemeColors().success}
                      />
                      <CText className="text-success text-md text-right font-fsalbert-bold">
                        {Intl.NumberFormat("en", {
                          notation: "compact",
                          maximumFractionDigits: 1,
                        }).format(Number(video?.views ?? 0))}{" "}
                        مشاهدة
                      </CText>
                    </View>

                    <View className="flex-row items-center gap-sm">
                      <View className="h-[2px] bg-background-secondary flex-1" />
                      <CText className="text-text-muted text-sm text-right font-fsalbert">
                        الوصف
                      </CText>
                    </View>

                    <CText
                      className={`text-text-primary text-right font-fsalbert ${isTablet ? "text-xl" : "text-lg"}`}
                    >
                      {video?.description || "لا يوجد وصف لهذا الفيديو"}
                    </CText>

                    <CText
                      className={`text-text-primary text-right font-fsalbert ${isTablet ? "text-xl" : "text-lg"}`}
                    >
                      {video?.created_at
                        ? new Date(video.created_at).toLocaleDateString(
                          "ar-EG",
                          {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          }
                        )
                        : ""}
                    </CText>

                    {resource.length > 0 &&
                      resource.map((r) => (
                        <ResourceCard
                          key={r.id}
                          resource={r}
                          onPress={() => {
                            if (r.type === "pdf") {
                              Haptics.impactAsync(
                                Haptics.ImpactFeedbackStyle.Light
                              );
                              setSelectedResource(r);
                              return;
                            } else {
                              Linking.openURL(r.resource_url);
                            }
                          }}
                        />
                      ))
                    }
                  </Animated.View>
                </BottomSheetScrollView>
              ) : showAiSimplified ? (
                <BottomSheetScrollView
                  className="flex-1 overflow-visible"
                  style={{ marginBottom: safeAreaInsets }}
                >
                  <Animated.View
                    entering={SlideInLeft.duration(300)}
                    exiting={SlideOutLeft.duration(300)}
                    style={
                      isTablet
                        ? {
                          width: Math.min(width - 32, 980),
                          alignSelf: "center",
                        }
                        : undefined
                    }
                    className={isTablet ? "px-md" : ""}
                  >
                    <CText
                      className={`text-text-primary text-right font-fsalbert-bold mb-md ${isTablet ? "text-2xl" : "text-xl"}`}
                    >
                      ملخص الذكاء الاصطناعي
                    </CText>
                  </Animated.View>

                  {aiLoading ? (
                    <AILoadingIndicator />
                  ) : showAiText && video?.ai_simplified ? (
                    <AnimatedTextLines text={video.ai_simplified} />
                  ) : null}
                </BottomSheetScrollView>
              ) : (
                <Animated.View
                  className="flex-1"
                  style={{ marginBottom: safeAreaInsets }}
                  entering={SlideInRight.duration(300).springify()}
                  exiting={SlideOutRight.duration(300)}
                >
                  <View className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between">
                    <TouchableOpacity
                      onPress={() => setSelectedResource(null)}
                      className="bg-background-secondary backdrop-blur-sm p-sm rounded-full self-start"
                    >
                      <ChevronLeft
                        size={24}
                        color={getThemeColors().text.primary}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        navigation.navigate("PDFReader", {
                          resource_id: selectedResource?.id || "",
                        });
                      }}
                      className="bg-background-secondary backdrop-blur-sm p-sm rounded-full self-start flex-row-reverse items-center gap-sm"
                    >
                      <ExternalLink
                        size={24}
                        color={getThemeColors().text.primary}
                      />
                      <CText className="text-text-primary font-fsalbert-bold text-sm">
                        قارئ الملفات
                      </CText>
                    </TouchableOpacity>
                  </View>
                  <View
                    className="flex-1"
                    style={{
                      height:
                        Dimensions.get("window").height -
                        (safeAreaTop +
                          Dimensions.get("window").width * (9 / 16)),
                    }}
                  >
                    <PDFReaderComponent
                      pdfUrl={selectedResource?.resource_url || ""}
                    />
                  </View>
                </Animated.View>
              )}
            </BottomSheet>
          )}
          {video?.downloadable && (
            <BottomSheet
              onClose={() => {
                downloadVideosBottomSheetRef?.current?.close();
              }}
              ref={downloadVideosBottomSheetRef}
              modal={true}
              snapPoints={[]}
            >
              <View className="flex-1">
                <CText className="text-text-primary font-fsalbert-bold text-2xl text-center">
                  تحميل الفيديو
                </CText>
                <CText className="text-text-primary font-fsalbert text-center">
                  يمكنك تنزيل الفيديو بدقات مختلفة ومشاهدتها دون الاتصال
                  بالانترنت.
                </CText>
                <TallSelectList
                  items={[
                    { id: "720p", title: "720p" },
                    { id: "480p", title: "480p" },
                    { id: "360p", title: "360p" },
                  ]}
                  multiple={false}
                  defaultSelectedIds={[selectedDownloadQuality]}
                  onSelectionChange={(selectedIds) => {
                    if (selectedIds.length > 0) {
                      setSelectedDownloadQuality(selectedIds[0] as string);
                    }
                  }}
                />
                <TouchableOpacity
                  className="p-sm rounded-lg my-md flex-row items-center justify-center gap-sm"
                  style={{ backgroundColor: getThemeColors().primary[500] }}
                  onPress={() => {
                    handleDownloadButtonPress(selectedDownloadQuality);
                    downloadVideosBottomSheetRef.current?.close();
                  }}
                >
                  <Download size={24} color={getThemeColors().white} />
                  <CText
                    className="text-white font-fsalbert-bold text-xl"
                    style={{ color: getThemeColors().white }}
                  >
                    تحميل ({selectedDownloadQuality})
                  </CText>
                </TouchableOpacity>
              </View>
            </BottomSheet>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

export default WatchPage;
