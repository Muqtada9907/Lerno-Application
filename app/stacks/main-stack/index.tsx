import HomeStack from "@/app/stacks/main-stack/pages/home";
import MyCourses from "@/app/stacks/main-stack/pages/my-courses";
import ProfileStack from "@/app/stacks/main-stack/pages/profile";
import MainStackTabBar from "@/components/BottomTabBar/MainStackTabBar";
import BackHeader from "@/components/headers/BackHeader";
import { useNotify } from "@/components/Notifys";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as Network from "expo-network";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { OneSignal } from "react-native-onesignal";
import CoursePage from "./pages/course-page";
import MCQBankPage from "./pages/MCQ-bank";
import MCQPage from "./pages/MCQ-page";
import Notifications from "./pages/notifications";
import PDFReader from "./pages/PDFReader";
import WatchPage from "./pages/watch";
import Welcome from "./pages/Welcome";

export type MainStackParamList = {
  MainTabs: undefined;
  Home: undefined;
  MCQ_Bank: undefined;
  MyCourses: undefined;
  Profile: undefined;
  CoursePage: { id: string };
  WatchPage: { id: string; course?: string };
  MCQPage: { MCQ: any };
  Welcome: undefined;
  PDFReader: { resource_id: string };
  Notifications: undefined;
};

const Tab = createBottomTabNavigator<Omit<MainStackParamList, "CoursePage">>();
const Stack = createNativeStackNavigator<MainStackParamList>();

function MainTabs() {
  const themeName = useStore((state) => state.theme);
  return (
    <Tab.Navigator
      key={`tabs-${themeName}`}
      initialRouteName="Home"
      tabBar={(props) => <MainStackTabBar {...props} />}
      screenOptions={{
        sceneStyle: {
          backgroundColor: getThemeColors().background.primary,
        },
        headerStyle: {
          shadowColor: "transparent",
          backgroundColor: getThemeColors().background.primary,
        },
        headerTitleStyle: {
          color: getThemeColors().text.primary,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="MCQ_Bank"
        component={MCQBankPage}
        options={{
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="MyCourses"
        component={MyCourses}
        options={{
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
}

function MainStack() {
  const themeName = useStore((state) => state.theme);
  const { profile, phone } = useStore();
  const { notify, removeItem } = useNotify();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    OneSignal.User.addEmail(profile?.email);
  }, []);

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
      removeItem(0);
    }
  }, [connected, notify, removeItem]);

  useEffect(() => {
    AppState.addEventListener('change',
      (state) => {
        if (state === 'active' ) {
          supabase.auth.startAutoRefresh()
        }
        else {
          supabase.auth.stopAutoRefresh()
        }
      })
  }, [])

  return (
    <Stack.Navigator
      key={`stack-${themeName}`}
      initialRouteName={
        profile?.username === null ||
          profile?.username === "" ||
          phone === null ||
          phone === "" ||
          profile?.avatar_url === null ||
          profile?.avatar_url === ""
          ? "Welcome"
          : "MainTabs"
      }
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
        animationMatchesGesture: true,
        animation: "slide_from_left",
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
        name="PDFReader"
        component={PDFReader}
        options={{
          headerTitle: "",
          header: () => <BackHeader title="قارئ الملفات" />,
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
        }}
      />
      <Stack.Screen
        name="Welcome"
        component={Welcome}
        options={{
          headerTitle: "",
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="Notifications"
        component={Notifications}
        options={{
          headerTitle: "",
          header: () => <BackHeader title="الاشعارات" />,
          headerShown: true,
          presentation: "modal",
        }}
      />
    </Stack.Navigator>
  );
}

export default MainStack;
