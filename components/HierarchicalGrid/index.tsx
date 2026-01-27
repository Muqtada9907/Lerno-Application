import { Image } from "expo-image";
import { View } from "react-native";

interface HierarchicalGridProps {
  images: string[];
  maxImages?: number;
  className?: string;
}

/**
 * Hierarchical Grid Component
 * 
 * Displays images in a flexible hierarchical grid layout:
 * - 1 image: Full width
 * - 2 images: Side by side (50% each)
 * - 3 images: One large on left (50%), two stacked on right (25% each)
 * - 4 images: 2x2 grid (25% each)
 * 
 * @param images - Array of image URIs (max 4)
 * @param maxImages - Maximum number of images to display (default: 4)
 * @param className - Additional className for the container
 */
export default function HierarchicalGrid({
  images,
  maxImages = 4,
  className = "",
}: HierarchicalGridProps) {
  // Limit to max images
  const displayImages = images.slice(0, maxImages);
  const imageCount = displayImages.length;

  if (imageCount === 0) return null;

  // 1 image: Full width
  if (imageCount === 1) {
    return (
      <View className={`w-full aspect-video rounded-md overflow-hidden ${className}`}>
        <Image
          source={{ uri: displayImages[0] }}
          cachePolicy="memory-disk"
          contentFit="cover"
          style={{ width: "100%", height: "100%", borderRadius: 6 }}
        />
      </View>
    );
  }

  // 2 images: Side by side
  if (imageCount === 2) {
    return (
      <View className={`w-full aspect-video flex-row gap-xs rounded-md overflow-hidden ${className}`}>
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[0] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[1] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
      </View>
    );
  }

  // 3 images: One large on left, two stacked on right
  if (imageCount === 3) {
    return (
      <View className={`w-full aspect-video flex-row gap-xs rounded-md overflow-hidden ${className}`}>
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[0] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
        <View className="flex-1 gap-xs">
          <View className="flex-1">
            <Image
              source={{ uri: displayImages[1] }}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{ width: "100%", height: "100%", borderRadius: 6 }}
            />
          </View>
          <View className="flex-1">
            <Image
              source={{ uri: displayImages[2] }}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{ width: "100%", height: "100%", borderRadius: 6 }}
            />
          </View>
        </View>
      </View>
    );
  }

  // 4 images: 2x2 grid
  return (
    <View className={`w-full aspect-video rounded-md overflow-hidden ${className}`}>
      <View className="flex-1 flex-row gap-xs">
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[0] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[1] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
      </View>
      <View className="flex-1 flex-row gap-xs mt-xs">
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[2] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
        <View className="flex-1">
          <Image
            source={{ uri: displayImages[3] }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: "100%", height: "100%", borderRadius: 6 }}
          />
        </View>
      </View>
    </View>
  );
}
