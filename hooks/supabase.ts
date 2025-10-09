import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://jezcvcmrwkkmumslewdp.supabase.co"
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplemN2Y21yd2trbXVtc2xld2RwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQyMDcxNjIsImV4cCI6MjA2OTc4MzE2Mn0.UVZ2Bhrd_ebvs6iTHcZEG-hN2xvQ4fo1naqMb0iQnKg"

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})