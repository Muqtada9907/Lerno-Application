import { GuestStackParamList } from "@/app/stacks/guests-stack";
import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { useRoute } from "@react-navigation/native";
import { HomeIcon, SearchIcon, UserIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

const GuestStackBottomTabBar = () => {
  const currentRoute = useRoute().name as keyof GuestStackParamList;

  return (
    <View className="flex-row-reverse bg-background-primary py-sm px-sm items-center gap-sm">
      <TouchableOpacity
        key="Home"
        className={`flex-1 items-center justify-center py-1 ${currentRoute === "Home" ? "bg-red-100" : ""}`}
        activeOpacity={0.7}
      >
        <HomeIcon color={getThemeColors().text.primary} size={24} />
        <CText className="text-text-primary text-sm">الرئيسية</CText>
      </TouchableOpacity>
      <TouchableOpacity
        key="Search"
        className={`flex-1 items-center justify-center py-1 ${currentRoute === "Search" ? "bg-red-100" : ""}`}
        activeOpacity={0.7}
      >
        <SearchIcon color={getThemeColors().text.primary} size={24} />
        <CText className="text-text-primary text-sm">البحث</CText>
      </TouchableOpacity>
      <TouchableOpacity
        key="Profile"
        className={`flex-1 items-center justify-center py-1 ${currentRoute === "Profile" ? "bg-red-100" : ""}`}
        activeOpacity={0.7}
      >
        <UserIcon color={getThemeColors().text.primary} size={24} />
        <CText className="text-text-primary text-sm">حسابي</CText>
      </TouchableOpacity>
    </View>
  );
};

export default GuestStackBottomTabBar;
