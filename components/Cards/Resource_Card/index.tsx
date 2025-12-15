import { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { NavigationProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useNavigation } from "expo-router";
import { ChevronLeft, FileText, Link } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

export interface Resource {
    id: string;
    video_id: string;
    course_id: string;
    type: string;
    resource_url: string;
    download_url: string;
    created_at: string;
}

const ResourceCard = ({ resource, videoTitle }: { resource: Resource, videoTitle?: string }) => {
    const navigation = useNavigation<NavigationProp<MainStackParamList>>();
    return (
        <TouchableOpacity
            onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate("PDFReader", { resource_id: resource.id });
            }} className="flex-row-reverse items-center gap-md bg-background-secondary p-sm rounded-lg">
            <View className={`p-md rounded-md ${resource.type === "pdf" ? "bg-background-tertiary" : "bg-secondary"}`}>
                {resource.type === "pdf" && <FileText color={getThemeColors().error} size={24} />}
                {resource.type === "link" && <Link color={getThemeColors().black} size={24} />}
            </View>
            <View className="flex-1 items-end">
                <CText className="text-text-primary font-fsalbert-bold">
                    {resource.type === "pdf" ? "ملف PDF" : "رابط"}
                </CText>
                {videoTitle && (
                    <CText className="text-text-secondary font-fsalbert">
                        {videoTitle}
                    </CText>
                )}
            </View>
            <ChevronLeft color={getThemeColors().text.primary} size={24} />
        </TouchableOpacity>
    )
}

export default ResourceCard
