import Card from "@/components/Cards/CourseCard";
import Empty from "@/components/Empty";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { SearchIcon, SlidersHorizontal } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

export default function Search() {
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [filterOn, setFilterOn] = useState(true);
  const [filters, setFilters] = useState<{ type: string; category: string }>({
    type: "الكل",
    category: "الكل",
  });
  const types = ["الكل", "أكاديمي", "مهارات"];
  const [categories, setCategories] = useState<string[]>(["الكل"]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("courses")
          .select("category");
        if (error) {
          console.error(error);
        } else {
          setCategories([
            "الكل",
            ...Array.from(
              new Set(data.map((category: any) => category.category))
            ).filter((cat) => cat !== "الكل"),
          ]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const handleSearch = async (text: string) => {
    setSearch(text);
    try {
      setLoading(true);
      setFilterOn(false);

      let query = supabase.from("courses").select("*");

      // Filter by search text
      if (text && text.trim() !== "") {
        query = query.ilike("title", `%${search}%`);
      }

      // Filter by type if not "الكل"
      if (filters.type && filters.type !== "الكل") {
        query = query.eq("type", filters.type);
      }

      // Filter by category if not "الكل"
      if (filters.category && filters.category !== "الكل") {
        query = query.eq("category", filters.category);
      }

      const { data, error } = await query;

      if (error) {
        console.error(error);
      } else {
        setSearchResults(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <RNSafeAreaView>
      <Input
        placeholder="بحث..."
        rightIcon={
          <SlidersHorizontal
            size={20}
            color={
              filterOn
                ? getThemeColors().primary[800]
                : getThemeColors().text.primary
            }
            onPress={() => {
              setFilterOn(!filterOn);
            }}
          />
        }
        leftIcon={
          <SearchIcon
            onPress={(e) => {
              handleSearch(search);
            }}
            size={24}
            color={getThemeColors().text.primary}
          />
        }
        onSubmitEditing={(e) => handleSearch(e.nativeEvent.text)}
      />
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => handleSearch(search)} />
        }
      >
        {loading && (
          <View className="py-sm items-center">
            <ActivityIndicator
              size="small"
              color={getThemeColors().primary[500]}
            />
          </View>
        )}
        {filterOn ? (
          <View className="mx-sm">
            <Text className="text-text-primary text-right text-lg">
              حدد النوع
            </Text>
            <View className="flex-row-reverse gap-sm my-sm">
              {types.map((type) => (
                <Pressable
                  key={type}
                  className={`rounded-lg p-4 ${filters.type === type ? "bg-secondary" : "bg-background-secondary"}`}
                  onPress={() => setFilters({ ...filters, type: type })}
                >
                  <Text
                    className={
                      filters.type === type
                        ? "text-text-dark"
                        : "text-text-primary"
                    }
                  >
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text className="text-text-primary text-right text-lg">
              حدد الفئة
            </Text>
            <View className="flex-row-reverse flex-wrap gap-sm my-sm justify-start">
              {categories.map((category) => (
                <Pressable
                  key={category}
                  className={`rounded-lg p-4 ${filters.category === category ? "bg-secondary" : "bg-background-secondary"}`}
                  onPress={() => setFilters({ ...filters, category: category })}
                >
                  <Text
                    className={
                      filters.category === category
                        ? "text-text-dark"
                        : "text-text-primary"
                    }
                  >
                    {category}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : searchResults.length > 0 ? (
          <View>
            <Text className="text-text-primary text-right text-lg">
              النتائج البحث عن &quot;{search}&quot;
            </Text>
            {searchResults.map((item: any) => (
              <Card
                key={item.id}
                id={item.id}
                image={item.thumbnail}
                title={item.title}
                category={item.category}
                guest
              />
            ))}
          </View>
        ) : (
          <Empty message="لا يوجد نتائج" />
        )}
      </ScrollView>
    </RNSafeAreaView>
  );
}
