import { Stack } from 'expo-router';

import { palette } from '@/constants/Theme';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.cream },
        animation: 'fade',
      }}
    />
  );
}
