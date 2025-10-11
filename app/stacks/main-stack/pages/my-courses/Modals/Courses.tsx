import Card from "@/components/Cards/CourseCard";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { Bookmark, ChevronDown, ChevronUp } from "lucide-react-native";
import { useEffect, useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";

export default function Courses({
  visible,
  onRequestClose,
}: {
  visible: boolean;
  onRequestClose: () => void;
}) {
  const { profile } = useStore();
  const [courses, setCourses] = useState<any[]>([]);
  const [order, setOrder] = useState<"الاحدث" | "الاقدم">("الاحدث");

  useEffect(() => {
    const fetchCourses = async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .in("id", profile?.bookmark_courses);

      if (error) {
        console.error(error);
      } else {
        if (Array.isArray(data) && Array.isArray(profile?.bookmark_courses)) {
          const ordered = profile.bookmark_courses
            .map((id: any) => data.find((c: any) => c.id === id))
            .filter(Boolean);
          setCourses(ordered);
        } else {
          setCourses(data);
        }
      }
    };
    fetchCourses();
  }, [profile, order]);

  return (
    <Modal
      presentationStyle="pageSheet"
      visible={visible}
      animationType="slide"
      onRequestClose={onRequestClose}
    >
      <FlatList
        data={[...courses].sort((a, b) =>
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
              الكورسات المحفوظة
            </Text>
            <Bookmark size={32} color={getThemeColors().text.primary} />
          </View>
        )}
        renderItem={({ item }: { item: any }) => (
          <Card
            id={item.id}
            image={item.thumbnail}
            title={item.title}
            category={item.category}
            onPress={() => {
              onRequestClose();
            }}
          />
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </Modal>
  );
}
