import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

// Create a storage adapter that explicitly implements the StateStorage interface
const asyncStorageAdapter = {
  getItem: async (name) => {
    try {
      return await AsyncStorage.getItem(name);
    } catch (error) {
      console.error("AsyncStorage getItem error:", error);
      return null;
    }
  },
  setItem: async (name, value) => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch (error) {
      console.error("AsyncStorage setItem error:", error);
    }
  },
  removeItem: async (name) => {
    try {
      await AsyncStorage.removeItem(name);
    } catch (error) {
      console.error("AsyncStorage removeItem error:", error);
    }
  },
};

let setStoreState;

export const useStore = create(
  persist(
    (set, get) => {
      setStoreState = set;
      return {
        isGuest: false,
        type: "أكاديمي",
        user: null,
        profile: null,
        phone: "",
        streak: [],
        highestStreak: 0,
        isTester: true,
        isVerified: false,
        isCompleteProfile: false,
        isSessionReady: false,
        holdAuthListener: false,
        theme: "light",
        winterTheme: true,
        seenTutorials: [],
        fontSizePreset: 1,
        deviceId: null,
        welcomeStep: 0,
        dismissedUpdateVersion: null,
        _hasHydrated: false,
        ratedApp: false,
        // Video download state
        downloadingVideos: {}, // { videoId: { progress: number, status: string, error?: string } }
        setDownloadingVideos: (downloadingVideos) => set({ downloadingVideos }),
        updateDownloadProgress: (videoId, progress, status, error) => {
          const state = get();
          set({
            downloadingVideos: {
              ...state.downloadingVideos,
              [videoId]: { progress, status, ...(error && { error }) },
            },
          });
        },
        removeDownloadingVideo: (videoId) => {
          const state = get();
          const { [videoId]: removed, ...rest } = state.downloadingVideos;
          set({ downloadingVideos: rest });
        },
        setHasHydrated: (state) => {
          set({ _hasHydrated: state });
        },
        setIsGuest: (isGuest) => set({ isGuest }),
        setType: (type) => set({ type }),
        setIsTester: (isTester) => set({ isTester }),
        setRatedApp: (ratedApp) => set({ ratedApp }),
        setDeviceId: (deviceId) => set({ deviceId }),
        setUser: (user) => {
          if (user == null) {
            set({
              user: null,
              isVerified: false,
              isCompleteProfile: false,
              profile: null,
              isTester: false,
              phone: "",
            });
          } else {
            const phone = user?.user_metadata?.phone || user?.phone || "";
            const verified =
              user?.user_metadata?.verified || user?.verified || false;
            set({ user, phone, isVerified: verified });
          }
        },
        setProfile: (profile) => set({ profile }),
        setPhone: (phone) => set({ phone }),
        setIsVerified: (isVerified) => set({ isVerified }),
        setIsCompleteProfile: (isCompleteProfile) => set({ isCompleteProfile }),
        setSessionReady: (isSessionReady) => set({ isSessionReady }),
        setHoldAuthListener: (holdAuthListener) => set({ holdAuthListener }),
        setTheme: (theme) => set({ theme }),
        setWinterTheme: (winterTheme) => set({ winterTheme }),
        setFontSizePreset: (presetIndex) =>
          set({ fontSizePreset: presetIndex }),
        setSeenTutorials: (seenTutorials) => set({ seenTutorials }),
        setWelcomeStep: (welcomeStep) => set({ welcomeStep }),
        setDismissedUpdateVersion: (version) =>
          set({ dismissedUpdateVersion: version }),
        setStreak: (streak) => set({ streak }),
        setHighestStreak: (highestStreak) => set({ highestStreak }),
      };
    },
    {
      name: "lerno-app-state",
      storage: createJSONStorage(() => asyncStorageAdapter),
      partialize: (state) => ({
        isGuest: state.isGuest,
        type: state.type,
        user: state.user,
        profile: state.profile,
        phone: state.phone,
        isTester: state.isTester,
        isVerified: state.isVerified,
        isCompleteProfile: state.isCompleteProfile,
        holdAuthListener: state.holdAuthListener,
        theme: state.theme,
        winterTheme: state.winterTheme,
        fontSizePreset: state.fontSizePreset,
        deviceId: state.deviceId,
        streak: state.streak,
        highestStreak: state.highestStreak,
        seenTutorials: state.seenTutorials,
        welcomeStep: state.welcomeStep,
        dismissedUpdateVersion: state.dismissedUpdateVersion,
        ratedApp: state.ratedApp,
      }),
      version: 1,
      onRehydrateStorage: () => {
        console.log("=== Zustand Rehydration Starting ===");
        return (state, error) => {
          if (error) {
            console.error("=== Zustand Rehydration Error ===", error);
          }

          if (!error && state) {
            console.log("=== Zustand Rehydration Complete ===");
            console.log("Rehydrated state:", {
              isVerified: state?.isVerified,
              isCompleteProfile: state?.isCompleteProfile,
              hasUser: !!state?.user,
              hasProfile: !!state?.profile,
              deviceId: state?.deviceId,
              phone: state?.phone,
              ratedApp: state?.ratedApp,
            });
          }

          if (state?.setHasHydrated) {
            state.setHasHydrated(true);
          } else if (setStoreState) {
            setStoreState({ _hasHydrated: true });
          }
          console.log("_hasHydrated set to true");
        };
      },
    }
  )
);
