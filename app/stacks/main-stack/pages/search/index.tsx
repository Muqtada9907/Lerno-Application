import Card from "@/components/Cards/CourseCard";
import Empty from "@/components/Empty";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { Book, Brain, SearchIcon } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Search() {
  const [search, setSearch] = useState("");
  const [searchType, setSearchType] = useState("الكل");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    try {
      if (search === "") {
        setSearchResults([]);
        return;
      }
      if (searchType === "الكل") {
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .ilike("title", `%${search}%`);
        if (error) throw error;
        setSearchResults(data);
      } else if (searchType === "المهارات") {
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .ilike("title", `%${search}%`)
          .eq("type", "مهارات");
        if (error) throw error;
        setSearchResults(data);
      } else if (searchType === "آكاديمي") {
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .ilike("title", `%${search}%`)
          .eq("type", "آكاديمي");
        if (error) throw error;
        setSearchResults(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView edges={["top"]} className="flex-1">
        <Text className="text-text-primary text-2xl text-right mx-xl mt-lg mb-sm font-bold">
          البحث
        </Text>
        <View className="mx-md">
          <Input
            placeholder="ابحث عن الكورس..."
            rightIcon={
              <SearchIcon size={24} color={getThemeColors().text.primary} />
            }
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
          />
        </View>
        <View className="flex-row-reverse gap-sm m-md">
          <Pressable
            onPress={() => setSearchType("الكل")}
            className={`bg-background-secondary flex-1 rounded-lg p-md items-center justify-center
          ${searchType === "الكل" ? "bg-secondary" : "bg-background-secondary"}`}
          >
            <Text className="text-text-primary text-center text-lg">الكل</Text>
          </Pressable>
          <Pressable
            onPress={() => setSearchType("المهارات")}
            className={`bg-background-secondary flex-1 rounded-lg p-md items-center justify-center gap-sm
          ${searchType === "المهارات" ? "bg-secondary" : "bg-background-secondary"}`}
          >
            <Brain size={24} color={getThemeColors().text.primary} />
            <Text className="text-text-primary text-center text-lg">
              المهارات
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSearchType("آكاديمي")}
            className={`bg-background-secondary flex-1 rounded-lg p-md items-center justify-center gap-sm
          ${searchType === "آكاديمي" ? "bg-secondary" : "bg-background-secondary"}`}
          >
            <Book size={24} color={getThemeColors().text.primary} />
            <Text className="text-text-primary text-center text-lg">
              آكاديمي
            </Text>
          </Pressable>
        </View>
        {loading ? (
          <ActivityIndicator
            size="large"
            color={getThemeColors().primary[500]}
          />
        ) : (
          searchResults.length > 0 && (
            <ScrollView keyboardDismissMode="on-drag">
              {searchResults.map((result) => (
                <Card
                  key={result.id}
                  id={result.id}
                  image={result.thumbnail}
                  title={result.title}
                  category={result.category}
                />
              ))}
            </ScrollView>
          )
        )}
        {searchResults.length === 0 && (
          <View className="flex-1 items-center justify-center">
            <Empty message="لا يوجد نتائج" />
          </View>
        )}
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
