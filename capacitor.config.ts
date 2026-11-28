import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.krassman6.game',
  appName: 'Krassman 1.0.1',
  webDir: 'dist',
  android: {
    backgroundColor: '#0f172a',
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
