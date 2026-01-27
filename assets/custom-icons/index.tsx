import { Bookmark, Star } from "lucide-react-native";
import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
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
  size = 24,
}: {
  filled: boolean;
  color?: string;
  size?: number;
}) {
  return filled ? (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      stroke={color}
    >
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
    <Bookmark color={color} size={size} />
  );
}

export function Logo({
  color,
  props,
  size = 175,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 163 175"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      color={color}
      {...props}
    >
      <Path
        fill={color}
        d="M.16 14.588c0-7.732 6.268-14 14-14h30c7.732 0 14 6.268 14 14v28.013c0 .794-.067 1.587-.202 2.369l-.718 4.184a131 131 0 0 1-30.524 64.099L23 117.5 34.5 139 50 121l17.5-18a108.604 108.604 0 0 1 77.967-33h6.839C158.212 70 163 74.788 163 80.694v42.21c0 3.35-3.149 5.809-6.399 4.996a60.086 60.086 0 0 0-55.467 14.269l-18.669 17.342a52 52 0 0 1-35.39 13.901H19.16c-10.493 0-19-8.507-19-19V14.588Z"
      />
    </Svg>
  );
}

export function WavingHand({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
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

export function ScreenRotationIcon({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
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

export function Play({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      {...props}
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z"
        fill={color}
      />
    </Svg>
  );
}

export function Pause({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      {...props}
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z"
        fill={color}
      />
    </Svg>
  );
}

export function Expand({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      {...props}
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15 3.75a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0V5.56l-3.97 3.97a.75.75 0 1 1-1.06-1.06l3.97-3.97h-2.69a.75.75 0 0 1-.75-.75Zm-12 0A.75.75 0 0 1 3.75 3h4.5a.75.75 0 0 1 0 1.5H5.56l3.97 3.97a.75.75 0 0 1-1.06 1.06L4.5 5.56v2.69a.75.75 0 0 1-1.5 0v-4.5Zm11.47 11.78a.75.75 0 1 1 1.06-1.06l3.97 3.97v-2.69a.75.75 0 0 1 1.5 0v4.5a.75.75 0 0 1-.75.75h-4.5a.75.75 0 0 1 0-1.5h2.69l-3.97-3.97Zm-4.94-1.06a.75.75 0 0 1 0 1.06L5.56 19.5h2.69a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 1 1.5 0v2.69l3.97-3.97a.75.75 0 0 1 1.06 0Z"
        fill={color}
      />
    </Svg>
  );
}

export function Cog({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      {...props}
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567L9.05 4.889c-.02.12-.115.26-.297.348a7.493 7.493 0 0 0-.986.57c-.166.115-.334.126-.45.083L6.3 5.508a1.875 1.875 0 0 0-2.282.819l-.922 1.597a1.875 1.875 0 0 0 .432 2.385l.84.692c.095.078.17.229.154.43a7.598 7.598 0 0 0 0 1.139c.015.2-.059.352-.153.43l-.841.692a1.875 1.875 0 0 0-.432 2.385l.922 1.597a1.875 1.875 0 0 0 2.282.818l1.019-.382c.115-.043.283-.031.45.082.312.214.641.405.985.57.182.088.277.228.297.35l.178 1.071c.151.904.933 1.567 1.85 1.567h1.844c.916 0 1.699-.663 1.85-1.567l.178-1.072c.02-.12.114-.26.297-.349.344-.165.673-.356.985-.57.167-.114.335-.125.45-.082l1.02.382a1.875 1.875 0 0 0 2.28-.819l.923-1.597a1.875 1.875 0 0 0-.432-2.385l-.84-.692c-.095-.078-.17-.229-.154-.43a7.614 7.614 0 0 0 0-1.139c-.016-.2.059-.352.153-.43l.84-.692c.708-.582.891-1.59.433-2.385l-.922-1.597a1.875 1.875 0 0 0-2.282-.818l-1.02.382c-.114.043-.282.031-.449-.083a7.49 7.49 0 0 0-.985-.57c-.183-.087-.277-.227-.297-.348l-.179-1.072a1.875 1.875 0 0 0-1.85-1.567h-1.843ZM12 15.75a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5Z"
        fill={color}
      />
    </Svg>
  );
}

export function Forward({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      {...props}
    >
      <Path
        d="M5.055 7.06C3.805 6.347 2.25 7.25 2.25 8.69v8.122c0 1.44 1.555 2.343 2.805 1.628L12 14.471v2.34c0 1.44 1.555 2.343 2.805 1.628l7.108-4.061c1.26-.72 1.26-2.536 0-3.256l-7.108-4.061C13.555 6.346 12 7.249 12 8.689v2.34L5.055 7.061Z"
        fill={color}
      />
    </Svg>
  );
}

export function Back({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      {...props}
    >
      <Path
        d="M9.195 18.44c1.25.714 2.805-.189 2.805-1.629v-2.34l6.945 3.968c1.25.715 2.805-.188 2.805-1.628V8.69c0-1.44-1.555-2.343-2.805-1.628L12 11.029v-2.34c0-1.44-1.555-2.343-2.805-1.628l-7.108 4.061c-1.26.72-1.26 2.536 0 3.256l7.108 4.061Z"
        fill={color}
      />
    </Svg>
  );
}

export function QuestionMarkIcon({
  color,
  strokeWidth = 2,
  props,
  size = 24,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      {...props}
    >
      <Path
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth * (size / 24)}
        d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01m9.49-5v3.47a4 4 0 0 1-2.286 3.614l-5.492 2.604a4 4 0 0 1-3.425.002L4.79 19.083A4 4 0 0 1 2.5 15.468V8.531a4 4 0 0 1 2.29-3.615l5.507-2.607a4 4 0 0 1 3.425.002l5.492 2.604A4 4 0 0 1 21.5 8.53V12Z"
        />
    </Svg>
  );
}

export function Volume({
  color,
  props,
  size = 24,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2 * (size / 24)}
      className="lucide lucide-volume1-icon lucide-volume-1"
      {...props}
    >
      <Path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298zM16 9a5 5 0 0 1 0 6" />
    </Svg>
  );
}

export function HD({
  color,
  props,
  size = 24,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill={color}
      viewBox="0 -960 960 960"
      {...props}
    >
      <Path d="M240-360h60v-80h80v80h60v-240h-60v100h-80v-100h-60v240Zm280 0h160q17 0 28.5-11.5T720-400v-160q0-17-11.5-28.5T680-600H520v240Zm60-60v-120h80v120h-80ZM160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm0-80h640v-480H160v480Zm0 0v-480 480Z" />
    </Svg>
  );
}

export function FHD({
  color,
  props,
  size = 24,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill={color}
      viewBox="0 -960 960 960"
      {...props}
    >
      <Path d="M380-360h60v-80h60v80h60v-240h-60v100h-60v-100h-60v240Zm220 0h140q17 0 28.5-11.5T780-400v-160q0-17-11.5-28.5T740-600H600v240Zm60-60v-120h60v120h-60Zm-480 60h60v-80h80v-60h-80v-40h100v-60H180v240Zm-60 200q-33 0-56.5-23.5T40-240v-480q0-33 23.5-56.5T120-800h720q33 0 56.5 23.5T920-720v480q0 33-23.5 56.5T840-160H120Zm0-80h720v-480H120v480Zm0 0v-480 480Z" />
    </Svg>
  );
}

export function RotateDevice({
  color,
  props,
  size = 24,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeLinecap="round"
      strokeWidth={2 * (size / 24)}
      {...props}
    >
      <Path d="M2 12c.131 3.194 2.198 9.442 9.3 9.978.418.031.627.047.687-.08.06-.126-.091-.273-.393-.567l-1.356-1.32M22 12c-.131-3.193-2.198-9.442-9.3-9.978-.418-.031-.627-.047-.687.08-.06.126.091.273.393.567l1.356 1.32M8.076 13.446C6.713 12.083 6.03 11.4 6 10.585c-.03-.817.603-1.45 1.868-2.716 1.266-1.265 1.899-1.898 2.716-1.868.816.03 1.498.712 2.86 2.075l2.48 2.478c1.362 1.363 2.044 2.045 2.074 2.862.03.816-.603 1.449-1.868 2.715-1.266 1.265-1.899 1.898-2.716 1.868-.816-.03-1.498-.712-2.86-2.075l-2.48-2.478Z" />
    </Svg>
  );
}

export function GoogleIcon({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={24}
      preserveAspectRatio="xMidYMid"
      viewBox="-3 0 262 262"
      {...props}
    >
      <Path
        fill={color || "#4285F4"}
        d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622 38.755 30.023 2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
      />
      <Path
        fill={color || "#34A853"}
        d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055-34.523 0-63.824-22.773-74.269-54.25l-1.531.13-40.298 31.187-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
      />
      <Path
        fill={color || "#FBBC05"}
        d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82 0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602l42.356-32.782"
      />
      <Path
        fill={color || "#EB4335"}
        d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0 79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
      />
    </Svg>
  );
}

export function InstagramIcon({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeLinejoin="round"
      strokeWidth={1.5}
      color={color}
      {...props}
    >
      <Path d="M2.5 12c0-4.478 0-6.718 1.391-8.109S7.521 2.5 12 2.5c4.478 0 6.718 0 8.109 1.391S21.5 7.521 21.5 12c0 4.478 0 6.718-1.391 8.109C18.717 21.5 16.479 21.5 12 21.5c-4.478 0-6.718 0-8.109-1.391C2.5 18.717 2.5 16.479 2.5 12Z" />
      <Path d="M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM17.508 6.5h-.01" />
    </Svg>
  );
}

export function FaceBookIcon({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeLinejoin="round"
      strokeWidth={1.5}
      color={color}
      {...props}
    >
      <Path d="M2.5 12c0-4.478 0-6.718 1.391-8.109S7.521 2.5 12 2.5c4.478 0 6.718 0 8.109 1.391S21.5 7.521 21.5 12c0 4.478 0 6.718-1.391 8.109C18.717 21.5 16.479 21.5 12 21.5c-4.478 0-6.718 0-8.109-1.391C2.5 18.717 2.5 16.479 2.5 12Z" />
      <Path d="M16.927 8.026h-2.945a1.9 1.9 0 0 0-1.9 1.886l-.086 11.515m-1.914-7.425h4.803" />
    </Svg>
  );
}

export function TelegramIcon({
  color,
  props,
  size = 24,
}: {
  color: string;
  props?: any;
  size?: number;
}) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      color={color}
      {...props}
    >
      <Path d="m11.985 15.408 3.242 3.686c1.2 1.365 1.801 2.048 2.43 1.881.628-.166.844-1.064 1.275-2.861l2.39-9.968c.665-2.768.997-4.151.259-4.834-.738-.683-2.017-.175-4.575.84L5.14 8.865c-2.046.813-3.069 1.219-3.134 1.917a1.177 1.177 0 0 0 0 .214c.063.699 1.084 1.108 3.128 1.927.925.371 1.388.557 1.72.912.038.04.073.082.108.124.306.38.436.88.697 1.876l.489 1.867c.253.97.38 1.456.713 1.522.333.066.622-.336 1.201-1.141l1.924-2.674Zm0 0-.317-.33c-.362-.378-.543-.566-.543-.8 0-.235.18-.423.543-.8l3.573-3.724" />
    </Svg>
  );
}

