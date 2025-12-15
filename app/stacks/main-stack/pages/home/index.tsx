import Header from '@/components/headers/HomeHeader';
import { getThemeColors } from '@/theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Home from './home-page';
import Search from './search';

export type HomeStackParamList = {
    HomePage: undefined;
    Search: undefined;
};

const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeStack() {
    return (
        <Stack.Navigator
            initialRouteName="HomePage"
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
                name="HomePage"
                component={Home}
                options={{
                    headerShown: true,
                    header: () => <Header />,
                }}
            />
            <Stack.Screen
                name="Search"
                component={Search}
                options={{
                    headerTitle: "",
                    headerShown: false,
                }}
            />
        </Stack.Navigator>
    );
}
