import { CommonActions, useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { supabase } from "../supabase";
import { useStore } from "../useStore";

interface UseDeleteAccountReturn {
  deleteAccount: () => Promise<void>;
  isLoading: boolean;
}

export function useDeleteAccount(): UseDeleteAccountReturn {
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const {
    profile,
    user,
    setUser,
    setProfile,
    setIsVerified,
    setIsCompleteProfile,
    setIsTester,
  } = useStore();

  const deleteAccount = async () => {
    if (isLoading || !user?.id) return;

    setIsLoading(true);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ cooldown: null, device_id: null })
        .eq("id", user.id);

      if (updateError) {
        console.error("Error updating profile:", updateError);
      }

      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        throw signOutError;
      }

      setUser(null);
      setProfile(null);
      setIsVerified(false);
      setIsCompleteProfile(false);
      setIsTester(false);

      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "stacks/auth-stack/index" }],
        })
      );
    } catch (error) {
      console.error("Error deleting account:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return { deleteAccount, isLoading };
}
