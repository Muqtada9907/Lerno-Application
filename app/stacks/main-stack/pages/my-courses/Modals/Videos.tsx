import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import NetInfo from "@react-native-community/netinfo";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Bookmark, ChevronLeft, Play } from "lucide-react-native";
import { useEffect, useState } from "react";
import { FlatList, Modal, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MainStackParamList } from "../../..";

export default function Videos({
  visible,
  onRequestClose,
}: {
  visible: boolean;
  onRequestClose: () => void;
}) {
  const { profile } = useStore();
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [videos, setVideos] = useState<any[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected || false);
      console.log("isConnected", state.isConnected);
    });
    return () => unsubscribe();
  }, []);
  useEffect(() => {
    if (!visible || !profile?.bookmark_videos) {
      return;
    }

    const fetchVideos = async () => {
      // If offline, try to use cached video data from profile if available
      if (!isConnected) {
        console.log("[Videos] Offline - using cached bookmark IDs");
        // Clear videos to show empty state with message
        setVideos([]);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("videos")
          .select("*")
          .in("id", profile.bookmark_videos);

        if (error) {
          console.error("Error fetching videos:", error);
          // On error, still try to show cached data if available
          setVideos([]);
        } else {
          if (Array.isArray(data) && Array.isArray(profile?.bookmark_videos)) {
            setVideos(
              profile.bookmark_videos
                .map((id: any) => data.find((c: any) => c.id === id))
                .filter(Boolean)
            );
          } else {
            setVideos(data || []);
          }
        }
      } catch (error) {
        console.error("Unexpected error fetching videos:", error);
        setVideos([]);
      }
    };

    fetchVideos();
  }, [profile, visible, isConnected]);

  return (
    <Modal
      presentationStyle="pageSheet"
      visible={visible}
      animationType="slide"
      onRequestClose={onRequestClose}
    >
      <SafeAreaView className="flex-1 bg-background-primary">
        <FlatList
          data={[...videos]}
          ListHeaderComponent={() => (
            <View className="flex-row items-center gap-sm m-md">
              <Button
                title="عودة"
                color="transparent"
                leftIcon={<ChevronLeft color={getThemeColors().text.primary} />}
                onPress={onRequestClose}
                size="small"
                className="mr-auto"
              />
              <CText className="text-text-primary flex-1 text-right text-lg font-fsalbert-bold">
                الفيديوهات المحفوظة
              </CText>
              <Bookmark size={32} color={getThemeColors().text.primary} />
            </View>
          )}
          renderItem={({ item }: { item: any }) => (
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onRequestClose();
                navigation.navigate("WatchPage", { id: item.id });
              }}
              className="flex-row items-center gap-md p-md mx-md mb-md bg-background-secondary rounded-lg"
            >
              <ChevronLeft size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary text-lg flex-1 text-right">
                {item.title}
              </CText>
              <Play size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Empty
              message={
                !isConnected
                  ? "لا يمكن تحميل الفيديوهات في وضع عدم الاتصال"
                  : "لا يوجد فيديوهات محفوظة"
              }
            />
          }
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      </SafeAreaView>
    </Modal>
  );
}
