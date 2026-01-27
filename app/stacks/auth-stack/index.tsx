import BackHeader from "@/components/headers/BackHeader";
import { getThemeColors } from "@/theme";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Auth from "./pages/Auth";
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
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator
      key={"Auth"}
      initialRouteName={"Auth"}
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
        animationMatchesGesture: true,
        animation: "slide_from_left",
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
          headerTitle: "",
          header: () => <BackHeader title="تسجيل حساب جديد" />,
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="Login"
        component={LoginPage}
        options={{
          headerTitle: "",
          header: () => <BackHeader title="تسجيل الدخول" />,
          headerShown: true,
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
    </Stack.Navigator>
  );
}
