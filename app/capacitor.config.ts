import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.harmonia.app',
  appName: 'Harmonia',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    // For local dev on a physical device, set this to your machine's LAN IP
    // (e.g. http://192.168.1.42:5173) and re-run `npx cap sync`.
    // For an emulator, http://10.0.2.2:4000 maps to host localhost.
    // Leave undefined in production to load bundled assets from dist/.
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#3a5cff',
      showSpinner: false,
    },
  },
};

export default config;
