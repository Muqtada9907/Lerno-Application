import { CommonActions, useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { supabase } from "../supabase";
import { useStore } from "../useStore";

interface UseLogoutReturn {
  logout: () => Promise<void>;
  isLoading: boolean;
}

export function useLogout(): UseLogoutReturn {
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const {
    profile,
    user,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
  } = useStore();

  const logout = async () => {
    if (isLoading || !user?.id) return;

    setIsLoading(true);

    try {
      const cooldownTime = profile?.is_tester
        ? new Date().toISOString()
        : new Date(
            Date.now() + (profile?.cooldown_amount || 0) * 60 * 60 * 1000
          ).toISOString();

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ cooldown: cooldownTime })
        .eq("id", user.id);

      if (updateError) {
        console.error("Error updating cooldown:", updateError);
      }

      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        throw signOutError;
      }

      setUser(null);
      setProfile(null);
      setIsVerified(false);
      setIsCompleteProfile(false);
      
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "stacks/auth-stack/index" }],
        })
      );
    } catch (error) {
      console.error("Error logging out:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return { logout, isLoading };
}
