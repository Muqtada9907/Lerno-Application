import { useEffect, useState } from "react";
import { Keyboard, KeyboardEvent } from "react-native";

// Simple hook to listen to keyboard and expose its height (and log it)
export function useKeyboardHeight() {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const onShow = (e: KeyboardEvent) => {
      const height = e.endCoordinates.height;
      setKeyboardHeight(height);
      console.log("Keyboard shown, height:", height);
    };

    const onHide = () => {
      setKeyboardHeight(0);
      console.log("Keyboard hidden");
    };

    const showSub = Keyboard.addListener("keyboardDidShow", onShow);
    const hideSub = Keyboard.addListener("keyboardDidHide", onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return keyboardHeight;
}


