import { getThemeColors } from "@/theme";
import BottomSheetLib, {
    BottomSheetBackdrop,
    BottomSheetModal,
    BottomSheetView,
    BottomSheetProps as LibProps,
} from "@gorhom/bottom-sheet";
import { BottomSheetDefaultBackdropProps } from "@gorhom/bottom-sheet/lib/typescript/components/bottomSheetBackdrop/types";
import { forwardRef, useCallback, useMemo } from "react";
import { View } from "react-native";

export interface BottomSheetProps extends Partial<LibProps> {
  children: React.ReactNode;
  snapPoints?: (string | number)[];
  enableBackdropDismiss?: boolean;
  /** Use modal mode - renders above everything with its own backdrop */
  modal?: boolean;
  /** Set to true if the content contains a scrollable component (like BottomSheetScrollView) to avoid gesture conflicts */
  scrollable?: boolean;
}

export interface BottomSheetRef {
  snapToIndex: (index: number) => void;
  expand: () => void;
  collapse: () => void;
  close: () => void;
  /** Modal only: present the bottom sheet */
  present: () => void;
  /** Modal only: dismiss the bottom sheet */
  dismiss: () => void;
}

const BottomSheet = forwardRef<BottomSheetLib | BottomSheetModal, BottomSheetProps>(
  (
    {
      children,
      snapPoints: customSnapPoints,
      enableBackdropDismiss = true,
      modal = false,
      scrollable = false,
      ...props
    },
    ref
  ) => {
    const colors = getThemeColors();
    const snapPoints = useMemo(
      () => customSnapPoints || ["25%", "50%", "90%"],
      [customSnapPoints]
    );

    const renderBackdrop = useCallback(
      (backdropProps: BottomSheetDefaultBackdropProps) => (
        <BottomSheetBackdrop
          {...backdropProps}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
          pressBehavior={enableBackdropDismiss ? "close" : "none"}
        />
      ),
      [enableBackdropDismiss]
    );

    const renderHandle = useCallback(
      () => (
        <View className="items-center py-3">
          <View
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: colors.text.muted }}
          />
        </View>
      ),
      [colors.text.muted]
    );

    const sharedProps = {
      snapPoints,
      enablePanDownToClose: true,
      backdropComponent: renderBackdrop,
      handleComponent: renderHandle,
      backgroundStyle: {
        backgroundColor: colors.background.primary,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
      },
      ...props,
    };

    const Container = scrollable ? View : BottomSheetView;

    if (modal) {
      return (
        <BottomSheetModal
          ref={ref as React.Ref<BottomSheetModal>}
          {...sharedProps}
        >
          <Container className="flex-1 px-md">
            {children}
          </Container>
        </BottomSheetModal>
      );
    }

    return (
      <BottomSheetLib
        ref={ref as React.Ref<BottomSheetLib>}
        index={-1}
        {...sharedProps}
      >
        <Container className="flex-1 px-md">
          {children}
        </Container>
      </BottomSheetLib>
    );
  }
);

BottomSheet.displayName = "BottomSheet";

export default BottomSheet;
