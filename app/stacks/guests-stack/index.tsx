import HomeStack from '@/app/stacks/guests-stack/pages/home';
import Search from '@/app/stacks/guests-stack/pages/search';
import { getThemeColors } from '@/theme';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home as HomeIcon, Search as SearchIcon, UserIcon } from 'lucide-react-native';
import { Text } from 'react-native';

import { useNavigation } from '@react-navigation/native';
import CoursePage from './pages/course-page';
import Profile from './pages/profile';
import WatchPage from './pages/watch';

export type GuestStackParamList = {
    GuestTabs: undefined;
    Profile: undefined;
    Home: undefined;
    Search: undefined;
    CoursePage: { id: string };
    WatchPage: { id: string };
};

const Tab = createBottomTabNavigator<Omit<GuestStackParamList, 'CoursePage' | 'WatchPage'>>();
const Stack = createNativeStackNavigator<GuestStackParamList>();

function GuestTabs() {
    const navigation = useNavigation();
    return (
        <Tab.Navigator
            initialRouteName='Home'
            // tabBar={() => <GuestStackBottomTabBar />}
            screenOptions={{
                sceneStyle: {
                    backgroundColor: getThemeColors().background.primary
                },
                tabBarActiveTintColor: getThemeColors().secondary,
                tabBarInactiveTintColor: getThemeColors().text.secondary,
                tabBarStyle: {
                    borderTopWidth: 0,
                    shadowColor: 'black',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.5,
                    shadowRadius: 20,
                    backgroundColor: getThemeColors().background.primary,
                    direction: 'rtl',
                },
                
                headerStyle: {
                    shadowColor: 'transparent',
                    backgroundColor: getThemeColors().background.primary,
                },
                headerTitleStyle: {
                    color: getThemeColors().text.primary,
                }
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeStack}
                options={{
                    title: "الرئيسية",
                    headerShown: false,
                    tabBarIcon: ({ color, size }) => <HomeIcon color={color} size={size} />,
                }}
            />
            <Tab.Screen
                name="Search"
                component={Search}
                options={{
                    title: "البحث",
                    tabBarIcon: ({ color, size }) => <SearchIcon color={color} size={size} />,
                    headerShown: false,
                }}
            />
            <Tab.Screen
                name="Profile"
                component={Profile}
                options={{
                    title: "الملف الشخصي",
                    tabBarIcon: ({ color, size }) => <UserIcon color={color} size={size} />,
                }}
            />
        </Tab.Navigator>
    );
}

function GuestStack() {
    return (
        <Stack.Navigator
            initialRouteName="GuestTabs"
            screenOptions={{
                contentStyle: {
                    backgroundColor: getThemeColors().background.primary
                },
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
                name="GuestTabs"
                component={GuestTabs}
                options={{ headerShown: false }}
            />
            <Stack.Screen
                name="CoursePage"
                component={CoursePage}
                options={{
                    headerTitle: "",
                    headerBackTitle: "العودة",
                    headerRight: () => <Text className="text-text-primary font-semibold text-lg px-sm">تفاصيل الدورة</Text>,
                    headerShown: true,
                    headerBackVisible: true,
                    headerShadowVisible: false,
                }}
            />
            <Stack.Screen
                name="WatchPage"
                component={WatchPage}
                options={{
                    headerTitle: "",
                    headerBackTitle: "العودة",
                    headerRight: () => <Text className="text-text-primary font-semibold text-lg px-sm">المشاهدة</Text>,
                    headerShown: true,
                    headerBackVisible: true,
                    headerShadowVisible: false,
                }}
            />
        </Stack.Navigator>
    );
}

export default GuestStack;
