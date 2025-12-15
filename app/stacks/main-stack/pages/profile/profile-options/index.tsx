import BottomSheet from "@/components/BottomSheet";
import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import * as Haptics from "expo-haptics";
import { ChevronLeftIcon } from "lucide-react-native";
import React, { useRef } from "react";
import { TouchableOpacity, View } from "react-native";

type ModalProps = {
  snapPoints?: (string | number)[];
  enableDynamicSizing?: boolean;
  enablePanDownToClose?: boolean;
};

type Option = {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  leftContent?: React.ReactNode;
  withoutLeftContent?: boolean;
  modal?: React.ReactNode;
  modalProps?: ModalProps;
};

type ProfileOptionsProps = {
  options: Option[];
  className?: string;
};

// Separate component so each option gets its own ref
function ProfileOptionItem({
  option,
  defaultLeftContent,
}: {
  option: Option;
  defaultLeftContent: React.ReactNode;
}) {
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  return (
    <>
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          if (option.modal) {
            bottomSheetRef.current?.present();
          } else {
            option.onPress();
          }
        }}
        className="flex-row items-center justify-end gap-md p-md"
      >
        {!option.withoutLeftContent && (
          <View className="mr-auto">
            {option.leftContent !== undefined
              ? option.leftContent
              : defaultLeftContent}
          </View>
        )}
        <CText className="text-text-primary flex-1 text-base text-right">
          {option.label}
        </CText>
        {option.icon}
      </TouchableOpacity>
      {option.modal && (
        <BottomSheet modal ref={bottomSheetRef} snapPoints={["25%", "50%"]} {...option.modalProps}>
          {option.modal}
        </BottomSheet>
      )}
    </>
  );
}

function ProfileOptions({ options, className }: ProfileOptionsProps) {
  const defaultLeftContent = (
    <ChevronLeftIcon size={24} color={getThemeColors().text.primary} />
  );

  return (
    <View
      className={`bg-background-secondary mx-md rounded-lg mb-md ${className}`}
    >
      {options.map((option, index) => (
        <ProfileOptionItem
          key={index}
          option={option}
          defaultLeftContent={defaultLeftContent}
        />
      ))}
    </View>
  );
}

export default ProfileOptions;
