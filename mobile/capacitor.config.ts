import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'io.github.ahmadraqib00dot.royalchess',
  appName: 'ROYALCHESS',
  webDir: 'www',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
  plugins: { SplashScreen: { launchShowDuration: 0 } }
};
export default config;
