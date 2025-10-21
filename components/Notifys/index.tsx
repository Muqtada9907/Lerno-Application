import { getThemeColors } from "@/theme";
import {
  CheckCircle,
  CircleX,
  Info,
  TriangleAlert,
  XIcon,
} from "lucide-react-native";
import React, { createContext, ReactNode, useContext, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp, Layout } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "../Button";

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

export const useNotify = () => {
  const context = useContext(NotifyContext);
  if (!context) {
    throw new Error("useNotify must be used within a NotifyProvider");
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

  const removeItem = (id: number) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const notify = (props: itemProps) => {
    setItems((prevItems) => [props, ...prevItems]);
    if (props.with_timeout) {
      setTimeout(() => {
        removeItem(props.id);
      }, 3000);
    }
  };

  const removeConfirmItem = (id: number) => {
    setConfirmItems((prev) => prev.filter((item) => item.id !== id));
  };

  const confirm: NotifyContextType["confirm"] = (props) => {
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
  };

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
          <Animated.View
            key={item.id}
            entering={FadeInUp.delay(index * 100)
              .springify()
              .damping(75)}
            exiting={FadeOutUp.springify().damping(75)}
            layout={Layout.springify().damping(75)}
            className="rounded-lg shadow-lg border-[2px] shadow-gray-500 mx-md p-md flex-row-reverse items-center gap-md"
            style={{
              backgroundColor: getThemeColors().background.primary,
              borderColor:
                item.type === "error"
                  ? getThemeColors().error
                  : item.type === "success"
                    ? getThemeColors().success
                    : item.type === "warning"
                      ? getThemeColors().warning
                      : getThemeColors().gray[100],
            }}
          >
            {item.type === "error" ? (
              <CircleX color={getThemeColors().text.dark} />
            ) : item.type === "success" ? (
              <CheckCircle color={getThemeColors().text.dark} />
            ) : item.type === "warning" ? (
              <TriangleAlert color={getThemeColors().text.dark} />
            ) : (
              <Info color={getThemeColors().text.dark} />
            )}
            <Text className="text-text-dark text-right font-bold flex-1">
              {item.title}
            </Text>
            <Pressable
              onPress={() => {
                removeItem(item.id);
              }}
            >
              <XIcon color={getThemeColors().text.dark} />
            </Pressable>
          </Animated.View>
        ))}
        {items.length > 2 && (
          <Animated.View
            entering={FadeInUp.delay(200).springify().damping(75)}
            exiting={FadeOutUp.springify().damping(75)}
            className="items-center justify-center flex-row-reverse gap-sm"
          >
            <View className="w-2 h-2 bg-warning rounded-sm" />
            <Text className="text-lg font-semibold text-gray-500">
              +{items.length - 2} اشعارات
            </Text>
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
  return (
    <View
      className="absolute w-full gap-sm items-center justify-center h-full"
      style={{
        backgroundColor: items.length > 0 ? "rgba(0, 0, 0, 0.5)" : undefined,
      }}
    >
      {items.slice(0, 1).map((item, index) => (
        <Animated.View
          key={item.id}
          entering={FadeInUp.delay(index * 100)
            .springify()
            .damping(75)}
          exiting={FadeOutUp.springify().damping(75)}
          layout={Layout.springify().damping(75)}
          className="rounded-lg shadow-lg shadow-gray-500 mx-md p-md items-center gap-md"
          style={{
            backgroundColor: getThemeColors().background.secondary,
          }}
        >
          {item.type === "error" ? (
            <CircleX color={getThemeColors().error} size={32} />
          ) : item.type === "success" ? (
            <CheckCircle color={getThemeColors().success} size={32} />
          ) : item.type === "warning" ? (
            <TriangleAlert color={getThemeColors().warning} size={32} />
          ) : (
            <Info color={getThemeColors().text.dark} size={32} />
          )}
          <Text className="text-text-dark text-right font-bold">
            {item.title}
          </Text>
          {item.desc && (
            <Text className="text-text-dark max-w-[200px] text-center font-normal">
              {item.desc}
            </Text>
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
              color={getThemeColors().gray[300]}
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
