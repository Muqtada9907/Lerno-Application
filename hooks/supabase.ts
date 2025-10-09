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

const supabaseUrl = "https://jezcvcmrwkkmumslewdp.supabase.co"
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplemN2Y21yd2trbXVtc2xld2RwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQyMDcxNjIsImV4cCI6MjA2OTc4MzE2Mn0.UVZ2Bhrd_ebvs6iTHcZEG-hN2xvQ4fo1naqMb0iQnKg"

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: (isReactNative ? (AsyncStorage as unknown as KeyValueStore) : memoryStorage),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})