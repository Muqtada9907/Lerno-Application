import HomeStack from "@/app/stacks/main-stack/pages/home";
import MyCourses from "@/app/stacks/main-stack/pages/my-courses";
import ProfileStack from "@/app/stacks/main-stack/pages/profile";
import Search from "@/app/stacks/main-stack/pages/search";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as Network from "expo-network";
import {
  BookOpen,
  ChevronLeft,
  Home as HomeIcon,
  Search as SearchIcon,
  User,
} from "lucide-react-native";
import { Text } from "react-native";

import Button from "@/components/Button";
import { useNotify } from "@/components/Notifys";
import { useEffect, useState } from "react";
import CoursePage from "./pages/course-page";
import MCQPage from "./pages/MCQ-page";
import WatchPage from "./pages/watch";

export type MainStackParamList = {
  MainTabs: undefined;
  Home: undefined;
  Skills: undefined;
  Search: undefined;
  MyCourses: undefined;
  Profile: undefined;
  CoursePage: { id: string };
  WatchPage: { id: string };
  MCQPage: { MCQ: any; MCQs: any; step?: number };
};

const Tab = createBottomTabNavigator<Omit<MainStackParamList, "CoursePage">>();
const Stack = createNativeStackNavigator<MainStackParamList>();

function MainTabs() {
  const themeName = useStore((state) => state.theme);
  return (
    <Tab.Navigator
      key={`tabs-${themeName}`}
      initialRouteName="Home"
      screenOptions={() => ({
        sceneStyle: {
          backgroundColor: getThemeColors().background.primary,
        },
        tabBarActiveTintColor: getThemeColors().secondary,
        tabBarInactiveTintColor: getThemeColors().text.secondary,
        tabBarStyle: {
          borderTopWidth: 0,
          shadowColor: "black",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 5,
          backgroundColor: getThemeColors().background.primary,
          direction: "rtl",
        },
        headerStyle: {
          shadowColor: "transparent",
          backgroundColor: getThemeColors().background.primary,
        },
        headerTitleStyle: {
          color: getThemeColors().text.primary,
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{
          title: "الرئيسية",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <HomeIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={Search}
        options={{
          title: "البحث",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <SearchIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="MyCourses"
        component={MyCourses}
        options={{
          title: "دوراتي",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <BookOpen color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          title: "شخصي",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

function MainStack() {
  const themeName = useStore((state) => state.theme);
  const { notify, removeItem } = useNotify();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const checkNetworkStatus = async () => {
      try {
        const networkState = await Network.getNetworkStateAsync();
        setConnected(networkState.isConnected || false);
      } catch (error) {
        console.error("Error checking network status:", error);
      }
    };

    checkNetworkStatus();

    const interval = setInterval(checkNetworkStatus, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!connected) {
      notify({
        id: 0,
        title: "لست متصلا",
        type: "warning",
        with_timeout: false,
      });
    } else {
      notify({
        id: Date.now(),
        title: "استعدت اتصالك",
        type: "success",
        with_timeout: true,
      })
      removeItem(0)
    }
  }, [connected]);

  return (
    <Stack.Navigator
      key={`stack-${themeName}`}
      initialRouteName="MainTabs"
      screenOptions={() => ({
        contentStyle: {
          backgroundColor: getThemeColors().background.primary,
        },
        headerStyle: {
          backgroundColor: getThemeColors().background.primary,
        },
        headerTitleStyle: {
          color: getThemeColors().text.primary,
        },
      })}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="CoursePage"
        component={CoursePage}
        options={({ navigation }) => ({
          headerTitle: "",
          headerLeft: () => (
            <Button
              title="عودة"
              color={"transparent"}
              className="pr-md"
              size="small"
              leftIcon={<ChevronLeft />}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => (
            <Text className="text-text-primary font-semibold text-lg px-sm">
              تفاصيل الدورة
            </Text>
          ),
          headerShown: true,
          headerBackVisible: false,
          headerShadowVisible: false,
        })}
      />
      <Stack.Screen
        name="WatchPage"
        component={WatchPage}
        options={{
          headerTitle: "",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="MCQPage"
        component={MCQPage}
        options={{
          headerTitle: "",
          headerBackTitle: "اجابة على الاختبار",
          headerShown: false,
          presentation: "modal",
          gestureEnabled: false,
        }}
      />
    </Stack.Navigator>
  );
}

export default MainStack;
