import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useStore } from "../../hooks/useStore";
import { supabase } from "../supabase";

// Complete the OAuth session in the browser
WebBrowser.maybeCompleteAuthSession();

// Flag to prevent navigation when device auth fails
let deviceAuthFailed = false;
let deviceAuthCheckInProgress = false;

interface AuthResult {
  success: boolean;
  error?: string;
}

interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Logs configuration instructions for Supabase OAuth setup
 */
function logSetupInstructions(redirectUrl: string): void {
  console.log("🔗 Redirect URL:", redirectUrl);
  console.log("🔗 Base scheme:", Linking.createURL(""));
  console.log("");
  console.log("⚠️ IMPORTANT: Add this EXACT URL to Supabase:");
  console.log(`   ${redirectUrl}`);
  console.log("");
  console.log("📋 SUPABASE CONFIGURATION:");
  console.log(
    "   1. Go to Supabase Dashboard → Authentication → URL Configuration",
  );
  console.log("   2. Click 'Add URL' in the 'Redirect URLs' section");
  console.log(`   3. Paste this EXACT URL: ${redirectUrl}`);
  console.log("   4. Also add: lerno:// and lerno:/// (for production builds)");
  console.log("   5. Click 'Save changes'");
  console.log("");
  console.log("📋 GOOGLE CLOUD CONSOLE (Already configured ✓):");
  console.log("   - https://jezcvcmrwkkmumslewdp.supabase.co/auth/v1/callback");
}

/**
 * Extracts and logs the redirect URI from the OAuth URL
 */
function logOAuthRedirectUri(oauthUrl: string): void {
  try {
    const urlObj = new URL(oauthUrl);
    const redirectUri = urlObj.searchParams.get("redirect_uri");
    console.log("🔗 Redirect URI in OAuth request:", redirectUri);
    console.log(
      "⚠️ IMPORTANT: This redirect URI must be in Google Cloud Console → OAuth 2.0 Client → Authorized redirect URIs",
    );
    console.log(
      "⚠️ Expected: https://jezcvcmrwkkmumslewdp.supabase.co/auth/v1/callback",
    );
  } catch (e) {
    console.log("⚠️ Could not parse OAuth URL");
  }
}

/**
 * Extracts OAuth tokens from the callback URL
 */
