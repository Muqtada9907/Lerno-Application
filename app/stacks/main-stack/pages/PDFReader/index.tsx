import { Resource } from "@/components/Cards/Resource_Card";
import CText from "@/components/CustomTextCom";
import PDFReaderComponent, {
  PDFReaderRef,
} from "@/components/PDFReaderComponent";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { RouteProp, useRoute } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { usePreventScreenCapture } from "expo-screen-capture";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Monitor,
  Pen,
  RotateCcw,
  Trash2,
  Undo2,
  X
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, TouchableOpacity, View } from "react-native";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MainStackParamList } from "../../index";

const COLORS = [
  { id: 'black', value: '#000000' },
  { id: 'red', value: '#FF3B30' },
  { id: 'blue', value: '#007AFF' },
  { id: 'green', value: '#34C759' },
  { id: 'yellow', value: '#FFCC00' },
];

const PDFReader = () => {
  const route = useRoute<RouteProp<MainStackParamList, "PDFReader">>();
  const { resource_id } = route.params;
  usePreventScreenCapture();
  const pdfReaderRef = useRef<PDFReaderRef>(null);
  const { bottom: safeBottom } = useSafeAreaInsets();
  const colors = getThemeColors();

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [currentResolution, setCurrentResolution] = useState<'low' | 'medium' | 'high' | 'ultra'>('high');
  const [showControls, setShowControls] = useState(true);

  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [drawingColor, setDrawingColor] = useState(COLORS[1].value);
  const [resource, setResource] = useState<Resource>();

  useEffect(() => {
    const fetchResource = async () => {
      try {
        const { data, error } = await supabase.from('resources').select('*').eq('id', resource_id).single();

        if (error) {
          console.error(error)
        }
        if (data) {
          setResource(data)
        }
      } catch (error) {
        console.error('Error fetching resource:', error);
      }
    };
    fetchResource();
  }, [resource_id]);

  const handlePageChange = useCallback((page: number, total: number) => {
    setCurrentPage(page);
    setTotalPages(total);
    if (!isDrawingMode) {
      if (page === total) {
        setShowControls(false);
      } else {
        setShowControls(true);
      }
    }
  }, [isDrawingMode]);

  const handleLoad = useCallback((total: number) => {
    setTotalPages(total);
  }, []);

  const handleResetZoom = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    pdfReaderRef.current?.resetZoom();
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      pdfReaderRef.current?.goToPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (totalPages === 0 || currentPage < totalPages) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      pdfReaderRef.current?.goToPage(currentPage + 1);
    }
  };

  const cycleResolution = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const modes: ('low' | 'medium' | 'high' | 'ultra')[] = ['low', 'medium', 'high', 'ultra'];
    const currentIndex = modes.indexOf(currentResolution);
    const nextIndex = (currentIndex + 1) % modes.length;
    const nextMode = modes[nextIndex];
    setCurrentResolution(nextMode);
    pdfReaderRef.current?.setResolution(nextMode);
  };

  const getResolutionLabel = (res: string) => {
    switch (res) {
      case 'low': return 'SD';
      case 'medium': return 'HD';
      case 'high': return 'FHD';
      case 'ultra': return '2K';
      default: return res;
    }
  };

  const toggleDrawingMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newMode = !isDrawingMode;
    setIsDrawingMode(newMode);
    setShowControls(true);

    pdfReaderRef.current?.setDrawingMode(newMode);
    if (newMode) {
      pdfReaderRef.current?.setDrawingColor(drawingColor);
    }
  };

  const changeColor = (color: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDrawingColor(color);
    pdfReaderRef.current?.setDrawingColor(color);
  };

  const clearPageDrawings = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    pdfReaderRef.current?.clearPageDrawings();
  };

  const undoLastDrawing = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    pdfReaderRef.current?.undoLastDrawing();
  };

  return (
    <View className="flex-1 bg-background-primary relative">
      <View className="flex-1">
        <PDFReaderComponent
          pdfUrl={resource?.resource_url || ''}
          ref={pdfReaderRef}
          onPageChange={handlePageChange}
          onLoad={handleLoad}
          className="flex-1"
        />
      </View>

      {showControls && !isDrawingMode && (
        <Animated.View
          style={{ paddingBottom: safeBottom + 10 }}
          entering={SlideInDown.duration(300)}
          exiting={SlideOutDown.duration(300)}
          className="absolute bottom-0 left-0 right-0 bg-background-secondary p-sm shadow-xl z-50 border-t border-white/5"
        >
          <View className="flex-row items-center justify-between mb-md">
            <TouchableOpacity
              onPress={handlePrevPage}
              disabled={currentPage <= 1}
              className={`p-md rounded-2xl flex-row items-center justify-center w-14 h-14 ${currentPage <= 1 ? 'opacity-30' : 'bg-background-tertiary'}`}
            >
              <ChevronLeft size={24} color={colors.text.primary} />
            </TouchableOpacity>

            <View className="bg-background-tertiary px-lg py-sm rounded-2xl items-center min-w-[120px]">
              <CText className="text-text-primary font-fsalbert-bold text-lg">
                {currentPage} <CText className="text-text-secondary font-fsalbert text-base">/ {totalPages || '--'}</CText>
              </CText>
            </View>

            <TouchableOpacity
              onPress={handleNextPage}
              disabled={totalPages > 0 && currentPage >= totalPages}
              className={`p-md rounded-2xl flex-row items-center justify-center w-14 h-14 ${totalPages > 0 && currentPage >= totalPages ? 'opacity-30' : 'bg-background-tertiary'}`}
            >
              <ChevronRight size={24} color={colors.text.primary} />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center justify-between px-xs">
            <View className="flex-row gap-sm">
              <TouchableOpacity
                onPress={cycleResolution}
                className="flex-row items-center bg-background-tertiary px-md py-sm rounded-full h-[44px]"
              >
                <Monitor size={18} color={colors.text.secondary} />
                <CText className="ml-xs text-text-primary text-xs font-fsalbert-bold uppercase">
                  {getResolutionLabel(currentResolution)}
                </CText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleResetZoom}
                className="bg-background-tertiary w-[44px] h-[44px] items-center justify-center rounded-full"
              >
                <RotateCcw size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              {resource?.download_url && (
                <TouchableOpacity
                  onPress={() => {
                    Linking.openURL(resource.download_url);
                  }}
                  className="bg-background-tertiary w-[44px] h-[44px] items-center justify-center rounded-full"
                >
                  <Download size={20} color={colors.text.secondary} />
                </TouchableOpacity>
              )}
              
              {resource?.download_url && (
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    Linking.openURL(resource.download_url);
                  }}
                  className="bg-background-tertiary w-[44px] h-[44px] items-center justify-center rounded-full"
                >
                  <ExternalLink size={20} color={colors.text.secondary} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={toggleDrawingMode}
              className="bg-background-tertiary w-[44px] h-[44px] items-center justify-center rounded-full"
            >
              <Pen size={20} color={colors.text.primary} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Drawing Toolbar */}
      {isDrawingMode && (
        <Animated.View
          style={{ paddingBottom: safeBottom + 10 }}
          entering={SlideInDown.duration(300)}
          exiting={SlideOutDown.duration(300)}
          className="absolute bottom-0 left-0 right-0 bg-background-secondary p-sm shadow-xl z-50"
        >
          <View className="flex-row items-center justify-between mb-sm">
            <CText className="text-text-primary font-fsalbert-bold text-base ml-xs">Drawing Mode</CText>
            <TouchableOpacity
              onPress={toggleDrawingMode}
              className="bg-background-tertiary p-xs rounded-full"
            >
              <X size={20} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center justify-between">
            {/* Color Picker */}
            <View className="flex-row items-center gap-2 bg-background-tertiary p-xs rounded-xl">
              {COLORS.map((color) => (
                <TouchableOpacity
                  key={color.id}
                  onPress={() => changeColor(color.value)}
                  className={`w-8 h-8 rounded-full items-center justify-center ${drawingColor === color.value ? 'border-2 border-primary' : ''}`}
                  style={{ backgroundColor: color.value }}
                >
                  {drawingColor === color.value && <Check size={14} color="white" />}
                </TouchableOpacity>
              ))}
            </View>

            {/* Actions */}
            <View className="flex-row items-center gap-md">
              <TouchableOpacity
                onPress={undoLastDrawing}
                className="bg-background-tertiary w-10 h-10 items-center justify-center rounded-full"
              >
                <Undo2 size={20} color={colors.text.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={clearPageDrawings}
                className="bg-red-500/10 w-10 h-10 items-center justify-center rounded-full"
              >
                <Trash2 size={20} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      )}
    </View>
  );
};

export default PDFReader;
