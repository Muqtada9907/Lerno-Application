import { getThemeColors } from "@/theme";
import { ActivityIndicator, Text, View } from "react-native";

/**
 * OfflineBanner - Shows when app is offline
 * Automatically hides when internet is restored
 */
export function OfflineBanner({ isConnected }: { isConnected: boolean }) {
  const colors = getThemeColors();

  if (!isConnected) {
    return null;
  }

  return (
    <View
      style={{
        backgroundColor: colors.error || "#EF4444",
        paddingVertical: 8,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {status === "checking" && (
        <ActivityIndicator
          size="small"
          color="#FFFFFF"
          style={{ marginRight: 8 }}
        />
      )}
      <Text
        style={{
          color: "#FFFFFF",
          fontSize: 14,
          fontWeight: "500",
          textAlign: "center",
        }}
      >
        {status === "checking"
          ? "جارٍ التحقق من الاتصال..."
          : "لست متصلاً بالإنترنت"}
      </Text>
    </View>
  );
}
