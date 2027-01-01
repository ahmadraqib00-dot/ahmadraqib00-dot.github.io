# ROYALCHESS native Android build

This is a separate Capacitor Android application. It packages the chess UI and JavaScript dependencies locally; online matchmaking, friends, authentication and player data continue to use the existing Supabase services.

## Build

From this directory run `npm ci`, `npm run build`, `npx cap add android` (first build only), then `npx cap sync android`. The GitHub Actions workflow builds signed APK and AAB artifacts.

## OAuth setup required once

**Required native-only redirect setup:** Add the exact URL `royalchess://auth/callback` to Supabase Authentication → URL Configuration → Redirect URLs. This is required for email confirmation, password recovery, magic links and OAuth to return to the app; if it is missing, Supabase may fall back to the website Site URL. The native build now refuses to bundle website-origin redirects and disables automatic web-URL session detection. Google/Apple provider callback URLs remain the existing Supabase callback URLs. Native OAuth and email-confirmation deep-link handling must still be verified on a physical Android device. This does not create a separate Supabase project or separate user database.

The website source and existing TWA workflow are intentionally kept separate and unchanged.
