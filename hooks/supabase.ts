import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { useEffect } from "react";
import { useStore } from "./useStore";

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
    "Missing Supabase configuration. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.",
  );
}

// Call this once at app startup, e.g. in _layout.tsx
export function useAuthListener() {
  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      const store = useStore.getState();
      if (session?.user) {
        store.setUser(session.user);
      } else {
        store.setUser(null);
      }
      store.setSessionReady(true); // <-- this was never called
    });

    // Listen for future auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const store = useStore.getState();
      if (session?.user) {
        store.setUser(session.user);
      } else {
        store.setUser(null);
        store.setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: isReactNative
      ? (AsyncStorage as unknown as KeyValueStore)
      : memoryStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
  global: {
    fetch: async (url, options = {}) => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(url, {
          ...options,
          signal: options.signal || controller.signal,
        });

        clearTimeout(timeoutId);
        return response;
      } catch (error: any) {
        if (
          error.name === "AbortError" ||
          error.message?.includes("Network request failed") ||
          error.message?.includes("timeout") ||
          error.message?.includes("Failed to fetch")
        ) {
          throw error;
        }
        throw error;
      }
    },
  },
});
