import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react-native";
import { useState } from "react";
import { Modal, ScrollView, TouchableOpacity, View } from "react-native";

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps {
  leftIcon?: React.ReactNode;
  placeholder?: string;
  options: SelectOption[];
  value?: string;
  onSelect: (value: string) => void;
}

export default function Select({
  leftIcon,
  placeholder,
  options,
  value,
  onSelect,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption = options.find(option => option.value === value);

  return (
    <>
      <TouchableOpacity
        className="flex-row items-center bg-background-secondary rounded-lg gap-md p-md"
        onPress={() => setIsOpen(true)}
      >
        <ChevronDownIcon
          size={24}
          color={getThemeColors().text.secondary}
        />
        <CText className="flex-1 text-text-secondary text-right py-sm">
          {selectedOption?.label || placeholder}
        </CText>
        {leftIcon}
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black/60 justify-center px-sm">
          <TouchableOpacity className="absolute inset-0" onPress={() => setIsOpen(false)} />

          <View className="bg-background-secondary rounded-2xl border border-gray-800 shadow-2xl overflow-hidden">
            <View className="flex-row items-center justify-between px-sm py-3 border-b border-gray-800">
              <CText className="text-text-primary text-base font-semibold">
                {selectedOption?.label || placeholder || "اختر"}
              </CText>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="إغلاق"
                onPress={() => setIsOpen(false)}
                className="p-2 -mr-xs"
              >
                <XIcon size={20} color={getThemeColors().text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView className="max-h-96">
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    className={`px-sm py-sm border-b border-gray-800 last:border-b-0 flex-row items-center ${
                      isSelected ? "bg-primary-900/20" : ""
                    }`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      onSelect(option.value);
                      setIsOpen(false);
                    }}
                  >
                    {isSelected ? (
                      <CheckIcon size={20} color={getThemeColors().primary[500]} />
                    ) : (
                      <View className="w-5" />
                    )}
                    <CText
                      className={`flex-1 text-right ${
                        isSelected
                          ? "text-text-primary font-medium"
                          : "text-text-secondary"
                      }`}
                    >
                      {option.label}
                    </CText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}