import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const useStore = create(
  persist(
    (set, get) => ({
      isGuest: false,
      type: "أكاديمي",
      user: null,
      profile: null,
      streak: [],
      highestStreak: 0,
      isTester: true,
      isVerified: false,
      isCompleteProfile: false,
      theme: "light",
      seenTutorials: [],
      fontSizePreset: 3,
      deviceId: null,
      _hasHydrated: false,
      setHasHydrated: (state) => {
        set({ _hasHydrated: state });
      },
      setIsGuest: (isGuest) => set({ isGuest }),
      setType: (type) => set({ type }),
      setIsTester: (isTester) => set({ isTester }),
      setDeviceId: (deviceId) => set({ deviceId }),
      setUser: (user) => {
        if (user == null) {
          set({
            user: null,
            isVerified: false,
            isCompleteProfile: false,
            profile: null,
          });
        } else {
          set({ user });
        }
      },
      setProfile: (profile) => set({ profile }),
      setIsVerified: (isVerified) => set({ isVerified }),
      setIsCompleteProfile: (isCompleteProfile) => set({ isCompleteProfile }),
      setTheme: (theme) => set({ theme }),
      setFontSizePreset: (presetIndex) => set({ fontSizePreset: presetIndex }),
      setSeenTutorials: (seenTutorials) => set({ seenTutorials }),
      setStreak: (streak) => set({ streak }),
      setHighestStreak: (highestStreak) => set({ highestStreak }),
    }),
    {
      name: "lerno-app-state",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isGuest: state.isGuest,
        user: state.user,
        profile: state.profile,
        isTester: state.isTester,
        isVerified: state.isVerified,
        isCompleteProfile: state.isCompleteProfile,
        theme: state.theme,
        fontSizePreset: state.fontSizePreset,
        deviceId: state.deviceId,
        streak: state.streak,
        highestStreak: state.highestStreak,
        seenTutorials: state.seenTutorials,
      }),
      version: 1,
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);