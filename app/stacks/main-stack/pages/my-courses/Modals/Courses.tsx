import Button from "@/components/Button";
import Card from "@/components/Cards/CourseCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { Bookmark, ChevronLeft } from "lucide-react-native";
import { useEffect, useState } from "react";
import { FlatList, Modal, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Courses({
  visible,
  onRequestClose,
}: {
  visible: boolean;
  onRequestClose: () => void;
}) {
  const { profile } = useStore();
  const [courses, setCourses] = useState<any[]>([]);

  useEffect(() => {
    if (!visible || !profile?.bookmark_courses) {
      return;
    }

    const fetchCourses = async () => {
      try {
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .in("id", profile.bookmark_courses);

        if (error) {
          console.error("Error fetching courses:", error);
          // On error, still try to show cached data if available
          setCourses([]);
        } else {
          if (Array.isArray(data) && Array.isArray(profile?.bookmark_courses)) {
            setCourses(
              profile.bookmark_courses
                .map((id: any) => data.find((c: any) => c.id === id))
                .filter(Boolean)
            );
          } else {
            setCourses(data || []);
          }
        }
      } catch (error) {
        console.error("Unexpected error fetching courses:", error);
        setCourses([]);
      }
    };

    fetchCourses();
  }, [profile, visible]);

  return (
    <Modal
      presentationStyle="pageSheet"
      visible={visible}
      animationType="slide"
      onRequestClose={onRequestClose}
    >
      <SafeAreaView className="flex-1 bg-background-primary">
        <FlatList
          data={[...courses]}
          ListHeaderComponent={() => (
            <View className="flex-row items-center gap-sm m-md">
              <Button
                title="عودة"
                color="transparent"
                leftIcon={<ChevronLeft color={getThemeColors().text.primary} />}
                onPress={onRequestClose}
                size="small"
              />
              <CText className="text-text-primary flex-1 text-right text-lg font-fsalbert-bold">
                الكورسات المحفوظة
              </CText>
              <Bookmark size={32} color={getThemeColors().text.primary} />
            </View>
          )}
          renderItem={({ item }: { item: any }) => (
            <Card
              id={item.id}
              image={item.thumbnail}
              title={item.title}
              type={item.type}
              category={item.category}
              onPress={() => {
                onRequestClose();
              }}
            />
          )}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<Empty message={"لا يوجد دورات محفوظة"} />}
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      </SafeAreaView>
    </Modal>
  );
}
