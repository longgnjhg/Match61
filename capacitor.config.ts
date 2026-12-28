import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.royalmatch.chi',
  appName: 'Royal Crush',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#8ad6f5',
    allowMixedContent: false,
  },
};

export default config;
