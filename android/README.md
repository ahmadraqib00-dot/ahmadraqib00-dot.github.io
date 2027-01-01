# ROYALCHESS Android (Trusted Web Activity)

This project wraps the live PWA at https://ahmadraqib00-dot.github.io/ as an Android Trusted Web Activity (TWA). It does not copy the game into a WebView: the installed app opens the HTTPS website in a verified, full-screen Chrome activity.

## Fixed app identity
- App name: ROYALCHESS
- Android application ID: `io.github.ahmadraqib00dot.royalchess`
- Initial version: `1.0.0 (1)`
- TWA config: `twa-manifest.json`

Do not change the application ID after publishing. Keep the same signing key for every future update.

## Build a signed APK
Requirements: Node.js 18+, Java 17, Android SDK command-line tools, and Bubblewrap.

1. From this folder, install Bubblewrap:
   ```bash
   npm install --global @bubblewrap/cli
   ```
2. Confirm the website manifest and icon are publicly available over HTTPS.
3. Copy the separately supplied `royalchess-upload-key.keystore` file into this folder. Its alias is `royalchess`. Keep the password privately; it is not stored in this repository.
4. Generate the Android project if it has not been generated yet:
   ```bash
   bubblewrap init --manifest=https://ahmadraqib00-dot.github.io/manifest.webmanifest --directory=.
   ```
   In the prompts, keep the fixed package ID above and use the existing icon and the supplied keystore. If the wizard regenerates `twa-manifest.json`, preserve the committed package ID, signing-key path/alias and fingerprint values.
5. Build:
   ```bash
   bubblewrap build --manifest=./twa-manifest.json
   ```
   The signed output is normally `app-release-signed.apk`.

**Never commit or send the keystore or its passwords.** The `.gitignore` in this folder excludes keystores and generated build output. Losing the keystore can prevent publishing updates under the same app identity.

## Digital Asset Links
The website now contains `/.well-known/assetlinks.json` for the supplied release keystore fingerprint. The Android package ID and fingerprint are also recorded in `twa-manifest.json`. Do not replace the keystore: if you sign with a different key, this verification file must be updated to that key's real SHA-256 fingerprint.

## Test before distribution
- Install the signed APK on a real Android phone.
- Test account sign-in, Google OAuth return, 3D chess board interaction, sound after a user tap, online matchmaking, friend rooms, Dama, and screen rotation.
- Test both Wi-Fi and mobile data.
- Check the app on a clean install and after an update.
- Only submit after these tests pass.

## APKPure submission
Create/verify the developer account, review APKPure's current Developer Distribution Agreement, and submit the signed APK with the app name, icon, screenshots, category, age rating, support link, and privacy-policy URL:
https://ahmadraqib00-dot.github.io/privacy.html

The app listing and APKPure approval are separate from the Android build. APKPure may request further information or reject an app at its discretion.
