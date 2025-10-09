import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Auth from "./pages/Auth";
import CompleteProfile from "./pages/complete-profile";
import LoginPage from "./pages/login";
import LoginOTP from "./pages/login-otp";
import SignUpPage from "./pages/sign-up";
import SignUpOTP from "./pages/sign-up-otp";

export type AuthStackParamList = {
  Auth: undefined;
  SignUp: undefined;
  Login: undefined;
  SignUpOTP: { email: string };
  LoginOTP: { email: string };
  CompleteProfile: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  const { user, isVerified, isCompleteProfile } = useStore();
  const initialRouteName: keyof AuthStackParamList =
    user && isVerified && !isCompleteProfile ? "CompleteProfile" : "Auth";

  return (
    <Stack.Navigator
      key={initialRouteName}
      initialRouteName={initialRouteName}
      screenOptions={{
        contentStyle: {
          backgroundColor: getThemeColors().background.primary,
        },
        headerTintColor: getThemeColors().text.primary,
        headerStyle: {
          backgroundColor: getThemeColors().background.primary,
        },
        headerShadowVisible: false,
        headerTitleStyle: {
          color: getThemeColors().text.primary,
        },
      }}
    >
      <Stack.Screen
        name="Auth"
        component={Auth}
        options={{
          headerShown: false,
          headerBackVisible: false,
        }}
      />
      <Stack.Screen
        name="SignUp"
        component={SignUpPage}
        options={{
          headerShown: true,
          headerBackVisible: true,
          headerBackTitle: "العودة",
          title: "تسجيل حساب",
        }}
      />
      <Stack.Screen
        name="Login"
        component={LoginPage}
        options={{
          headerShown: true,
          headerBackVisible: true,
          headerBackTitle: "العودة",
          title: "تسجيل الدخول",
        }}
      />
      <Stack.Screen
        name="SignUpOTP"
        component={SignUpOTP}
        options={{ headerShown: false, headerBackVisible: false }}
      />
      <Stack.Screen
        name="LoginOTP"
        component={LoginOTP}
        options={{
          headerShown: true,
          headerBackVisible: true,
          headerBackTitle: "العودة",
          title: "اعادة تعيين كلمة المرور",
        }}
      />
      <Stack.Screen
        name="CompleteProfile"
        component={CompleteProfile}
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
    </Stack.Navigator>
  );
}
