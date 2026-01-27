import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { BlurView } from "expo-blur";
import {
  CheckCircle,
  CircleX,
  Info,
  TriangleAlert,
  XIcon,
} from "lucide-react-native";
import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { Platform, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeInUp,
  FadeOutUp,
  Layout,
  runOnJS,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "../Button";
import CText from "../CustomTextCom";

interface itemProps {
  id: number;
  title: string;
  desc?: string;
  type: "error" | "warning" | "success" | "note";
  with_timeout?: boolean | true;
}

interface NotifyContextType {
  notify: (props: itemProps) => void;
  confirm: (
    props: Omit<itemProps, "type"> & { type?: itemProps["type"] }
  ) => Promise<boolean>;
  removeItem: (id: number) => void;
}

const NotifyContext = createContext<NotifyContextType | undefined>(undefined);

// No-op implementations for when provider is not available
const noOpNotify = (props: itemProps) => {
  if (__DEV__) {
    console.warn("useNotify: NotifyProvider not available, notify call ignored");
  }
};
const noOpConfirm = async (
  props: Omit<itemProps, "type"> & { type?: itemProps["type"] }
) => {
  if (__DEV__) {
    console.warn("useNotify: NotifyProvider not available, confirm call ignored");
  }
  return false;
};
const noOpRemoveItem = () => {
  if (__DEV__) {
    console.warn("useNotify: NotifyProvider not available, removeItem call ignored");
  }
};

const defaultContext: NotifyContextType = {
  notify: noOpNotify,
  confirm: noOpConfirm,
  removeItem: noOpRemoveItem,
};

export const useNotify = () => {
  const context = useContext(NotifyContext);
  if (!context) {
    if (__DEV__) {
      console.warn("useNotify: NotifyProvider not available, using no-op implementation");
    }
    return defaultContext;
  }
  return context;
};

interface NotifyProviderProps {
  children: ReactNode;
}

export const NotifyProvider = ({ children }: NotifyProviderProps) => {
  const [items, setItems] = useState<itemProps[]>([]);
  const [confirmItems, setConfirmItems] = useState<
    (itemProps & { resolve: (value: boolean) => void })[]
  >([]);

  const removeItem = useCallback((id: number) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((props: itemProps) => {
    setItems((prevItems) => [props, ...prevItems]);
    setTimeout(() => {
      setItems((prevItems) => prevItems.filter((item) => item.id !== props.id));
    }, 3000);
  }, []);

  const removeConfirmItem = useCallback((id: number) => {
    setConfirmItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const confirm: NotifyContextType["confirm"] = useCallback((props) => {
    return new Promise<boolean>((resolve) => {
      const id = props.id ?? Date.now();
      setConfirmItems((prev) => [
        {
          id,
          title: props.title,
          desc: props.desc,
          type: props.type ?? "warning",
          resolve,
        },
        ...prev,
      ]);
    });
  }, []);

  return (
    <NotifyContext.Provider value={{ notify, confirm, removeItem }}>
      {children}
      <Notifys items={items} removeItem={removeItem} />
      <Confirmation
        items={confirmItems}
        onConfirm={(id: number, value: boolean) => {
          const item = confirmItems.find((i) => i.id === id);
          if (item) {
            try {
              item.resolve(value);
            } finally {
              removeConfirmItem(id);
            }
          }
        }}
        removeItem={removeConfirmItem}
      />
    </NotifyContext.Provider>
  );
};

const SWIPE_THRESHOLD = 60; // Minimum swipe distance to dismiss (reduced for easier dismissal)
const DISMISS_DISTANCE = 200; // Distance to animate when dismissing (enough to go off screen)

const SwipeableNotification = ({
  item,
  index,
  removeItem,
}: {
  item: itemProps;
  index: number;
  removeItem: (id: number) => void;
}) => {
  const { theme } = useStore();
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  const handleRemove = useCallback(() => {
    removeItem(item.id);
  }, [item.id, removeItem]);

  const panGesture = Gesture.Pan()
    .activeOffsetY([-10, -1]) // Only allow upward swipes (negative Y)
    .onUpdate((event) => {
      // Only allow swiping up (negative translationY), clamp downward swipes to 0
      translateY.value = Math.min(event.translationY, 0);
      // Reduce opacity as user swipes up
      const progress = Math.min(Math.abs(translateY.value) / SWIPE_THRESHOLD, 1);
      opacity.value = 1 - progress * 0.5;
    })
    .onEnd((event) => {
      // Only dismiss if swiping up (negative translationY) and beyond threshold
      const shouldDismiss = event.translationY < -SWIPE_THRESHOLD;

      if (shouldDismiss) {
        // Animate out upward and remove (use smaller distance to avoid overflow)
        translateY.value = withSpring(
          -DISMISS_DISTANCE,
          {
            damping: 1000,
            stiffness: 1000,
          },
          () => {
            runOnJS(handleRemove)();
          }
        );
        opacity.value = withSpring(0);
      } else {
        // Spring back to original position
        translateY.value = withSpring(0, {
          damping: 1000,
          stiffness: 1000,
        });
        opacity.value = withSpring(1);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
      opacity: opacity.value,
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        entering={FadeInUp.delay(index * 100)
          .springify()
          .damping(75)}
        exiting={FadeOutUp.springify().damping(75)}
        layout={Layout.springify().damping(75)}
        style={[
          {
            backgroundColor: Platform.OS === "android" ? getThemeColors().background.secondary : "transparent",
          },
          animatedStyle,
        ]}
        className="rounded-lg mx-md p-md flex-row-reverse items-center gap-md relative overflow-hidden"
      >
        <BlurView
          intensity={50}
          tint={theme === "light" ? "light" : "dark"}
          className="absolute top-0 left-0 right-0 bottom-0"
        ></BlurView>

        {item.type === "error" ? (
          <CircleX color={getThemeColors().error} />
        ) : item.type === "success" ? (
          <CheckCircle color={getThemeColors().success} />
        ) : item.type === "warning" ? (
          <TriangleAlert color={getThemeColors().warning} />
        ) : (
          <Info color={getThemeColors().text.primary} />
        )}
        <CText
          style={{ color: getThemeColors().text.primary }}
          className="text-right flex-1"
        >
          {item.title}
        </CText>
        <TouchableOpacity
          onPress={() => {
            removeItem(item.id);
          }}
        >
          <XIcon color={getThemeColors().text.primary} />
        </TouchableOpacity>
      </Animated.View>
    </GestureDetector>
  );
};

const Notifys = ({
  items,
  removeItem,
}: {
  items: itemProps[];
  removeItem: (id: number) => void;
}) => {
  return (
    <SafeAreaView className="absolute w-full" edges={["top"]}>
      <View className="w-full gap-sm">
        {items.slice(0, 2).map((item, index) => (
          <SwipeableNotification
            key={`${item.id}-${index}`}
            item={item}
            index={index}
            removeItem={removeItem}
          />
        ))}
        {items.length > 2 && (
          <Animated.View
            entering={FadeInUp.delay(200).springify().damping(75)}
            exiting={FadeOutUp.springify().damping(75)}
            className="items-center justify-center flex-row-reverse gap-sm"
          >
            <View className="w-2 h-2 bg-warning rounded-sm" />
            <CText
              style={{ color: getThemeColors().text.primary }}
              className="text-lg font-fsalbert-bold"
            >
              +{items.length - 2} اشعارات
            </CText>
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
};

const Confirmation = ({
  items,
  removeItem,
  onConfirm,
}: {
  items: (itemProps & { resolve: (value: boolean) => void })[];
  removeItem: (id: number) => void;
  onConfirm: (id: number, value: boolean) => void;
}) => {
  const { theme } = useStore();
  return (
    <View
      className="absolute w-full gap-sm items-center justify-center h-full"
      style={{
        backgroundColor: items.length > 0 ? "rgba(0, 0, 0, 0.5)" : undefined,
      }}
    >
      {items.slice(0, 1).map((item, index) => (
        <Animated.View
          key={`${item.id}-${index}`}
          entering={SlideInDown.delay(index * 100)
            .springify()
            .damping(100)}
          exiting={SlideOutDown.springify().damping(100).duration(100)}
          layout={Layout.springify().damping(100).duration(100)}
          style={{
            backgroundColor: Platform.OS === "android" ? getThemeColors().background.secondary : "transparent",
          }}
          className="rounded-lg mx-md p-md items-center gap-md relative overflow-hidden"
        >
          <BlurView
            intensity={100}
            tint={theme === "light" ? "light" : "dark"}
            className="absolute top-0 left-0 right-0 bottom-0"
          ></BlurView>
          {item.type === "error" ? (
            <CircleX color={getThemeColors().error} size={32} />
          ) : item.type === "success" ? (
            <CheckCircle color={getThemeColors().success} size={32} />
          ) : item.type === "warning" ? (
            <TriangleAlert color={getThemeColors().warning} size={32} />
          ) : (
            <Info color={getThemeColors().text.primary} size={32} />
          )}
          <CText
            style={{ color: getThemeColors().text.primary }}
            className="text-right font-fsalbert-bold"
          >
            {item.title}
          </CText>
          {item.desc && (
            <CText
              style={{ color: getThemeColors().text.primary }}
              className="max-w-[200px] text-center font-normal"
            >
              {item.desc}
            </CText>
          )}
          <View className="flex-row-reverse items-center gap-md">
            <Button
              title="الغاء"
              color={getThemeColors().background.secondary}
              size="large"
              onPress={() => {
                onConfirm(item.id, false);
              }}
            />
            <Button
              title="تآكيد"
              color={getThemeColors().white}
              contentColor="black"
              size="large"
              onPress={() => {
                onConfirm(item.id, true);
              }}
            />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

export default Notifys;
