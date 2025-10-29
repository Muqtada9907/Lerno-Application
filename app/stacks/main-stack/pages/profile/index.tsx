import CText from "@/components/CustomTextCom";
import ProfileHeader from '@/components/headers/ProfileHeader';
import { getThemeColors } from '@/theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import EditProfile from './pages/edit-profile';
import MyMCQs from './pages/my-mcqs';
import Notifications from './pages/notifications';
import ProfilePage from './pages/profile-page';
import ThemePage from './pages/theme-page';

export type ProfileStackParamList = {
    ProfilePage: undefined;
    EditProfile: undefined;
    ThemePage: undefined;
    Notifications: undefined;
    MyMCQs: undefined;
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
                    headerBackTitle: "العودة",
                    headerRight: () => <CText className="text-text-primary font-semibold text-lg px-sm">تعديل الملف الشخصي</CText>,
                    headerShown: true,
                    headerBackVisible: true,
                }}
            />
            <Stack.Screen
                name="ThemePage"
                component={ThemePage}
                options={{
                    headerTitle: "",
                    headerBackTitle: "العودة",
                    headerRight: () => <CText className="text-text-primary font-semibold text-lg px-sm">المضهر</CText>,
                    headerShown: true,
                    headerBackVisible: true,
                }}
            />
            <Stack.Screen
                name="Notifications"
                component={Notifications}
                options={{
                    headerTitle: "",
                    headerBackTitle: "العودة",
                    headerRight: () => <CText className="text-text-primary font-semibold text-lg px-sm">الاشعارات</CText>,
                    headerShown: true,
                    headerBackVisible: true,
                }}
            />
            <Stack.Screen
                name="MyMCQs"
                component={MyMCQs}
                options={{
                    headerTitle: "",
                    headerBackTitle: "العودة",
                    headerRight: () => <CText className="text-text-primary font-semibold text-lg px-sm">الاختبارات</CText>,
                    headerShown: true,
                    headerBackVisible: true,
                }}
            />
        </Stack.Navigator>
    );
}
