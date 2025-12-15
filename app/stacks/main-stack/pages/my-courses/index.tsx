import { BookMarkIcon } from "@/assets/custom-icons";
import BottomSheet from "@/components/BottomSheet";
import SubscriptionCard from "@/components/Cards/SubscriptionCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import { getCopiedCourseCode } from "@/hooks/functions/GetCopiedCourseCode";
import { useKeyboardHeight } from "@/hooks/functions/GetKeyboardHight";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import * as Haptics from "expo-haptics";
import { BookOpen, ChevronLeftIcon, Plus, Video } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Courses from "./Modals/Courses";
import Videos from "./Modals/Videos";

export default function MyCourses() {
  const { profile, isTester } = useStore();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [coursesModalVisible, setCoursesModalVisible] = useState(false);
  const [videosModalVisible, setVideosModalVisible] = useState(false);
  const enterCodeSheetRef = useRef<BottomSheetModal>(null);
  const [code, setCode] = useState<string | null>(null);
  const [pastedCode, setPastedCode] = useState<boolean>(false);
  const keyboardHeight = useKeyboardHeight();
  const { notify } = useNotify()

  useEffect(() => {
    getCopiedCourseCode().then((code) => {
      setCode(code || null);
      if (!code) {
        setPastedCode(true);
      } else {
        setPastedCode(false);
      }
    });
  }, []);

  const handleEnterCode = () => {
    getCopiedCourseCode().then((code) => {
      setCode(code || null);
      if (!code) {
        setPastedCode(true);
      } else {
        setPastedCode(false);
      }
    });
    enterCodeSheetRef.current?.present();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleSubmitCode = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("subscriptions")
        .update({
          user_id: profile.id,
        })
        .select("*")
        .eq("subscription_id", code)
        .order("created_at", { ascending: false })
        .maybeSingle();

      if (error) {
        console.error(error);
      } else {
        console.log(code);
      }
      if (data) {
        setSubscriptions([
          ...subscriptions,
          data
        ])
        enterCodeSheetRef.current?.dismiss()
        notify({
          id: Date.now(),
          title: "تم الحصول على الكورس بنجاح",
          type: "success"
        })
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", profile?.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
      } else {
        setSubscriptions(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, [profile]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1">
      <View className="flex-row-reverse items-center gap-sm mx-md mt-lg mb-sm">
        <CText className="text-text-primary mx-md flex-1 text-2xl text-right font-fsalbert-bold">
          دوراتي
        </CText>
        <TouchableOpacity
          onPress={handleEnterCode}
          className="flex-row items-center gap-sm bg-secondary rounded-lg p-sm"
        >
          <Plus size={24} color="black" />
          <CText className="text-black text-md font-semibold">ادخل الكود</CText>
        </TouchableOpacity>
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSubscriptions();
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

        {!isTester && (
          <CText className="text-text-primary text-xl text-right mx-md">
            اشتراكاتي
          </CText>
        )}
        {loading && !isTester && (
          <View className="mx-md pb-2xl gap-md mt-md">
            {Array.from({ length: 3 }).map((_, index) => (
              <View key={index} className="gap-sm items-end">
                <View className="w-full aspect-video bg-gray-900 rounded-lg" />
                <View className="w-1/2 mx-md bg-gray-900 rounded-lg h-4" />
              </View>
            ))}
          </View>
        )}
        {!loading && subscriptions.length === 0 && !isTester && (
          <View className="items-center justify-center h-full">
            <Empty message="لا يوجد دورات مشترية" />
          </View>
        )}
        {!loading &&
          !isTester &&
          subscriptions.length !== 0 &&
          subscriptions.map((subscription) => (
            <SubscriptionCard key={subscription.id} subs={subscription} />
          ))}
      </ScrollView>
      <Courses
        visible={coursesModalVisible}
        onRequestClose={() => setCoursesModalVisible(false)}
      />
      <Videos
        visible={videosModalVisible}
        onRequestClose={() => setVideosModalVisible(false)}
      />
      <BottomSheet modal ref={enterCodeSheetRef} snapPoints={["50%"]}>
        <View className="items-center justify-center m-lg gap-lg">
          <CText className="text-text-primary text-lg" style={{ color: getThemeColors().text.primary }}>ادخل كود الكورس</CText>
          <Input
            placeholder="ادخل كود الكورس"
            value={code || ""}
            onChangeText={(text) => {
              setCode(text);
            }}
            className="border-[1px] border-gray-300 rounded-lg"
            rightIcon={
              <BookOpen size={24} color={getThemeColors().text.primary} />
            }
          />
          <View className="w-full" style={{ marginBottom: keyboardHeight }}>
            <TouchableOpacity
              className="w-full items-center justify-center rounded-lg p-sm bg-primary-500"
              onPress={handleSubmitCode}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <CText className="text-white">{pastedCode ? "تاكيد" : "تاكيد الكود الذي نسخته"}</CText>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
