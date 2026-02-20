import { BookMarkIcon } from "@/assets/custom-icons";
import BottomSheet from "@/components/BottomSheet";
import Card from "@/components/Cards/CourseCard";
import SubscriptionCard from "@/components/Cards/SubscriptionCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import { useKeyboardHeight } from "@/hooks/functions/GetKeyboardHight";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import NetInfo from "@react-native-community/netinfo";
import * as Haptics from "expo-haptics";
import { BookOpen, ChevronLeftIcon, Plus, Video } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Courses from "./Modals/Courses";
import Videos from "./Modals/Videos";

// Helper function to check if error is network-related
const isNetworkError = (error: any): boolean => {
  if (!error) return false;
  const errorMessage = error.message || error.toString() || "";
  return (
    errorMessage.includes("network") ||
    errorMessage.includes("fetch") ||
    errorMessage.includes("timeout") ||
    errorMessage.includes("ECONNREFUSED") ||
    errorMessage.includes("ENOTFOUND") ||
    error.code === "PGRST301" // Supabase network error code
  );
};

export default function MyCourses() {
  const { profile } = useStore();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [coursesModalVisible, setCoursesModalVisible] = useState(false);
  const [videosModalVisible, setVideosModalVisible] = useState(false);
  const enterCodeSheetRef = useRef<BottomSheetModal>(null);
  const [code, setCode] = useState<string | null>(null);
  const [previewCourses, setPreviewCourses] = useState<any[]>([]);
  const [searchingCode, setSearchingCode] = useState(false);
  const keyboardHeight = useKeyboardHeight();
  const { notify } = useNotify();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected || false);
      console.log("isConnected", state.isConnected);
    });
    return () => unsubscribe();
  }, []);
  const handleEnterCode = () => {
    enterCodeSheetRef.current?.present();
    setPreviewCourses([]);
    setCode(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const searchCode = async (codeToSearch: string) => {
    // Input validation
    const trimmedCode = codeToSearch?.trim();
    if (!trimmedCode) {
      return { success: false, error: "يرجى إدخال كود صحيح", courses: [] };
    }

    if (!profile?.id) {
      return { success: false, error: "يجب تسجيل الدخول أولاً", courses: [] };
    }

    // Check connectivity before making network request
    if (!isConnected) {
      return {
        success: false,
        error:
          "لا يمكن البحث عن الكود في وضع عدم الاتصال. يرجى التحقق من الاتصال بالإنترنت",
        courses: [],
      };
    }

    try {
      setSearchingCode(true);

      // First, check if the code matches a single subscription_id
      const { data: singleSubscription, error: singleError } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("subscription_id", trimmedCode)
        .is("user_id", null) // Only unclaimed subscriptions
        .maybeSingle();

      if (singleError) {
        console.error("Error checking single subscription:", singleError);
        // Don't return error here, continue to check group code
      }

      // If found a single subscription, fetch its course
      if (singleSubscription) {
        if (!singleSubscription.course_id) {
          return {
            success: false,
            error: "الكود غير صالح - لا يوجد كورس مرتبط",
            courses: [],
          };
        }

        const { data: course, error: courseError } = await supabase
          .from("courses")
          .select("*")
          .eq("id", singleSubscription.course_id)
          .single();

        if (courseError) {
          console.error("Error fetching course:", courseError);
          return {
            success: false,
            error:
              courseError.code === "PGRST116"
                ? "الكورس غير موجود"
                : "خطأ في جلب بيانات الكورس",
            courses: [],
          };
        }

        if (!course) {
          return {
            success: false,
            error: "الكورس المرتبط بهذا الكود غير موجود",
            courses: [],
          };
        }

        return {
          success: true,
          type: "single",
          subscriptions: [singleSubscription],
          courses: [course],
        };
      }

      // If no single subscription found, check for group_code
      const { data: groupSubscriptions, error: groupError } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("group_code", trimmedCode)
        .is("user_id", null); // Only unclaimed subscriptions

      if (groupError) {
        console.error("Error checking group code:", groupError);
        return {
          success: false,
          error:
            groupError.code === "PGRST301"
              ? "خطأ في الاتصال بالخادم"
              : "حدث خطأ أثناء البحث عن الكود",
          courses: [],
        };
      }

      // If found group subscriptions, fetch all their courses
      if (groupSubscriptions && groupSubscriptions.length > 0) {
        const courseIds = groupSubscriptions
          .map((sub: any) => sub.course_id)
          .filter((id: any) => id != null); // Filter out null/undefined course_ids

        if (courseIds.length === 0) {
          return {
            success: false,
            error: "لا توجد كورسات مرتبطة بهذا الكود",
            courses: [],
          };
        }

        const uniqueCourseIds = [...new Set(courseIds)];

        const { data: courses, error: coursesError } = await supabase
          .from("courses")
          .select("*")
          .in("id", uniqueCourseIds);

        if (coursesError) {
          console.error("Error fetching courses:", coursesError);
          return {
            success: false,
            error: "خطأ في جلب بيانات الكورسات",
            courses: [],
          };
        }

        if (!courses || courses.length === 0) {
          return {
            success: false,
            error: "لم يتم العثور على الكورسات المرتبطة",
            courses: [],
          };
        }

        return {
          success: true,
          type: "group",
          subscriptions: groupSubscriptions,
          courses: courses,
        };
      }

      // No subscription or group found
      return {
        success: false,
        error: "الكود غير صحيح أو تم استخدامه مسبقاً",
        courses: [],
      };
    } catch (error) {
      console.error("Unexpected error in searchCode:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "حدث خطأ غير متوقع أثناء البحث";

      // Check for network errors
      if (isNetworkError(error)) {
        return {
          success: false,
          error:
            "مشكلة في الاتصال بالإنترنت. يرجى التحقق من الاتصال والمحاولة مرة أخرى",
          courses: [],
        };
      }

      return {
        success: false,
        error: errorMessage,
        courses: [],
      };
    } finally {
      setSearchingCode(false);
    }
  };

  const searchAndClaimCode = async (codeToSearch: string) => {
    // Input validation
    const trimmedCode = codeToSearch?.trim();
    if (!trimmedCode) {
      return { success: false, error: "يرجى إدخال كود صحيح" };
    }

    if (!profile?.id) {
      return { success: false, error: "يجب تسجيل الدخول أولاً" };
    }

    // Check connectivity before making network request
    if (!isConnected) {
      return {
        success: false,
        error:
          "لا يمكن الحصول على الكورس في وضع عدم الاتصال. يرجى التحقق من الاتصال بالإنترنت",
      };
    }

    try {
      // First, check if the code matches a single subscription_id
      const { data: singleSubscription, error: singleError } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("subscription_id", trimmedCode)
        .is("user_id", null) // Only unclaimed subscriptions
        .maybeSingle();

      if (singleError && singleError.code !== "PGRST116") {
        // PGRST116 is "not found" which is expected, other errors are real issues
        console.error("Error checking single subscription:", singleError);
        return {
          success: false,
          error:
            singleError.code === "PGRST301"
              ? "خطأ في الاتصال بالخادم"
              : "حدث خطأ أثناء التحقق من الكود",
        };
      }

      // If found a single subscription, claim it
      if (singleSubscription) {
        // Double-check it's still unclaimed (race condition protection)
        if (singleSubscription.user_id) {
          return {
            success: false,
            error: "تم استخدام هذا الكود مسبقاً",
          };
        }

        const { data: claimedSubscription, error: updateError } = await supabase
          .from("subscriptions")
          .update({
            user_id: profile.id,
          })
          .eq("id", singleSubscription.id)
          .is("user_id", null) // Ensure it's still unclaimed
          .select("*")
          .single();

        if (updateError) {
          console.error("Error claiming single subscription:", updateError);

          // Check if it was already claimed by another user
          if (updateError.code === "PGRST116") {
            return {
              success: false,
              error: "تم استخدام هذا الكود من قبل مستخدم آخر",
            };
          }

          return {
            success: false,
            error:
              updateError.code === "PGRST301"
                ? "خطأ في الاتصال بالخادم"
                : "فشل في الحصول على الكورس. يرجى المحاولة مرة أخرى",
          };
        }

        if (!claimedSubscription) {
          return {
            success: false,
            error: "فشل في الحصول على الكورس",
          };
        }

        return {
          success: true,
          type: "single",
          data: claimedSubscription,
        };
      }

      // If no single subscription found, check for group_code
      const { data: groupSubscriptions, error: groupError } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("group_code", trimmedCode)
        .is("user_id", null); // Only unclaimed subscriptions

      if (groupError) {
        console.error("Error checking group code:", groupError);
        return {
          success: false,
          error:
            groupError.code === "PGRST301"
              ? "خطأ في الاتصال بالخادم"
              : "حدث خطأ أثناء التحقق من الكود",
        };
      }

      // If found group subscriptions, claim all of them
      if (groupSubscriptions && groupSubscriptions.length > 0) {
        const subscriptionIds = groupSubscriptions
          .filter((sub: any) => !sub.user_id) // Double-check unclaimed
          .map((sub: any) => sub.id);

        if (subscriptionIds.length === 0) {
          return {
            success: false,
            error: "تم استخدام جميع الكورسات في هذه المجموعة",
          };
        }

        const { data: claimedSubscriptions, error: updateError } =
          await supabase
            .from("subscriptions")
            .update({
              user_id: profile.id,
              group_code: null, // Clear the group_code
            })
            .in("id", subscriptionIds)
            .is("user_id", null) // Ensure they're still unclaimed
            .select("*");

        if (updateError) {
          console.error("Error claiming group subscriptions:", updateError);
          return {
            success: false,
            error:
              updateError.code === "PGRST301"
                ? "خطأ في الاتصال بالخادم"
                : "فشل في الحصول على الكورسات. يرجى المحاولة مرة أخرى",
          };
        }

        if (!claimedSubscriptions || claimedSubscriptions.length === 0) {
          return {
            success: false,
            error: "تم استخدام الكورسات من قبل مستخدم آخر",
          };
        }

        return {
          success: true,
          type: "group",
          data: claimedSubscriptions,
        };
      }

      // No subscription or group found
      return {
        success: false,
        error: "الكود غير صحيح أو تم استخدامه مسبقاً",
      };
    } catch (error) {
      console.error("Unexpected error in searchAndClaimCode:", error);

      // Check for network errors
      if (isNetworkError(error)) {
        return {
          success: false,
          error:
            "مشكلة في الاتصال بالإنترنت. يرجى التحقق من الاتصال والمحاولة مرة أخرى",
        };
      }

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "حدث خطأ غير متوقع أثناء الحصول على الكورس",
      };
    }
  };

  const handleSearchCode = async () => {
    const trimmedCode = code?.trim();

    if (!trimmedCode) {
      notify({
        id: Date.now(),
        title: "يرجى إدخال الكود",
        type: "error",
      });
      return;
    }

    if (trimmedCode.length < 3) {
      notify({
        id: Date.now(),
        title: "الكود قصير جداً",
        desc: "يرجى إدخال كود صحيح",
        type: "error",
      });
      return;
    }

    try {
      const result = await searchCode(trimmedCode);

      if (result.success && result.courses && result.courses.length > 0) {
        setPreviewCourses(result.courses);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setPreviewCourses([]);
        notify({
          id: Date.now(),
          title: result.error || "الكود غير صحيح",
          type: "error",
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("Error in handleSearchCode:", error);
      setPreviewCourses([]);
      notify({
        id: Date.now(),
        title: "حدث خطأ أثناء البحث",
        desc: "يرجى المحاولة مرة أخرى",
        type: "error",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleSubmitCode = async () => {
    const trimmedCode = code?.trim();

    if (!trimmedCode) {
      notify({
        id: Date.now(),
        title: "يرجى إدخال الكود",
        type: "error",
      });
      return;
    }

    // If no preview courses, search first
    if (previewCourses.length === 0) {
      await handleSearchCode();
      return;
    }

    // Validate that we still have preview courses
    if (previewCourses.length === 0) {
      notify({
        id: Date.now(),
        title: "لا توجد كورسات متاحة",
        desc: "يرجى البحث عن الكود مرة أخرى",
        type: "error",
      });
      return;
    }

    try {
      setLoading(true);
      const result = await searchAndClaimCode(trimmedCode);

      if (result.success) {
        if (result.type === "single" && result.data) {
          // Single subscription claimed
          setSubscriptions((prev) => [...prev, result.data]);
          notify({
            id: Date.now(),
            title: "تم الحصول على الكورس بنجاح",
            type: "success",
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (
          result.type === "group" &&
          result.data &&
          result.data.length > 0
        ) {
          // Group subscriptions claimed
          setSubscriptions((prev) => [...prev, ...result.data]);
          notify({
            id: Date.now(),
            title: `تم الحصول على ${result.data.length} كورس بنجاح`,
            type: "success",
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          // Success but no data returned (shouldn't happen, but handle gracefully)
          notify({
            id: Date.now(),
            title: "تمت العملية بنجاح",
            desc: "لكن لم يتم العثور على بيانات الكورسات",
            type: "warning",
          });
        }

        // Refresh subscriptions to ensure consistency
        await fetchSubscriptions();

        enterCodeSheetRef.current?.dismiss();
        setCode(null);
        setPreviewCourses([]);
      } else {
        // Show error notification with specific error message
        notify({
          id: Date.now(),
          title: result.error || "فشل في الحصول على الكورس",
          type: "error",
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("Error in handleSubmitCode:", error);

      let errorMessage = "حدث خطأ غير متوقع";
      if (error instanceof Error) {
        if (isNetworkError(error)) {
          errorMessage =
            "مشكلة في الاتصال بالإنترنت. يرجى التحقق من الاتصال والمحاولة مرة أخرى";
        } else {
          errorMessage = error.message;
        }
      }

      notify({
        id: Date.now(),
        title: errorMessage,
        desc: "يرجى المحاولة مرة أخرى",
        type: "error",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscriptions = useCallback(async () => {
    if (!profile?.id) {
      console.warn("Cannot fetch subscriptions: profile ID is missing");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    // If offline, don't attempt to fetch - keep existing subscriptions
    if (!isConnected) {
      console.log("[MyCourses] Offline - keeping cached subscriptions");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching subscriptions:", error);

        // Only show error notification if not refreshing (to avoid spam)
        if (!refreshing) {
          const errorMessage = isNetworkError(error)
            ? "مشكلة في الاتصال بالإنترنت. يرجى التحقق من الاتصال والمحاولة مرة أخرى"
            : error.message || "حدث خطأ أثناء تحميل البيانات";

          notify({
            id: Date.now(),
            title: "فشل في تحميل الاشتراكات",
            desc: errorMessage,
            type: "error",
          });
        }

        // Keep existing subscriptions on error instead of clearing
        return;
      }

      setSubscriptions(data || []);
    } catch (error) {
      console.error("Unexpected error fetching subscriptions:", error);

      if (!refreshing) {
        notify({
          id: Date.now(),
          title: "حدث خطأ غير متوقع",
          desc:
            error instanceof Error ? error.message : "فشل في تحميل الاشتراكات",
          type: "error",
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id, refreshing, notify, isConnected]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions, isConnected]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1">
      <View className="flex-row-reverse items-center gap-sm mx-md mt-lg mb-sm">
        <CText className="text-text-primary mx-md flex-1 text-2xl text-right font-fsalbert-bold">
          دوراتي
        </CText>
        {!profile.is_tester && (
          <TouchableOpacity
            onPress={handleEnterCode}
            className="flex-row items-center gap-sm bg-secondary rounded-lg p-sm"
          >
            <Plus size={24} color="black" />
            <CText className="text-black text-md font-semibold">ادخل الكود</CText>
          </TouchableOpacity>
        )}
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              try {
                setRefreshing(true);
                await fetchSubscriptions();
              } catch (error) {
                console.error("Error during refresh:", error);
                // fetchSubscriptions already handles error notifications
              }
            }}
            tintColor={getThemeColors().primary[500]}
            colors={[getThemeColors().primary[500]]}
          />
        }
      >
        <View className="flex-row-reverse gap-sm m-md">
          <TouchableOpacity
            onPress={() => setCoursesModalVisible(true)}
            className="relative flex-1 gap-sm items-center justify-center bg-background-secondary border border-primary-500 rounded-lg p-lg"
          >
            <View className="absolute top-0 left-md">
              <BookMarkIcon
                filled={true}
                color={getThemeColors().primary[500]}
              />
            </View>
            <BookOpen size={32} color={getThemeColors().text.primary} />
            <View className="flex-row-reverse gap-sm items-center">
              <CText className="text-text-primary text-md font-semibold">
                الكورسات المحفوظة
              </CText>
              <ChevronLeftIcon
                size={24}
                color={getThemeColors().text.primary}
              />
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setVideosModalVisible(true)}
            className="relative flex-1 gap-sm items-center justify-center bg-background-secondary border border-secondary rounded-lg p-lg"
          >
            <View className="absolute top-0 left-md">
              <BookMarkIcon filled={true} color={getThemeColors().secondary} />
            </View>
            <Video size={32} color={getThemeColors().text.primary} />
            <View className="flex-row-reverse gap-sm items-center">
              <CText className="text-text-primary text-md font-semibold">
                الفيديوهات المحفوظة
              </CText>
              <ChevronLeftIcon
                size={24}
                color={getThemeColors().text.primary}
              />
            </View>
          </TouchableOpacity>
        </View>

        {!profile?.is_tester && (
          <CText className="text-text-primary text-xl text-right mx-md">
            اشتراكاتي
          </CText>
        )}
        {loading && !profile?.is_tester && (
          <View className="mx-md pb-2xl gap-md mt-md">
            {Array.from({ length: 3 }).map((_, index) => (
              <View key={index} className="gap-sm items-end">
                <View className="w-full aspect-video bg-gray-900 rounded-lg" />
                <View className="w-1/2 mx-md bg-gray-900 rounded-lg h-4" />
              </View>
            ))}
          </View>
        )}
        {!loading && subscriptions.length === 0 && !profile?.is_tester && (
          <View className="items-center justify-center h-full">
            <Empty message="لا يوجد دورات مشترية" />
          </View>
        )}
        {!loading && !profile?.is_tester && subscriptions.length !== 0 && (
          <View className="mt-sm">
            <View
              className={isTablet ? "flex-row flex-wrap justify-between" : ""}
              style={{ gap: isTablet ? 0 : 16 }}
            >
              {subscriptions.map((subscription) => (
                <View
                  key={subscription.id}
                  style={
                    isTablet
                      ? { width: "48%", marginBottom: 16 }
                      : { width: "100%" }
                  }
                >
                  <SubscriptionCard subs={subscription} className="m-0" />
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      <Courses
        visible={coursesModalVisible}
        onRequestClose={() => setCoursesModalVisible(false)}
      />
      <Videos
        visible={videosModalVisible}
        onRequestClose={() => setVideosModalVisible(false)}
      />
      <BottomSheet
        modal
        ref={enterCodeSheetRef}
        snapPoints={["80%"]}
      >
        <View className="flex-1 m-lg gap-lg">
          <CText
            className="text-text-primary text-lg text-center"
            style={{ color: getThemeColors().text.primary }}
          >
            ادخل كود الكورس
          </CText>
          <View className="flex-row gap-sm">
            <Input
              placeholder="ادخل كود الكورس"
              value={code || ""}
              onChangeText={(text) => {
                setCode(text);
                setPreviewCourses([]);
              }}
              className="flex-1 border-[1px] border-dashed border-gray-300 rounded-lg"
              style={{ color: getThemeColors().text.primary }}
              rightIcon={
                <BookOpen size={24} color={getThemeColors().text.primary} />
              }
            />
          </View>

          {previewCourses.length > 0 && (
            <View className="flex-1">
              <CText className="text-text-primary text-md mb-sm text-right">
                الكورسات المتاحة ({previewCourses.length})
              </CText>
              <ScrollView
                keyboardDismissMode="on-drag"
                className="flex-1 max-h-[50vh]"
                showsVerticalScrollIndicator={false}
              >
                {previewCourses.map((course) => (
                  <Card
                    key={course.id}
                    id={course.id}
                    image={course.thumbnail}
                    title={course.title}
                    category={course.category}
                    type={course.type}
                    disabled={true}
                    withMargin={false}
                    className="m-0"
                  />
                ))}
              </ScrollView>
            </View>
          )}

          <View className="w-full" style={{ marginBottom: keyboardHeight }}>
            <TouchableOpacity
              className="w-full items-center justify-center rounded-lg p-sm bg-primary-500"
              onPress={
                previewCourses.length > 0 ? handleSubmitCode : handleSearchCode
              }
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <CText className="text-white">
                  {previewCourses.length > 0
                    ? "تأكيد الحصول على الكورسات"
                    : "تأكيد"}
                </CText>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
