import type { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { BookOpen, Brain, Tag } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  TouchableOpacity,
  View
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { BookMarkIcon } from "../../../assets/custom-icons";
import { getThemeColors } from "../../../theme";

interface CardProps {
  id: string;
  image: string;
  title: string;
  category: string;
  type?: string;
  offer?: number;
  order?: number;
  guest?: boolean;
  className?: string;
  disabled?: boolean;
  withMargin?: boolean;
  loading?: boolean;
  onPress?: () => void;
}

export default function Card({
  id,
  image,
  title,
  category,
  type,
  offer,
  order,
  guest,
  className,
  disabled = false,
  withMargin = true,
  loading,
  onPress,
}: CardProps) {
  const navigation = useNavigation();
  const { profile, setProfile } = useStore();
  const { notify } = useNotify();
  const [loadingBookmark, setLoadingBookmark] = useState(false);

  const handlePress = () => {
    if (onPress) {
      onPress();
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const parentNavigation =
      navigation.getParent<
        NativeStackNavigationProp<MainStackParamList>
      >();
    if (parentNavigation) {
      parentNavigation.navigate("CoursePage", { id: id });
      return;
    }
    (
      navigation as unknown as NativeStackNavigationProp<
        MainStackParamList
      >
    ).navigate("CoursePage", { id: id });
  };
  const handleBookmarkPress = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLoadingBookmark(true);
      if (profile?.bookmark_courses.includes(id)) {
        const { data, error } = await supabase
          .from("profiles")
          .update({
            bookmark_courses: profile?.bookmark_courses.filter(
              (course: string) => course !== id
            ),
          })
          .eq("id", profile?.id)
          .select()
          .single();
        if (error) {
          console.error(error);
          notify({
            id: Date.now(),
            title: "حدث خطأ في إزالة الدورة من المحفوظات",
            type: "error"
          });
        }
        if (data) {
          setProfile(data);
        }
      } else {
        const { data, error } = await supabase
          .from("profiles")
          .update({ bookmark_courses: [...profile?.bookmark_courses, id] })
          .eq("id", profile?.id)
          .select()
          .single();
        if (error) {
          console.error(error);
          notify({
            id: Date.now(),
            title: "حدث خطأ في إضافة الدورة إلى المحفوظات",
            type: "error"
          });
        }
        if (data) {
          setProfile(data);
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingBookmark(false);
    }
  };

  return !loading ? (
    <Animated.View entering={FadeIn.duration(500).delay((order || 0) * 300)} className={[withMargin ? "m-md mb-0" : "", className].join(" ")}>
      <TouchableOpacity className="w-full aspect-video overflow-hidden rounded-lg bg-gray-500" onPress={handlePress} onLongPress={handleBookmarkPress} disabled={disabled}>
        <Image
          accessibilityLabel="course image"
          source={{ uri: image }}
          cachePolicy="memory-disk"
          style={{ width: "100%", height: "100%" }}
        />
      </TouchableOpacity>
      <View className="flex-row justify-between items-center my-sm mx-md">
        {!guest && (
          <TouchableOpacity onPress={handleBookmarkPress} disabled={loadingBookmark}>
            {loadingBookmark ? (
              <ActivityIndicator
                size="small"
                color={getThemeColors().primary[500]}
              />
            ) : (
              <BookMarkIcon
                filled={profile?.bookmark_courses.includes(id) || false}
                color={
                  profile?.bookmark_courses.includes(id)
                    ? getThemeColors().secondary
                    : getThemeColors().text.primary
                }
              />
            )}
          </TouchableOpacity>
        )}
        <CText className="text-text-primary text-right flex-1 text-lg font-fsalbert-bold">
          {title}
        </CText>
      </View>
      <View className="flex-row items-center gap-md justify-end mx-md">
        <View className="flex-row justify-center items-center gap-sm">
          <CText className="text-text-secondary text-sm font-fsalbert">
            {category}
          </CText>
          <Tag size={16} color={getThemeColors().text.secondary} />
        </View>
        {type && (
          <View className="flex-row justify-center items-center gap-sm">
            <CText className={`text-sm font-fsalbert ${type === "أكاديمي" ? "text-secondary" : "text-primary-500"}`}>
              {type}
            </CText>
            {type === "أكاديمي" && <BookOpen size={16} color={getThemeColors().secondary} />}
            {type === "مهارات" && <Brain size={16} color={getThemeColors().primary[500]} />}
          </View>
        )}
      </View>
    </Animated.View>
  ) : (
    <View className={["m-md mb-0 gap-sm items-end", className].join(" ")}>
      <View className="w-full aspect-video bg-gray-500 rounded-lg" />
      <View className="w-full h-4 bg-gray-500 rounded-lg" />
      <View className="w-1/3 h-4 bg-gray-500 rounded-lg" />
    </View>
  );
}
