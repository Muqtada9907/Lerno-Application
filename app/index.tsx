import { useStore } from "@/hooks/useStore";
import { Redirect } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, View } from "react-native";

export default function Index() {
  const user = useStore((state) => state.user);
  const isGuest = useStore((state) => state.isGuest);
  const isVerified = useStore((state) => state.isVerified);
  const isCompleteProfile = useStore((state) => state.isCompleteProfile);
  const hasHydrated = useStore((state) => state._hasHydrated);

  const routeHref = useMemo(() => {
    if (user && isVerified && isCompleteProfile) return "/stacks/main-stack";
    if (isGuest) return "/stacks/guests-stack";
    return "/stacks/auth-stack";
  }, [user, isGuest, isVerified, isCompleteProfile]);

  // Show loading indicator while store is rehydrating
  if (!hasHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Redirect href={routeHref} />;
}
