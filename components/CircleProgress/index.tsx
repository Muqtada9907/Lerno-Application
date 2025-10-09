import { getThemeColors } from "@/theme";
import Svg, { Circle } from "react-native-svg";

interface CircleProgressProps {
  size?: number;
  stroke?: string;
  progress: number;
  strokeWidth?: number;
  props?: any;
}

function CircleProgress({
  size = 20,
  stroke = getThemeColors().background.tertiary,
  progress = 0,
  strokeWidth = 10,
  props,
}: CircleProgressProps) {
  return (
    <Svg
      height={size}
      width={size}
      style={{ transform: [{ rotate: "-90deg" }] }}
      viewBox="0 0 100 100"
      {...props}
    >
      <Circle
        cx="50"
        cy="50"
        r="45"
        stroke={getThemeColors().background.tertiary}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx="50"
        cy="50"
        r="45"
        stroke={stroke}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={2 * Math.PI * 45}
        strokeDashoffset={2 * Math.PI * 45 * (1 - progress)}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default CircleProgress;
