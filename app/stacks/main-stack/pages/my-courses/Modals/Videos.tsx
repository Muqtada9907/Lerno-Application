import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Bookmark, ChevronDown, ChevronLeft, ChevronUp, Play } from "lucide-react-native";
import { useEffect, useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";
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
  const [order, setOrder] = useState<"الاحدث" | "الاقدم">("الاحدث");

  useEffect(() => {
    const fetchVideos = async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .in("id", profile?.bookmark_videos);

      if (error) {
        console.error(error);
      } else {
        if (Array.isArray(data) && Array.isArray(profile?.bookmark_videos)) {
          const ordered = profile.bookmark_videos
            .map((id: any) => data.find((c: any) => c.id === id))
            .filter(Boolean);
          setVideos(ordered);
        } else {
          setVideos(data);
        }
      }
    };
    fetchVideos();
  }, [profile, order]);

  return (
    <Modal
      presentationStyle="pageSheet"
      visible={visible}
      animationType="slide"
      onRequestClose={onRequestClose}
    >
      <FlatList
        data={[...videos].sort((a, b) =>
          order === "الاحدث"
            ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            : new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )}
        ListHeaderComponent={() => (
          <View className="flex-row items-center justify-center gap-sm m-md">
            <Pressable
              className="flex-row items-center gap-sm bg-background-secondary rounded-lg p-sm"
              onPress={() => setOrder(order === "الاحدث" ? "الاقدم" : "الاحدث")}
            >
              {order === "الاحدث" ? (
                <ChevronUp size={24} color={getThemeColors().text.primary} />
              ) : (
                <ChevronDown size={24} color={getThemeColors().text.primary} />
              )}
              <Text className="text-text-primary text-sm font-bold">
                {order}
              </Text>
            </Pressable>
            <Text className="text-text-primary text-lg font-bold">
              الفيديوهات المحفوظة
            </Text>
            <Bookmark size={32} color={getThemeColors().text.primary} />
          </View>
        )}
        renderItem={({ item }: { item: any }) => (
          <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onRequestClose();
            navigation.navigate("WatchPage", { id: item.id });
          }}
          className="flex-row items-center gap-md p-md mx-md mb-md bg-background-secondary rounded-lg">
            <ChevronLeft size={24} color={getThemeColors().text.primary} />
            <Text className="text-text-primary text-lg flex-1 text-right">{item.title}</Text>
            <Play size={24} color={getThemeColors().text.primary} />
          </Pressable>
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </Modal>
  );
}
