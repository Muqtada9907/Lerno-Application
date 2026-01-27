import { supabase } from "@/hooks/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";

const SESSION_CACHE_KEY = "@lerno_session_cache";
const LAST_ONLINE_KEY = "@lerno_last_online";
const SESSION_EXPIRY_DAYS = 30; // Keep session valid for 30 days offline

interface CachedSession {
  user: any;
  profile: any;
  cachedAt: string;
  expiresAt: string;
}

export class OfflineSessionManager {
  private static instance: OfflineSessionManager;
  private isOnline: boolean = true;
  private sessionCache: CachedSession | null = null;

  private constructor() {
    this.initializeNetworkListener();
  }

  static getInstance(): OfflineSessionManager {
    if (!OfflineSessionManager.instance) {
      OfflineSessionManager.instance = new OfflineSessionManager();
    }
    return OfflineSessionManager.instance;
  }

  private initializeNetworkListener() {
    NetInfo.addEventListener((state) => {
      const wasOffline = !this.isOnline;
      this.isOnline = !!(state.isConnected && state.isInternetReachable);

      if (wasOffline && this.isOnline) {
        console.log("📡 Back online - will refresh session on next auth check");
        this.updateLastOnlineTime();
      } else if (!this.isOnline) {
        console.log("📴 Went offline - using cached session");
      }
    });
  }

  /**
   * Check if device is currently online
   */
  async isDeviceOnline(): Promise<boolean> {
    const state = await NetInfo.fetch();
    return !!(state.isConnected && state.isInternetReachable);
  }

  /**
   * Get session with offline fallback
   */
  async getSession(): Promise<{
    session: any | null;
    fromCache: boolean;
    error?: string;
  }> {
    const isOnline = await this.isDeviceOnline();

    if (isOnline) {
      try {
        // Online: Try to get fresh session from Supabase
        const { data, error } = (await Promise.race([
          supabase.auth.getSession(),
          new Promise<{ data: { session: null }; error: any }>((resolve) =>
            setTimeout(
              () =>
                resolve({
                  data: { session: null },
                  error: { message: "Timeout" },
                }),
              5000
            )
          ),
        ])) as any;

        if (error || !data.session) {
          console.log(
            "⚠️ Supabase session fetch failed, falling back to cache"
          );
          return this.getCachedSession();
        }

        // Cache the fresh session
        await this.cacheSession(data.session.user, null);
        this.sessionCache = {
          user: data.session.user,
          profile: null,
          cachedAt: new Date().toISOString(),
          expiresAt: new Date(
            Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
          ).toISOString(),
        };

        await this.updateLastOnlineTime();
        return { session: data.session, fromCache: false };
      } catch (error) {
        console.error("❌ Session fetch error:", error);
        return this.getCachedSession();
      }
    } else {
      // Offline: Use cached session
      return this.getCachedSession();
    }
  }

  /**
   * Get cached session from AsyncStorage
   */
  private async getCachedSession(): Promise<{
    session: any | null;
    fromCache: boolean;
    error?: string;
  }> {
    try {
      const cached = await AsyncStorage.getItem(SESSION_CACHE_KEY);
      if (!cached) {
        return { session: null, fromCache: true, error: "No cached session" };
      }

      const sessionData: CachedSession = JSON.parse(cached);

      // Check if cache is expired
      const expiresAt = new Date(sessionData.expiresAt);
      if (expiresAt < new Date()) {
        console.log("⚠️ Cached session expired");
        await AsyncStorage.removeItem(SESSION_CACHE_KEY);
        return { session: null, fromCache: true, error: "Session expired" };
      }

      // Reconstruct session object
      const session = {
        user: sessionData.user,
        access_token: "offline_mode", // Placeholder
        refresh_token: "offline_mode", // Placeholder
      };

      this.sessionCache = sessionData;
      return { session, fromCache: true };
    } catch (error) {
      console.error("❌ Error reading cached session:", error);
      return { session: null, fromCache: true, error: "Cache read error" };
    }
  }

  /**
   * Cache session to AsyncStorage
   */
  async cacheSession(user: any, profile: any) {
    try {
      const sessionData: CachedSession = {
        user,
        profile,
        cachedAt: new Date().toISOString(),
        expiresAt: new Date(
          Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
        ).toISOString(),
      };

      await AsyncStorage.setItem(
        SESSION_CACHE_KEY,
        JSON.stringify(sessionData)
      );
      this.sessionCache = sessionData;
      console.log("✅ Session cached successfully");
    } catch (error) {
      console.error("❌ Error caching session:", error);
    }
  }

  /**
   * Update profile in cached session
   */
  async updateCachedProfile(profile: any) {
    if (this.sessionCache) {
      this.sessionCache.profile = profile;
      await AsyncStorage.setItem(
        SESSION_CACHE_KEY,
        JSON.stringify(this.sessionCache)
      );
    }
  }

  /**
   * Clear cached session
   */
  async clearCache() {
    try {
      await AsyncStorage.removeItem(SESSION_CACHE_KEY);
      this.sessionCache = null;
      console.log("✅ Session cache cleared");
    } catch (error) {
      console.error("❌ Error clearing session cache:", error);
    }
  }

  /**
   * Update last online timestamp
   */
  private async updateLastOnlineTime() {
    try {
      await AsyncStorage.setItem(LAST_ONLINE_KEY, new Date().toISOString());
    } catch (error) {
      console.error("❌ Error updating last online time:", error);
    }
  }

  /**
   * Get how long device has been offline
   */
  async getOfflineDuration(): Promise<number> {
    try {
      const lastOnline = await AsyncStorage.getItem(LAST_ONLINE_KEY);
      if (!lastOnline) return 0;

      const lastOnlineDate = new Date(lastOnline);
      const now = new Date();
      return now.getTime() - lastOnlineDate.getTime();
    } catch (error) {
      return 0;
    }
  }

  /**
   * Disable Supabase auto-refresh when offline
   */
  async manageAutoRefresh() {
    const isOnline = await this.isDeviceOnline();

    if (!isOnline) {
      try {
        await supabase.auth.stopAutoRefresh();
        console.log("🛑 Stopped Supabase auto-refresh (offline mode)");
      } catch (error) {
        console.log("⚠️ Could not stop auto-refresh:", error);
      }
    } else {
      try {
        await supabase.auth.startAutoRefresh();
        console.log("▶️ Started Supabase auto-refresh (online mode)");
      } catch (error) {
        console.log("⚠️ Could not start auto-refresh:", error);
      }
    }
  }
}

// Export singleton instance
export const offlineSessionManager = OfflineSessionManager.getInstance();
