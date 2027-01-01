# ROYALCHESS native Android build

This is a separate Capacitor Android application. It packages the chess UI and JavaScript dependencies locally; online matchmaking, friends, authentication and player data continue to use the existing Supabase services.

## Build

From this directory run `npm ci`, `npm run build`, `npx cap add android` (first build only), then `npx cap sync android`. The GitHub Actions workflow builds signed APK and AAB artifacts.

## OAuth setup required once

Add `royalchess://auth/callback` to Supabase Authentication → URL Configuration → Redirect URLs. Google/Apple provider callback URLs remain the existing Supabase callback URLs. Native OAuth deep-link session handling must be verified on a physical Android device before release.

The website source and existing TWA workflow are intentionally kept separate and unchanged.
