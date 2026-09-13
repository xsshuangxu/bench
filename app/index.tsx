import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useApp } from '@/context/AppContext';
import { palette } from '@/constants/Theme';

export default function Index() {
  const { ready, onboardingStep } = useApp();

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.mist }}>
        <ActivityIndicator color={palette.leaf} />
      </View>
    );
  }

  if (onboardingStep !== 'done') {
    return <Redirect href="/onboarding/welcome" />;
  }

  return <Redirect href="/(tabs)/here" />;
}