function extractTokensFromUrl(url: string): OAuthTokens | null {
  let accessToken: string | null = null;
  let refreshToken: string | null = null;

  console.log("🔍 Extracting tokens from URL:", url.substring(0, 200) + "...");

  try {
    // Try parsing as a proper URL
    const urlObj = new URL(url);

    // Check hash fragment first (most common format for OAuth)
    if (urlObj.hash) {
      const hashParams = new URLSearchParams(urlObj.hash.substring(1));
      accessToken = hashParams.get("access_token");
      refreshToken = hashParams.get("refresh_token");
      console.log("🔍 Checked hash fragment:", { hasAccessToken: !!accessToken, hasRefreshToken: !!refreshToken });
    }

    // If not in hash, check query params
    if (!accessToken && urlObj.searchParams) {
      accessToken = urlObj.searchParams.get("access_token");
      refreshToken = urlObj.searchParams.get("refresh_token");
      console.log("🔍 Checked query params:", { hasAccessToken: !!accessToken, hasRefreshToken: !!refreshToken });
    }
  } catch (e) {
    // If URL parsing fails (e.g., custom scheme), parse manually
    console.log("⚠️ URL parsing failed, trying manual parsing");
    const hashMatch = url.match(/#access_token=([^&]+)/);
    const refreshMatch = url.match(/refresh_token=([^&]+)/);

    if (hashMatch) {
      accessToken = decodeURIComponent(hashMatch[1]);
      console.log("✅ Found access_token via manual parsing");
    }
    if (refreshMatch) {
      refreshToken = decodeURIComponent(refreshMatch[1]);
      console.log("✅ Found refresh_token via manual parsing");
    }
  }

  // Also try to extract from the full URL string (for custom schemes)
  if (!accessToken || !refreshToken) {
    const fullAccessMatch = url.match(/access_token=([^&#]+)/);
    const fullRefreshMatch = url.match(/refresh_token=([^&#]+)/);
    
    if (fullAccessMatch && !accessToken) {
      accessToken = decodeURIComponent(fullAccessMatch[1]);
      console.log("✅ Found access_token via full URL match");
    }
    if (fullRefreshMatch && !refreshToken) {
      refreshToken = decodeURIComponent(fullRefreshMatch[1]);
      console.log("✅ Found refresh_token via full URL match");
    }
  }

  if (accessToken && refreshToken) {
    console.log("✅ Both tokens extracted successfully");
    return { accessToken, refreshToken };
  }

  console.log("❌ Tokens not found in URL");
  console.log("📋 URL parts:", {
    hasHash: url.includes("#"),
    hasQuery: url.includes("?"),
    urlLength: url.length,
  });

  return null;
}

/**
 * Validates device authentication based on profile data
 */
function validateDeviceAuth(
  profile: any,
  currentDeviceId: string
): { valid: boolean; error?: string } {
  const { device_id, cooldown } = profile;
  const isSameDevice = device_id === currentDeviceId;
  
  // Same device always allowed
  if (isSameDevice) {
    console.log("✅ Same device detected");
    return { valid: true };
  }
  
  // Check if cooldown is active
  const currentTime = new Date();
  let cooldownActive = false;
  
  if (cooldown !== null && cooldown !== undefined) {
    const cooldownDate = new Date(cooldown);
    if (!Number.isNaN(cooldownDate.getTime()) && cooldownDate > currentTime) {
      cooldownActive = true;
    }
  }
  
  // Different device with active cooldown - reject
  if (cooldownActive) {
    console.log("❌ Cooldown active and different device");
    return {
      valid: false,
      error: "لا يمكنك تسجيل الدخول من هذا الجهاز حتى انتهاء فترة الانتظار",
    };
  }
  
  // Different device, no cooldown was ever set - reject
  if (cooldown === null && device_id !== null && device_id !== undefined) {
    console.log("❌ Different device detected (no cooldown ever set)");
    return {
      valid: false,
      error: "لا يمكنك تسجيل الدخول من هذا الجهاز حالياً",
    };
  }
  
  // Cooldown expired, allow login from different device
  console.log("✅ Cooldown expired, allowing login from different device");
  return { valid: true };
}

/**
 * Sets the Supabase session using OAuth tokens
 */
async function setSupabaseSession(tokens: OAuthTokens): Promise<AuthResult> {
  const { setProfile, setUser, setPhone, deviceId } = useStore.getState();
  console.log("🔑 Tokens found, setting session");
  
  // Reset flags
  deviceAuthFailed = false;
  deviceAuthCheckInProgress = true;

  const { data: sessionData, error: sessionError } =
    await supabase.auth.setSession({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
    });

  if (sessionError) {
    console.error("❌ Error setting session:", sessionError);
    deviceAuthCheckInProgress = false;
    throw sessionError;
  }

  // Verify session was set correctly
  if (!sessionData?.session) {
    console.error("❌ No session returned after setSession");
    deviceAuthCheckInProgress = false;
    return {
      success: false,
      error: "Failed to establish session",
    };
  }

  // Verify refresh token is present in the session
  if (!sessionData.session.refresh_token) {
    console.warn("⚠️ No refresh token in session, using provided refresh token");
  } else {
    console.log("✅ Refresh token confirmed in session");
  }

  // Ensure auto-refresh is started after setting session manually
  try {
    await supabase.auth.startAutoRefresh();
    console.log("✅ Auto-refresh started for OAuth session");
    
    // Verify the session is accessible
    const { data: { session: verifySession } } = await supabase.auth.getSession();
    if (verifySession?.refresh_token) {
      console.log("✅ Session verified with refresh token");
    } else {
      console.warn("⚠️ Session verification: refresh token not found in getSession()");
    }
  } catch (refreshError) {
    console.warn("⚠️ Could not start auto-refresh:", refreshError);
  }

  if (sessionData?.session) {
    const userId = sessionData.session.user.id;
    const displayName = sessionData.session.user.user_metadata?.display_name || sessionData.session.user.user_metadata?.name || null;

    // Check if deviceId is available
    if (!deviceId) {
      console.error("❌ Device ID not available");
      deviceAuthFailed = true;
      deviceAuthCheckInProgress = false;
      await supabase.auth.signOut();
      return {
        success: false,
        error: "Device ID not available",
      };
    }

    // Fetch profile
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    // Handle new users (profile doesn't exist)
    if (profileError || !profileData) {
      console.log("⚠️ Profile not found, creating new profile for OAuth user");
      
      const { data: newProfile, error: createError } = await supabase
        .from("profiles")
        .insert({
          id: userId,
          device_id: deviceId,
          cooldown: null,
          display_name: displayName,
        })
        .select("*")
        .single();

      if (createError || !newProfile) {
        console.error("❌ Error creating profile:", createError);
        deviceAuthFailed = true;
        deviceAuthCheckInProgress = false;
        await supabase.auth.signOut();
        return {
          success: false,
          error: "فشل في إنشاء ملف المستخدم",
        };
      }

      console.log("✅ Created new profile for OAuth user");
      deviceAuthCheckInProgress = false;
      setProfile(newProfile);
      setUser(sessionData.session.user);
      setPhone(newProfile.phone || "");
      return { success: true };
    }

    // Validate device authentication
    const deviceValidation = validateDeviceAuth(profileData, deviceId);
    
    if (!deviceValidation.valid) {
      console.log("❌ Device validation failed");
      deviceAuthFailed = true;
      deviceAuthCheckInProgress = false;
      await supabase.auth.signOut();
      return {
        success: false,
        error: deviceValidation.error,
      };
    }

    // All checks passed - update profile with device_id, cooldown=null, and display_name
    console.log("✅ Device authentication checks passed, updating profile");
    const { data: updatedProfile, error: updateError } = await supabase
      .from("profiles")
      .update({
        cooldown: null,
        device_id: deviceId,
        display_name: displayName,
      })
      .eq("id", userId)
      .select("*")
      .single();

    if (updateError) {
      console.error("❌ Error updating profile:", updateError);
      deviceAuthFailed = true;
      deviceAuthCheckInProgress = false;
      await supabase.auth.signOut();
      return {
        success: false,
        error: "فشل في تحديث بيانات الحساب",
      };
    }

    console.log("✅ Profile updated successfully");
    deviceAuthCheckInProgress = false;
    setProfile(updatedProfile);
    setUser(sessionData.session.user);
    setPhone(updatedProfile.phone || "");
    return { success: true };
  }

  deviceAuthCheckInProgress = false;
  console.log("✅ Session set successfully");
  return { success: true };
}

// Export function to check if device auth failed
export function isDeviceAuthFailed(): boolean {
  return deviceAuthFailed;
}

// Export function to check if device auth check is in progress
export function isDeviceAuthCheckInProgress(): boolean {
  return deviceAuthCheckInProgress;
}

// Export function to reset device auth flags
export function resetDeviceAuthFlags(): void {
  deviceAuthFailed = false;
  deviceAuthCheckInProgress = false;
}

/**
 * Waits for a session to be established with timeout
 */
async function waitForSession(timeoutMs: number = 8000): Promise<boolean> {
  const startTime = Date.now();
  const checkInterval = 500;
  
  console.log(`⏳ Waiting for session (timeout: ${timeoutMs}ms)...`);
  
  while (Date.now() - startTime < timeoutMs) {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (session?.user) {
      console.log("✅ Session found with user:", session.user.id);
      return true;
    }
    
    if (error) {
      console.error("❌ Error checking session:", error);
    }
    
    await new Promise((resolve) => setTimeout(resolve, checkInterval));
  }
  
  console.log("⏱️ Session wait timeout reached");
  return false;
}

/**
 * Handles the OAuth callback URL and extracts session
 */
async function handleOAuthCallback(callbackUrl: string): Promise<AuthResult> {
  console.log("🔍 Parsing callback URL:", callbackUrl);

  try {
    // First, try to extract tokens directly from URL
    const tokens = extractTokensFromUrl(callbackUrl);

    if (tokens) {
      console.log("✅ Tokens extracted from URL, setting session");
      return await setSupabaseSession(tokens);
    }

    // If no tokens, look for authorization code
    let code: string | null = null;
    
    try {
      const urlObj = new URL(callbackUrl);
      code = urlObj.searchParams.get("code");
      
      // Also check hash fragment
      if (!code && urlObj.hash) {
        const hashMatch = urlObj.hash.match(/code=([^&]+)/);
        if (hashMatch) {
          code = decodeURIComponent(hashMatch[1]);
        }
      }
    } catch (e) {
      // URL parsing failed, try manual extraction
      const codeMatch = callbackUrl.match(/[?&#]code=([^&#]+)/);
      if (codeMatch) {
        code = decodeURIComponent(codeMatch[1]);
      }
    }
    
    if (code) {
      console.log("🔑 Found authorization code:", code.substring(0, 20) + "...");
      console.log("🔄 Exchanging code for session using Supabase SDK...");
      
      try {
        // Use Supabase's built-in method to exchange code for session
        // This properly handles PKCE validation
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        
        if (error) {
          console.error("❌ Error exchanging code:", error);
          throw error;
        }
        
        if (data?.session) {
          console.log("✅ Code exchanged successfully!");
          console.log("✅ Session established with user:", data.session.user.id);
          
          // Extract tokens from the session
          const sessionTokens: OAuthTokens = {
            accessToken: data.session.access_token,
            refreshToken: data.session.refresh_token,
          };
          
          // Process the session through our device auth flow
          return await setSupabaseSession(sessionTokens);
        } else {
          console.error("❌ No session returned from code exchange");
          return {
            success: false,
            error: "Failed to establish session from authorization code",
          };
        }
      } catch (exchangeError: any) {
        console.error("❌ Code exchange failed:", exchangeError);
        
        // Fall back to waiting for session
        console.log("⏳ Falling back to session polling...");
        const sessionFound = await waitForSession(8000);
        
        if (sessionFound) {
          return { success: true };
        }
        
        return {
          success: false,
          error: exchangeError?.message || "Failed to process authorization code",
        };
      }
    }

    // No tokens and no code - wait for session to be established
    console.log("⏳ No tokens or code found, waiting for session...");
    const sessionFound = await waitForSession(8000);
    
    if (sessionFound) {
      console.log("✅ Session established successfully");
      return { success: true };
    }

    console.log("❌ No session established after waiting");
    return {
      success: false,
      error: "Authentication session could not be established",
    };
  } catch (error: any) {
    console.error("❌ Error in handleOAuthCallback:", error);
    return {
      success: false,
      error: error?.message || "Authentication failed",
    };
  }
}

/**
 * Monitors for session creation in the background
 */
function startSessionMonitoring(): () => void {
  let sessionFound = false;

  const intervalId = setInterval(async () => {
    if (sessionFound) return;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    
    if (session) {
      sessionFound = true;
      console.log("✅ Session detected while browser is open!");
      clearInterval(intervalId);

      // Close the browser if possible
      try {
        await WebBrowser.dismissBrowser();
      } catch (e) {
        // Ignore errors
      }
    }
  }, 1000);

  // Return cleanup function
  return () => {
    if (intervalId) clearInterval(intervalId);
  };
}

/**
 * Processes the WebBrowser result after OAuth flow
 */
async function processOAuthResult(
  result: WebBrowser.WebBrowserAuthSessionResult,
): Promise<AuthResult> {
  console.log("📱 OAuth result type:", result.type);
  console.log("📱 OAuth result:", JSON.stringify(result, null, 2));

  // Handle success with callback URL
  if (result.type === "success" && result.url) {
    console.log("📱 OAuth result URL:", result.url);
    return await handleOAuthCallback(result.url);
  }

  // Handle user cancellation
  if (result.type === "cancel") {
    console.log("❌ User cancelled OAuth");
    return { success: false, error: "User cancelled authentication" };
  }

  // Handle dismissal (might still have session via deep link)
  if (result.type === "dismiss") {
    console.log("⚠️ OAuth was dismissed");
    const sessionFound = await waitForSession(3000);

    if (sessionFound) {
      console.log("✅ Session found despite dismiss - deep link worked");
      return { success: true };
    }

    return { success: false, error: "Authentication was dismissed" };
  }

  // Handle unknown result types
  console.log("⚠️ Unknown OAuth result type:", result.type);
  const sessionFound = await waitForSession(3000);

  if (sessionFound) {
    console.log("✅ Session found - auth succeeded");
    return { success: true };
  }

  return { success: false, error: "Authentication failed" };
}

/**
 * Initiates Google OAuth sign-in flow
 */
export async function signInWithGoogle(): Promise<AuthResult> {
  try {
    const redirectUrl = Linking.createURL("/");

    logSetupInstructions(redirectUrl);

    // Start the OAuth flow with manual redirect handling
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: "select_account", // Force account selection
          access_type: "offline", // Ensure refresh token is returned
        },
      },
    });

    if (error) {
      console.error("❌ Supabase OAuth error:", error);
      throw error;
    }

    if (!data?.url) {
      return { success: false, error: "No OAuth URL received" };
    }

    const oauthUrl = data.url;

    console.log("🌐 Opening OAuth URL in browser");
    logOAuthRedirectUri(oauthUrl);

    console.log("🌐 Starting auth session, waiting for redirect to:", redirectUrl);

    // Start monitoring for session in the background
    const stopMonitoring = startSessionMonitoring();

    // Open OAuth URL in browser
    const result = await WebBrowser.openAuthSessionAsync(oauthUrl, redirectUrl);

    // Stop monitoring after browser closes
    stopMonitoring();

    return await processOAuthResult(result);
  } catch (error: any) {
    console.error("❌ Google sign-in error:", error);
    return {
      success: false,
      error: error?.message || "Authentication failed",
    };
  }
}