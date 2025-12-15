import { useStore } from "@/hooks/useStore";
import { StyleProp, Text, TextStyle } from "react-native";

const baseFontSizeMap: Record<string, number> = {
  "text-xs": 12,
  "text-sm": 14,
  "text-md": 16,
  "text-base": 16,
  "text-lg": 18,
  "text-xl": 20,
  "text-2xl": 24,
  "text-3xl": 30,
  "text-4xl": 36,
};

function getScaleForPreset(presetIndex?: number): number {
  // Mirrors theme.js FONT_PRESETS scaling factors for presets 1..5
  switch (presetIndex) {
    case 1:
      return 0.9;
    case 2:
      return 0.95;
    case 3:
      return 1.0;
    case 4:
      return 1.07;
    case 5:
      return 1.15;
    default:
      return 1.0;
  }
}

function stripAndExtractFontSize(className?: string, scale: number = 1): { fontSize?: number; filteredClassName: string } {
  if (!className) return { filteredClassName: "", fontSize: undefined };
  const classList = className.split(" ");
  let fontSize: number | undefined = undefined;
  const filteredClasses = classList.filter((cls) => {
    if (baseFontSizeMap[cls]) {
      const base = baseFontSizeMap[cls];
      fontSize = Math.round(base * scale);
      return false; // remove this class
    }
    return true;
  });
  return { fontSize, filteredClassName: filteredClasses.join(" ") };
}

export default function CText({
  children,
  className,
  style,
  ...props
}: {
  children?: React.ReactNode;
  className?: string;
  style?: StyleProp<TextStyle>;
} & React.ComponentProps<typeof Text>) {
  const presetIndex = useStore((state) => state.fontSizePreset);
  const scale = getScaleForPreset(presetIndex);
  const { fontSize, filteredClassName } = stripAndExtractFontSize(className, scale);

  const mergedStyle: StyleProp<TextStyle> = fontSize
    ? [{ fontSize }, style]
    : style;

  return (
    <Text className={`font-fsalbert ${filteredClassName}`} style={mergedStyle} {...props}>
      {children}
    </Text>
  );
}