export function Lerno({
  color,
  strokeWidth = 2.5,
  props,
  size = 24,
  filled = true,
  speed = 6000,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
  filled?: boolean;
  speed?: number;
}) {
  const AnimatedPath = Animated.createAnimatedComponent(Path);
  const baseColor = color || "#FFBB20";
  const dashLength = 988.7587890625;
  const dashProgress = useSharedValue(0);

  useEffect(() => {
    dashProgress.value = withRepeat(
      withSequence(
        withTiming(dashLength, {
          duration: speed,
          easing: Easing.linear,
        }),
        withTiming(0, {
          duration: speed,
          easing: Easing.linear,
        })
      ),
      -1,
      false
    );

    return () => {
      dashProgress.value = 0;
    };
  }, [dashLength, dashProgress, speed]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: [Math.max(dashProgress.value, 0.1), dashLength],
    strokeDashoffset: dashLength - dashProgress.value,
  }));

  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 227 242"
      id="lerno-icon"
      fill="none"
      {...props}
    >
      <AnimatedPath
        d="M5.5 24.164C5.5 13.8562 13.7773 5.5 23.9878 5.5H63.6046C73.8152 5.5 82.0925 13.8562 82.0925 24.1642V61.5094C82.0925 62.5678 82.0033 63.6243 81.8259 64.6675L80.8772 70.2461C75.4886 101.933 61.5403 131.503 40.5691 155.699L35.6616 161.361L50.848 190.024L71.3167 166.027L94.4265 142.03C121.439 113.908 158.585 98.0363 197.387 98.0363H206.418C214.217 98.0363 220.54 104.419 220.54 112.293V168.565C220.54 173.031 216.382 176.309 212.09 175.226C186.059 168.656 158.501 175.812 138.842 194.248L114.189 217.368C101.486 229.28 84.7909 235.9 67.4538 235.9H43.7962H30.5906C16.7335 235.9 5.5 224.559 5.5 210.57V24.164Z"
        animatedProps={animatedProps}
        fill={filled ? "rgba(255, 255, 255, 0.5)" : "transparent"}
        stroke={baseColor}
        strokeWidth={strokeWidth * (size / 227)}
        id="lerno-icon-path"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function Loading({
  color,
  strokeWidth = 40,
  props,
  size = 60,
  filled = false,
  speed = 1500,
}: {
  color: string;
  strokeWidth?: number;
  props?: any;
  size?: number;
  filled?: boolean;
  speed?: number;
}) {
  const AnimatedPath = Animated.createAnimatedComponent(Path);
  const baseColor = color || "#FFBB20";
  const dashLength = 988.7587890625;
  const dashProgress = useSharedValue(0);

  useEffect(() => {
    dashProgress.value = withRepeat(
      withSequence(
        withTiming(dashLength, {
          duration: speed,
          easing: Easing.linear,
        }),
        withTiming(0, {
          duration: speed,
          easing: Easing.linear,
        })
      ),
      -1,
      false
    );

    return () => {
      dashProgress.value = 0;
    };
  }, [dashLength, dashProgress, speed]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: [Math.max(dashProgress.value, 0.1), dashLength],
    strokeDashoffset: dashLength - dashProgress.value,
  }));

  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 227 242"
      id="lerno-icon"
      fill="none"
      {...props}
    >
      <AnimatedPath
        d="M5.5 24.164C5.5 13.8562 13.7773 5.5 23.9878 5.5H63.6046C73.8152 5.5 82.0925 13.8562 82.0925 24.1642V61.5094C82.0925 62.5678 82.0033 63.6243 81.8259 64.6675L80.8772 70.2461C75.4886 101.933 61.5403 131.503 40.5691 155.699L35.6616 161.361L50.848 190.024L71.3167 166.027L94.4265 142.03C121.439 113.908 158.585 98.0363 197.387 98.0363H206.418C214.217 98.0363 220.54 104.419 220.54 112.293V168.565C220.54 173.031 216.382 176.309 212.09 175.226C186.059 168.656 158.501 175.812 138.842 194.248L114.189 217.368C101.486 229.28 84.7909 235.9 67.4538 235.9H43.7962H30.5906C16.7335 235.9 5.5 224.559 5.5 210.57V24.164Z"
        animatedProps={animatedProps}
        fill={filled ? "rgba(255, 255, 255, 0.5)" : "transparent"}
        stroke={baseColor}
        strokeWidth={strokeWidth * (size / 227)}
        id="lerno-icon-path"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
