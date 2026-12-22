# Android Build & Signed Google Play Bundle (.aab) Guide

Project: **SHERU BHAI – THE DON**  
Application ID: `com.sherubhai.thedon`  
Version: `1.0.0` (versionCode `1`)

> Note: This cloud web environment has Node.js 22 and Capacitor configured, so the production web build (`dist/`), offline PWA manifest/service worker, app icons, splash screens, and full Capacitor `android/` project are built and synced here. Generating the compiled **signed `.aab` bundle** requires **JDK 17+ and Android SDK** (Android Studio), which must be run locally on your computer or in CI.

## 1. Prerequisites on Your Computer
- Install **Android Studio** (includes JDK 17+ and Android SDK Platform 34/35).
- Install **Node.js 20 or 22 LTS**.

## 2. Install Dependencies & Sync Latest Build
```bash
npm install
npm run cap:sync
```
`npm run cap:sync` builds the optimized production bundle (`dist/`) and copies it into `android/app/src/main/assets/public/` alongside all Capacitor plugins (`app`, `haptics`, `splash-screen`, `status-bar`).

## 3. Generate Your Release Signing Keystore (One Time)
```bash
keytool -genkey -v -keystore sheru-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias sheru-don
```
Store `sheru-release-key.jks` safely (and back it up). Never commit your `.jks` file or passwords to Git.

## 4. Configure Release Signing
Copy the template file:
```bash
cp android/keystore.properties.example android/keystore.properties
```
Fill in your real `storeFile`, `storePassword`, `keyAlias`, and `keyPassword`.

## 5. Build the Signed Android App Bundle (`.aab`)

### Option A — Android Studio (Recommended)
1. Run `npm run android:open` (or open the `android/` folder in Android Studio).
2. Wait for Gradle Sync to finish.
3. Click **Build → Generate Signed Bundle / APK…**
4. Select **Android App Bundle** → choose `sheru-release-key.jks`, enter passwords and alias `sheru-don` → select **release** → **Create**.
5. Output file: `android/app/release/app-release.aab`

### Option B — Command Line (Gradle)
```bash
cd android
./gradlew bundleRelease
```
Output file: `android/app/build/outputs/bundle/release/app-release.aab`

## 6. Test Before Uploading to Google Play
- Install and test a debug build on a physical Android phone from Android Studio (**Run ▶**).
- Verify:
  - Full-screen immersive display & splash screen fade-out
  - Touch joystick and Punch / Jump / Dance / Drive / Horn buttons
  - Background Bollywood music & Hindi voice dialogues (note: device needs Hindi TTS voice data installed in Android Settings → Text-to-Speech)
  - Android hardware Back button (closes modals → pauses game → returns to menu → exits on main menu)
  - Offline play with Airplane Mode enabled
- Upload `app-release.aab` to **Google Play Console → Testing → Internal testing** before promoting to Production.
