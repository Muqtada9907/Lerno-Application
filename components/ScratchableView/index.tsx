import { FlashList } from "@shopify/flash-list";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

interface ScratchableViewProps {
  children: React.ReactNode;
  className?: string;
}

export default function ScratchableView({ children, className }: ScratchableViewProps) {
  const scratchRef = useRef<View>(null);
  const [pixelsToScratch, setPixelsToScratch] = useState<{
    index: number,
    scratched: boolean
  }[]>([])
  useEffect(() => {
    if (scratchRef.current) {
      scratchRef.current.measure((x, y, width, height, pageX, pageY) => {
        setPixelsToScratch(Array.from({ length: width/height }).map((_,index) => ({
          index: index,
          scratched: false
        })))
      });
    }
  }, [scratchRef.current]);

  return (
    <View className={`relative ${className}`}>
      {children}
      <View ref={scratchRef} className="absolute top-0 left-0 right-0 bottom-0 bg-red-500 rounded-lg">
        <FlashList
          data={pixelsToScratch}
          renderItem={({item}) => (
            <View className="aspect-square bg-blue-700"/>
          )}
        />
      </View>
    </View>
  );
}
