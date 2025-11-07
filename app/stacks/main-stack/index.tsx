import HomeStack from "@/app/stacks/main-stack/pages/home";
import MyCourses from "@/app/stacks/main-stack/pages/my-courses";
import ProfileStack from "@/app/stacks/main-stack/pages/profile";
import CText from "@/components/CustomTextCom";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as Network from "expo-network";
import {
  BookOpen,
  Home as HomeIcon,
  User
} from "lucide-react-native";

import { QuestionMarkIcon } from "@/assets/custom-icons";
import { useNotify } from "@/components/Notifys";
import { useEffect, useState } from "react";
import CoursePage from "./pages/course-page";
import MCQBankPage from "./pages/MCQ-bank";
import MCQPage from "./pages/MCQ-page";
import WatchPage from "./pages/watch";

export type MainStackParamList = {
  MainTabs: undefined;
  Home: undefined;
  MCQ_Bank: undefined;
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
        safeAreaInsets: {
          bottom: 20,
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
          tabBarLabel: ({ color }) => (
            <CText style={{ color }} className="text-xs font-fsalbert-bold">
              الرئيسية
            </CText>
          ),
          tabBarIcon: ({ color, size }) => (
            <HomeIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="MCQ_Bank"
        component={MCQBankPage}
        options={{
          title: "بنك الاسئلة",
          headerShown: false,
          tabBarLabel: ({ color }) => (
            <CText style={{ color }} className="text-xs font-fsalbert-bold">
              بنك الاسئلة
            </CText>
          ),
          tabBarIcon: ({ color, size }) => (
            <QuestionMarkIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="MyCourses"
        component={MyCourses}
        options={{
          title: "دوراتي",
          headerShown: false,
          tabBarLabel: ({ color }) => (
            <CText style={{ color }} className="text-xs font-fsalbert-bold">
              دوراتي
            </CText>
          ),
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
          tabBarLabel: ({ color }) => (
            <CText style={{ color }} className="text-xs font-fsalbert-bold">
              شخصي
            </CText>
          ),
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
      });
      removeItem(0);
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
        options={() => ({
          headerShown: false,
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
