import { useStore } from "@/hooks/useStore";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, View } from "react-native";

export default function Index() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const isGuest = useStore((state) => state.isGuest);
  const isVerified = useStore((state) => state.isVerified);
  const isCompleteProfile = useStore((state) => state.isCompleteProfile);
  const hasHydrated = useStore((state) => state._hasHydrated);
  const isSessionReady = useStore((state) => state.isSessionReady);
  const lastRouteRef = useRef<string | null>(null);

  const routeHref = useMemo(() => {
    if (user && isVerified && isCompleteProfile) return "/stacks/main-stack";
    if (isGuest) return "/stacks/guests-stack";
    return "/stacks/auth-stack";
  }, [user, isGuest, isVerified, isCompleteProfile]);

  // Only trigger navigation once RootLayout has mounted and session is ready
  useEffect(() => {
    // Avoid routing until both hydration (from Zustand) and session setup are ready
    if (!hasHydrated || !isSessionReady) return;
    // Prevent unnecessary navigation
    if (lastRouteRef.current === routeHref) return;
    // Store last route to prevent navigation loops
    lastRouteRef.current = routeHref;

    // Use setTimeout to ensure navigation happens on next tick, after RootLayout is mounted
    const timeout = setTimeout(() => {
      router.replace(routeHref);
    }, 0);
    return () => clearTimeout(timeout);
  }, [hasHydrated, isGuest, isSessionReady, routeHref, router]);

  // Show loading indicator while store is rehydrating or session setup is not finished
  if (!hasHydrated || !isSessionReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return null;
}
