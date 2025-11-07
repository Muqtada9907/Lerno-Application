import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

const isReactNative = typeof navigator !== 'undefined' && navigator.product === 'ReactNative'

type KeyValueStore = {
  getItem: (key: string) => Promise<string | null>
  setItem: (key: string, value: string) => Promise<void>
  removeItem: (key: string) => Promise<void>
}

const memoryStorage: KeyValueStore = (() => {
  const store = new Map<string, string>()
  return {
    async getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    async setItem(key: string, value: string) {
      store.set(key, value)
    },
    async removeItem(key: string) {
      store.delete(key)
    },
  }
})()

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL as string
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: (isReactNative ? (AsyncStorage as unknown as KeyValueStore) : memoryStorage),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
