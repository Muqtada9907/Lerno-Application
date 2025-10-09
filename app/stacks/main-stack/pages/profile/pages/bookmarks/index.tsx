import Card from "@/components/Cards/CourseCard";
import TextInput from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { LinearGradient } from "expo-linear-gradient";
import { SearchIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

export default function Bookmarks() {
    const { profile } = useStore();
    const [search, setSearch] = useState("");
    const [courses, setCourses] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                setLoading(true);
                const { data, error } = await supabase.from("courses").select("*").in("id", profile?.bookmark_courses);
                if (error) {
                    console.error(error);
                } else {
                    setCourses(data);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        }
        fetchCourses();
    }, [profile]);

    const filteredCourses = (profile?.bookmark_courses || []).filter((course: any) =>
        typeof course === "string"
            ? course.includes(search)
            : (course?.title || "").toLowerCase().includes(search.toLowerCase())
    );

    return (
        <View className="flex-1 relative">
            <View className="absolute top-0 left-0 right-0 z-10 h-24">
                <LinearGradient
                    colors={[getThemeColors().background.primary, "transparent"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={{ height: "100%" }}
                />
            </View>
            <View className="mt-sm mx-sm z-10">
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="ابحث في الدورات..."
                    autoFocus={false}
                    clearButtonMode="while-editing"
                    returnKeyType="search"
                    leftIcon={<SearchIcon size={24} color={getThemeColors().text.primary} />}
                />
            </View>
            <ScrollView className="overflow-visible">
                <View className="">
                    {loading ? <ActivityIndicator size="large" color={getThemeColors().text.primary} /> : filteredCourses.length > 0 ? courses.filter((course: any) => filteredCourses.includes(course.id)).map((course: any) => (
                        <Card key={course.id} id={course.id} image={course.thumbnail} title={course.title} category={course.category} />
                    )) :
                        <Text className="text-text-primary text-lg">
                            لا توجد دورات محفوظة
                        </Text>
                    }
                </View>
            </ScrollView>
        </View>
    );
}
