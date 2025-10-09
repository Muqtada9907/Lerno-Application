import { Bookmark, Star } from "lucide-react-native";
import { Path, Svg } from "react-native-svg";

export function StarIcon({
  filled,
  color,
}: {
  filled: boolean;
  color?: string;
}) {
  return filled ? (
    <Svg width={24} height={24} fill="none" color={color}>
      <Path
        fill={color}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m15 19-7-4-7 4V3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z"
      />
    </Svg>
  ) : (
    <Star color={color} />
  );
}

export function BookMarkIcon({
  filled,
  color,
}: {
  filled: boolean;
  color?: string;
}) {
  return filled ? (
    <Svg width={24} height={24} fill="none" color={color} stroke={color}>
      <Path
        fill={color}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m15 19-7-4-7 4V3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z"
      />
    </Svg>
  ) : (
    <Bookmark color={color} />
  );
}

export function Logo({ color, props, size = 175 }: { color: string, props?: any, size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 163 175" preserveAspectRatio="xMidYMid meet" fill="none" color={color} {...props}>
      <Path
        fill={color}
        d="M.16 14.588c0-7.732 6.268-14 14-14h30c7.732 0 14 6.268 14 14v28.013c0 .794-.067 1.587-.202 2.369l-.718 4.184a131 131 0 0 1-30.524 64.099L23 117.5 34.5 139 50 121l17.5-18a108.604 108.604 0 0 1 77.967-33h6.839C158.212 70 163 74.788 163 80.694v42.21c0 3.35-3.149 5.809-6.399 4.996a60.086 60.086 0 0 0-55.467 14.269l-18.669 17.342a52 52 0 0 1-35.39 13.901H19.16c-10.493 0-19-8.507-19-19V14.588Z"
      />
    </Svg>
  );
}

export function WavingHand({ color, props, size = 24 }: { color: string, props?: any, size?: number }) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      {...props}
    >
      <Path
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="m18.915 11.7-1.542 4.131c-.718 1.925-1.078 2.887-1.664 3.546A4.876 4.876 0 0 1 12.155 21c-.893.016-1.877-.334-3.844-1.032-1.032-.366-1.548-.549-1.99-.823a4.742 4.742 0 0 1-1.62-1.672c-.255-.446-.414-.96-.731-1.986l-1.4-4.526a1.58 1.58 0 0 1 .714-1.824c.83-.495 1.916-.175 2.326.685l.934 1.963 2.632-7.05C9.45 4 10.282 3.622 11.034 3.89A1.404 1.404 0 0 1 11.9 5.7m0 0 .662-1.77c.273-.734 1.105-1.112 1.857-.845a1.404 1.404 0 0 1 .867 1.811l-.661 1.77M11.9 5.702l-1.487 3.984m4.212-3.017c.274-.734 1.105-1.112 1.858-.845a1.404 1.404 0 0 1 .866 1.812l-.661 1.77m-2.063-2.737-1.488 3.984m5.449 1.933.826-2.213a1.404 1.404 0 0 0-.866-1.811c-.752-.267-1.584.11-1.858.844m0 0-.826 2.214"
      />
      <Path
        stroke={color}
        strokeLinecap="round"
        strokeWidth={1.5}
        d="M21.33 14c.547 1.635-.273 3.426-1.83 4"
      />
    </Svg>
  );
}

export function ScreenRotationIcon({ color, props, size = 24 }: { color: string, props?: any, size?: number }) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      {...props}
    >
      <Path
        stroke={color}
        strokeLinecap="round"
        strokeWidth={1.5}
        d="M2 12c.131 3.194 2.198 9.442 9.3 9.978.418.031.627.047.687-.08.06-.126-.091-.273-.393-.567l-1.356-1.32M22 12c-.131-3.193-2.198-9.442-9.3-9.978-.418-.031-.627-.047-.687.08-.06.126.091.273.393.567l1.356 1.32M8.076 13.446C6.713 12.083 6.03 11.4 6 10.585c-.03-.817.603-1.45 1.868-2.716 1.266-1.265 1.899-1.898 2.716-1.868.816.03 1.498.712 2.86 2.075l2.48 2.478c1.362 1.363 2.044 2.045 2.074 2.862.03.816-.603 1.449-1.868 2.715-1.266 1.265-1.899 1.898-2.716 1.868-.816-.03-1.498-.712-2.86-2.075l-2.48-2.478Z"
      />
    </Svg>
  );
}
