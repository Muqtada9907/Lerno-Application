import HierarchicalGrid from "@/components/HierarchicalGrid";
import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { Image } from "expo-image";
import { Newspaper } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

interface NewsCardProps {
  profileImage?: string;
  authorName: string;
  date: string;
  title: string;
  description: string;
  images: string[];
  maxImages?: number;
  onPress?: () => void;
  className?: string;
}

/**
 * News Card Component
 * 
 * Displays a news article card with:
 * - Author information (profile image, name, date)
 * - Title and description
 * - Hierarchical grid of images (1-4 images)
 * 
 * @param profileImage - Profile image URI (optional)
 * @param authorName - Name of the author
 * @param date - Date string to display
 * @param title - News title
 * @param description - News description/body
 * @param images - Array of image URIs for the grid
 * @param maxImages - Maximum number of images to display (default: 4)
 * @param onPress - Callback function when card is pressed
 * @param className - Additional className for the container
 */
export default function NewsCard({
  profileImage,
  authorName,
  date,
  title,
  description,
  images,
  maxImages = 4,
  onPress,
  className = "",
}: NewsCardProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`bg-background-secondary max-w-[300px] rounded-lg p-sm gap-sm ${className}`}
    >
      <View className="flex-row items-center gap-sm flex-1 p-sm">
        {profileImage && (
          <View className="w-10 h-10 rounded-full overflow-hidden gap-md">
            <Image
              source={{ uri: profileImage }}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
        )}
        
        <CText className="text-text-primary text-xl text-left flex-1 font-fsalbert-bold">
          {authorName}
        </CText>
        <CText className="text-primary-500 text-sm font-fsalbert">
          {date}
        </CText>
        <Newspaper size={20} color={getThemeColors().primary[500]} />
      </View>
      
      <CText className="text-text-primary text-xl text-left flex-1 font-fsalbert-bold">
        {title}
      </CText>
      
      <CText className="text-text-primary text-left text-md flex-1 line-clamp-3 font-fsalbert-bold">
        {description}
      </CText>
      
      <HierarchicalGrid images={images} maxImages={maxImages} />
    </TouchableOpacity>
  );
}
