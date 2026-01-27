import { QuestionMarkIcon } from "@/assets/custom-icons";
import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BookOpen, Home, User } from "lucide-react-native";
import { Dimensions, Platform, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const MainStackTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const colors = getThemeColors();
  const { width: screenWidth } = Dimensions.get("window");
  const isPad = Platform.OS === "ios" && Platform.isPad;

  const getIcon = (routeName: string, isFocused: boolean) => {
    const color = isFocused ? colors.secondary : colors.text.secondary;
    const size = isPad ? 28 : 24;

    switch (routeName) {
      case "Home":
        return <Home color={color} size={size} />;
      case "MCQ_Bank":
        return <QuestionMarkIcon color={color} size={size} />;
      case "MyCourses":
        return <BookOpen color={color} size={size} />;
      case "Profile":
        return <User color={color} size={size} />;
      default:
        return null;
    }
  };

  const getLabel = (routeName: string) => {
    switch (routeName) {
      case "Home":
        return "الرئيسية";
      case "MCQ_Bank":
        return "بنك الاسئلة";
      case "MyCourses":
        return "دوراتي";
      case "Profile":
        return "شخصي";
      default:
        return routeName;
    }
  };

  // For iPad: constrain tab bar width and center it
  const MAX_TAB_BAR_WIDTH = 600;
  const tabBarWidth = isPad 
    ? Math.min(MAX_TAB_BAR_WIDTH, screenWidth - 64)
    : screenWidth;

  return (
    <SafeAreaView edges={["bottom"]} className="bg-background-primary">
      <View
        className="flex-row-reverse bg-background-primary border-t-[1px] border-background-secondary"
        style={{
          elevation: 8,
          paddingVertical: isPad ? 12 : 8,
          width: tabBarWidth,
          alignSelf: "center",
          borderRadius: isPad ? 16 : 0,
          marginBottom: isPad ? 8 : 0,
        }}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                gap: isPad ? 6 : 4,
                paddingVertical: isPad ? 8 : 4,
              }}
            >
              {getIcon(route.name, isFocused)}
              <CText
                className="font-fsalbert-bold"
                style={{
                  color: isFocused ? colors.secondary : colors.text.secondary,
                  fontSize: isPad ? 13 : 12,
                }}
              >
                {getLabel(route.name)}
              </CText>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

export default MainStackTabBar;
