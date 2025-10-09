import Header from '@/components/headers/HomeHeader';
import { getThemeColors } from '@/theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import Home from './home-page';
import MCQBankPage from './MCQ-bank';

export type HomeStackParamList = {
    HomePage: undefined;
    MCQ_Bank: undefined;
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
                name="MCQ_Bank"
                component={MCQBankPage}
                options={{
                    headerTitle: "",
                    headerBackTitle: "العودة",
                    headerRight: () => <Text className="text-text-primary font-semibold text-lg px-sm">بنك الاسئلة</Text>,
                    headerShown: true,
                    headerBackVisible: true,
                }}
            />
        </Stack.Navigator>
    );
}
