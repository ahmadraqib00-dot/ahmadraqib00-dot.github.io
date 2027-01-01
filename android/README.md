# ROYALCHESS Android (Trusted Web Activity)

This project wraps the live PWA at https://ahmadraqib00-dot.github.io/ as an Android Trusted Web Activity (TWA). It does not copy the game into a WebView: the installed app opens the HTTPS website in a verified, full-screen Chrome activity.

## Fixed app identity
- App name: ROYALCHESS
- Android application ID: `io.github.ahmadraqib00dot.royalchess`
- Initial version: `1.0.0 (1)`
- TWA config: `twa-manifest.json`

Do not change the application ID after publishing. Keep the same signing key for every future update.

## Automated signed APK build (GitHub Actions)

The workflow is `.github/workflows/build-royalchess-apk.yml`. It creates a signed APK and AAB and uploads them as a downloadable workflow artifact.

Before the first build, add these two **repository Actions secrets**:
1. `ROYALCHESS_KEYSTORE_BASE64`: the complete one-line Base64 text of `royalchess-upload-key.keystore`.
2. `ROYALCHESS_KEYSTORE_PASSWORD`: the private password supplied with the keystore.

Add them at:
https://github.com/ahmadraqib00-dot/ahmadraqib00-dot.github.io/settings/secrets/actions

Do not paste the keystore or password into source files, issues, chat, or commits. The workflow restores the keystore only for the build and removes it at the end.

After adding the secrets, open:
https://github.com/ahmadraqib00-dot/ahmadraqib00-dot.github.io/actions/workflows/build-royalchess-apk.yml

Choose **Run workflow**. When the run succeeds, open the run and download the `ROYALCHESS-Android-release` artifact. It contains `app-release-signed.apk` and `app-release-bundle.aab`.

## Local build alternative
Requirements: Node.js 18+, Java 17, Android SDK command-line tools, and Bubblewrap.

1. From this folder, install Bubblewrap:
   ```bash
   npm install --global @bubblewrap/cli
   ```
2. Copy the separately supplied `royalchess-upload-key.keystore` file into this folder. Its alias is `royalchess`. Keep the password privately.
3. Generate/update the Android project from the committed configuration:
   ```bash
   bubblewrap update --skipVersionUpgrade --manifest=./twa-manifest.json
   ```
4. Build:
   ```bash
   BUBBLEWRAP_KEYSTORE_PASSWORD='[private password]' BUBBLEWRAP_KEY_PASSWORD='[private password]' bubblewrap build --manifest=./twa-manifest.json --signingKeyPath=./royalchess-upload-key.keystore --signingKeyAlias=royalchess
   ```

**Never commit or send the keystore or its passwords.** The `.gitignore` in this folder excludes keystores and generated build output. Losing the keystore can prevent publishing updates under the same app identity.

## Digital Asset Links
The website contains `/.well-known/assetlinks.json` for the supplied release keystore fingerprint. The Android package ID and fingerprint are also recorded in `twa-manifest.json`. Do not replace the keystore: if you sign with a different key, this verification file must be updated to that key's real SHA-256 fingerprint.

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
