import Constants from "expo-constants";
import { supabase } from "../supabase";
import { withRetry } from "../supabaseWithRetry";

export interface DeviceAuthResult {
  success: boolean;
  shouldSignOut?: boolean;
  error?: string;
  profile?: any;
}

/**
 * Checks device authentication and updates device_id if allowed
 * Returns success: false if login should be blocked, true if allowed
 */
export async function checkAndUpdateDeviceAuth(
  userId: string,
  deviceId: string | null
): Promise<DeviceAuthResult> {
  try {
    if (!deviceId) {
      return {
        success: false,
        shouldSignOut: true,
        error: "Device ID not available",
      };
    }

    // Fetch current profile with timeout and retry
    console.log("🔍 Fetching profile for user:", userId);
    const profileResult = await withRetry(
      async () =>
        await supabase.from("profiles").select("*").eq("id", userId).single(),
      {
        maxRetries: 1,
        timeoutMs: 5000,
        retryDelayMs: 1000,
      }
    );

    let profileData = profileResult.data;
    let profileError = profileResult.error;

    console.log(
      "🔍 Profile fetch result:",
      profileData ? "Found" : "Not found",
      profileError?.message || "No error"
    );

    if (profileError || !profileData) {
      console.log(
        "⚠️ Profile not found, might be new user. Error:",
        profileError?.message
      );
      console.log("⚠️ Error code:", profileError?.code);

      if (
        profileError?.code === "PGRST116" ||
        profileError?.message?.includes("No rows") ||
        profileError?.message?.includes("not found")
      ) {
        console.log("⏳ Profile not found, waiting for profile creation...");
        await new Promise((resolve) => setTimeout(resolve, 2000));

        const retryResult = await withRetry(
          async () =>
            await supabase
              .from("profiles")
              .select("*")
              .eq("id", userId)
              .single(),
          {
            maxRetries: 1,
            timeoutMs: 5000,
            retryDelayMs: 1000,
          }
        );

        profileData = retryResult.data;
        profileError = retryResult.error;

        if (profileError || !profileData) {
          console.error(
            "❌ Profile still not found after retry:",
            profileError?.message
          );

          console.log("📝 Creating new profile for OAuth user...");
          const appVersion = Constants.expoConfig?.version || "unknown";
          const createResult = await withRetry(
            async () =>
              await supabase
                .from("profiles")
                .insert({
                  id: userId,
                  device_id: deviceId, // Initially bind the device
                  app_version: appVersion,
                  cooldown: null,
                })
                .select("*")
                .single(),
            {
              maxRetries: 2,
              timeoutMs: 8000,
              retryDelayMs: 1500,
            }
          );

          const newProfile = createResult.data;

          if (createResult.error || !newProfile) {
            console.error("❌ Failed to create profile:", createResult.error);
            return {
              success: false,
              shouldSignOut: true,
              error: "فشل في إنشاء ملف المستخدم",
            };
          }

          console.log("✅ Created new profile for OAuth user");
          return {
            success: true,
            profile: newProfile,
          };
        }

        console.log("✅ Profile found after retry");
      } else {
        console.error("❌ Profile fetch error:", profileError);
        return {
          success: false,
          shouldSignOut: true,
          error: "Failed to fetch profile data",
        };
      }
    }

    const isNewUser = profileData.username === null;
    console.log("🔍 Is new user:", isNewUser);
    console.log("🔍 Profile data:", profileData);

    // For new users, allow login and bind to the current device immediately.
    if (isNewUser) {
      console.log("✅ New user detected, allowing login and binding device");
      const appVersion = Constants.expoConfig?.version || "unknown";
      const { error: updateError, data: updatedProfile } = await withRetry(
        async () =>
          await supabase
            .from("profiles")
            .update({
              device_id: deviceId,
              cooldown: null,
              app_version: appVersion,
            })
            .eq("id", userId)
            .select("*")
            .single(),
        {
          maxRetries: 2,
          timeoutMs: 8000,
          retryDelayMs: 1500,
        }
      );

      if (updateError) {
        console.error("❌ Error updating device_id for new user:", updateError);
        return {
          success: false,
          shouldSignOut: true,
          error: "فشل في تحديث بيانات الحساب",
        };
      }

      console.log("✅ Profile updated successfully for new user");
      return {
        success: true,
        profile: updatedProfile ?? profileData,
      };
    }

    // --- Existing User Checks ---
    const isSameDevice = profileData.device_id === deviceId;
    const cooldownValue = profileData.cooldown;

    if (cooldownValue == null && !isSameDevice) {
      return {
        success: false,
        shouldSignOut: true,
        error: "لا يمكنك تسجيل الدخول من هذا الجهاز حالياً",
      };
    }

    if (cooldownValue) {
      const cooldownDate = new Date(cooldownValue);
      if (Number.isNaN(cooldownDate.getTime())) {
        return {
          success: false,
          shouldSignOut: true,
          error: "بيانات الانتظار غير صالحة. يرجى المحاولة لاحقاً",
        };
      }
      if (cooldownDate >= new Date() && !isSameDevice) {
        return {
          success: false,
          shouldSignOut: true,
          error: "لا يمكنك تسجيل الدخول من هذا الجهاز حتى انتهاء فترة الانتظار",
        };
      }
    }

    // Login is allowed for existing user, update device_id and clear cooldown
    console.log("✅ Login allowed, updating device_id and clearing cooldown");
    const appVersion = Constants.expoConfig?.version || "unknown";
    const { error: updateError, data: updatedProfile } = await withRetry(
      async () =>
        await supabase
          .from("profiles")
          .update({
            device_id: deviceId,
            cooldown: null,
            app_version: appVersion,
          })
          .eq("id", userId)
          .select("*")
          .single(),
      {
        maxRetries: 2,
        timeoutMs: 8000,
        retryDelayMs: 1500,
      }
    );

    if (updateError) {
      console.error("❌ Error updating device_id/cooldown:", updateError);
      return {
        success: false,
        shouldSignOut: true,
        error: "فشل في تحديث بيانات الحساب",
      };
    }

    console.log("✅ Profile updated successfully");
    return {
      success: true,
      profile: updatedProfile ?? profileData,
    };
  } catch (error) {
    console.error("Device auth check error:", error);
    return {
      success: false,
      shouldSignOut: true,
      error: "حدث خطأ غير متوقع",
    };
  }
}
