import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { Bookmark, ChevronLeftIcon, LogOutIcon, PaletteIcon } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, View } from "react-native";
import ProfileOptions from "../../profile-options";

export default function ProfilePage() {
  const navigation = useNavigation();
  const { user, profile, setUser, setProfile, setIsTester, setIsVerified, setIsCompleteProfile } = useStore();
  const [loading, setLoading] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const logout = async () => {
    Alert.alert("تسجيل الخروج", "هل أنت متأكد من تسجيل الخروج؟", [
      {
        text: "تسجيل الخروج", onPress: async () => {
          setLoading('logout');
          await supabase.from('profiles').update({
            cooldown: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
          }).eq('id', user?.id);
          await supabase.auth.signOut();
          setUser(null);
          setProfile(null);
          setIsVerified(false);
          setIsCompleteProfile(false);
          navigation.navigate("stacks/auth-stack/index" as never);
          setLoading('');
        }
      },
      { text: "الغاء", style: "cancel" }
    ]);
  }

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .single();

        setUser(currentUser);
        setProfile(profile);
        setIsTester(profile.is_tester);
      }
    } catch (error) {
      console.error('Error refreshing profile:', error);
    } finally {
      setRefreshing(false);
    }
  }
  
  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
    >
      <ProfileOptions options={[
        {
          label: "المحفوظات",
          icon: <Bookmark color={getThemeColors().text.primary} size={24} />,
          onPress: () => {
            navigation.navigate("Bookmarks" as never);
          },
          leftContent: <View className="flex-row items-center gap-sm">
            <ChevronLeftIcon color={getThemeColors().text.primary} size={24} />
            <Text className="text-text-primary">{profile?.bookmark_courses.length}</Text>
          </View>
          ,
        }
      ]} />
      <ProfileOptions options={[
        {
          label: "المضهر",
          icon: <PaletteIcon color={getThemeColors().text.primary} size={24} />,
          onPress: () => {
            navigation.navigate("ThemePage" as never);
          },
        },
        {
          label: "تسجيل الخروج",
          icon: loading === 'logout' ? <ActivityIndicator size="small" color={getThemeColors().primary[500]}/> : <LogOutIcon color={getThemeColors().text.primary} size={24} />,
          onPress: logout,
          withoutLeftContent: true,
        },
      ]} />
    </ScrollView>
  );
}