import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Validate that environment variables are set
if (!supabaseUrl || supabaseUrl === 'your-supabase-project-url') {
  throw new Error(
    'VITE_SUPABASE_URL is required. Please create a .env file with your Supabase URL.\n' +
    'See .env.example for the required format.'
  )
}

if (!supabaseAnonKey || supabaseAnonKey === 'your-supabase-anon-key') {
  throw new Error(
    'VITE_SUPABASE_ANON_KEY is required. Please create a .env file with your Supabase Anon Key.\n' +
    'See .env.example for the required format.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
