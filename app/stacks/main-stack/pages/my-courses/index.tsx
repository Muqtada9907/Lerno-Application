import { BookMarkIcon } from "@/assets/custom-icons";
import SubscriptionCard from "@/components/Cards/SubscriptionCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { BookOpen, ChevronLeftIcon, Video } from "lucide-react-native";
import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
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

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", profile?.id);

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
      <CText className="text-text-primary text-2xl text-right mx-xl mt-lg mb-sm font-fsalbert-bold">
        دوراتي
      </CText>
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
      }>
        <View className="flex-row-reverse gap-sm m-md">
          <TouchableOpacity onPress={() => setCoursesModalVisible(true)} className="relative flex-1 gap-sm items-center justify-center bg-background-secondary border border-primary-500 rounded-lg p-lg">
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
          <TouchableOpacity onPress={() => setVideosModalVisible(true)} className="relative flex-1 gap-sm items-center justify-center bg-background-secondary border border-secondary rounded-lg p-lg">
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
        {!loading && !isTester &&
          subscriptions.length !== 0 &&
          subscriptions.map((subscription) => (
            <SubscriptionCard key={subscription.id} subs={subscription} />
          ))}
      </ScrollView>
      <Courses visible={coursesModalVisible} onRequestClose={() => setCoursesModalVisible(false)} />
      <Videos visible={videosModalVisible} onRequestClose={() => setVideosModalVisible(false)} />
    </SafeAreaView>
  );
}
