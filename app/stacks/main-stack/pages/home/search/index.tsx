import Button from "@/components/Button";
import Card from "@/components/Cards/CourseCard";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import Input from "@/components/TextInput";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { Book, Brain, ChevronLeft, SearchIcon } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Keyboard,
    ScrollView,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Search() {
  const navigation = useNavigation();
  const [search, setSearch] = useState("");
  const [searchType, setSearchType] = useState("الكل");
  const [allResults, setAllResults] = useState<any[]>([]); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isTyping, setIsTyping] = useState(false); 

  
  const performSearch = async (searchTerm: string) => {
    if (searchTerm.trim() === "") {
      setAllResults([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setIsTyping(false);

    try {
      
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .ilike("title", `%${searchTerm.trim()}%`);
      
      if (error) throw error;
      
      setAllResults(data || []);
    } catch (err) {
      console.error("Search error:", err);
      setError("حدث خطأ أثناء البحث. يرجى المحاولة مرة أخرى.");
      setAllResults([]);
    } finally {
      setLoading(false);
    }
  };

  
  const filterByType = useCallback((courses: any[], type: string) => {
    if (type === "الكل") return courses;
    
    return courses.filter(course => {
      if (!course.type) return false;
      
      const courseType = course.type.toLowerCase().trim();
      const filterType = type.toLowerCase().trim();
      
      
      if (courseType === filterType) return true;
      
      
      if (type === "المهارات") {
        return courseType === "مهارات" || courseType === "المهارات" || 
               courseType.includes("مهارة") || courseType.includes("مهار");
      }
      
      if (type === "آكاديمي") {
        return courseType === "آكاديمي" || courseType === "اكاديمي" || 
               courseType.includes("أكاديم") || courseType.includes("اكاديم");
      }
      
      return false;
    });
  }, []);

  
  const searchResults = useMemo(() => {
    return filterByType(allResults, searchType);
  }, [allResults, searchType, filterByType]);

  
  useEffect(() => {
    if (search === "") {
      setAllResults([]);
      setHasSearched(false);
      setIsTyping(false);
      return;
    }

    
    setIsTyping(true);

    const timeoutId = setTimeout(() => {
      performSearch(search);
    }, 300); 

    return () => clearTimeout(timeoutId);
  }, [search]); 

  const handleSearchTypeChange = useCallback((type: string) => {
    setSearchType(type); 
  }, []);

  const handleSearchSubmit = useCallback(() => {
    if (search.trim()) {
      setIsTyping(false);
      performSearch(search);
    }
  }, [search]);

  const handleSearchChange = useCallback((text: string) => {
    setSearch(text);
    if (text.trim() === "") {
      setIsTyping(false);
    }
  }, []);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView edges={["top"]} className="flex-1">
        <View className="flex-row gap-sm items-end justify-between mx-md">
          <Button
            title="عودة"
            color="transparent"
            leftIcon={<ChevronLeft color={getThemeColors().text.primary} />}
            onPress={() => navigation.goBack()}
          />
        <CText className="text-text-primary text-2xl text-right mx-xl mt-lg mb-sm font-fsalbert-bold">
          البحث
        </CText>
        </View>
        <View className="mx-md">
          <Input
            placeholder="ابحث عن الكورس..."
            value={search}
            rightIcon={
              <SearchIcon size={24} color={getThemeColors().text.primary} />
            }
            leftIcon={
              isTyping && (
                <ActivityIndicator size="small" color={getThemeColors().text.primary} />
              )
            }
            onChangeText={handleSearchChange}
            onSubmitEditing={handleSearchSubmit}
          />
        </View>
        <View className="flex-row-reverse gap-sm m-md mb-0 pb-md border-b-2 border-background-secondary">
          <TouchableOpacity
            onPress={() => handleSearchTypeChange("الكل")}
            className={`bg-background-secondary flex-1 rounded-lg p-md items-center justify-center
          ${searchType === "الكل" ? "bg-secondary" : "bg-background-secondary"}`}
          >
            <CText className="text-text-primary text-center text-lg">الكل</CText>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleSearchTypeChange("المهارات")}
            className={`bg-background-secondary flex-1 rounded-lg p-md items-center justify-center gap-sm
          ${searchType === "المهارات" ? "bg-secondary" : "bg-background-secondary"}`}
          >
            <Brain size={24} color={getThemeColors().text.primary} />
            <CText className="text-text-primary text-center text-lg">
              المهارات
            </CText>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleSearchTypeChange("آكاديمي")}
            className={`bg-background-secondary flex-1 rounded-lg p-md items-center justify-center gap-sm
          ${searchType === "آكاديمي" ? "bg-secondary" : "bg-background-secondary"}`}
          >
            <Book size={24} color={getThemeColors().text.primary} />
            <CText className="text-text-primary text-center text-lg">
              آكاديمي
            </CText>
          </TouchableOpacity>
        </View>
        <View className="flex-1">
          {loading && (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator
                size="large"
                color={getThemeColors().primary[500]}
              />
              <CText className="text-text-secondary mt-md">جاري البحث...</CText>
            </View>
          )}

          {error && !loading && (
            <View className="flex-1 items-center justify-center px-xl">
              <Empty message={error} />
              <TouchableOpacity
                onPress={() => performSearch(search)}
                className="bg-primary mt-lg px-xl py-md rounded-lg"
              >
                <CText className="text-white font-medium">إعادة المحاولة</CText>
              </TouchableOpacity>
            </View>
          )}

          {!loading && !error && searchResults.length > 0 && (
            <ScrollView 
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              className="flex-1"
            >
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
          )}

          {!loading && !error && hasSearched && searchResults.length === 0 && (
            <View className="flex-1 items-center justify-center">
              <Empty message="لا توجد نتائج لهذا البحث" />
            </View>
          )}

          {!loading && !error && !hasSearched && !isTyping && (
            <View className="flex-1 items-center justify-center">
              <Empty message="ابحث عن الكورسات التي تريدها" />
            </View>
          )}
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
