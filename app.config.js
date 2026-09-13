const baseUrl = process.env.WEB_BASE_URL || '';

/** @type {import('expo/config').ExpoConfig} */
const config = {
  name: 'Bench',
  slug: 'bench',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'bench',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'app.bench.ios',
    buildNumber: '1',
    infoPlist: {
      CFBundleDisplayName: 'Bench',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E7F2EB',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    package: 'app.bench.android',
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#E7F2EB',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    ...(baseUrl ? { baseUrl } : {}),
  },
  extra: {
    eas: {
      // Fill after `eas init` / first EAS project create
      projectId: process.env.EAS_PROJECT_ID || undefined,
    },
  },
  owner: process.env.EXPO_OWNER || undefined,
};

module.exports = config;
