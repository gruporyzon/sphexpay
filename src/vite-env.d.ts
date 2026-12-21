/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_DASHBOARD_DATA_MODE?: 'production'|'demo'
  readonly VITE_ENABLE_GOOGLE_OAUTH?: string
  readonly VITE_ENABLE_APPLE_OAUTH?: string
  readonly VITE_ENABLE_LIQUID_PREVIEW?: 'true' | 'false'
  readonly VITE_LIQUID_UI?: 'on' | 'off'
  readonly VITE_CHECKOUT_BACKDROP?: 'on' | 'off'
  readonly VITE_SHOWCASE?: 'true' | 'false'
}

interface ImportMeta { readonly env: ImportMetaEnv }
