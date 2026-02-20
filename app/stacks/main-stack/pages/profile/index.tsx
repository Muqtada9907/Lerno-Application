import BackHeader from "@/components/headers/BackHeader";
import ProfileHeader from '@/components/headers/ProfileHeader';
import { getThemeColors } from '@/theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Downloads from './pages/downloads';
import EditProfile from './pages/edit-profile';
import MyMCQs from './pages/my-mcqs';
import ProfilePage from './pages/profile-page';
import ThemePage from './pages/theme-page';
import Views from "./pages/Views";

export type ProfileStackParamList = {
    ProfilePage: undefined;
    EditProfile: undefined;
    Downloads: undefined;
    ThemePage: undefined;
    MyMCQs: undefined;
    Views: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
    return (
        <Stack.Navigator
            initialRouteName="ProfilePage"
            screenOptions={{
                contentStyle: {
                    backgroundColor: getThemeColors().background.primary
                },
                headerShown: false,
                headerStyle: {
                    backgroundColor: getThemeColors().background.primary,
                },
                headerTitleStyle: {
                    color: getThemeColors().text.primary,
                },
                headerShadowVisible: false,
                animationMatchesGesture: true,
                animation: "slide_from_left"
            }}
        >
            <Stack.Screen
                name="ProfilePage"
                component={ProfilePage}
                options={{
                    headerShown: true,
                    header: () => <ProfileHeader />,
                    headerBackTitle: "العودة",
                }}
            />
            <Stack.Screen
                name="EditProfile"
                component={EditProfile}
                options={{
                    headerTitle: "",
                    header: () => <BackHeader title="تعديل الملف الشخصي" />,
                    headerShown: true,
                }}
            />
            <Stack.Screen
                name="Views"
                component={Views}
                options={{
                    headerTitle: "",
                    header: () => <BackHeader title="المشاهدات" />,
                    headerShown: true,
                }}
            />
            <Stack.Screen
                name="Downloads"
                component={Downloads as any}
                options={{
                    headerTitle: "",
                    header: () => <BackHeader title="التنزيلات" />,
                    headerShown: true,
                }}
            />
            <Stack.Screen
                name="ThemePage"
                component={ThemePage}
                options={{
                    headerTitle: "",
                    header: () => <BackHeader title="المضهر" />,
                    headerShown: true,
                    presentation: "modal",
                }}
            />
            <Stack.Screen
                name="MyMCQs"
                component={MyMCQs}
                options={{
                    headerTitle: "",
                    header: () => <BackHeader title="الاختبارات" />,
                    headerShown: true,
                }}
            />
        </Stack.Navigator>
    );
}
