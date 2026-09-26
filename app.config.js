const baseUrl = process.env.WEB_BASE_URL || '';

/**
 * Store listing display name: GoodTen (provisional).
 * Repo / EAS slug stays `bench` until a deliberate rename.
 * Bundle ID draft: app.goodten.ios — confirm once in App Store Connect.
 *
 * @type {import('expo/config').ExpoConfig}
 */
const config = {
  name: 'GoodTen',
  slug: 'bench',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'bench',
  userInterfaceStyle: 'light',
  primaryColor: '#1F5C45',
  ios: {
    supportsTablet: true,
    bundleIdentifier: process.env.IOS_BUNDLE_ID || 'app.goodten.ios',
    buildNumber: process.env.IOS_BUILD_NUMBER || '10',
    usesAppleSignIn: true,
    infoPlist: {
      CFBundleDisplayName: 'GoodTen',
      CFBundleName: 'GoodTen',
      ITSAppUsesNonExemptEncryption: false,
      NSLocationWhenInUseUsageDescription:
        'GoodTen uses your location once to sort nearby playgrounds. You still tap I’m here to confirm. Other people never see your coordinates.',
    },
    config: {
      usesNonExemptEncryption: false,
    },
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
      ],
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
    package: process.env.ANDROID_PACKAGE || 'app.goodten.android',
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
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'GoodTen uses your location once to sort nearby playgrounds. You still tap I’m here to confirm. Other people never see your coordinates.',
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
    [
      'expo-maps',
      {
        requestLocationPermission: true,
        locationPermission:
          'GoodTen uses your location once to sort nearby playgrounds. You still tap I’m here to confirm. Other people never see your coordinates.',
      },
    ],
    'expo-apple-authentication',
  ],
  experiments: {
    typedRoutes: true,
    ...(baseUrl ? { baseUrl } : {}),
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  updates: {
    url:
      process.env.EAS_UPDATE_URL ||
      'https://u.expo.dev/4d3a6533-c82f-4567-b82a-fcfe7be64e5d',
  },
  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID || '4d3a6533-c82f-4567-b82a-fcfe7be64e5d',
    },
    appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'development',
  },
  owner: process.env.EXPO_OWNER || 'rouroubao',
};

module.exports = config;
