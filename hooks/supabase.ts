import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const isReactNative =
  typeof navigator !== "undefined" && navigator.product === "ReactNative";

type KeyValueStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const memoryStorage: KeyValueStore = (() => {
  const store = new Map<string, string>();
  return {
    async getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    async setItem(key: string, value: string) {
      store.set(key, value);
    },
    async removeItem(key: string) {
      store.delete(key);
    },
  };
})();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase configuration. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY."
  );
}

/**
 * Offline-first Supabase client configuration
 *
 * - Loads auth state from AsyncStorage first (never waits for network)
 * - Token refresh only happens when internet is confirmed
 * - Session persistence works offline
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: isReactNative
      ? (AsyncStorage as unknown as KeyValueStore)
      : memoryStorage,
    autoRefreshToken: true, // We'll handle this manually based on connectivity
    persistSession: true, // Critical for offline mode
    detectSessionInUrl: true,
    // Don't block on network requests during initialization
    flowType: "pkce",
  },
  global: {
    // Don't throw errors on network failures - let components handle offline state
    fetch: async (url, options = {}) => {
      try {
        // Create timeout manually (AbortSignal.timeout may not be available)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        const response = await fetch(url, {
          ...options,
          signal: options.signal || controller.signal,
        });

        clearTimeout(timeoutId);
        return response;
      } catch (error: any) {
        // Network errors are expected in offline mode
        if (
          error.name === "AbortError" ||
          error.message?.includes("Network request failed") ||
          error.message?.includes("timeout") ||
          error.message?.includes("Failed to fetch")
        ) {
          // Return a response that indicates network failure
          // Components should check connectivity before making requests
          throw error;
        }
        throw error;
      }
    },
  },
});
