import { getThemeColors } from "@/theme";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react-native";
import { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import CText from "../CustomTextCom";

interface AccordionProps {
  title: string;
  rightIcon?: React.ReactNode;
  leftContent?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function Accordion({ title, children, className, rightIcon, leftContent }: AccordionProps) {
  const [open, setOpen] = useState(false);

  return (
    <View className={className}>
      <TouchableOpacity
        onPress={() => setOpen((prev) => !prev)}
        className="flex-row-reverse items-center gap-md bg-background-secondary rounded-lg px-md py-md"
        activeOpacity={0.8}
      >
        {rightIcon}
        <CText className="text-text-primary flex-1 text-right text-base font-semibold">
          {title}
        </CText>
        {leftContent}
        {open ? <ChevronUpIcon size={24} color={getThemeColors().text.primary} /> : <ChevronDownIcon size={24} color={getThemeColors().text.primary} />}
      </TouchableOpacity>
      {open && (
        <View className="px-md py-sm">
          {children}
        </View>
      )}
    </View>
  );
}
