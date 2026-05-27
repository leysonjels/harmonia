# Harmonia → Android APK

The Vue app is wrapped with **Capacitor 6** for native Android delivery.
The project at `app/android/` is a complete Android Studio Gradle project.

## Prerequisites

1. **JDK 17** (Android Gradle Plugin 8.x requires JDK 17)
2. **Android Studio** (Iguana 2023.2 or newer) — install Android SDK 34 inside
3. **Android SDK Platform 34** + **Build Tools 34.0.0**
4. (Optional) **A physical Android device with USB debugging** — or use the Android Studio emulator

Install everything from https://developer.android.com/studio.

## Configure the API endpoint

Before building, decide how the device will reach your backend:

| Scenario | Set `VITE_API_BASE` to |
|----------|------------------------|
| Android emulator on this PC | `http://10.0.2.2:4000/api` |
| Physical phone on same Wi-Fi | `http://<YOUR-PC-LAN-IP>:4000/api` (e.g. `http://192.168.1.42:4000/api`) |
| Production server | `https://api.your-domain.com/api` |

Find your PC's LAN IP:

```powershell
(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.PrefixOrigin -eq 'Dhcp'}).IPAddress
```

Then create `app/.env.production`:

```
VITE_API_BASE=http://192.168.1.42:4000/api
```

Make sure your backend listens on `0.0.0.0` (it already does — see `backend/src/server.ts`)
and that Windows Firewall lets port 4000 through.

## Build and sync the web assets

```powershell
cd C:\Harmonia2\app
npm run build               # produces dist/
npx cap sync android        # copies dist/ into android/app/src/main/assets/public
```

Run `cap sync` every time you change web code.

## Open in Android Studio

```powershell
npx cap open android
```

This launches Android Studio with the `android/` project loaded.
Gradle will index for 1–3 minutes the first time.

## Build the APK

In Android Studio:

1. Wait for Gradle sync to finish (bottom-right status bar goes idle).
2. Menu: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
3. After ~30–90 s, click the **locate** link in the toast notification.
4. The APK is at `app/android/app/build/outputs/apk/debug/app-debug.apk`.

Drag the APK onto a phone (or `adb install`) and it'll install as **Harmonia**.

### Or via command line

```powershell
cd C:\Harmonia2\app\android
.\gradlew.bat assembleDebug
# APK at: app\build\outputs\apk\debug\app-debug.apk
```

## Run on a connected device (with hot reload)

```powershell
cd C:\Harmonia2\app
npm run dev                 # in one terminal
npx cap run android --livereload --external --port 5173
```

The phone loads the dev server directly so HMR works in the native shell.

## Release / signed APK

For the Play Store you need a signed release build:

1. Generate a keystore (once):
   ```powershell
   keytool -genkeypair -v -keystore harmonia-release.keystore -alias harmonia -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Add signing config to `app/android/app/build.gradle` per Android docs.
3. Build:
   ```powershell
   .\gradlew.bat assembleRelease
   ```

## Microphone permission

Capacitor uses the WebView's `getUserMedia()` and Android will prompt for the mic
permission the first time the user opens the Practice screen. The manifest is
already configured with `android.permission.RECORD_AUDIO` and the `microphone`
hardware feature.

## Troubleshooting

- **"Unable to install" / signing error**: Uninstall any older Harmonia install first.
- **Blank white screen**: Check `npx cap sync android` was run after the last `npm run build`.
- **Cannot reach API**: Phone and PC must be on the same Wi-Fi. Test the URL in the phone's Chrome browser first.
- **Cleartext HTTP refused**: `capacitor.config.ts` already sets `cleartext: true` for dev. Don't ship cleartext in production — use HTTPS.
